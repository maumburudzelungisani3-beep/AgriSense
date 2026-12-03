import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getWarehouses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    const whRes = await pool.query(`
      SELECT w.*,
        COUNT(DISTINCT pb.id) as stored_batches_count,
        COALESCE(SUM(pb.remaining_quantity_kg), 0) / 1000.0 as current_stored_tonnes
      FROM warehouses w
      LEFT JOIN harvests h ON w.id = h.storage_warehouse_id
      LEFT JOIN produce_batches pb ON h.id = pb.harvest_id
      WHERE w.farm_id = $1
      GROUP BY w.id
      ORDER BY w.name ASC
    `, [farmId]);

    const txRes = await pool.query(`
      SELECT st.*, w.name as warehouse_name
      FROM storage_transactions st
      JOIN warehouses w ON st.warehouse_id = w.id
      WHERE w.farm_id = $1
      ORDER BY st.date_recorded DESC
      LIMIT 20
    `, [farmId]);

    res.json({
      success: true,
      warehouses: whRes.rows,
      recentTransactions: txRes.rows
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createWarehouse = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farm_id, name, facility_type, capacity_tonnes, address_location, manager_name } = req.body;

    const newWh = await pool.query(`
      INSERT INTO warehouses (farm_id, name, facility_type, capacity_tonnes, address_location, manager_name)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [farm_id, name, facility_type, capacity_tonnes, address_location || null, manager_name || null]);

    res.status(201).json({ success: true, warehouse: newWh.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const recordStorageTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { warehouse_id, batch_id, item_name, transaction_type, quantity, unit, date_recorded, notes } = req.body;

    const txRes = await pool.query(`
      INSERT INTO storage_transactions (
        warehouse_id, batch_id, item_name, transaction_type,
        quantity, unit, date_recorded, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [
      warehouse_id, batch_id || null, item_name, transaction_type,
      quantity, unit || 'kg', date_recorded || new Date(), notes || null
    ]);

    // If linked to batch, update batch remaining quantity
    if (batch_id) {
      const qty = parseFloat(quantity);
      const isCheckIn = transaction_type === 'check_in';
      const delta = isCheckIn ? qty : -qty;

      await pool.query(`
        UPDATE produce_batches
        SET remaining_quantity_kg = remaining_quantity_kg + $1
        WHERE id = $2
      `, [delta, batch_id]);
    }

    res.status(201).json({ success: true, transaction: txRes.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
