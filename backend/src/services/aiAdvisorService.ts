import axios from 'axios';
import pool from '../config/db';

export interface FarmContextFacts {
  farmName: string;
  totalHectares: number;
  province: string;
  activeCrops: string[];
  totalExpensesUSD: number;
  totalRevenueUSD: number;
  netProfitUSD: number;
  fertilizerUsedTonnes: number;
  labourSpentUSD: number;
  highestYieldParcel: string;
  highestProfitCrop: string;
  inventoryAlerts: string[];
  recentWeather: string;
}

export const getFarmFacts = async (farmId: string): Promise<FarmContextFacts> => {
  // 1. Basic Farm details
  const farmRes = await pool.query(
    'SELECT name, total_area_hectares, province, district FROM farms WHERE id = $1',
    [farmId]
  );
  const farm = farmRes.rows[0] || { name: 'Main Farm', total_area_hectares: 0, province: 'Zimbabwe' };

  // 2. Active crops
  const cropsRes = await pool.query(`
    SELECT DISTINCT c.name, p.name as parcel_name, cc.current_stage
    FROM crop_cycles cc
    JOIN crops c ON cc.crop_id = c.id
    JOIN parcels p ON cc.parcel_id = p.id
    WHERE p.farm_id = $1 AND cc.status = 'growing'
  `, [farmId]);
  const activeCrops = cropsRes.rows.map(r => `${r.name} (${r.current_stage} on ${r.parcel_name})`);

  // 3. Financial breakdown
  const expRes = await pool.query(`
    SELECT 
      COALESCE(SUM(amount_usd), 0) as total_expenses,
      COALESCE(SUM(CASE WHEN category = 'labour' THEN amount_usd ELSE 0 END), 0) as labour_spent,
      COALESCE(SUM(CASE WHEN category = 'fertilizer' THEN amount_usd ELSE 0 END), 0) as fertilizer_spent
    FROM expenses 
    WHERE farm_id = $1
  `, [farmId]);
  const totalExpensesUSD = parseFloat(expRes.rows[0].total_expenses);
  const labourSpentUSD = parseFloat(expRes.rows[0].labour_spent);

  const revRes = await pool.query(`
    SELECT COALESCE(SUM(total_amount_usd), 0) as total_revenue
    FROM sales_records
    WHERE farm_id = $1
  `, [farmId]);
  const totalRevenueUSD = parseFloat(revRes.rows[0].total_revenue);
  const netProfitUSD = totalRevenueUSD - totalExpensesUSD;

  // 4. Fertilizer used from crop activities
  const fertRes = await pool.query(`
    SELECT COALESCE(SUM(ca.quantity_applied), 0) as fert_tonnes
    FROM crop_activities ca
    JOIN crop_cycles cc ON ca.crop_cycle_id = cc.id
    JOIN parcels p ON cc.parcel_id = p.id
    WHERE p.farm_id = $1 AND ca.activity_type = 'fertilization'
  `, [farmId]);
  const fertilizerUsedTonnes = parseFloat(fertRes.rows[0].fert_tonnes);

  // 5. Highest yield parcel
  const yieldRes = await pool.query(`
    SELECT p.name, COALESCE(SUM(h.quantity_kg), 0) as total_kg
    FROM parcels p
    LEFT JOIN harvests h ON p.id = h.parcel_id
    WHERE p.farm_id = $1
    GROUP BY p.id, p.name
    ORDER BY total_kg DESC
    LIMIT 1
  `, [farmId]);
  const highestYieldParcel = yieldRes.rows.length > 0 && yieldRes.rows[0].total_kg > 0
    ? `${yieldRes.rows[0].name} (${(parseFloat(yieldRes.rows[0].total_kg) / 1000).toFixed(1)} tonnes)`
    : 'None recorded';

  // 6. Highest profit crop
  const profitCropRes = await pool.query(`
    SELECT product_name, SUM(total_amount_usd) as revenue
    FROM sales_records
    WHERE farm_id = $1
    GROUP BY product_name
    ORDER BY revenue DESC
    LIMIT 1
  `, [farmId]);
  const highestProfitCrop = profitCropRes.rows.length > 0
    ? profitCropRes.rows[0].product_name
    : 'None recorded';

  // 7. Inventory alerts
  const invRes = await pool.query(`
    SELECT item_name, current_quantity, unit, reorder_level
    FROM inventory_items
    WHERE farm_id = $1 AND current_quantity <= reorder_level
  `, [farmId]);
  const inventoryAlerts = invRes.rows.map(r => `${r.item_name}: ${r.current_quantity} ${r.unit} (reorder threshold: ${r.reorder_level})`);

  // 8. Recent weather
  const weatherRes = await pool.query(`
    SELECT temp_max_c, temp_min_c, rainfall_mm, conditions_summary
    FROM weather_logs
    WHERE farm_id = $1
    ORDER BY record_date DESC
    LIMIT 1
  `, [farmId]);
  const recentWeather = weatherRes.rows.length > 0
    ? `${weatherRes.rows[0].conditions_summary}, Max ${weatherRes.rows[0].temp_max_c}°C, Rainfall ${weatherRes.rows[0].rainfall_mm}mm`
    : 'No weather station data recorded';

  return {
    farmName: farm.name,
    totalHectares: parseFloat(farm.total_area_hectares),
    province: farm.province,
    activeCrops,
    totalExpensesUSD,
    totalRevenueUSD,
    netProfitUSD,
    fertilizerUsedTonnes,
    labourSpentUSD,
    highestYieldParcel,
    highestProfitCrop,
    inventoryAlerts,
    recentWeather
  };
};

