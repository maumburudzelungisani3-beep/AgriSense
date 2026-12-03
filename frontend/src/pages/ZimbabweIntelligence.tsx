import React, { useState, useEffect } from 'react';
import { 
  Landmark, 
  Flame, 
  FileText, 
  Building2, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  ShieldCheck, 
  Plus 
} from 'lucide-react';
import api from '../api/client';
import { useFarm } from '../context/FarmContext';
import { useCurrency } from '../context/CurrencyContext';

export const ZimbabweIntelligence: React.FC = () => {
  const { currentFarm } = useFarm();
  const { formatMoney } = useCurrency();
  const [activeTab, setActiveTab] = useState<'regions' | 'tobacco' | 'contracts' | 'institutions'>('regions');
  const [regions, setRegions] = useState<any[]>([]);
  const [tobaccoBatches, setTobaccoBatches] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadZimData = async () => {
      setLoading(true);
      try {
        const [regRes, tobRes, conRes] = await Promise.all([
          api.get('/zimbabwe/agro-regions'),
          currentFarm ? api.get(`/zimbabwe/tobacco?farmId=${currentFarm.id}`) : Promise.resolve({ data: {} }),
          currentFarm ? api.get(`/zimbabwe/contract-farming?farmId=${currentFarm.id}`) : Promise.resolve({ data: {} })
        ]);

        if (regRes.data?.success) setRegions(regRes.data.regions);
        if (tobRes.data?.success) setTobaccoBatches(tobRes.data.tobaccoBatches);
        if (conRes.data?.success) setContracts(conRes.data.contracts);
      } catch (err) {
        console.warn('Zimbabwe intelligence load error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadZimData();
  }, [currentFarm]);

  const institutions = [
    {
      name: 'Agritex (Agricultural Technical and Extension Services)',
      role: 'Government Agronomic Extension & Crop Forecasting',
      hq: 'Ngungunyana Building, 1 Borrowdale Road, Harare',
      phone: '+263 242 706081',
      services: 'National agronomic advice, crop assessment surveys, disaster response, Master Farmer certificates'
    },
    {
      name: 'TRB Kutsaga (Tobacco Research Board)',
      role: 'Tobacco Science, Seed Certification & Curing Technology',
      hq: 'Kutsaga Research Station, Airport Road, Harare',
      phone: '+263 868 800 2604',
      services: 'Certified hybrid tobacco seeds (KRK 26, T71), soil nematode testing, rocket barn blueprints, good agricultural practices'
    },
    {
      name: 'TIMB (Tobacco Industry and Marketing Board)',
      role: 'Regulatory Licensing, Floor Bookings & Auction Logistics',
      hq: '429 Gleneagles Road, Willowvale, Harare',
      phone: '+263 242 621740',
      services: 'Grower registration numbers, auction floor sales bookings, tobacco contractor arbitration, stop-order agreements'
    },
    {
      name: 'GMB (Grain Marketing Board)',
      role: 'National Strategic Grain Reserve & Parastatal Floor Pricing',
      hq: 'Dura Building, 179-187 Rotten Row, Harare',
      phone: '+263 242 701870',
      services: 'Grain intake depots (Concession, Glendale, Harare), strategic grain floor price gazettes, commercial input distribution'
    },
    {
      name: 'DVS (Department of Veterinary Services)',
      role: 'Livestock Disease Surveillance, Cattle Dipping & Permits',
      hq: '18 Borrowdale Road, Harare',
      phone: '+263 242 791355',
      services: 'National dipping calendar enforcement, Theileriosis (January Disease) quarantine protocols, cattle movement permits'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Landmark className="w-4 h-4" />
            <span>National Agricultural Knowledge & Regulatory Framework</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Zimbabwe Agricultural Intelligence
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Agritex Agro-ecological Zones (I–V), Tobacco Curing Systems, Contract Farming, and Statutory Bodies
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-slate-100 rounded-2xl self-start md:self-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab('regions')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'regions' ? 'bg-white text-forest-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Agro-Regions (I–V)
          </button>
          <button
            onClick={() => setActiveTab('tobacco')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'tobacco' ? 'bg-white text-forest-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Tobacco Curing
          </button>
          <button
            onClick={() => setActiveTab('contracts')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'contracts' ? 'bg-white text-forest-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Contract Farming
          </button>
          <button
            onClick={() => setActiveTab('institutions')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'institutions' ? 'bg-white text-forest-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Directory
          </button>
        </div>
      </div>

      {/* Tab 1: Natural Agro-Ecological Regions I to V */}
      {activeTab === 'regions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {regions.map((reg) => (
            <div
              key={reg.id}
              className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:border-forest-400 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="font-extrabold text-xs text-forest-700 bg-forest-50 px-2.5 py-1 rounded-md border border-forest-100">
                    {reg.region_code}
                  </span>
                  <span className="text-xs font-bold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md">
                    {reg.rainfall_range_mm}
                  </span>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-400 text-[10px] uppercase tracking-wider block">
                      Farming Systems & Climate
                    </span>
                    <p className="font-medium text-slate-800 mt-0.5 leading-relaxed">
                      {reg.farming_systems}
                    </p>
                  </div>

                  <div>
                    <span className="font-bold text-slate-400 text-[10px] uppercase tracking-wider block">
                      Recommended Key Crops
                    </span>
                    <p className="font-semibold text-emerald-800 mt-0.5">
                      {reg.key_crops}
                    </p>
                  </div>

                  <div>
                    <span className="font-bold text-slate-400 text-[10px] uppercase tracking-wider block">
                      Livestock Suitability
                    </span>
                    <p className="font-medium text-slate-700 mt-0.5">
                      {reg.livestock_suitability}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
                Source: Agritex National Agronomic Atlas of Zimbabwe
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Tobacco Curing & Barn Management */}
      {activeTab === 'tobacco' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-amber-900 to-amber-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-400/30">
                  <Flame className="w-3.5 h-3.5" />
                  <span>TRB Rocket Barn Technology</span>
                </div>
                <h2 className="text-2xl font-black">Virginia Tobacco Curing Management</h2>
                <p className="text-amber-200 text-xs leading-relaxed">
                  Monitor temperature regimes across yellowing (35-38°C), color fixing (43°C), leaf drying (54°C) and midrib stem curing (70°C).
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-xs text-amber-100 space-y-1">
                <p><span className="font-bold text-white">Fuel Efficiency:</span> 60% firewood reduction</p>
                <p><span className="font-bold text-white">Target Color:</span> Lemon / Orange Export</p>
                <p><span className="font-bold text-white">Moisture Regain:</span> 14% to 16%</p>
              </div>
            </div>
          </div>

          {/* Batches in Curing */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-bold text-sm text-slate-800 mb-4">Active & Historical Barn Curing Batches</h3>
            <div className="divide-y divide-slate-100 text-xs">
              {tobaccoBatches.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-4 text-center">No curing barn batches logged for this season.</p>
              ) : (
                tobaccoBatches.map((b) => (
                  <div key={b.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900 text-sm">Barn #{b.barn_number}</span>
                        <span className="bg-amber-50 text-amber-800 font-bold px-2 py-0.5 rounded border border-amber-200 text-[11px]">
                          {b.curing_method?.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-slate-500 text-[11px] mt-0.5 block">
                        Loaded on {new Date(b.loading_date).toLocaleDateString()} from {b.parcel_name || 'Field Parcel'}
                      </span>
                    </div>

                    <div className="flex items-center space-x-4 self-end sm:self-auto text-right">
                      <div>
                        <span className="font-bold text-slate-800 block">{b.bales_count ?? 0} Bales</span>
                        <span className="text-[11px] text-slate-400">Graded Choice Leaf</span>
                      </div>
                      <button className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">
                        View Temp Log
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Contract Farming Tracker */}
      {activeTab === 'contracts' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="font-bold text-sm text-slate-800">Contract Farming Agreements & Input Stop-Orders</h3>
                <p className="text-xs text-slate-400">Track inputs advanced vs crop deliveries and loan settlement balances</p>
              </div>
            </div>

            <div className="space-y-4">
              {contracts && contracts.length > 0 ? (
                contracts.map((c: any) => (
                  <div key={c.id} className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs flex flex-col md:flex-row justify-between gap-4">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900 text-base">{c.contractor_name}</span>
                        <span className="bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded text-[11px] border border-emerald-200 capitalize">
                          {c.contract_status || 'Active'}
                        </span>
                      </div>
                      <span className="text-slate-500 block mt-1">
                        Commodity: {c.commodity || c.crop_name} • Registered Hectares: {c.agreed_hectares ?? c.hectares_contracted ?? 0} ha
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-right">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Inputs Advanced</span>
                        <span className="font-bold text-slate-800">{formatMoney(c.inputs_advanced_value_usd ?? c.input_cost_usd ?? 0)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Delivered</span>
                        <span className="font-bold text-slate-800">
                          {c.delivered_quantity_kg != null
                            ? `${(Number(c.delivered_quantity_kg) / 1000).toFixed(2)} tonnes`
                            : `${c.delivered_tonnes ?? 0} tonnes`}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Gross Payout</span>
                        <span className="font-bold text-emerald-700">{formatMoney(c.gross_payout_usd ?? 0)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Net Farmer Payout</span>
                        <span className="font-black text-emerald-800 text-sm">{formatMoney(c.net_farmer_payment_usd ?? c.net_farmer_payout_usd ?? 0)}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic py-6 text-center">No active contract farming agreements registered.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Institutions Directory */}
      {activeTab === 'institutions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {institutions.map((inst, idx) => (
            <div key={idx} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-base text-slate-800">{inst.name}</h3>
                  <span className="text-xs font-semibold text-forest-700 mt-0.5 block">{inst.role}</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-forest-50 text-forest-600 flex items-center justify-center flex-shrink-0">
                  <Landmark className="w-5 h-5" />
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <p><span className="font-semibold text-slate-400">Headquarters:</span> {inst.hq}</p>
                <p><span className="font-semibold text-slate-400">Direct Contact:</span> {inst.phone}</p>
                <p><span className="font-semibold text-slate-400">Key Services:</span> {inst.services}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
