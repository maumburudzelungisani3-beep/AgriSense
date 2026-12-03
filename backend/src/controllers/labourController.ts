import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getWorkers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;
    const workersRes = await pool.query(`
      SELECT w.*,
        (SELECT COUNT(*) FROM attendance_records ar WHERE ar.worker_id = w.id AND ar.date >= CURRENT_DATE - INTERVAL '30 days') as days_worked_last_30,
        (SELECT COUNT(*) FROM farm_tasks ft WHERE ft.assigned_to_worker_id = w.id AND ft.status != 'completed') as active_tasks_count
      FROM workers w
      WHERE w.farm_id = $1
      ORDER BY w.role_title ASC, w.full_name ASC
    `, [farmId]);

    res.json({ success: true, workers: workersRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createWorker = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      farm_id, full_name, national_id, phone, role_title,
      employment_type, daily_rate_usd, monthly_salary_usd,
      date_hired, emergency_contact
    } = req.body;

    const newWorker = await pool.query(`
      INSERT INTO workers (
        farm_id, full_name, national_id, phone, role_title,
        employment_type, daily_rate_usd, monthly_salary_usd,
        date_hired, emergency_contact
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      farm_id, full_name, national_id || null, phone || null, role_title,
      employment_type || 'permanent', daily_rate_usd || 0,
      monthly_salary_usd || 0, date_hired || new Date(), emergency_contact || null
    ]);

    res.status(201).json({ success: true, worker: newWorker.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const recordAttendance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { worker_id, date, check_in_time, check_out_time, hours_worked, overtime_hours, status, notes } = req.body;

    const attRes = await pool.query(`
      INSERT INTO attendance_records (
        worker_id, date, check_in_time, check_out_time,
        hours_worked, overtime_hours, status, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (worker_id, date) DO UPDATE SET
        hours_worked = EXCLUDED.hours_worked,
        overtime_hours = EXCLUDED.overtime_hours,
        status = EXCLUDED.status,
        notes = EXCLUDED.notes
      RETURNING *
    `, [
      worker_id, date || new Date(), check_in_time || '07:00:00',
      check_out_time || '16:00:00', hours_worked || 8.0,
      overtime_hours || 0, status || 'present', notes || null
    ]);

    res.status(201).json({ success: true, attendance: attRes.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
