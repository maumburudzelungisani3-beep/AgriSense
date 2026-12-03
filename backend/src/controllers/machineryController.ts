import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getMachinery = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    const machRes = await pool.query(`
      SELECT m.*,
        (SELECT json_agg(mm.*) FROM machinery_maintenance mm WHERE mm.machinery_id = m.id) as maintenance_history,
        (SELECT json_agg(fl.*) FROM fuel_logs fl WHERE fl.machinery_id = m.id) as recent_fuel_logs
      FROM machinery m
      WHERE m.farm_id = $1
      ORDER BY m.created_at DESC
    `, [farmId]);

    res.json({ success: true, machinery: machRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createMachinery = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      farm_id, name, equipment_type, model, serial_number,
      year_of_manufacture, purchase_date, purchase_price_usd,
      operating_hours, fuel_type, next_service_due_hours, next_service_due_date
    } = req.body;

    const newMach = await pool.query(`
      INSERT INTO machinery (
        farm_id, name, equipment_type, model, serial_number,
        year_of_manufacture, purchase_date, purchase_price_usd,
        operating_hours, fuel_type, next_service_due_hours, next_service_due_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      farm_id, name, equipment_type, model || null, serial_number || null,
      year_of_manufacture || null, purchase_date || null, purchase_price_usd || 0,
      operating_hours || 0, fuel_type || 'diesel', next_service_due_hours || null,
      next_service_due_date || null
    ]);

    res.status(201).json({ success: true, machinery: newMach.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const recordMaintenance = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  try {
    const {
      machinery_id, service_type, service_date, service_provider,
      cost_usd, operating_hours_at_service, parts_replaced, notes,
      next_service_hours_interval
    } = req.body;

    await client.query('BEGIN');

    const machInfo = await client.query('SELECT farm_id, name FROM machinery WHERE id = $1', [machinery_id]);
    if (machInfo.rowCount === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ success: false, message: 'Machinery not found' });
      return;
    }
    const { farm_id, name } = machInfo.rows[0];

    // 1. Insert maintenance record
    const maintRes = await client.query(`
      INSERT INTO machinery_maintenance (
        machinery_id, service_type, service_date, service_provider,
        cost_usd, cost_zig, operating_hours_at_service, parts_replaced, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [
      machinery_id, service_type, service_date || new Date(),
      service_provider || 'Authorized Dealer', cost_usd || 0,
      (parseFloat(cost_usd || 0) * 28.50), operating_hours_at_service || 0,
      parts_replaced || null, notes || null
    ]);

    // 2. Update machinery status and schedule next service
    const nextHours = next_service_hours_interval
      ? parseFloat(operating_hours_at_service || 0) + parseFloat(next_service_hours_interval)
      : null;

    await client.query(`
      UPDATE machinery
      SET current_condition = 'good',
          next_service_due_hours = COALESCE($1, next_service_due_hours)
      WHERE id = $2
    `, [nextHours, machinery_id]);

    // 3. Interconnect with financial ledger
    if (cost_usd && parseFloat(cost_usd) > 0) {
      await client.query(`
        INSERT INTO expenses (
          farm_id, expense_date, category, description,
          amount_usd, amount_zig, currency_recorded, exchange_rate_applied
        ) VALUES ($1, $2, 'machinery_repair', $3, $4, $5, 'USD', 28.50)
      `, [
        farm_id,
        service_date || new Date(),
        `Machinery Service: ${name} (${service_type})`,
        cost_usd,
        parseFloat(cost_usd) * 28.50
      ]);
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, maintenance: maintRes.rows[0] });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: error.message });
  } finally {
    client.release();
  }
};

export const recordFuel = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  try {
    const { machinery_id, date, quantity_litres, cost_usd, operating_hours_reading, operator_name } = req.body;

    await client.query('BEGIN');

    const machInfo = await client.query('SELECT farm_id, name FROM machinery WHERE id = $1', [machinery_id]);
    if (machInfo.rowCount === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ success: false, message: 'Machinery not found' });
      return;
    }
    const { farm_id, name } = machInfo.rows[0];

    // 1. Insert fuel log
    const fuelRes = await client.query(`
      INSERT INTO fuel_logs (
        machinery_id, date, quantity_litres, cost_usd,
        operating_hours_reading, operator_name
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [machinery_id, date || new Date(), quantity_litres, cost_usd, operating_hours_reading || null, operator_name || null]);

    // 2. Interconnect with financial ledger
    if (cost_usd && parseFloat(cost_usd) > 0) {
      await client.query(`
        INSERT INTO expenses (
          farm_id, expense_date, category, description,
          amount_usd, amount_zig, currency_recorded, exchange_rate_applied
        ) VALUES ($1, $2, 'fuel', $3, $4, $5, 'USD', 28.50)
      `, [
        farm_id,
        date || new Date(),
        `Diesel Fuel Refill: ${quantity_litres}L for ${name}`,
        cost_usd,
        parseFloat(cost_usd) * 28.50
      ]);
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, fuelLog: fuelRes.rows[0] });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: error.message });
  } finally {
    client.release();
  }
};