export const queryAIAdvisor = async (
  farmId: string,
  userMessage: string,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<{ reply: string; retrievedFarmData: FarmContextFacts }> => {
  const farmFacts = await getFarmFacts(farmId);

  const systemPrompt = `
You are AgriSense AI Senior Farm Advisor and Agricultural Strategist, an expert agronomist, agricultural economist, and digital farm manager.
You have access to REAL verified database records for the farm "${farmFacts.farmName}" located in ${farmFacts.province}, Zimbabwe.

CRITICAL INSTRUCTIONS:
1. Ground your answers strictly in the factual farm records provided below. Never invent numbers, expenses, or harvests.
2. If the user asks about fertilizer usage, profit, highest yield parcel, or labour expenses, use the exact database values.
3. Provide practical, authoritative agricultural recommendations tailored to Zimbabwe's agro-ecological zones and soils.
4. If asked general science, business, or everyday questions, answer accurately and politely as an advanced AI assistant.

AUTHENTIC DATABASE RECORDS FOR ${farmFacts.farmName.toUpperCase()}:
- Farm Size: ${farmFacts.totalHectares} hectares
- Active Planted Crops: ${farmFacts.activeCrops.length > 0 ? farmFacts.activeCrops.join(', ') : 'None currently planted'}
- Total Farm Revenue to Date: $${farmFacts.totalRevenueUSD.toLocaleString()} USD
- Total Operating Expenses to Date: $${farmFacts.totalExpensesUSD.toLocaleString()} USD
- Net Farm Profit: $${farmFacts.netProfitUSD.toLocaleString()} USD
- Total Fertilizer Applied: ${farmFacts.fertilizerUsedTonnes} tonnes
- Total Spent on Labour: $${farmFacts.labourSpentUSD.toLocaleString()} USD
- Highest Yield Parcel: ${farmFacts.highestYieldParcel}
- Highest Revenue Product: ${farmFacts.highestProfitCrop}
- Critical Low Inventory Warnings: ${farmFacts.inventoryAlerts.length > 0 ? farmFacts.inventoryAlerts.join('; ') : 'All stocks adequate'}
- Local Weather Conditions: ${farmFacts.recentWeather}
`;

  const deepseekApiKey = process.env.DEEPSEEK_API_KEY;

  if (deepseekApiKey) {
    try {
      const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.slice(-6),
        { role: 'user', content: userMessage }
      ];

      const response = await axios.post(
        'https://api.deepseek.com/chat/completions',
        {
          model: 'deepseek-chat',
          messages,
          temperature: 0.3,
          max_tokens: 1024
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${deepseekApiKey}`
          },
          timeout: 20000
        }
      );

      const reply = response.data.choices[0].message.content;
      return { reply, retrievedFarmData: farmFacts };
    } catch (err: any) {
      console.warn('DeepSeek API query failed or timed out, falling back to AgriSense Local Expert Engine:', err.message);
    }
  }

  // Graceful Local Agronomic Decision Support Engine
  const q = userMessage.toLowerCase();
  let localReply = '';

  if (q.includes('fertiliser') || q.includes('fertilizer')) {
    localReply = `Based on your verified farm records for ${farmFacts.farmName}, you have applied a total of **${farmFacts.fertilizerUsedTonnes} tonnes** of fertilizer recorded this season. Total operational expenses recorded: **$${farmFacts.totalExpensesUSD.toLocaleString()} USD**.`;
  } else if (q.includes('profit') || q.includes('revenue') || q.includes('money') || q.includes('income')) {
    localReply = `According to your central farm financial ledger:
- **Total Revenue:** $${farmFacts.totalRevenueUSD.toLocaleString()} USD
- **Total Operational Expenses:** $${farmFacts.totalExpensesUSD.toLocaleString()} USD
- **Net Operating Profit:** $${farmFacts.netProfitUSD.toLocaleString()} USD
Highest grossing commodity recorded: **${farmFacts.highestProfitCrop}**.`;
  } else if (q.includes('labour') || q.includes('labor') || q.includes('worker') || q.includes('payroll')) {
    localReply = `Your financial records show **$${farmFacts.labourSpentUSD.toLocaleString()} USD** recorded in labour expenses for the current cycle.`;
  } else if (q.includes('highest yield') || q.includes('production') || q.includes('parcel')) {
    localReply = `Your top performing field record: **${farmFacts.highestYieldParcel}**.`;
  } else if (q.includes('what should i plant') || q.includes('next season') || q.includes('crop rotation')) {
    localReply = `Based on your farm agro-ecological province (${farmFacts.province}):
1. **Legume Rotation:** We recommend rotating grain fields with certified soybeans or groundnuts to break pest cycles and fix biological nitrogen.
2. **Winter Crop Opportunity:** Evaluate winter wheat or barley under irrigation where available.
3. **Horticultural Diversification:** Consider table tomatoes, onions, or cabbage for regional wholesale markets.`;
  } else {
    localReply = `Greetings from AgriSense AI Farm Advisor! I am actively monitoring **${farmFacts.farmName}** (${farmFacts.totalHectares} ha).
Current overview:
- **Active Operations:** ${farmFacts.activeCrops.length > 0 ? farmFacts.activeCrops.join(', ') : 'No active crop cycles currently registered'}
- **Weather Outlook:** ${farmFacts.recentWeather}
- **Financial Status:** Revenue $${farmFacts.totalRevenueUSD.toLocaleString()} USD vs Expenses $${farmFacts.totalExpensesUSD.toLocaleString()} USD (Net: $${farmFacts.netProfitUSD.toLocaleString()} USD).
${farmFacts.inventoryAlerts.length > 0 ? `⚠️ **Alert:** ${farmFacts.inventoryAlerts.join('; ')}` : 'No active inventory alerts.'}

How can I assist your field decisions today?`;
  }

  return { reply: localReply, retrievedFarmData: farmFacts };
};
