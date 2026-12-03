import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';
import { analyzeCropDiseaseImage } from '../services/cropDiseaseVisionService';

export const getDiseaseScans = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    const scansRes = await pool.query(`
      SELECT ds.*, p.name as parcel_name
      FROM disease_scans ds
      LEFT JOIN parcels p ON ds.parcel_id = p.id
      WHERE ds.farm_id = $1
      ORDER BY ds.created_at DESC
    `, [farmId]);

    res.json({ success: true, scans: scansRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const scanCropDisease = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farm_id, parcel_id, crop_name } = req.body;
    let imageUrl = req.body.image_url;

    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    if (!imageUrl) {
      res.status(400).json({ success: false, message: 'Please upload a leaf or crop photo to run disease analysis.' });
      return;
    }

    const result = await analyzeCropDiseaseImage(
      farm_id,
      parcel_id || null,
      crop_name || 'Maize',
      imageUrl
    );

    res.status(201).json({
      success: true,
      result: {
        ...result,
        imageUrl,
        disclaimer: 'AI disease identification is an agronomic decision support tool. Please confirm with your local Agritex extension officer or laboratory testing before large-scale chemical application.'
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
