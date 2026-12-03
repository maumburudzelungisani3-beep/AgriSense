import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getCommunityPosts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { category } = req.query;
    let sql = `
      SELECT cp.*, u.full_name as author_name, u.role as author_role
      FROM community_posts cp
      JOIN users u ON cp.author_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (category) {
      params.push(category);
      sql += ` AND cp.category = $${params.length}`;
    }
    sql += ` ORDER BY cp.created_at DESC`;

    const posts = await pool.query(sql, params);
    res.json({ success: true, posts: posts.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createCommunityPost = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authorId = req.user?.id;
    const { title, category, content, tags, image_urls } = req.body;

    const newPost = await pool.query(`
      INSERT INTO community_posts (author_id, title, category, content, tags, image_urls)
      VALUES ($1, $2, $3, $4, $5, $6::jsonb)
      RETURNING *
    `, [authorId, title, category || 'General', content, tags || null, JSON.stringify(image_urls || [])]);

    res.status(201).json({ success: true, post: newPost.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPostComments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const comments = await pool.query(`
      SELECT pc.*, u.full_name as user_name
      FROM post_comments pc
      JOIN users u ON pc.user_id = u.id
      WHERE pc.post_id = $1
      ORDER BY pc.created_at ASC
    `, [id]);

    res.json({ success: true, comments: comments.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addPostComment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { comment_text } = req.body;

    const newComment = await pool.query(`
      INSERT INTO post_comments (post_id, user_id, comment_text)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [id, userId, comment_text]);

    await pool.query('UPDATE community_posts SET comments_count = comments_count + 1 WHERE id = $1', [id]);

    res.status(201).json({ success: true, comment: newComment.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
