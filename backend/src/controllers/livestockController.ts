import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getLivestock = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId, species } = req.query;
    let sql = `
      SELECT la.*,
        (SELECT json_agg(lh.*) FROM livestock_health lh WHERE lh.animal_id = la.id) as health_records,
        (SELECT SUM(quantity) FROM livestock_production lp WHERE lp.animal_id = la.id) as lifetime_production
      FROM livestock_animals la
      WHERE la.farm_id = $1
    `;
    const params: any[] = [farmId];
    if (species) {
      params.push(species);
      sql += ` AND la.species = $${params.length}`;
    }
    sql += ` ORDER BY la.created_at DESC`;

    const animalsRes = await pool.query(sql, params);
    res.json({ success: true, livestock: animalsRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createLivestock = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      farm_id, tag_number, species, breed, birth_date,
      gender, current_weight_kg, acquisition_type, acquisition_date,
      purchase_price_usd, mother_tag, father_tag, current_pen
    } = req.body;

    const newAnimal = await pool.query(`
      INSERT INTO livestock_animals (
        farm_id, tag_number, species, breed, birth_date,
        gender, current_weight_kg, acquisition_type, acquisition_date,
        purchase_price_usd, mother_tag, father_tag, current_pen
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `, [
      farm_id, tag_number, species, breed, birth_date || null,
      gender, current_weight_kg || null, acquisition_type || 'born_on_farm',
      acquisition_date || new Date(), purchase_price_usd || 0,
      mother_tag || null, father_tag || null, current_pen || null
    ]);

    res.status(201).json({ success: true, animal: newAnimal.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const recordLivestockHealth = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  try {
    const {
      animal_id, event_type, event_date, medication_name,
      dosage, administered_by, withdrawal_period_days, cost_usd, notes, input_item_id
    } = req.body;

    await client.query('BEGIN');

    // Calculate withdrawal end date
    const date = new Date(event_date || new Date());
    const withdrawalDays = parseInt(withdrawal_period_days || 0);
    date.setDate(date.getDate() + withdrawalDays);
    const withdrawalEndDate = withdrawalDays > 0 ? date.toISOString().split('T')[0] : null;

    const healthRes = await client.query(`
      INSERT INTO livestock_health (
        animal_id, event_type, event_date, medication_name,
        dosage, administered_by, withdrawal_period_days, withdrawal_end_date, cost_usd, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      animal_id, event_type, event_date || new Date(), medication_name,
      dosage, administered_by, withdrawalDays, withdrawalEndDate, cost_usd || 0, notes
    ]);

    // If medicine came from inventory, deduct stock
    if (input_item_id) {
      await client.query(`
        UPDATE inventory_items
        SET current_quantity = current_quantity - 1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `, [input_item_id]);
    }

    // Interconnect: record expense
    if (cost_usd && parseFloat(cost_usd) > 0) {
      const animalInfo = await client.query('SELECT farm_id, tag_number FROM livestock_animals WHERE id = $1', [animal_id]);
      if (animalInfo.rowCount && animalInfo.rowCount > 0) {
        await client.query(`
          INSERT INTO expenses (
            farm_id, expense_date, category, description,
            amount_usd, amount_zig, currency_recorded, exchange_rate_applied
          ) VALUES ($1, $2, 'veterinary', $3, $4, $5, 'USD', 28.50)
        `, [
          animalInfo.rows[0].farm_id,
          event_date || new Date(),
          `Veterinary ${event_type.toUpperCase()} on #${animalInfo.rows[0].tag_number} (${medication_name})`,
          cost_usd,
          parseFloat(cost_usd) * 28.50
        ]);
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, healthRecord: healthRes.rows[0] });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: error.message });
  } finally {
    client.release();
  }
};

export const recordLivestockProduction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farm_id, animal_id, production_type, record_date, quantity, quality_grade, notes } = req.body;

    const prodRes = await pool.query(`
      INSERT INTO livestock_production (
        farm_id, animal_id, production_type, record_date, quantity, quality_grade, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      farm_id, animal_id || null, production_type, record_date || new Date(),
      quantity, quality_grade || 'Grade A', notes || null
    ]);

    res.status(201).json({ success: true, production: prodRes.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
