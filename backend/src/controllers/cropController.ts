import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getCrops = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cropsRes = await pool.query(`
      SELECT c.*, 
        (SELECT json_agg(cv.*) FROM crop_varieties cv WHERE cv.crop_id = c.id) as varieties
      FROM crops c
      ORDER BY c.name ASC
    `);
    res.json({ success: true, crops: cropsRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getCropCycles = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId, status } = req.query;
    let sql = `
      SELECT 
        cc.*,
        c.name as crop_name,
        c.category as crop_category,
        cv.variety_name,
        cv.maturity_days,
        p.name as parcel_name,
        p.area_hectares,
        gs.name as season_name
      FROM crop_cycles cc
      JOIN crops c ON cc.crop_id = c.id
      LEFT JOIN crop_varieties cv ON cc.variety_id = cv.id
      JOIN parcels p ON cc.parcel_id = p.id
      JOIN growing_seasons gs ON cc.season_id = gs.id
      WHERE p.farm_id = $1
    `;
    const params: any[] = [farmId];

    if (status) {
      params.push(status);
      sql += ` AND cc.status = $2`;
    }

    sql += ` ORDER BY cc.planting_date DESC`;

    const cyclesRes = await pool.query(sql, params);
    res.json({ success: true, cropCycles: cyclesRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createCropCycle = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      parcel_id, crop_id, variety_id, season_id, planting_date,
      expected_harvest_date, planting_density_per_ha, target_yield_tonnes, notes
    } = req.body;

    const newCycle = await pool.query(`
      INSERT INTO crop_cycles (
        parcel_id, crop_id, variety_id, season_id, planting_date,
        expected_harvest_date, planting_density_per_ha, target_yield_tonnes, current_stage, status, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'emerging', 'growing', $9)
      RETURNING *
    `, [
      parcel_id, crop_id, variety_id || null, season_id, planting_date,
      expected_harvest_date, planting_density_per_ha || null, target_yield_tonnes || null, notes || null
    ]);

    // Update parcel status to 'planted'
    await pool.query("UPDATE parcels SET current_status = 'planted' WHERE id = $1", [parcel_id]);

    res.status(201).json({ success: true, cropCycle: newCycle.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const recordCropActivity = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  try {
    const {
      crop_cycle_id, parcel_id, activity_type, activity_date,
      description, quantity_applied, unit, input_item_id,
      machinery_id, labour_hours, cost_usd, cost_zig, performed_by_worker_id
    } = req.body;

    await client.query('BEGIN');

    // 1. Get farm_id and season_id for context
    const cycleRes = await client.query(`
      SELECT p.farm_id, cc.season_id, c.name as crop_name
      FROM crop_cycles cc
      JOIN parcels p ON cc.parcel_id = p.id
      JOIN crops c ON cc.crop_id = c.id
      WHERE cc.id = $1
    `, [crop_cycle_id]);

    if (cycleRes.rowCount === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ success: false, message: 'Crop cycle not found' });
      return;
    }
    const { farm_id, season_id, crop_name } = cycleRes.rows[0];

    // 2. Insert Crop Activity
    const actRes = await client.query(`
      INSERT INTO crop_activities (
        crop_cycle_id, parcel_id, activity_type, activity_date,
        description, quantity_applied, unit, input_item_id,
        machinery_id, labour_hours, cost_usd, cost_zig, performed_by_worker_id, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'completed')
      RETURNING *
    `, [
      crop_cycle_id, parcel_id, activity_type, activity_date || new Date(),
      description, quantity_applied || null, unit || null, input_item_id || null,
      machinery_id || null, labour_hours || 0, cost_usd || 0, cost_zig || 0,
      performed_by_worker_id || null
    ]);

    // 3. Interconnection: If an input item was consumed, deduct inventory & log inventory transaction
    if (input_item_id && quantity_applied) {
      await client.query(`
        UPDATE inventory_items
        SET current_quantity = current_quantity - $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2 AND farm_id = $3
      `, [quantity_applied, input_item_id, farm_id]);

      await client.query(`
        INSERT INTO inventory_transactions (
          item_id, transaction_type, quantity, total_amount_usd,
          transaction_date, reference_type, reference_id, notes
        ) VALUES ($1, 'usage', $2, $3, $4, 'crop_activity', $5, $6)
      `, [
        input_item_id, quantity_applied, cost_usd || 0, activity_date || new Date(),
        actRes.rows[0].id, `Applied to ${crop_name}: ${description}`
      ]);
    }

    // 4. Interconnection: If cost incurred, create corresponding Expense record
    if (cost_usd && parseFloat(cost_usd) > 0) {
      const expCategory = activity_type === 'fertilization' ? 'fertilizer'
        : activity_type === 'spraying' ? 'chemicals'
        : activity_type === 'weeding' || activity_type === 'land_preparation' ? 'labour'
        : 'other';

      await client.query(`
        INSERT INTO expenses (
          farm_id, parcel_id, season_id, expense_date, category,
          description, amount_usd, amount_zig, currency_recorded, exchange_rate_applied
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'USD', 28.50)
      `, [
        farm_id, parcel_id, season_id, activity_date || new Date(),
        expCategory, `${activity_type.toUpperCase()} on ${crop_name}: ${description}`,
        cost_usd, cost_zig || (parseFloat(cost_usd) * 28.50)
      ]);
    }

    // 5. Interconnection: If machinery used, update operating hours and fuel
    if (machinery_id && labour_hours) {
      await client.query(`
        UPDATE machinery
        SET operating_hours = operating_hours + $1
        WHERE id = $2
      `, [labour_hours, machinery_id]);
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, activity: actRes.rows[0] });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: error.message });
  } finally {
    client.release();
  }
};

export const getCropActivities = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { cycleId, parcelId, farmId } = req.query;
    if (!cycleId && !parcelId && !farmId) {
      res.status(400).json({ success: false, message: 'farmId, parcelId, or cycleId is required' });
      return;
    }
    let sql = `
      SELECT ca.*, ii.item_name, m.name as machinery_name, w.full_name as worker_name
      FROM crop_activities ca
      JOIN parcels p ON ca.parcel_id = p.id
      LEFT JOIN inventory_items ii ON ca.input_item_id = ii.id
      LEFT JOIN machinery m ON ca.machinery_id = m.id
      LEFT JOIN workers w ON ca.performed_by_worker_id = w.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (farmId) {
      params.push(farmId);
      sql += ` AND p.farm_id = $${params.length}`;
    }
    if (cycleId) {
      params.push(cycleId);
      sql += ` AND ca.crop_cycle_id = $${params.length}`;
    }
    if (parcelId) {
      params.push(parcelId);
      sql += ` AND ca.parcel_id = $${params.length}`;
    }
    sql += ` ORDER BY ca.activity_date DESC`;

    const activities = await pool.query(sql, params);
    res.json({ success: true, activities: activities.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
