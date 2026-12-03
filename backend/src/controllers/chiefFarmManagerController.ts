import { Response } from 'express';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';
import { generateChiefManagerReport } from '../services/chiefFarmManagerService';

export const getChiefManagerBriefing = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId, generateNew } = req.query;

    if (!farmId) {
      res.status(400).json({ success: false, message: 'farmId required' });
      return;
    }

    if (generateNew === 'true') {
      const freshReport = await generateChiefManagerReport(farmId as string, 'daily_briefing');
      res.json({ success: true, report: freshReport });
      return;
    }

    // Check latest saved briefing
    const reportRes = await pool.query(`
      SELECT * FROM chief_farm_manager_reports
      WHERE farm_id = $1
      ORDER BY generated_at DESC
      LIMIT 1
    `, [farmId]);

    if (reportRes.rowCount === 0) {
      const freshReport = await generateChiefManagerReport(farmId as string, 'daily_briefing');
      res.json({ success: true, report: freshReport });
      return;
    }

    const row = reportRes.rows[0];
    res.json({
      success: true,
      report: {
        id: row.id,
        farmId: row.farm_id,
        reportType: row.report_type,
        generatedAt: row.generated_at,
        healthScore: row.health_score,
        criticalAlerts: row.critical_alerts,
        prioritizedActions: row.prioritized_actions,
        operationalInsights: row.operational_insights,
        financialHighlights: row.financial_highlights,
        weatherAdvisory: row.weather_advisory,
        marketIntelligence: row.market_intelligence
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
