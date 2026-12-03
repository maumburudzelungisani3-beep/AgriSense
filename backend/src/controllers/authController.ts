import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';
import { getJwtSecret } from '../middleware/farmAccess';

const ALLOWED_SELF_REGISTER_ROLES = new Set(['farm_owner', 'farm_manager', 'field_worker']);

const generateToken = (user: { id: string; email: string; role: string; full_name: string }) => {
  const secret = getJwtSecret();
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, full_name: user.full_name },
    secret,
    { expiresIn: '7d' }
  );
};

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, full_name, phone, national_id, role = 'farm_owner' } = req.body;

    if (!email || !password || !full_name) {
      res.status(400).json({ success: false, message: 'Email, password and full name are required' });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      res.status(400).json({ success: false, message: 'Please provide a valid email address' });
      return;
    }

    if (String(password).length < 6) {
      res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
      return;
    }

    const safeRole = ALLOWED_SELF_REGISTER_ROLES.has(role) ? role : 'farm_owner';

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rowCount && existing.rowCount > 0) {
      res.status(400).json({ success: false, message: 'User already exists with this email' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await pool.query(`
      INSERT INTO users (email, password_hash, full_name, phone, national_id, role)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, full_name, role, created_at
    `, [normalizedEmail, passwordHash, String(full_name).trim(), phone || null, national_id || null, safeRole]);

    const user = newUser.rows[0];
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email and password required' });
      return;
    }

    const userRes = await pool.query(
      'SELECT id, email, password_hash, full_name, role, is_active FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (userRes.rowCount === 0) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    const user = userRes.rows[0];
    if (!user.is_active) {
      res.status(403).json({ success: false, message: 'This account has been deactivated. Contact administration.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    const token = generateToken(user);

    // Get user's farms
    const farmsRes = await pool.query(`
      SELECT f.id, f.name, f.province, f.total_area_hectares, f.farm_type
      FROM farms f
      LEFT JOIN farm_members fm ON f.id = fm.farm_id
      WHERE f.owner_id = $1 OR fm.user_id = $1
      GROUP BY f.id
    `, [user.id]);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role
      },
      farms: farmsRes.rows
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userRes = await pool.query(`
      SELECT id, email, full_name, phone, national_id, role, avatar_url, created_at
      FROM users WHERE id = $1
    `, [req.user?.id]);

    if (userRes.rowCount === 0) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const farmsRes = await pool.query(`
      SELECT f.id, f.name, f.province, f.district, f.total_area_hectares, f.farm_type, f.latitude, f.longitude
      FROM farms f
      LEFT JOIN farm_members fm ON f.id = fm.farm_id
      WHERE f.owner_id = $1 OR fm.user_id = $1
      GROUP BY f.id
    `, [req.user?.id]);

    res.json({
      success: true,
      user: userRes.rows[0],
      farms: farmsRes.rows
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
