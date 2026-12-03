import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getFinancialOverview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId, seasonId } = req.query;

    // 1. Total revenue
    const revRes = await pool.query(`
      SELECT 
        COALESCE(SUM(total_amount_usd), 0) as total_revenue_usd,
        COALESCE(SUM(total_amount_usd * exchange_rate_used), 0) as total_revenue_zig
      FROM sales_records
      WHERE farm_id = $1
    `, [farmId]);

    // 2. Total expenses
    const expRes = await pool.query(`
      SELECT 
        COALESCE(SUM(amount_usd), 0) as total_expenses_usd,
        COALESCE(SUM(amount_zig), 0) as total_expenses_zig
      FROM expenses
      WHERE farm_id = $1
    `, [farmId]);

    // 3. Category breakdown
    const catRes = await pool.query(`
      SELECT category, SUM(amount_usd) as total_usd, SUM(amount_zig) as total_zig
      FROM expenses
      WHERE farm_id = $1
      GROUP BY category
      ORDER BY total_usd DESC
    `, [farmId]);

    // 4. Monthly cash flow
    const flowRes = await pool.query(`
      SELECT 
        TO_CHAR(expense_date, 'YYYY-MM') as month,
        SUM(amount_usd) as expenses_usd
      FROM expenses
      WHERE farm_id = $1
      GROUP BY TO_CHAR(expense_date, 'YYYY-MM')
      ORDER BY month ASC
    `, [farmId]);

    // 5. Active budget vs actuals
    const budgetRes = await pool.query(`
      SELECT * FROM farm_budgets
      WHERE farm_id = $1 AND status = 'active'
      ORDER BY created_at DESC
      LIMIT 1
    `, [farmId]);

    const totalRevUSD = parseFloat(revRes.rows[0].total_revenue_usd);
    const totalExpUSD = parseFloat(expRes.rows[0].total_expenses_usd);
    const netProfitUSD = totalRevUSD - totalExpUSD;

    res.json({
      success: true,
      summary: {
        totalRevenueUSD: totalRevUSD,
        totalRevenueZiG: parseFloat(revRes.rows[0].total_revenue_zig),
        totalExpensesUSD: totalExpUSD,
        totalExpensesZiG: parseFloat(expRes.rows[0].total_expenses_zig),
        netProfitUSD,
        netProfitZiG: netProfitUSD * 28.50,
        currentExchangeRateUSDToZiG: 28.50
      },
      categoryExpenses: catRes.rows,
      cashFlowTrend: flowRes.rows,
      activeBudget: budgetRes.rows[0] || null
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getExpenses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId, category } = req.query;
    let sql = `
      SELECT e.*, p.name as parcel_name, gs.name as season_name
      FROM expenses e
      LEFT JOIN parcels p ON e.parcel_id = p.id
      LEFT JOIN growing_seasons gs ON e.season_id = gs.id
      WHERE e.farm_id = $1
    `;
    const params: any[] = [farmId];
    if (category) {
      params.push(category);
      sql += ` AND e.category = $${params.length}`;
    }
    sql += ` ORDER BY e.expense_date DESC`;

    const expRes = await pool.query(sql, params);
    res.json({ success: true, expenses: expRes.rows });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const recordExpense = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      farm_id, parcel_id, season_id, expense_date, category,
      description, amount_usd, currency_recorded, exchange_rate_applied,
      payment_method, receipt_url
    } = req.body;

    const rate = parseFloat(exchange_rate_applied || 28.50);
    const usd = parseFloat(amount_usd);
    const zig = usd * rate;

    const newExp = await pool.query(`
      INSERT INTO expenses (
        farm_id, parcel_id, season_id, expense_date, category,
        description, amount_usd, amount_zig, currency_recorded,
        exchange_rate_applied, payment_method, receipt_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      farm_id, parcel_id || null, season_id || null, expense_date || new Date(),
      category, description, usd, zig, currency_recorded || 'USD',
      rate, payment_method || 'bank_transfer', receipt_url || null
    ]);

    res.status(201).json({ success: true, expense: newExp.rows[0] });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
