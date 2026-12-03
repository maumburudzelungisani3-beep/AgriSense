import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  DollarSign,
  AlertTriangle,
  CheckSquare,
  CloudSun,
  Globe2,
  ArrowUpRight,
  TrendingUp,
  Bot,
  ScanLine,
  CheckCircle2,
  Calendar,
  Layers,
  ChevronRight
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useFarm } from '../context/FarmContext';
import { useCurrency } from '../context/CurrencyContext';
import { PrivacyValue } from '../components/common/PrivacyShield';
import { StatusBadge } from '../components/common/StatusBadge';
import { MapViewer } from '../components/common/MapViewer';

export const Dashboard: React.FC = () => {
  const { canViewFinances } = useAuth();
  const { currentFarm } = useFarm();
  const { formatMoney } = useCurrency();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<any>(null);
  const [chiefReport, setChiefReport] = useState<any>(null);
  const [weather, setWeather] = useState<any>(null);
  const [parcels, setParcels] = useState<any[]>([]);
  const [recentTasks, setRecentTasks] = useState<any[]>([]);
  const [marketPrices, setMarketPrices] = useState<any[]>([]);

  useEffect(() => {
    if (!currentFarm) return;

    const loadDashboardData = async () => {
      setLoading(true);
      try {
        const [finRes, chiefRes, weatherRes, parcelsRes, tasksRes, marketRes] = await Promise.allSettled([
          canViewFinances ? api.get(`/finance/overview?farmId=${currentFarm.id}`) : Promise.resolve({ data: null }),
          api.get(`/chief-manager/briefing?farmId=${currentFarm.id}`),
          api.get(`/weather?farmId=${currentFarm.id}`),
          api.get(`/parcels?farmId=${currentFarm.id}`),
          api.get(`/tasks?farmId=${currentFarm.id}&status=pending`),
          api.get('/markets/prices')
        ]);

        if (finRes.status === 'fulfilled' && finRes.value.data?.success) setSummary(finRes.value.data.summary);
        else setSummary(null);
        if (chiefRes.status === 'fulfilled' && chiefRes.value.data?.success) setChiefReport(chiefRes.value.data.report);
        if (weatherRes.status === 'fulfilled' && weatherRes.value.data?.success) setWeather(weatherRes.value.data);
        if (parcelsRes.status === 'fulfilled' && parcelsRes.value.data?.success) setParcels(parcelsRes.value.data.parcels);
        if (tasksRes.status === 'fulfilled' && tasksRes.value.data?.success) setRecentTasks(tasksRes.value.data.tasks.slice(0, 5));
        if (marketRes.status === 'fulfilled' && marketRes.value.data?.success) setMarketPrices((marketRes.value.data.prices || []).slice(0, 3));
      } catch (err) {
        console.warn('Dashboard load error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [currentFarm, canViewFinances]);

  if (!currentFarm) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
        <Sprout className="w-12 h-12 text-forest-600 mb-3 animate-pulse" />
        <h2 className="text-xl font-bold text-slate-800">No Farm Selected</h2>
        <p className="text-slate-500 text-sm max-w-md mt-1 mb-5">
          Please select or register an active farm to load your agricultural command dashboard.
        </p>
        <Link
          to="/farms"
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-forest-600 hover:bg-forest-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
        >
          <span>Go to Farm Registration &rarr;</span>
        </Link>
      </div>
    );
  }

  const farmCenter: [number, number] = [
    parseFloat(currentFarm.latitude as any) || -17.525,
    parseFloat(currentFarm.longitude as any) || 30.975
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner & Quick Action Buttons */}
      <div className="bg-gradient-to-r from-forest-900 via-forest-800 to-emerald-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Active Season {new Date().getFullYear()}/{new Date().getFullYear() + 1}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {currentFarm.name}
            </h1>
            <p className="text-slate-300 text-sm mt-1 max-w-xl capitalize">
              {currentFarm.district}, {currentFarm.province} • {currentFarm.total_area_hectares} Hectares • {(currentFarm.farm_type || 'Mixed Farm').replace(/_/g, ' ')}
            </p>
          </div>

          {/* Quick Action Badges */}
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/disease-scanner"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-xs font-bold text-white flex items-center space-x-2 transition-all shadow-sm"
            >
              <ScanLine className="w-4 h-4 text-emerald-300" />
              <span>Scan Crop Leaf</span>
            </Link>

            <Link
              to="/ai-assistant"
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center space-x-2 transition-all shadow-lg shadow-emerald-950/40"
            >
              <Bot className="w-4 h-4 text-slate-950" />
              <span>Ask AI Farm Manager</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Farm Operating Health */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Farm Health Score</span>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-2xl font-black text-slate-900">
                {chiefReport?.healthScore != null ? chiefReport.healthScore : 100}
              </span>
              <span className="text-xs text-emerald-600 font-bold">/ 100</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              {chiefReport ? 'Active operational audit' : 'Fresh farm record'}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Total Gross Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Revenue</span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              <PrivacyValue value={formatMoney(summary?.totalRevenueUSD ?? 0)} />
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Recorded sales revenue
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-forest-50 flex items-center justify-center text-forest-600">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* Operating Expenses */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Operating Expenses</span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              <PrivacyValue value={formatMoney(summary?.totalExpensesUSD ?? 0)} />
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Recorded farm expenses
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        {/* Net Profit */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Net Farm Profit</span>
            <div className="text-2xl font-black text-emerald-700 mt-1">
              <PrivacyValue value={formatMoney(summary?.netProfitUSD ?? 0)} />
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Net operating balance
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <ArrowUpRight className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Grid: Chief Farm Manager Briefing (Left) & Weather/GIS (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Chief Farm Manager Briefing (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Chief Farm Manager Widget */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-forest-600 flex items-center justify-center text-white shadow-md shadow-forest-900/30">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    Chief Farm Manager Daily Intelligence
                  </h3>
                  <p className="text-xs text-slate-400">
                    Proactive autonomous monitoring • Generated today
                  </p>
                </div>
              </div>

              <Link
                to="/chief-manager"
                className="text-xs font-bold text-forest-700 hover:text-forest-800 flex items-center space-x-1"
              >
                <span>Full Intelligence Cockpit</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Critical Alerts */}
            {chiefReport?.criticalAlerts && chiefReport.criticalAlerts.length > 0 && (
              <div className="mt-4 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Matters Requiring Attention
                </h4>
                {chiefReport.criticalAlerts.map((alert: any, i: number) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/60 flex items-start space-x-3 text-xs"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span className="font-bold text-slate-800 block">{alert.title}</span>
                      <p className="text-slate-600 mt-0.5">{alert.message}</p>
                    </div>
                    {alert.actionLink && (
                      <Link
                        to={alert.actionLink}
                        className="text-[11px] font-bold text-forest-700 underline flex-shrink-0 ml-2"
                      >
                        Inspect
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Prioritized Actions */}
            {chiefReport?.prioritizedActions && chiefReport.prioritizedActions.length > 0 && (
              <div className="mt-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Prioritized Field Actions
                </h4>
                <div className="space-y-2">
                  {chiefReport.prioritizedActions.map((act: any, i: number) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-forest-100 text-forest-700 font-bold flex items-center justify-center text-[10px]">
                          {i + 1}
                        </span>
                        <span className="font-medium text-slate-800">{act.task}</span>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-slate-300" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Interactive GIS Farm Map Preview */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  Interactive Farm Parcel Map & Satellite NDVI
                </h3>
                <p className="text-xs text-slate-400">
                  Sentinel-2 MSI Vegetation Index Overlays
                </p>
              </div>
              <Link
                to="/gis-map"
                className="text-xs font-bold text-forest-700 hover:text-forest-800 flex items-center space-x-1"
              >
                <span>Full GIS Explorer</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <MapViewer
              center={farmCenter}
              zoom={14}
              parcels={parcels}
              height="340px"
            />
          </div>
        </div>

        {/* Right Column: Weather Advisory & Pending Tasks */}
        <div className="space-y-6">
          {/* Weather & Irrigation Decision Widget */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <CloudSun className="w-5 h-5 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-800">Weather & Irrigation Advisory</h3>
              </div>
              <Link to="/weather" className="text-xs font-bold text-forest-700">
                View 7-Day
              </Link>
            </div>

            <div className="mt-4 flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-100">
              <div>
                <span className="text-3xl font-extrabold text-slate-800">
                  {weather?.currentWeather?.temp_max != null ? `${weather.currentWeather.temp_max}°C` : 'N/A'}
                </span>
                <span className="text-xs text-slate-500 block mt-0.5">
                  {weather?.currentWeather?.condition || 'No weather station connected'}
                </span>
              </div>
              <div className="text-right text-xs text-slate-600 space-y-0.5">
                <p>Rain: <span className="font-bold text-blue-600">{weather?.currentWeather?.rainfall_mm != null ? `${weather.currentWeather.rainfall_mm}mm` : '0.0mm'}</span></p>
                <p>Humidity: <span className="font-bold">{weather?.currentWeather?.humidity != null ? `${weather.currentWeather.humidity}%` : 'N/A'}</span></p>
                <p>ET₀: <span className="font-bold text-emerald-600">{weather?.currentWeather?.et0_mm != null ? `${weather.currentWeather.et0_mm} mm/day` : 'N/A'}</span></p>
              </div>
            </div>

            {/* Smart Irrigation Recommendation */}
            <div className="mt-4 p-3.5 rounded-2xl bg-forest-50/70 border border-forest-100 text-xs">
              <span className="font-bold text-forest-900 block mb-1">
                Irrigation Recommendation:
              </span>
              <p className="text-forest-800">
                {chiefReport?.weatherAdvisory?.irrigationAction ||
                  'No active irrigation advisory. Soil moisture within baseline.'}
              </p>
            </div>
          </div>

          {/* Pending Tasks */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <CheckSquare className="w-5 h-5 text-forest-600" />
                <h3 className="text-sm font-bold text-slate-800">Pending Field Tasks</h3>
              </div>
              <Link to="/tasks" className="text-xs font-bold text-forest-700">
                View All
              </Link>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              {recentTasks.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">No pending tasks right now.</p>
              ) : (
                recentTasks.map((task) => (
                  <div key={task.id} className="py-2.5 flex items-start justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-800 block">{task.title}</span>
                      <span className="text-[11px] text-slate-400">
                        {task.parcel_name || 'General Farm'} • Due {new Date(task.due_date).toLocaleDateString()}
                      </span>
                    </div>
                    <StatusBadge status={task.priority} size="sm" />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Market Snapshot */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Mbare Musika Market Spot
              </span>
              <Link to="/markets" className="text-xs font-bold text-forest-700">
                Explorer
              </Link>
            </div>

            <div className="mt-3 space-y-2 text-xs">
              {marketPrices.length > 0 ? (
                marketPrices.map((mp: any, idx: number) => (
                  <div key={mp.id || idx} className="flex justify-between items-center py-1 border-b border-slate-50 last:border-b-0">
                    <span className="font-medium text-slate-700 truncate pr-2">
                      {mp.commodity_name} ({mp.market_name})
                    </span>
                    <span className="font-bold text-slate-900 flex-shrink-0">
                      {formatMoney(mp.price_average_usd)} / {mp.unit || 'unit'}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 italic py-2">
                  No live market quotes logged yet. Open Market Explorer to track commodity prices.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
