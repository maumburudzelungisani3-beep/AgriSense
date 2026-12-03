import { Response } from 'express';
import axios from 'axios';
import pool from '../config/db';
import { AuthRequest } from '../middleware/auth';

const decodeWmoWeatherCode = (code: number): string => {
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mainly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 55) return 'Drizzle';
  if (code >= 61 && code <= 65) return 'Rain';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95 && code <= 99) return 'Thunderstorm';
  return 'Fair Weather';
};

const getKc = (crop: string, stage: string): number => {
  const c = (crop || '').toLowerCase();
  const s = (stage || '').toLowerCase();
  if (c.includes('maize')) {
    if (s.includes('flower') || s.includes('tassel') || s.includes('silking')) return 1.20;
    if (s.includes('mature') || s.includes('harvest')) return 0.60;
    return 0.70;
  }
  if (c.includes('tomato')) {
    if (s.includes('fruit') || s.includes('flower')) return 1.05;
    return 0.80;
  }
  if (c.includes('tobacco')) {
    if (s.includes('ripen') || s.includes('cure')) return 0.85;
    return 1.00;
  }
  if (c.includes('wheat')) return 1.15;
  if (c.includes('soy')) return 1.05;
  return 1.00;
};

export const getWeather = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { farmId } = req.query;

    const farmRes = await pool.query('SELECT name, latitude, longitude FROM farms WHERE id = $1', [farmId]);
    const farm = farmRes.rows[0];

    const lat = farm && farm.latitude ? parseFloat(farm.latitude) : -17.82485;
    const lon = farm && farm.longitude ? parseFloat(farm.longitude) : 31.05303;

    const logsRes = await pool.query(`
      SELECT * FROM weather_logs
      WHERE farm_id = $1
      ORDER BY record_date DESC
      LIMIT 14
    `, [farmId]);

    // Live meteorological forecast via Open-Meteo API
    let forecast: any[] = [];
    let currentWeather: any = null;
    let currentEt0 = 4.8;
    let currentRainfall = 0.0;

    try {
      const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration&timezone=auto`;
      const meteoRes = await axios.get(meteoUrl, { timeout: 6000 });

      if (meteoRes.data && meteoRes.data.daily) {
        const d = meteoRes.data.daily;
        const cur = meteoRes.data.current;

        currentRainfall = cur?.precipitation != null ? parseFloat(cur.precipitation) : 0.0;
        currentEt0 = d.et0_fao_evapotranspiration?.[0] != null ? parseFloat(d.et0_fao_evapotranspiration[0]) : 4.8;

        currentWeather = {
          day: 'Today',
          date: cur?.time ? cur.time.split('T')[0] : new Date().toISOString().split('T')[0],
          temp_max: d.temperature_2m_max?.[0] != null ? Math.round(d.temperature_2m_max[0] * 10) / 10 : cur?.temperature_2m,
          temp_min: d.temperature_2m_min?.[0] != null ? Math.round(d.temperature_2m_min[0] * 10) / 10 : 16.0,
          rainfall_mm: currentRainfall,
          humidity: cur?.relative_humidity_2m != null ? Math.round(cur.relative_humidity_2m) : 65,
          wind_kmh: cur?.wind_speed_10m != null ? Math.round(cur.wind_speed_10m) : 10,
          condition: decodeWmoWeatherCode(cur?.weather_code ?? 0),
          et0_mm: currentEt0
        };

        forecast = d.time.map((timeStr: string, idx: number) => {
          const dateObj = new Date(timeStr);
          const dayName = idx === 0 ? 'Today' : dateObj.toLocaleDateString('en-US', { weekday: 'short' });
          return {
            day: dayName,
            date: timeStr,
            temp_max: d.temperature_2m_max?.[idx] != null ? Math.round(d.temperature_2m_max[idx] * 10) / 10 : 28.0,
            temp_min: d.temperature_2m_min?.[idx] != null ? Math.round(d.temperature_2m_min[idx] * 10) / 10 : 16.0,
            rainfall_mm: d.precipitation_sum?.[idx] != null ? Math.round(d.precipitation_sum[idx] * 10) / 10 : 0.0,
            humidity: currentWeather.humidity,
            wind_kmh: currentWeather.wind_kmh,
            condition: decodeWmoWeatherCode(d.weather_code?.[idx] ?? 0),
            et0_mm: d.et0_fao_evapotranspiration?.[idx] != null ? Math.round(d.et0_fao_evapotranspiration[idx] * 10) / 10 : 4.5
          };
        });
      }
    } catch (apiErr: any) {
      console.warn('Open-Meteo live sync fallback:', apiErr.message);
      const today = new Date();
      forecast = Array.from({ length: 7 }).map((_, idx) => {
        const d = new Date(today);
        d.setDate(today.getDate() + idx);
        const iso = d.toISOString().split('T')[0];
        return {
          day: idx === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }),
          date: iso,
          temp_max: 28.0,
          temp_min: 16.5,
          rainfall_mm: 0.0,
          humidity: 60,
          wind_kmh: 10,
          condition: 'Partly Cloudy',
          et0_mm: 4.8
        };
      });
      currentWeather = forecast[0];
    }

    // Query genuine planted crops for this specific farm
    const cropsRes = await pool.query(`
      SELECT c.name as crop_name, cc.current_stage, p.name as parcel_name
      FROM crop_cycles cc
      JOIN crops c ON cc.crop_id = c.id
      JOIN parcels p ON cc.parcel_id = p.id
      WHERE p.farm_id = $1 AND cc.status = 'growing'
    `, [farmId]);

    const cropWaterDemands = cropsRes.rows.map(cr => {
      const kc = getKc(cr.crop_name, cr.current_stage);
      const demand = (currentEt0 * kc).toFixed(1);
      const rec = currentRainfall >= parseFloat(demand)
        ? `Rainfall of ${currentRainfall}mm meets daily requirement (${demand}mm). Pivot / drip can remain paused.`
        : `Daily ETc deficit is ${(parseFloat(demand) - currentRainfall).toFixed(1)}mm. Schedule irrigation cycle.`;
      return {
        crop: `${cr.crop_name} (${cr.current_stage || 'Active'} on ${cr.parcel_name})`,
        kcFactor: kc,
        dailyWaterDemandMm: parseFloat(demand),
        recommendedAction: rec
      };
    });

    const irrigationAdvisory = {
      referenceEvapotranspirationET0: currentEt0,
      soilMoistureStatus: currentRainfall > 5 ? 'High (Recent Precipitation)' : 'Standard Field Capacity',
      cropWaterDemands
    };

    res.json({
      success: true,
      currentWeather,
      forecast,
      historicalLogs: logsRes.rows,
      irrigationAdvisory
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
