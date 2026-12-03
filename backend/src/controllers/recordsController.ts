import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

/**
 * Generic, whitelisted record editing for AgriSense master records.
 *
 * Design rules:
 *  - Only explicitly whitelisted columns can be changed (no ids, farm_id, timestamps).
 *  - Every change is checked against farm membership/ownership.
 *  - Quantities that are driven by transactions (e.g. inventory current_quantity)
 *    are NOT editable here; corrections go through adjusting transactions so
 *    linked modules stay consistent.
 *  - Historical financial records keep the exchange rate captured at entry.
 *  - All updates/deletes are written to audit_logs inside the same transaction.
 */

type Scope =
  | { kind: 'farm' }                              // table has farm_id
  | { kind: 'parcel' }                            // table has parcel_id -> parcels.farm_id
  | { kind: 'self' }                              // the farms table itself
  | { kind: 'global' };                           // shared catalog (e.g. suppliers)

interface EntityConfig {
  table: string;
  scope: Scope;
  editable: string[];
  editRoles: string[];
  deleteRoles: string[];
  hasUpdatedAt?: boolean;
  label: string;
}

const OPS = ['farm_owner', 'farm_manager'];
const OWNER = ['farm_owner'];

const ENTITIES: Record<string, EntityConfig> = {
  farms: {
    table: 'farms', scope: { kind: 'self' }, label: 'Farm', hasUpdatedAt: true,
    editable: ['name', 'registration_number', 'province', 'district', 'ward', 'address', 'latitude', 'longitude', 'total_area_hectares', 'farm_type', 'description', 'status'],
    editRoles: OWNER, deleteRoles: OWNER,
  },
  parcels: {
    table: 'parcels', scope: { kind: 'farm' }, label: 'Parcel', hasUpdatedAt: true,
    editable: ['parcel_code', 'name', 'area_hectares', 'soil_type', 'slope', 'irrigation_type', 'current_status', 'centroid_lat', 'centroid_lng'],
    editRoles: OPS, deleteRoles: OPS,
  },
  crop_cycles: {
    table: 'crop_cycles', scope: { kind: 'parcel' }, label: 'Crop cycle', hasUpdatedAt: true,
    editable: ['planting_date', 'expected_harvest_date', 'actual_harvest_date', 'planting_density_per_ha', 'target_yield_tonnes', 'current_stage', 'status', 'notes'],
    editRoles: OPS, deleteRoles: OPS,
  },
  soil_tests: {
    table: 'soil_tests', scope: { kind: 'parcel' }, label: 'Soil test',
    editable: ['test_date', 'laboratory_name', 'ph_level', 'nitrogen_ppm', 'phosphorus_ppm', 'potassium_ppm', 'organic_matter_pct', 'zinc_ppm', 'electrical_conductivity', 'recommendation_notes'],
    editRoles: [...OPS, 'extension_officer'], deleteRoles: OPS,
  },
  livestock: {
    table: 'livestock_animals', scope: { kind: 'farm' }, label: 'Animal', hasUpdatedAt: true,
    editable: ['tag_number', 'species', 'breed', 'birth_date', 'gender', 'current_weight_kg', 'acquisition_type', 'acquisition_date', 'purchase_price_usd', 'mother_tag', 'father_tag', 'health_status', 'current_pen'],
    editRoles: OPS, deleteRoles: OPS,
  },
  inventory_items: {
    table: 'inventory_items', scope: { kind: 'farm' }, label: 'Inventory item', hasUpdatedAt: true,
    // current_quantity intentionally excluded: use stock transactions/adjustments.
    editable: ['item_name', 'sku', 'unit', 'reorder_level', 'unit_cost_usd', 'unit_cost_zig', 'storage_location', 'category_id', 'supplier_id'],
    editRoles: OPS, deleteRoles: OPS,
  },
  warehouses: {
    table: 'warehouses', scope: { kind: 'farm' }, label: 'Warehouse',
    editable: ['name', 'facility_type', 'capacity_tonnes', 'current_utilization_pct', 'address_location', 'manager_name'],
    editRoles: OPS, deleteRoles: OPS,
  },
  machinery: {
    table: 'machinery', scope: { kind: 'farm' }, label: 'Machine',
    editable: ['name', 'equipment_type', 'model', 'serial_number', 'year_of_manufacture', 'purchase_date', 'purchase_price_usd', 'operating_hours', 'fuel_type', 'current_condition', 'next_service_due_hours', 'next_service_due_date'],
    editRoles: OPS, deleteRoles: OPS,
  },
  workers: {
    table: 'workers', scope: { kind: 'farm' }, label: 'Worker',
    editable: ['full_name', 'national_id', 'phone', 'role_title', 'employment_type', 'daily_rate_usd', 'monthly_salary_usd', 'date_hired', 'emergency_contact', 'status'],
    editRoles: OPS, deleteRoles: OPS,
  },
  tasks: {
    table: 'farm_tasks', scope: { kind: 'farm' }, label: 'Task',
    editable: ['title', 'description', 'category', 'priority', 'due_date', 'status', 'completion_date', 'completed_notes', 'assigned_to_worker_id', 'parcel_id'],
    editRoles: [...OPS, 'field_worker'], deleteRoles: OPS,
  },
  customers: {
    table: 'customers', scope: { kind: 'farm' }, label: 'Customer',
    editable: ['company_name', 'contact_name', 'phone', 'email', 'physical_address', 'customer_type', 'payment_terms'],
    editRoles: OPS, deleteRoles: OPS,
  },
  suppliers: {
    table: 'suppliers', scope: { kind: 'global' }, label: 'Supplier',
    editable: ['name', 'contact_person', 'phone', 'email', 'address', 'products_supplied', 'rating'],
    editRoles: OPS, deleteRoles: OPS,
  },
  expenses: {
    table: 'expenses', scope: { kind: 'farm' }, label: 'Expense',
    editable: ['expense_date', 'category', 'description', 'amount_usd', 'payment_method', 'parcel_id'],
    editRoles: OPS, deleteRoles: OPS,
  },
  sales: {
    table: 'sales_records', scope: { kind: 'farm' }, label: 'Sale',
    editable: ['sale_date', 'product_name', 'quantity', 'unit', 'unit_price_usd', 'payment_status', 'payment_method', 'delivery_status', 'notes', 'customer_id'],
    editRoles: OPS, deleteRoles: OPS,
  },
  harvests: {
    table: 'harvests', scope: { kind: 'farm' }, label: 'Harvest',
    editable: ['harvest_date', 'quantity_kg', 'measurement_unit', 'quality_grade', 'post_harvest_loss_kg', 'notes', 'storage_warehouse_id'],
    editRoles: OPS, deleteRoles: OPS,
  },
};

