import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getSatelliteMonitoring = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId, parcelId } = req.query;

    let sql = `
      SELECT sir.*, p.name as parcel_name, p.parcel_code, p.area_hectares
      FROM satellite_imagery_records sir
      JOIN parcels p ON sir.parcel_id = p.id
      WHERE sir.farm_id = $1
    `;
    const params: any[] = [farmId];

    if (parcelId) {
      params.push(parcelId);
      sql += ` AND sir.parcel_id = $${params.length}`;
    }

    sql += ` ORDER BY sir.capture_date DESC, sir.mean_ndvi DESC`;

    const recordsRes = await pool.query(sql, params);

    // Summary statistics
    const statsRes = await pool.query(`
      SELECT 
        AVG(mean_ndvi) as average_farm_ndvi,
        MAX(mean_ndvi) as max_ndvi,
        MIN(mean_ndvi) as min_ndvi
      FROM satellite_imagery_records
      WHERE farm_id = $1
    `, [farmId]);

    const avgRaw = statsRes.rows[0]?.average_farm_ndvi;
    const maxRaw = statsRes.rows[0]?.max_ndvi;
    const minRaw = statsRes.rows[0]?.min_ndvi;

    res.json({
      success: true,
      records: recordsRes.rows,
      statistics: {
        averageFarmNdvi: avgRaw != null ? parseFloat(avgRaw).toFixed(3) : null,
        maxNdvi: maxRaw != null ? parseFloat(maxRaw).toFixed(3) : null,
        minNdvi: minRaw != null ? parseFloat(minRaw).toFixed(3) : null,
        satellitePlatform: 'European Space Agency Sentinel-2 MSI (MultiSpectral Instrument)',
        spatialResolution: '10m x 10m Ground Resolution',
        cloudCoverFilter: '< 10%',
        disclaimer: 'NDVI is an optical multispectral vegetation index indicator representing photosynthetic biomass density, and must be correlated with ground scouting for definitive diagnosis.'
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
