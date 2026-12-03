import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getFarms = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const farmsRes = await pool.query(`
      SELECT 
        f.*,
        u.full_name as owner_name,
        COUNT(DISTINCT p.id) as parcels_count,
        COALESCE(SUM(p.area_hectares), 0) as cultivated_area
      FROM farms f
      JOIN users u ON f.owner_id = u.id
      LEFT JOIN parcels p ON f.id = p.farm_id
      LEFT JOIN farm_members fm ON f.id = fm.farm_id
      WHERE f.owner_id = $1 OR fm.user_id = $1
      GROUP BY f.id, u.full_name
      ORDER BY f.created_at DESC
    `, [userId]);

    res.json({ success: true, farms: farmsRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFarmById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const farmRes = await pool.query('SELECT * FROM farms WHERE id = $1', [id]);
    if (farmRes.rowCount === 0) {
      res.status(404).json({ success: false, message: 'Farm not found' });
      return;
    }

    const parcelsRes = await pool.query(`
      SELECT p.*, 
        (SELECT name FROM crops c JOIN crop_cycles cc ON c.id = cc.crop_id WHERE cc.parcel_id = p.id AND cc.status = 'growing' LIMIT 1) as active_crop
      FROM parcels p 
      WHERE p.farm_id = $1
    `, [id]);

    const seasonsRes = await pool.query('SELECT * FROM growing_seasons WHERE farm_id = $1 ORDER BY start_date DESC', [id]);
    const membersRes = await pool.query(`
      SELECT u.id, u.full_name, u.email, fm.role, fm.joined_at
      FROM farm_members fm
      JOIN users u ON fm.user_id = u.id
      WHERE fm.farm_id = $1
    `, [id]);

    res.json({
      success: true,
      farm: farmRes.rows[0],
      parcels: parcelsRes.rows,
      seasons: seasonsRes.rows,
      members: membersRes.rows
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createFarm = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const {
      name, registration_number, province, district, ward, address,
      latitude, longitude, total_area_hectares, farm_type, description
    } = req.body;

    if (!name || !province || !district || latitude === undefined || longitude === undefined || !total_area_hectares) {
      res.status(400).json({ success: false, message: 'Name, province, district, coordinates and total hectares are required' });
      return;
    }

    const newFarm = await pool.query(`
      INSERT INTO farms (
        owner_id, name, registration_number, province, district,
        ward, address, latitude, longitude, total_area_hectares,
        farm_type, description
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      userId, name, registration_number || null, province, district,
      ward || null, address || null, latitude, longitude, total_area_hectares,
      farm_type || 'mixed', description || null
    ]);

    // Create default growing season
    await pool.query(`
      INSERT INTO growing_seasons (farm_id, name, season_year, start_date, end_date, is_active)
      VALUES ($1, '2025/2026 Main Growing Season', '2025/2026', '2025-10-01', '2026-05-31', TRUE)
    `, [newFarm.rows[0].id]);

    res.status(201).json({ success: true, farm: newFarm.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