const pgErrorToResponse = (error: any, label: string) => {
  switch (error?.code) {
    case '23503':
    case '23001':
      return { status: 409, message: `${label} is linked to other records (e.g. activities, harvests, sales or transactions) and cannot be deleted. Change its status instead, or remove the linked records first.` };
    case '23505':
      return { status: 409, message: `Another record already uses that value (${error.detail || 'duplicate'}).` };
    case '23514':
      return { status: 400, message: `One of the values is not allowed for this field (${error.constraint || 'check constraint'}).` };
    case '23502':
      return { status: 400, message: `A required field cannot be empty (${error.column || ''}).` };
    case '22P02':
    case '22007':
    case '22008':
    case '22003':
      return { status: 400, message: 'One of the values has an invalid format (check numbers and dates).' };
    default:
      return { status: 500, message: error?.message || 'Unexpected error' };
  }
};

/** Resolves the farm that owns a record, or null if not found. */
const resolveFarmId = async (client: any, cfg: EntityConfig, id: string): Promise<string | null | 'global'> => {
  if (cfg.scope.kind === 'global') {
    const r = await client.query(`SELECT id FROM ${cfg.table} WHERE id = $1`, [id]);
    return r.rowCount ? 'global' : null;
  }
  if (cfg.scope.kind === 'self') {
    const r = await client.query(`SELECT id FROM farms WHERE id = $1`, [id]);
    return r.rowCount ? r.rows[0].id : null;
  }
  if (cfg.scope.kind === 'parcel') {
    const r = await client.query(
      `SELECT p.farm_id FROM ${cfg.table} t JOIN parcels p ON p.id = t.parcel_id WHERE t.id = $1`, [id]);
    return r.rowCount ? r.rows[0].farm_id : null;
  }
  const r = await client.query(`SELECT farm_id FROM ${cfg.table} WHERE id = $1`, [id]);
  return r.rowCount ? r.rows[0].farm_id : null;
};

const userHasFarmAccess = async (client: any, userId: string, farmId: string): Promise<boolean> => {
  const r = await client.query(
    `SELECT 1 FROM farms WHERE id = $1 AND owner_id = $2
     UNION SELECT 1 FROM farm_members WHERE farm_id = $1 AND user_id = $2`,
    [farmId, userId]);
  return (r.rowCount ?? 0) > 0;
};

const authorizeRecord = async (client: any, req: AuthRequest, cfg: EntityConfig, id: string, roles: string[]) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return { error: { status: 403, message: `Your role (${req.user?.role}) is not allowed to change ${cfg.label.toLowerCase()} records.` } };
  }
  const farmId = await resolveFarmId(client, cfg, id);
  if (!farmId) return { error: { status: 404, message: `${cfg.label} not found.` } };
  if (farmId !== 'global' && !(await userHasFarmAccess(client, req.user.id, farmId))) {
    return { error: { status: 403, message: 'You do not have access to this farm.' } };
  }
  return { farmId: farmId === 'global' ? null : farmId };
};

const cleanValue = (v: any) => (v === '' || v === undefined ? null : v);

