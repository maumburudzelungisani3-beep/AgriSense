import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getLearningResources = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { category, search } = req.query;
    let sql = `SELECT * FROM learning_resources WHERE 1=1`;
    const params: any[] = [];

    if (category) {
      params.push(category);
      sql += ` AND category = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (title ILIKE $${params.length} OR content_markdown ILIKE $${params.length} OR tags ILIKE $${params.length})`;
    }

    sql += ` ORDER BY created_at DESC`;

    const resources = await pool.query(sql, params);
    res.json({ success: true, resources: resources.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
