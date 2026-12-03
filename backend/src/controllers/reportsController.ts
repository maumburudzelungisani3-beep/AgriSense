import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getFarmAnalyticsReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;

    // 1. Production per crop
    const prodRes = await pool.query(`
      SELECT 
        c.name as crop_name,
        COALESCE(SUM(h.quantity_kg), 0) / 1000.0 as total_harvested_tonnes,
        COALESCE(SUM(h.post_harvest_loss_kg), 0) / 1000.0 as post_harvest_loss_tonnes
      FROM crops c
      LEFT JOIN crop_cycles cc ON c.id = cc.crop_id
      LEFT JOIN harvests h ON cc.id = h.crop_cycle_id
      JOIN parcels p ON cc.parcel_id = p.id
      WHERE p.farm_id = $1
      GROUP BY c.name
    `, [farmId]);

    // 2. Yield per parcel
    const parcelYieldRes = await pool.query(`
      SELECT 
        p.name as parcel_name,
        p.area_hectares,
        COALESCE(SUM(h.quantity_kg), 0) / 1000.0 as harvested_tonnes,
        CASE WHEN p.area_hectares > 0 
          THEN ROUND((COALESCE(SUM(h.quantity_kg), 0) / 1000.0) / p.area_hectares, 2)
          ELSE 0 END as yield_tonnes_per_ha
      FROM parcels p
      LEFT JOIN harvests h ON p.id = h.parcel_id
      WHERE p.farm_id = $1
      GROUP BY p.id, p.name, p.area_hectares
      ORDER BY yield_tonnes_per_ha DESC, harvested_tonnes DESC
    `, [farmId]);

    // 3. Livestock inventory and health metrics
    const liveRes = await pool.query(`
      SELECT 
        species,
        COUNT(*) as total_head,
        AVG(current_weight_kg) as avg_weight_kg
      FROM livestock_animals
      WHERE farm_id = $1 AND health_status != 'deceased' AND health_status != 'sold'
      GROUP BY species
    `, [farmId]);

    // 4. Financial totals
    const finRes = await pool.query(`
      SELECT 
        (SELECT COALESCE(SUM(total_amount_usd), 0) FROM sales_records WHERE farm_id = $1) as total_revenue,
        (SELECT COALESCE(SUM(amount_usd), 0) FROM expenses WHERE farm_id = $1) as total_expenses
    `, [farmId]);

    res.json({
      success: true,
      cropProduction: prodRes.rows,
      parcelYields: parcelYieldRes.rows,
      livestockCensus: liveRes.rows,
      financials: {
        totalRevenueUSD: parseFloat(finRes.rows[0].total_revenue),
        totalExpensesUSD: parseFloat(finRes.rows[0].total_expenses),
        netProfitUSD: parseFloat(finRes.rows[0].total_revenue) - parseFloat(finRes.rows[0].total_expenses)
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
