import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  MapPin, 
  Search, 
  DollarSign, 
  Sparkles, 
  ShieldCheck, 
  ArrowUpRight, 
  Filter 
} from 'lucide-react';
import api from '../api/client';
import { useCurrency } from '../context/CurrencyContext';

export const MarketExplorer: React.FC = () => {
  const { formatMoney } = useCurrency();
  const [prices, setPrices] = useState<any[]>([]);
  const [commodities, setCommodities] = useState<any[]>([]);
  const [selectedCommodity, setSelectedCommodity] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  const loadMarketData = async () => {
    setLoading(true);
    try {
      const url = selectedCommodity ? `/markets/prices?commodityId=${selectedCommodity}` : '/markets/prices';
      const res = await api.get(url);
      if (res.data?.success) {
        setPrices(res.data.prices);
        setCommodities(res.data.commodities);
      }
    } catch (err) {
      console.warn('Market prices load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarketData();
  }, [selectedCommodity]);

  const runAIMarketAnalysis = async (commodityName: string) => {
    setAnalyzing(true);
    try {
      const res = await api.get(`/markets/recommendations?commodity=${encodeURIComponent(commodityName)}`);
      if (res.data?.success) {
        setAiAnalysis(res.data);
      }
    } catch (err) {
      console.warn('Market recommendation error:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <TrendingUp className="w-4 h-4" />
            <span>National Agricultural Market Intelligence</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Agricultural Market Explorer
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Real-time wholesale & statutory prices from Mbare Musika, Bulawayo, GMB, and TIMB auction floors
          </p>
        </div>

        {/* Commodity Filter */}
        <div className="flex items-center space-x-2">
          <select
            value={selectedCommodity}
            onChange={(e) => setSelectedCommodity(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-forest-500 outline-none bg-slate-50"
          >
            <option value="">All Commodities</option>
            {commodities.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* AI Market Advisory Card */}
      <div className="bg-gradient-to-r from-forest-900 to-emerald-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Arbitrage & Optimal Market Finder</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              Find Highest Price Realization
            </h2>
            <p className="text-slate-300 text-xs leading-relaxed">
              Ask AgriSense AI where your harvest will command maximum gross margin after factoring transport costs from Mazowe.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => runAIMarketAnalysis('Tomato')}
              disabled={analyzing}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center space-x-2 transition-all shadow-md"
            >
              <span>{analyzing ? 'Evaluating Markets...' : 'Analyze Tomatoes Market'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => runAIMarketAnalysis('Maize')}
              disabled={analyzing}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20"
            >
              <span>Compare Maize (GMB vs Mbare)</span>
            </button>
          </div>
        </div>

        {/* AI Analysis Result */}
        {aiAnalysis && (
          <div className="mt-6 pt-5 border-t border-white/15 bg-white/5 rounded-2xl p-4 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-300">
                Top Recommendation: {aiAnalysis.bestMarket} (${aiAnalysis.bestPriceUSD} USD)
              </span>
              <span className="text-[10px] text-slate-400">Verified official market watch</span>
            </div>
            <p className="text-slate-200 leading-relaxed">{aiAnalysis.aiAnalysis}</p>
          </div>
        )}
      </div>

      {/* Live Market Prices Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800">Verified Agricultural Market Prices</h3>
          <span className="text-xs text-slate-400">Updated daily from regional monitoring desks</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Commodity</th>
                <th className="py-3 px-4">Market Hub</th>
                <th className="py-3 px-4">Standard Unit</th>
                <th className="py-3 px-4">Price Range (USD)</th>
                <th className="py-3 px-4">Average (USD)</th>
                <th className="py-3 px-4">Average (ZiG)</th>
                <th className="py-3 px-4">Verification Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {prices.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-800">
                    {p.commodity_name}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-700 flex items-center space-x-1.5">
                    <MapPin className="w-3.5 h-3.5 text-forest-600 flex-shrink-0" />
                    <span>{p.market_name}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-500 capitalize">{p.unit?.replace('_', ' ')}</td>
                  <td className="py-3 px-4 text-slate-700">
                    ${parseFloat(p.price_min_usd).toFixed(2)} - ${parseFloat(p.price_max_usd).toFixed(2)}
                  </td>
                  <td className="py-3 px-4 font-black text-emerald-700 text-sm">
                    ${parseFloat(p.price_average_usd).toFixed(2)}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800">
                    ZiG {parseFloat(p.price_average_zig).toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-500">
                    {p.source_verification}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
