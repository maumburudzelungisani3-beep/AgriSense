import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  FlaskConical,
  Sparkles,
  Activity,
  Calendar,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { RecordActions } from '../components/common/RecordEditor';
import { SOIL_TEST_FIELDS } from '../components/common/recordFields';

export const SoilManagement: React.FC = () => {
  const { currentFarm } = useFarm();
  const [parcels, setParcels] = useState<any[]>([]);
  const [selectedParcelId, setSelectedParcelId] = useState<string>('');
  const [soilTests, setSoilTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  const [testForm, setTestForm] = useState({
    parcel_id: '',
    test_date: new Date().toISOString().split('T')[0],
    laboratory_name: '',
    ph_level: '',
    nitrogen_ppm: '',
    phosphorus_ppm: '',
    potassium_ppm: '',
    organic_matter_pct: '',
    recommendation_notes: ''
  });

  const loadData = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const pRes = await api.get(`/parcels?farmId=${currentFarm.id}`);
      if (pRes.data?.success && pRes.data.parcels.length > 0) {
        setParcels(pRes.data.parcels);
        const existingMatch = pRes.data.parcels.find((p: any) => p.id === selectedParcelId);
        const parcelId = existingMatch ? existingMatch.id : pRes.data.parcels[0].id;
        setSelectedParcelId(parcelId);

        const stRes = await api.get(`/parcels/${parcelId}/soil-tests`);
        if (stRes.data?.success) setSoilTests(stRes.data.soilTests);
      } else {
        setParcels([]);
        setSelectedParcelId('');
        setSoilTests([]);
      }
    } catch (err) {
      console.warn('Soil tests load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentFarm]);

  const handleSelectParcel = async (pId: string) => {
    setSelectedParcelId(pId);
    try {
      const stRes = await api.get(`/parcels/${pId}/soil-tests`);
      if (stRes.data?.success) setSoilTests(stRes.data.soilTests);
    } catch (err) {
      console.warn('Error loading parcel soil test:', err);
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/parcels/soil-tests', {
        ...testForm,
        parcel_id: testForm.parcel_id || selectedParcelId,
        ph_level: parseFloat(testForm.ph_level),
        nitrogen_ppm: parseFloat(testForm.nitrogen_ppm || '0'),
        phosphorus_ppm: parseFloat(testForm.phosphorus_ppm || '0'),
        potassium_ppm: parseFloat(testForm.potassium_ppm || '0'),
        organic_matter_pct: parseFloat(testForm.organic_matter_pct || '0')
      });

      if (res.data?.success) {
        setShowAddModal(false);
        handleSelectParcel(testForm.parcel_id || selectedParcelId);
      }
    } catch (err: any) {
      alert('Failed to save soil test: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Layers className="w-4 h-4" />
            <span>Soil Chemical & Physical Analysis</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Intelligent Soil Fertility Management
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            pH levels, N-P-K nutrient balances, organic matter %, and agronomic lime recommendations
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <select
            value={selectedParcelId}
            onChange={(e) => handleSelectParcel(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-forest-500 outline-none bg-slate-50"
          >
            {parcels.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.parcel_code})</option>
            ))}
          </select>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lab Test</span>
          </button>
        </div>
      </div>

      {/* Tests Grid */}
      <div className="space-y-4">
        {soilTests.map((test) => (
          <div key={test.id} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <FlaskConical className="w-5 h-5 text-forest-600" />
                <div>
                  <h3 className="font-bold text-sm text-slate-800">
                    Laboratory Analysis: {test.laboratory_name}
                  </h3>
                  <span className="text-xs text-slate-400">
                    Sampled on {new Date(test.test_date).toLocaleDateString()} • {test.parcel_name}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {(() => {
                  const ph = Number(test.ph_level);
                  const phLabel = Number.isNaN(ph) ? '' : ph < 5.5 ? '(Acidic - Lime needed)' : ph > 7.5 ? '(Alkaline)' : '(Optimum)';
                  const phClass = !Number.isNaN(ph) && (ph < 5.5 || ph > 7.5)
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                  return (
                    <div className={`flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-black border ${phClass}`}>
                      <span>Soil pH: {test.ph_level ?? 'N/A'}</span>
                      {phLabel && <span className="text-[10px] font-semibold">{phLabel}</span>}
                    </div>
                  );
                })()}
                <RecordActions
                  entity="soil_tests"
                  record={test}
                  fields={SOIL_TEST_FIELDS}
                  label={`Soil Test ${test.laboratory_name || ''}`}
                  onChanged={loadData}
                />
              </div>
            </div>

            {/* Nutrients Breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Available Nitrogen (N)</span>
                <span className="text-lg font-black text-slate-800">{test.nitrogen_ppm ?? 0} ppm</span>
                <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
                  {Number(test.nitrogen_ppm) >= 30 ? 'Sufficient' : Number(test.nitrogen_ppm) >= 15 ? 'Moderate' : 'Low'}
                </span>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Phosphorus (P)</span>
                <span className="text-lg font-black text-slate-800">{test.phosphorus_ppm ?? 0} ppm</span>
                <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
                  {Number(test.phosphorus_ppm) >= 20 ? 'Sufficient' : Number(test.phosphorus_ppm) >= 10 ? 'Moderate' : 'Low'}
                </span>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Potassium (K)</span>
                <span className="text-lg font-black text-slate-800">{test.potassium_ppm ?? 0} ppm</span>
                <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
                  {Number(test.potassium_ppm) >= 120 ? 'Sufficient' : Number(test.potassium_ppm) >= 60 ? 'Moderate' : 'Low'}
                </span>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Organic Matter %</span>
                <span className="text-lg font-black text-slate-800">{test.organic_matter_pct ?? 0}%</span>
                <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
                  {Number(test.organic_matter_pct) >= 2.0 ? 'Healthy humus' : Number(test.organic_matter_pct) >= 1.0 ? 'Moderate' : 'Low'}
                </span>
              </div>
            </div>

            {/* AI Recommendation */}
            <div className="p-4 rounded-2xl bg-forest-50/70 border border-forest-100 text-xs text-forest-900">
              <div className="flex items-center space-x-1.5 font-bold mb-1">
                <Sparkles className="w-4 h-4 text-forest-700" />
                <span>Agronomic Recommendation & Fertilizer Formulation:</span>
              </div>
              <p className="leading-relaxed">{test.recommendation_notes}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Record Soil Laboratory Test</h2>
            <p className="text-xs text-slate-400 mb-4">Input certified lab assay results.</p>

            <form onSubmit={handleCreateTest} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Field Parcel</label>
                  <select
                    value={testForm.parcel_id || selectedParcelId}
                    onChange={(e) => setTestForm({ ...testForm, parcel_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    {parcels.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Test Date</label>
                  <input
                    type="date"
                    required
                    value={testForm.test_date}
                    onChange={(e) => setTestForm({ ...testForm, test_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Laboratory Name</label>
                <input
                  type="text"
                  required
                  value={testForm.laboratory_name}
                  onChange={(e) => setTestForm({ ...testForm, laboratory_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">pH Level *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={testForm.ph_level}
                    onChange={(e) => setTestForm({ ...testForm, ph_level: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nitrogen (ppm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={testForm.nitrogen_ppm}
                    onChange={(e) => setTestForm({ ...testForm, nitrogen_ppm: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phosphorus (ppm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={testForm.phosphorus_ppm}
                    onChange={(e) => setTestForm({ ...testForm, phosphorus_ppm: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Potassium (ppm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={testForm.potassium_ppm}
                    onChange={(e) => setTestForm({ ...testForm, potassium_ppm: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Organic Matter (%)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={testForm.organic_matter_pct}
                    onChange={(e) => setTestForm({ ...testForm, organic_matter_pct: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Agronomist Recommendation</label>
                <textarea
                  rows={2}
                  value={testForm.recommendation_notes}
                  onChange={(e) => setTestForm({ ...testForm, recommendation_notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                ></textarea>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Save Test Results
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
