import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';
import { userHasFarmAccess } from '../middleware/farmAccess';

export const getParcels = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    if (!farmId) {
      res.status(400).json({ success: false, message: 'farmId query parameter required' });
      return;
    }

    const parcelsRes = await pool.query(`
      SELECT 
        p.*,
        cc.id as active_cycle_id,
        c.name as crop_name,
        cv.variety_name,
        cc.current_stage,
        cc.planting_date,
        cc.expected_harvest_date,
        (SELECT ph_level FROM soil_tests WHERE parcel_id = p.id ORDER BY test_date DESC LIMIT 1) as latest_ph,
        (SELECT mean_ndvi FROM satellite_imagery_records WHERE parcel_id = p.id ORDER BY capture_date DESC LIMIT 1) as latest_ndvi
      FROM parcels p
      LEFT JOIN crop_cycles cc ON p.id = cc.parcel_id AND cc.status = 'growing'
      LEFT JOIN crops c ON cc.crop_id = c.id
      LEFT JOIN crop_varieties cv ON cc.variety_id = cv.id
      WHERE p.farm_id = $1
      ORDER BY p.parcel_code ASC
    `, [farmId]);

    res.json({ success: true, parcels: parcelsRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createParcel = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      farm_id, parcel_code, name, area_hectares, soil_type,
      slope, boundary_geojson, centroid_lat, centroid_lng, irrigation_type
    } = req.body;

    if (!farm_id || !parcel_code || !name || !area_hectares) {
      res.status(400).json({ success: false, message: 'farm_id, parcel_code, name and area_hectares are required' });
      return;
    }

    const newParcel = await pool.query(`
      INSERT INTO parcels (
        farm_id, parcel_code, name, area_hectares, soil_type,
        slope, boundary_geojson, centroid_lat, centroid_lng, irrigation_type
      ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10)
      RETURNING *
    `, [
      farm_id, parcel_code, name, area_hectares, soil_type || 'Sandy Clay Loam',
      slope || 'Gentle', boundary_geojson ? JSON.stringify(boundary_geojson) : null,
      centroid_lat || null, centroid_lng || null, irrigation_type || 'rainfed'
    ]);

    res.status(201).json({ success: true, parcel: newParcel.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateParcelBoundary = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { boundary_geojson, centroid_lat, centroid_lng, area_hectares } = req.body;

    const parcelLookup = await pool.query('SELECT farm_id FROM parcels WHERE id = $1', [id]);
    if (parcelLookup.rowCount === 0) {
      res.status(404).json({ success: false, message: 'Parcel not found' });
      return;
    }
    if (!req.user?.id || !(await userHasFarmAccess(parcelLookup.rows[0].farm_id, req.user.id))) {
      res.status(403).json({ success: false, message: 'Access denied for this parcel' });
      return;
    }

    const updated = await pool.query(`
      UPDATE parcels
      SET 
        boundary_geojson = COALESCE($1::jsonb, boundary_geojson),
        centroid_lat = COALESCE($2, centroid_lat),
        centroid_lng = COALESCE($3, centroid_lng),
        area_hectares = COALESCE($4, area_hectares),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING *
    `, [
      boundary_geojson ? JSON.stringify(boundary_geojson) : null,
      centroid_lat || null,
      centroid_lng || null,
      area_hectares || null,
      id
    ]);

    if (updated.rowCount === 0) {
      res.status(404).json({ success: false, message: 'Parcel not found' });
      return;
    }

    res.json({ success: true, parcel: updated.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSoilTests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { parcelId } = req.params;
    const testsRes = await pool.query(`
      SELECT st.*, p.name as parcel_name
      FROM soil_tests st
      JOIN parcels p ON st.parcel_id = p.id
      WHERE st.parcel_id = $1
      ORDER BY st.test_date DESC
    `, [parcelId]);

    res.json({ success: true, soilTests: testsRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createSoilTest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      parcel_id, test_date, laboratory_name, ph_level,
      nitrogen_ppm, phosphorus_ppm, potassium_ppm, organic_matter_pct,
      zinc_ppm, electrical_conductivity, recommendation_notes
    } = req.body;

    const newTest = await pool.query(`
      INSERT INTO soil_tests (
        parcel_id, test_date, laboratory_name, ph_level,
        nitrogen_ppm, phosphorus_ppm, potassium_ppm, organic_matter_pct,
        zinc_ppm, electrical_conductivity, recommendation_notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `, [
      parcel_id, test_date, laboratory_name, ph_level,
      nitrogen_ppm, phosphorus_ppm, potassium_ppm, organic_matter_pct,
      zinc_ppm, electrical_conductivity, recommendation_notes
    ]);

    res.status(201).json({ success: true, soilTest: newTest.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
