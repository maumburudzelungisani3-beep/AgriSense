import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

export const getMarketPrices = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { commodityId, marketName } = req.query;
    let sql = `
      SELECT mp.*, mc.name as commodity_name, mc.category as commodity_category, mc.standard_unit
      FROM market_prices mp
      JOIN market_commodities mc ON mp.commodity_id = mc.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (commodityId) {
      params.push(commodityId);
      sql += ` AND mp.commodity_id = $${params.length}`;
    }
    if (marketName) {
      params.push(marketName);
      sql += ` AND mp.market_name = $${params.length}`;
    }
    sql += ` ORDER BY mp.recorded_date DESC, mc.name ASC`;

    const pricesRes = await pool.query(sql, params);
    const commRes = await pool.query('SELECT * FROM market_commodities ORDER BY name ASC');

    res.json({
      success: true,
      prices: pricesRes.rows,
      commodities: commRes.rows
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMarketRecommendations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { commodity } = req.query;
    const commSearch = commodity ? `%${commodity}%` : '%Tomato%';

    const compRes = await pool.query(`
      SELECT mp.*, mc.name as commodity_name
      FROM market_prices mp
      JOIN market_commodities mc ON mp.commodity_id = mc.id
      WHERE mc.name ILIKE $1
      ORDER BY mp.price_average_usd DESC
    `, [commSearch]);

    const bestOption = compRes.rows[0];

    res.json({
      success: true,
      queryCommodity: commodity || 'Table Tomatoes',
      bestMarket: bestOption?.market_name || null,
      bestPriceUSD: bestOption?.price_average_usd != null ? parseFloat(bestOption.price_average_usd) : null,
      marketComparisons: compRes.rows,
      aiAnalysis: bestOption
        ? `Comparative market analysis shows ${bestOption.market_name} offering the strongest price at $${bestOption.price_average_usd}/${bestOption.unit || 'unit'} (source: ${bestOption.source_verification || 'Regional Market Bulletin'}). Factor in transport and handling costs from your farm before dispatch.`
        : `No recorded market price quotes found yet for "${commodity || 'selected commodity'}". Add regional market quotes to unlock live price comparison.`
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
