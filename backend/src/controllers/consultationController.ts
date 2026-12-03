import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getConsultations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    let sql = `
      SELECT cr.*, u.full_name as farmer_name, s.full_name as specialist_name, p.name as parcel_name
      FROM consultation_requests cr
      JOIN users u ON cr.farmer_user_id = u.id
      LEFT JOIN users s ON cr.specialist_user_id = s.id
      LEFT JOIN parcels p ON cr.parcel_id = p.id
    `;
    const params: any[] = [];

    if (role !== 'extension_officer' && role !== 'compliance_auditor') {
      params.push(userId);
      sql += ` WHERE cr.farmer_user_id = $1`;
    }

    sql += ` ORDER BY cr.created_at DESC`;

    const consultations = await pool.query(sql, params);
    res.json({ success: true, consultations: consultations.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createConsultation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const farmerUserId = req.user?.id;
    const { subject, category, urgency, question_details, parcel_id, attached_photos } = req.body;

    const newReq = await pool.query(`
      INSERT INTO consultation_requests (
        farmer_user_id, subject, category, urgency,
        question_details, parcel_id, attached_photos
      ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
      RETURNING *
    `, [
      farmerUserId, subject, category || 'Agronomy', urgency || 'medium',
      question_details, parcel_id || null, JSON.stringify(attached_photos || [])
    ]);

    res.status(201).json({ success: true, consultation: newReq.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getConsultationMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const accessCheck = await pool.query(
      'SELECT farmer_user_id, specialist_user_id FROM consultation_requests WHERE id = $1',
      [id]
    );
    if (accessCheck.rowCount === 0) {
      res.status(404).json({ success: false, message: 'Consultation request not found' });
      return;
    }
    const ticket = accessCheck.rows[0];
    const isSpecialist = req.user?.role === 'extension_officer' || req.user?.role === 'compliance_auditor';
    if (!isSpecialist && ticket.farmer_user_id !== req.user?.id && ticket.specialist_user_id !== req.user?.id) {
      res.status(403).json({ success: false, message: 'Access denied to this consultation' });
      return;
    }

    const messages = await pool.query(`
      SELECT cm.*, u.full_name as sender_name, u.role as sender_role
      FROM consultation_messages cm
      JOIN users u ON cm.sender_user_id = u.id
      WHERE cm.request_id = $1
      ORDER BY cm.sent_at ASC
    `, [id]);

    res.json({ success: true, messages: messages.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const sendConsultationMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const senderUserId = req.user?.id;
    const { id } = req.params;
    const { message_text, attachment_url } = req.body;

    const accessCheck = await pool.query(
      'SELECT farmer_user_id, specialist_user_id FROM consultation_requests WHERE id = $1',
      [id]
    );
    if (accessCheck.rowCount === 0) {
      res.status(404).json({ success: false, message: 'Consultation request not found' });
      return;
    }
    const ticket = accessCheck.rows[0];
    const isSpecialist = req.user?.role === 'extension_officer';
    if (!isSpecialist && ticket.farmer_user_id !== senderUserId && ticket.specialist_user_id !== senderUserId) {
      res.status(403).json({ success: false, message: 'Access denied to reply on this consultation' });
      return;
    }

    const newMsg = await pool.query(`
      INSERT INTO consultation_messages (request_id, sender_user_id, message_text, attachment_url)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [id, senderUserId, message_text, attachment_url || null]);

    // Update request status if replied by specialist
    if (req.user?.role === 'extension_officer') {
      await pool.query(`
        UPDATE consultation_requests
        SET status = 'answered', specialist_user_id = $1
        WHERE id = $2
      `, [senderUserId, id]);
    }

    res.status(201).json({ success: true, message: newMsg.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
