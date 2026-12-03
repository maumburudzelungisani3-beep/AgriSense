import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';
import { generateTraceabilityToken, getPublicBatchTraceability } from '../services/traceabilityService';

export const getHarvests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    const harvestsRes = await pool.query(`
      SELECT 
        h.*,
        c.name as crop_name,
        cv.variety_name,
        p.name as parcel_name,
        w.name as warehouse_name,
        pb.id as batch_id,
        pb.batch_number,
        pb.remaining_quantity_kg,
        pb.qr_code_identifier,
        pb.traceability_token
      FROM harvests h
      JOIN crop_cycles cc ON h.crop_cycle_id = cc.id
      JOIN crops c ON cc.crop_id = c.id
      LEFT JOIN crop_varieties cv ON cc.variety_id = cv.id
      JOIN parcels p ON h.parcel_id = p.id
      LEFT JOIN warehouses w ON h.storage_warehouse_id = w.id
      LEFT JOIN produce_batches pb ON h.id = pb.harvest_id
      WHERE h.farm_id = $1
      ORDER BY h.harvest_date DESC
    `, [farmId]);

    res.json({ success: true, harvests: harvestsRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const recordHarvest = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  try {
    const {
      farm_id, crop_cycle_id, parcel_id, harvest_date,
      quantity_kg, measurement_unit, quality_grade, post_harvest_loss_kg,
      storage_warehouse_id, notes, cert_organic
    } = req.body;

    await client.query('BEGIN');

    // 1. Insert harvest record
    const harvestRes = await client.query(`
      INSERT INTO harvests (
        farm_id, crop_cycle_id, parcel_id, harvest_date,
        quantity_kg, measurement_unit, quality_grade, post_harvest_loss_kg,
        storage_warehouse_id, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      farm_id, crop_cycle_id, parcel_id, harvest_date || new Date(),
      quantity_kg, measurement_unit || 'kg', quality_grade || 'Grade A',
      post_harvest_loss_kg || 0, storage_warehouse_id || null, notes || null
    ]);
    const harvest = harvestRes.rows[0];

    // 2. Fetch crop details for batch naming
    const cropInfo = await client.query(`
      SELECT c.name as crop_name, cv.variety_name
      FROM crop_cycles cc
      JOIN crops c ON cc.crop_id = c.id
      LEFT JOIN crop_varieties cv ON cc.variety_id = cv.id
      WHERE cc.id = $1
    `, [crop_cycle_id]);

    const cropName = cropInfo.rows[0]?.crop_name || 'Produce';
    const varietyName = cropInfo.rows[0]?.variety_name || '';

    // 3. Generate Unique Batch Number and Traceability QR Code
    const year = new Date(harvest_date || new Date()).getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const batchNumber = `BATCH-${year}-${cropName.substring(0, 3).toUpperCase()}-${randomSuffix}`;
    const qrIdentifier = `QR-AGRI-${batchNumber}`;
    const token = generateTraceabilityToken(batchNumber, farm_id);

    const netQuantity = parseFloat(quantity_kg) - parseFloat(post_harvest_loss_kg || 0);

    const batchRes = await client.query(`
      INSERT INTO produce_batches (
        harvest_id, farm_id, batch_number, crop_name, variety_name,
        harvest_date, initial_quantity_kg, remaining_quantity_kg,
        qr_code_identifier, traceability_token, quality_grade, cert_organic
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      harvest.id, farm_id, batchNumber, cropName, varietyName,
      harvest_date || new Date(), netQuantity, netQuantity,
      qrIdentifier, token, quality_grade || 'Grade A', cert_organic || false
    ]);

    // 4. Interconnect: If stored in a warehouse, create check-in transaction
    if (storage_warehouse_id) {
      await client.query(`
        INSERT INTO storage_transactions (
          warehouse_id, batch_id, item_name, transaction_type,
          quantity, unit, date_recorded, notes
        ) VALUES ($1, $2, $3, 'check_in', $4, $5, $6, $7)
      `, [
        storage_warehouse_id, batchRes.rows[0].id, `${cropName} (${varietyName})`,
        netQuantity, measurement_unit || 'kg', harvest_date || new Date(),
        `Harvest intake from parcel into warehouse`
      ]);
    }

    await client.query('COMMIT');
    res.status(201).json({
      success: true,
      harvest,
      batch: batchRes.rows[0]
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: error.message });
  } finally {
    client.release();
  }
};

export const getPublicTraceability = async (req: any, res: Response): Promise<void> => {
  try {
    const { token } = req.params;
    const data = await getPublicBatchTraceability(token);
    if (!data) {
      res.status(404).json({ success: false, message: 'Invalid or expired traceability identifier' });
      return;
    }
    res.json({ success: true, traceability: data });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
