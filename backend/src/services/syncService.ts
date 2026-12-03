import pool from '../config/db';

export interface SyncItem {
  clientUuid: string;
  tableName: string;
  operationType: 'INSERT' | 'UPDATE' | 'DELETE';
  recordPayload: any;
  timestamp: string;
}

export interface SyncResponse {
  processed: number;
  conflicts: number;
  errors: Array<{ clientUuid: string; message: string }>;
}

export const processOfflineSyncQueue = async (
  userId: string,
  farmId: string,
  items: SyncItem[]
): Promise<SyncResponse> => {
  const client = await pool.connect();
  let processed = 0;
  let conflicts = 0;
  const errors: Array<{ clientUuid: string; message: string }> = [];

  try {
    for (const item of items) {
      // Check if already processed (deduplication)
      const existing = await client.query(
        'SELECT id, status FROM offline_sync_queue WHERE client_uuid = $1',
        [item.clientUuid]
      );

      if (existing.rowCount && existing.rowCount > 0 && existing.rows[0].status === 'processed') {
        processed++;
        continue;
      }

      await client.query('BEGIN');

      try {
        if (item.tableName === 'farm_tasks') {
          if (item.operationType === 'INSERT') {
            await client.query(`
              INSERT INTO farm_tasks (
                farm_id, parcel_id, title, description, category,
                priority, due_date, status
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            `, [
              farmId,
              item.recordPayload.parcel_id || null,
              item.recordPayload.title,
              item.recordPayload.description || '',
              item.recordPayload.category || 'general',
              item.recordPayload.priority || 'medium',
              item.recordPayload.due_date || new Date(),
              item.recordPayload.status || 'pending'
            ]);
          } else if (item.operationType === 'UPDATE') {
            await client.query(`
              UPDATE farm_tasks
              SET status = $1, completed_notes = $2, completion_date = CURRENT_DATE
              WHERE id = $3 AND farm_id = $4
            `, [
              item.recordPayload.status,
              item.recordPayload.completed_notes || '',
              item.recordPayload.id,
              farmId
            ]);
          }
        } else if (item.tableName === 'crop_activities') {
          if (item.operationType === 'INSERT') {
            await client.query(`
              INSERT INTO crop_activities (
                crop_cycle_id, parcel_id, activity_type, activity_date,
                description, quantity_applied, unit, cost_usd, status
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            `, [
              item.recordPayload.crop_cycle_id,
              item.recordPayload.parcel_id,
              item.recordPayload.activity_type,
              item.recordPayload.activity_date || new Date(),
              item.recordPayload.description || '',
              item.recordPayload.quantity_applied || 0,
              item.recordPayload.unit || '',
              item.recordPayload.cost_usd || 0,
              item.recordPayload.status || 'completed'
            ]);
          }
        } else if (item.tableName === 'inventory_transactions') {
          if (item.operationType === 'INSERT') {
            // Deduct or add from inventory_items
            const qty = parseFloat(item.recordPayload.quantity);
            const isUsage = item.recordPayload.transaction_type === 'usage';
            const multiplier = isUsage ? -1 : 1;

            await client.query(`
              UPDATE inventory_items
              SET current_quantity = current_quantity + $1, updated_at = CURRENT_TIMESTAMP
              WHERE id = $2 AND farm_id = $3
            `, [qty * multiplier, item.recordPayload.item_id, farmId]);

            await client.query(`
              INSERT INTO inventory_transactions (
                item_id, transaction_type, quantity, unit_price_usd,
                total_amount_usd, transaction_date, notes
              ) VALUES ($1, $2, $3, $4, $5, $6, $7)
            `, [
              item.recordPayload.item_id,
              item.recordPayload.transaction_type,
              qty,
              item.recordPayload.unit_price_usd || 0,
              item.recordPayload.total_amount_usd || 0,
              item.recordPayload.transaction_date || new Date(),
              item.recordPayload.notes || 'Offline synced transaction'
            ]);
          }
        }

        // Record in sync queue log
        await client.query(`
          INSERT INTO offline_sync_queue (
            client_uuid, user_id, farm_id, operation_type,
            table_name, record_payload, status
          ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, 'processed')
          ON CONFLICT (id) DO NOTHING
        `, [
          item.clientUuid,
          userId,
          farmId,
          item.operationType,
          item.tableName,
          JSON.stringify(item.recordPayload)
        ]);

        await client.query('COMMIT');
        processed++;
      } catch (itemErr: any) {
        await client.query('ROLLBACK');
        conflicts++;
        errors.push({ clientUuid: item.clientUuid, message: itemErr.message });
      }
    }
  } finally {
    client.release();
  }

  return { processed, conflicts, errors };
};