export const updateRecord = async (req: AuthRequest, res: Response): Promise<void> => {
  const cfg = ENTITIES[req.params.entity];
  if (!cfg) { res.status(404).json({ success: false, message: 'Unknown record type' }); return; }
  const { id } = req.params;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const auth = await authorizeRecord(client, req, cfg, id, cfg.editRoles);
    if ('error' in auth && auth.error) {
      await client.query('ROLLBACK');
      res.status(auth.error.status).json({ success: false, message: auth.error.message });
      return;
    }

    const before = (await client.query(`SELECT * FROM ${cfg.table} WHERE id = $1 FOR UPDATE`, [id])).rows[0];

    const updates: Record<string, any> = {};
    for (const key of Object.keys(req.body || {})) {
      if (cfg.editable.includes(key)) updates[key] = cleanValue(req.body[key]);
    }

    // Derived fields to keep financial figures consistent
    if (cfg.table === 'expenses' && 'amount_usd' in updates && updates.amount_usd !== null) {
      const rate = parseFloat(before.exchange_rate_applied) || 28.5; // keep the historical rate
      updates.amount_zig = Math.round(parseFloat(updates.amount_usd) * rate * 100) / 100;
    }
    if (cfg.table === 'sales_records' && ('quantity' in updates || 'unit_price_usd' in updates)) {
      const qty = parseFloat(updates.quantity ?? before.quantity);
      const price = parseFloat(updates.unit_price_usd ?? before.unit_price_usd);
      updates.total_amount_usd = Math.round(qty * price * 100) / 100;
    }
    if (cfg.table === 'farm_tasks' && updates.status === 'completed' && !before.completion_date && !('completion_date' in updates)) {
      updates.completion_date = new Date();
    }

    const keys = Object.keys(updates);
    if (keys.length === 0) {
      await client.query('ROLLBACK');
      res.status(400).json({ success: false, message: 'No editable fields were provided.' });
      return;
    }

    const setSql = keys.map((k, i) => `${k} = $${i + 1}`).join(', ') + (cfg.hasUpdatedAt ? ', updated_at = CURRENT_TIMESTAMP' : '');
    const updated = (await client.query(
      `UPDATE ${cfg.table} SET ${setSql} WHERE id = $${keys.length + 1} RETURNING *`,
      [...keys.map(k => updates[k]), id]
    )).rows[0];

    const changed: Record<string, { from: any; to: any }> = {};
    for (const k of keys) {
      if (String(before[k]) !== String(updated[k])) changed[k] = { from: before[k], to: updated[k] };
    }
    await client.query(
      `INSERT INTO audit_logs (user_id, farm_id, action_type, entity_name, entity_id, details, ip_address)
       VALUES ($1, $2, 'update', $3, $4, $5, $6)`,
      [req.user!.id, auth.farmId, cfg.table, id, JSON.stringify(changed), req.ip || null]
    );

    await client.query('COMMIT');
    res.json({ success: true, record: updated });
  } catch (error: any) {
    await client.query('ROLLBACK').catch(() => {});
    const e = pgErrorToResponse(error, cfg.label);
    res.status(e.status).json({ success: false, message: e.message });
  } finally {
    client.release();
  }
};

export const deleteRecord = async (req: AuthRequest, res: Response): Promise<void> => {
  const cfg = ENTITIES[req.params.entity];
  if (!cfg) { res.status(404).json({ success: false, message: 'Unknown record type' }); return; }
  const { id } = req.params;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const auth = await authorizeRecord(client, req, cfg, id, cfg.deleteRoles);
    if ('error' in auth && auth.error) {
      await client.query('ROLLBACK');
      res.status(auth.error.status).json({ success: false, message: auth.error.message });
      return;
    }

    const before = (await client.query(`SELECT * FROM ${cfg.table} WHERE id = $1`, [id])).rows[0];
    if (cfg.table === 'farms') {
      await client.query(`DELETE FROM sales_records WHERE farm_id = $1`, [id]);
      await client.query(`DELETE FROM harvests WHERE farm_id = $1`, [id]);
    }
    await client.query(`DELETE FROM ${cfg.table} WHERE id = $1`, [id]);

    // Snapshot preserved in the audit log so deleted history is recoverable.
    await client.query(
      `INSERT INTO audit_logs (user_id, farm_id, action_type, entity_name, entity_id, details, ip_address)
       VALUES ($1, $2, 'delete', $3, $4, $5, $6)`,
      [req.user!.id, cfg.table === 'farms' ? null : auth.farmId, cfg.table, id, JSON.stringify({ deleted_record: before }), req.ip || null]
    );

    await client.query('COMMIT');
    res.json({ success: true });
  } catch (error: any) {
    await client.query('ROLLBACK').catch(() => {});
    const e = pgErrorToResponse(error, cfg.label);
    res.status(e.status).json({ success: false, message: e.message });
  } finally {
    client.release();
  }
};
