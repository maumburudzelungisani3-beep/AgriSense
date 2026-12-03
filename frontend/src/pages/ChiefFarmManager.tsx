import React, { useState, useEffect } from 'react';
import {
  Bot,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  RotateCw,
  TrendingUp,
  CloudSun,
  ShoppingCart,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import api from '../api/client';
import { useFarm } from '../context/FarmContext';
import { useCurrency } from '../context/CurrencyContext';

export const ChiefFarmManager: React.FC = () => {
  const { currentFarm } = useFarm();
  const { formatMoney } = useCurrency();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadBriefing = async (generateNew = false) => {
    if (!currentFarm) return;
    if (generateNew) setGenerating(true);
    else setLoading(true);

    try {
      const url = generateNew
        ? `/chief-manager/briefing?farmId=${currentFarm.id}&generateNew=true`
        : `/chief-manager/briefing?farmId=${currentFarm.id}`;
      const res = await api.get(url);
      if (res.data?.success) {
        setReport(res.data.report);
      }
    } catch (err) {
      console.warn('Chief Farm Manager briefing error:', err);
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  };

  useEffect(() => {
    loadBriefing(false);
  }, [currentFarm]);

  if (!currentFarm) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Bot className="w-4 h-4" />
            <span>Autonomous Agricultural Overseer & Strategist</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            AI Chief Farm Manager
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Proactive intelligence briefing, anomaly detection, and operational oversight for {currentFarm.name}
          </p>
        </div>

        <button
          onClick={() => loadBriefing(true)}
          disabled={generating}
          className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm disabled:opacity-50 self-start sm:self-auto"
        >
          <RotateCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
          <span>{generating ? 'Synthesizing Telemetry...' : 'Generate Fresh Briefing'}</span>
        </button>
      </div>

      {/* Main Health & Overview Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {/* Health Score */}
        <div className="bg-gradient-to-br from-forest-900 to-emerald-950 text-white p-6 rounded-3xl shadow-lg flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Operational Health Index
            </span>
            <div className="text-5xl font-black mt-2 text-white">
              {report?.healthScore != null ? report.healthScore : 100}
              <span className="text-lg text-emerald-400 font-bold ml-1">/100</span>
            </div>
          </div>
          <p className="text-xs text-slate-300 mt-4">
            Calculated across task completion, stock buffers, machine uptime, and crop health.
          </p>
        </div>

        {/* Financial Highlights */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Monthly Net Cash Flow</span>
            <div className="text-2xl font-black text-emerald-700 mt-2">
              {formatMoney(report?.financialHighlights?.netCashFlowUSD ?? 0)}
            </div>
            <span className="text-xs text-slate-500 mt-1 block">
              Rev {formatMoney(report?.financialHighlights?.monthlyRevenueUSD ?? 0)} vs Exp {formatMoney(report?.financialHighlights?.monthlyExpensesUSD ?? 0)}
            </span>
          </div>
          <div className="text-xs font-semibold text-emerald-600 mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span>Budget Adherence:</span>
            <span>{report?.financialHighlights?.budgetAdherencePct != null ? `${report.financialHighlights.budgetAdherencePct}%` : 'N/A'}</span>
          </div>
        </div>

        {/* Weather Status */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Microclimate Advisory</span>
            <div className="text-base font-black text-slate-800 mt-2">
              {report?.weatherAdvisory?.forecast || 'Microclimate Active'}
            </div>
            <span className="text-xs text-slate-500 mt-1 block">
              {report?.weatherAdvisory?.droughtFloodRisk || 'Operational parameters within target bounds.'}
            </span>
          </div>
          <div className="text-xs text-forest-700 font-bold mt-3 pt-3 border-t border-slate-100">
            {report?.weatherAdvisory?.irrigationAction || 'No irrigation intervention required'}
          </div>
        </div>

        {/* Market Recommendation */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Top Market Opportunity</span>
            <div className="text-base font-black text-slate-800 mt-2">
              {report?.marketIntelligence?.bestOpportunities?.[0] || 'Commodity Market Sync'}
            </div>
            <span className="text-xs text-slate-500 mt-1 block">
              {report?.marketIntelligence?.priceTrends || 'Tracking regional market prices'}
            </span>
          </div>
          <div className="text-xs text-forest-700 font-bold mt-3 pt-3 border-t border-slate-100">
            {report?.marketIntelligence?.recommendation || 'No pending produce dispatch'}
          </div>
        </div>
      </div>

      {/* Critical Alerts & Recommended Prioritized Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Critical Alerts */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-sm text-slate-800">Proactive Anomaly Alerts</h3>
            </div>
            <span className="text-xs font-bold text-slate-400">
              {report?.criticalAlerts?.length || 0} active flags
            </span>
          </div>

          <div className="space-y-3">
            {report?.criticalAlerts && report.criticalAlerts.length > 0 ? (
              report.criticalAlerts.map((alert: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs flex items-start space-x-3"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="font-bold text-slate-800 block text-sm">{alert.title}</span>
                    <p className="text-slate-600 mt-0.5 leading-relaxed">{alert.message}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 italic py-4 text-center">No active anomalies detected across farm systems.</p>
            )}
          </div>
        </div>

        {/* Prioritized Actions */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-forest-600" />
              <h3 className="font-bold text-sm text-slate-800">Prioritized Daily Action Plan</h3>
            </div>
            <span className="text-xs font-bold text-slate-400">Ranked by agronomic urgency</span>
          </div>

          <div className="space-y-3">
            {report?.prioritizedActions && report.prioritizedActions.length > 0 ? (
              report.prioritizedActions.map((act: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs flex items-center justify-between"
                >
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 rounded-full bg-forest-600 text-white font-bold flex items-center justify-center text-xs shadow-sm">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-slate-800">{act.task}</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-slate-300" />
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 italic py-4 text-center">No high-priority field actions currently pending.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
