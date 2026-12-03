import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';
import { queryAIAdvisor } from '../services/aiAdvisorService';

export const getConversations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const convRes = await pool.query(`
      SELECT ac.*, 
        (SELECT content FROM ai_messages am WHERE am.conversation_id = ac.id ORDER BY am.created_at DESC LIMIT 1) as last_message,
        (SELECT created_at FROM ai_messages am WHERE am.conversation_id = ac.id ORDER BY am.created_at DESC LIMIT 1) as last_activity
      FROM ai_conversations ac
      WHERE ac.user_id = $1
      ORDER BY ac.updated_at DESC
    `, [userId]);

    res.json({ success: true, conversations: convRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getConversationMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const ownerCheck = await pool.query(
      'SELECT id FROM ai_conversations WHERE id = $1 AND user_id = $2',
      [id, req.user?.id]
    );
    if (ownerCheck.rowCount === 0) {
      res.status(403).json({ success: false, message: 'Access denied to this conversation' });
      return;
    }

    const msgRes = await pool.query(`
      SELECT * FROM ai_messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
    `, [id]);

    res.json({ success: true, messages: msgRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const sendAIMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { conversation_id, farm_id, message, voice_audio_url } = req.body;

    if (!message || !farm_id) {
      res.status(400).json({ success: false, message: 'Message and farm_id are required' });
      return;
    }

    let convId = conversation_id;

    // Create new conversation if not specified
    if (!convId) {
      const title = message.length > 30 ? message.substring(0, 30) + '...' : message;
      const newConv = await pool.query(`
        INSERT INTO ai_conversations (user_id, farm_id, title)
        VALUES ($1, $2, $3)
        RETURNING id
      `, [userId, farm_id, title]);
      convId = newConv.rows[0].id;
    }

    // 1. Save user message
    await pool.query(`
      INSERT INTO ai_messages (conversation_id, sender_type, content, voice_audio_url)
      VALUES ($1, 'user', $2, $3)
    `, [convId, message, voice_audio_url || null]);

    // 2. Load recent history for conversational continuity
    const historyRes = await pool.query(`
      SELECT sender_type as role, content
      FROM ai_messages
      WHERE conversation_id = $1
      ORDER BY created_at DESC
      LIMIT 8
    `, [convId]);
    const history = historyRes.rows.reverse().map(r => ({
      role: r.role as 'user' | 'assistant',
      content: r.content
    }));

    // 3. Grounded query with actual database facts
    const { reply, retrievedFarmData } = await queryAIAdvisor(farm_id, message, history);

    // 4. Save assistant reply
    const assistantMsg = await pool.query(`
      INSERT INTO ai_messages (conversation_id, sender_type, content, retrieved_farm_data)
      VALUES ($1, 'assistant', $2, $3::jsonb)
      RETURNING *
    `, [convId, reply, JSON.stringify(retrievedFarmData)]);

    // Update conversation timestamp
    await pool.query('UPDATE ai_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = $1', [convId]);

    res.json({
      success: true,
      conversationId: convId,
      message: assistantMsg.rows[0],
      retrievedFarmData
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
