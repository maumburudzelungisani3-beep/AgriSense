import React, { useState, useEffect } from 'react';
import { 
  CloudRain, 
  Sun, 
  Droplets, 
  Wind, 
  Activity, 
  CheckCircle2, 
  Calendar, 
  Compass, 
  AlertTriangle 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';

export const WeatherIrrigation: React.FC = () => {
  const { currentFarm } = useFarm();
  const [weatherData, setWeatherData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentFarm) return;
    const loadWeather = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/weather?farmId=${currentFarm.id}`);
        if (res.data?.success) {
          setWeatherData(res.data);
        }
      } catch (err) {
        console.warn('Weather load error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadWeather();
  }, [currentFarm]);

  if (!currentFarm) return <NoFarmState />;

  const current = weatherData?.currentWeather;
  const forecast = weatherData?.forecast || [];
  const advisory = weatherData?.irrigationAdvisory;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <CloudRain className="w-4 h-4" />
            <span>Meteorological Intelligence & ET₀ Evapotranspiration</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Weather & Irrigation Decision Support
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Crop water demand scheduling based on Penman-Monteith ET₀ calculations
          </p>
        </div>
      </div>

      {/* Current Microclimate Hero Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/30 mb-3">
              <Sun className="w-4 h-4 text-amber-400" />
              <span>{currentFarm?.name ? `${currentFarm.name} Microclimate Station` : 'Farm Microclimate Station'}</span>
            </div>
            <div className="flex items-baseline space-x-3">
              <span className="text-4xl sm:text-5xl font-black">
                {current?.temp_max != null ? `${current.temp_max}°C` : 'N/A'}
              </span>
              <span className="text-sm font-semibold text-slate-300">
                {current?.temp_min != null ? `/ ${current.temp_min}°C Min` : ''}
              </span>
            </div>
            <p className="text-blue-200 text-sm mt-1 font-semibold">
              {current?.condition || 'No active station telemetry'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] uppercase font-bold text-slate-300 block">Rainfall (24h)</span>
              <span className="text-base font-black text-white">{current?.rainfall_mm != null ? `${current.rainfall_mm} mm` : '0.0 mm'}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <span className="text-[10px] uppercase font-bold text-slate-300 block">Relative Humidity</span>
              <span className="text-base font-black text-white">{current?.humidity != null ? `${current.humidity}%` : 'N/A'}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 col-span-2 sm:col-span-1">
              <span className="text-[10px] uppercase font-bold text-slate-300 block">Reference ET₀</span>
              <span className="text-base font-black text-emerald-400">{current?.et0_mm != null ? `${current.et0_mm} mm/day` : 'N/A'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Agricultural Forecast Cards */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
        <h3 className="font-bold text-sm text-slate-800 mb-4">7-Day Agricultural Forecast</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-center text-xs">
          {forecast.map((f: any, idx: number) => (
            <div
              key={idx}
              className={`p-3.5 rounded-2xl border transition-all ${
                idx === 0 ? 'bg-forest-50/70 border-forest-200 shadow-sm' : 'bg-slate-50 border-slate-100 hover:border-slate-200'
              }`}
            >
              <span className="font-black text-slate-800 block">{f.day}</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">{f.date}</span>

              <div className="my-2.5 flex justify-center">
                {f.rainfall_mm > 5 ? (
                  <CloudRain className="w-6 h-6 text-blue-500" />
                ) : (
                  <Sun className="w-6 h-6 text-amber-500" />
                )}
              </div>

              <span className="font-black text-slate-900 block text-sm">{f.temp_max}°C</span>
              <span className="text-[11px] text-slate-400">{f.temp_min}°C</span>

              <div className="mt-2 pt-2 border-t border-slate-200/60 text-[10px] text-slate-500 space-y-0.5">
                <p>Rain: <span className="font-bold text-blue-600">{f.rainfall_mm}mm</span></p>
                <p>ET₀: <span className="font-bold text-emerald-700">{f.et0_mm}mm</span></p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Crop-Specific ETc Water Requirements Table */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-sm text-slate-800">
            Penman-Monteith Crop Evapotranspiration (ETc = ET₀ × Kc)
          </h3>
          <p className="text-xs text-slate-400">
            Calculated water requirements adjusted for crop growth stage coefficients (Kc)
          </p>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {advisory?.cropWaterDemands && advisory.cropWaterDemands.length > 0 ? (
            advisory.cropWaterDemands.map((crop: any, i: number) => (
              <div key={i} className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-900 text-sm block">{crop.crop}</span>
                  <span className="text-slate-500 text-[11px]">
                    Crop Coefficient (Kc): <span className="font-semibold text-slate-700">{crop.kcFactor}</span> • Daily Water Need: <span className="font-bold text-blue-600">{crop.dailyWaterDemandMm} mm</span>
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-forest-50/70 border border-forest-100 text-forest-800 text-[11px] font-medium max-w-md">
                  {crop.recommendedAction}
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400 italic py-4">No active crops registered for irrigation scheduling. Add crop cycles in Crop Management.</p>
          )}
        </div>
      </div>
    </div>
  );
};
