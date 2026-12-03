import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getInventory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId, categoryId } = req.query;
    let sql = `
      SELECT ii.*, ic.name as category_name, s.name as supplier_name
      FROM inventory_items ii
      JOIN inventory_categories ic ON ii.category_id = ic.id
      LEFT JOIN suppliers s ON ii.supplier_id = s.id
      WHERE ii.farm_id = $1
    `;
    const params: any[] = [farmId];
    if (categoryId) {
      params.push(categoryId);
      sql += ` AND ii.category_id = $${params.length}`;
    }
    sql += ` ORDER BY ii.current_quantity <= ii.reorder_level DESC, ii.item_name ASC`;

    const itemsRes = await pool.query(sql, params);
    const catRes = await pool.query('SELECT * FROM inventory_categories ORDER BY name ASC');
    const supRes = await pool.query('SELECT * FROM suppliers ORDER BY name ASC');

    res.json({
      success: true,
      inventory: itemsRes.rows,
      categories: catRes.rows,
      suppliers: supRes.rows
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createInventoryItem = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      farm_id, category_id, item_name, sku, current_quantity,
      unit, reorder_level, unit_cost_usd, unit_cost_zig, supplier_id, storage_location
    } = req.body;

    if (!category_id || !item_name || !unit) {
      res.status(400).json({ success: false, message: 'Item name, category, and unit are required' });
      return;
    }

    const newItem = await pool.query(`
      INSERT INTO inventory_items (
        farm_id, category_id, item_name, sku, current_quantity,
        unit, reorder_level, unit_cost_usd, unit_cost_zig, supplier_id, storage_location
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `, [
      farm_id, category_id, item_name, sku || null, current_quantity || 0,
      unit, reorder_level || 10, unit_cost_usd || 0, unit_cost_zig || 0,
      supplier_id || null, storage_location || null
    ]);

    res.status(201).json({ success: true, item: newItem.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const recordInventoryTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  const client = await pool.connect();
  try {
    const {
      item_id, transaction_type, quantity, unit_price_usd,
      total_amount_usd, transaction_date, notes
    } = req.body;

    await client.query('BEGIN');

    const itemRes = await client.query('SELECT farm_id, item_name FROM inventory_items WHERE id = $1', [item_id]);
    if (itemRes.rowCount === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ success: false, message: 'Inventory item not found' });
      return;
    }
    const { farm_id, item_name } = itemRes.rows[0];

    const qty = parseFloat(quantity);
    if (Number.isNaN(qty)) {
      await client.query('ROLLBACK');
      res.status(400).json({ success: false, message: 'Valid numeric quantity is required' });
      return;
    }
    const delta =
      transaction_type === 'purchase'
        ? Math.abs(qty)
        : transaction_type === 'adjustment'
          ? qty
          : -Math.abs(qty);

    // 1. Update stock level
    await client.query(`
      UPDATE inventory_items
      SET current_quantity = GREATEST(0, current_quantity + $1), updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `, [delta, item_id]);

    // 2. Insert transaction
    const txRes = await client.query(`
      INSERT INTO inventory_transactions (
        item_id, transaction_type, quantity, unit_price_usd,
        total_amount_usd, transaction_date, performed_by, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [
      item_id, transaction_type, qty, unit_price_usd || 0,
      total_amount_usd || 0, transaction_date || new Date(),
      req.user?.id, notes
    ]);

    // 3. Interconnect with financial ledger if it was a purchase
    if (transaction_type === 'purchase' && total_amount_usd && parseFloat(total_amount_usd) > 0) {
      await client.query(`
        INSERT INTO expenses (
          farm_id, expense_date, category, description,
          amount_usd, amount_zig, currency_recorded, exchange_rate_applied
        ) VALUES ($1, $2, 'other', $3, $4, $5, 'USD', 28.50)
      `, [
        farm_id,
        transaction_date || new Date(),
        `Stock Purchase: ${qty} units of ${item_name}`,
        total_amount_usd,
        parseFloat(total_amount_usd) * 28.50
      ]);
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, transaction: txRes.rows[0] });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: error.message });
  } finally {
    client.release();
  }
};
