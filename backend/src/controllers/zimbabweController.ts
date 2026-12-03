import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getAgroRegions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const regions = await pool.query('SELECT * FROM zimbabwe_agro_regions ORDER BY region_code ASC');
    res.json({ success: true, regions: regions.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getTobaccoBatches = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    const batches = await pool.query(`
      SELECT tb.*, p.name as parcel_name
      FROM tobacco_batches tb
      LEFT JOIN parcels p ON tb.parcel_id = p.id
      WHERE tb.farm_id = $1
      ORDER BY tb.loading_date DESC
    `, [farmId]);

    res.json({ success: true, tobaccoBatches: batches.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createTobaccoBatch = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      farm_id, parcel_id, season_id, barn_number, curing_method,
      loading_date, curing_start_date, notes
    } = req.body;

    const newBatch = await pool.query(`
      INSERT INTO tobacco_batches (
        farm_id, parcel_id, season_id, barn_number, curing_method,
        loading_date, curing_start_date, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [
      farm_id, parcel_id || null, season_id, barn_number,
      curing_method || 'rocket_barn', loading_date || new Date(),
      curing_start_date || new Date(), notes || null
    ]);

    res.status(201).json({ success: true, tobaccoBatch: newBatch.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getContractFarming = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    const contracts = await pool.query(`
      SELECT cfa.*, gs.name as season_name
      FROM contract_farming_agreements cfa
      JOIN growing_seasons gs ON cfa.season_id = gs.id
      WHERE cfa.farm_id = $1
      ORDER BY cfa.created_at DESC
    `, [farmId]);

    res.json({ success: true, contracts: contracts.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createContractFarming = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      farm_id, season_id, contractor_name, commodity, agreed_hectares,
      inputs_advanced_value_usd, delivered_quantity_kg, gross_payout_usd,
      loan_deduction_usd, net_farmer_payment_usd, contract_status
    } = req.body;

    const newContract = await pool.query(`
      INSERT INTO contract_farming_agreements (
        farm_id, season_id, contractor_name, commodity, agreed_hectares,
        inputs_advanced_value_usd, delivered_quantity_kg, gross_payout_usd,
        loan_deduction_usd, net_farmer_payment_usd, contract_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `, [
      farm_id, season_id, contractor_name, commodity, agreed_hectares,
      inputs_advanced_value_usd || 0, delivered_quantity_kg || 0,
      gross_payout_usd || 0, loan_deduction_usd || 0,
      net_farmer_payment_usd || 0, contract_status || 'active'
    ]);

    res.status(201).json({ success: true, contract: newContract.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
