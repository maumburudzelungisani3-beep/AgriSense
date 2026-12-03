import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';
import { userHasFarmAccess } from '../middleware/farmAccess';

export const getTasks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId, status, priority, workerId } = req.query;
    let sql = `
      SELECT ft.*, p.name as parcel_name, w.full_name as assigned_worker_name, w.role_title as worker_role
      FROM farm_tasks ft
      LEFT JOIN parcels p ON ft.parcel_id = p.id
      LEFT JOIN workers w ON ft.assigned_to_worker_id = w.id
      WHERE ft.farm_id = $1
    `;
    const params: any[] = [farmId];

    if (status) {
      params.push(status);
      sql += ` AND ft.status = $${params.length}`;
    }
    if (priority) {
      params.push(priority);
      sql += ` AND ft.priority = $${params.length}`;
    }
    if (workerId) {
      params.push(workerId);
      sql += ` AND ft.assigned_to_worker_id = $${params.length}`;
    }

    sql += ` ORDER BY ft.due_date ASC, ft.created_at DESC`;

    const tasksRes = await pool.query(sql, params);
    res.json({ success: true, tasks: tasksRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createTask = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      farm_id, parcel_id, title, description, category,
      assigned_to_worker_id, priority, due_date
    } = req.body;

    const newTask = await pool.query(`
      INSERT INTO farm_tasks (
        farm_id, parcel_id, title, description, category,
        assigned_to_worker_id, priority, due_date, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
      RETURNING *
    `, [
      farm_id, parcel_id || null, title, description || null,
      category || 'general', assigned_to_worker_id || null,
      priority || 'medium', due_date
    ]);

    res.status(201).json({ success: true, task: newTask.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateTaskStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, completed_notes } = req.body;

    const taskLookup = await pool.query('SELECT farm_id FROM farm_tasks WHERE id = $1', [id]);
    if (taskLookup.rowCount === 0) {
      res.status(404).json({ success: false, message: 'Task not found' });
      return;
    }
    if (!req.user?.id || !(await userHasFarmAccess(taskLookup.rows[0].farm_id, req.user.id))) {
      res.status(403).json({ success: false, message: 'Access denied for this task' });
      return;
    }

    const completionDate = status === 'completed' ? new Date() : null;

    const updated = await pool.query(`
      UPDATE farm_tasks
      SET 
        status = $1,
        completed_notes = COALESCE($2, completed_notes),
        completion_date = COALESCE($3, completion_date)
      WHERE id = $4
      RETURNING *
    `, [status, completed_notes || null, completionDate, id]);

    if (updated.rowCount === 0) {
      res.status(404).json({ success: false, message: 'Task not found' });
      return;
    }

    res.json({ success: true, task: updated.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
