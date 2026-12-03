import React, { useState, useEffect } from 'react';
import { 
  Sprout, 
  Plus, 
  Calendar, 
  Layers, 
  CheckCircle2, 
  Clock, 
  Droplet, 
  Zap, 
  ArrowRight, 
  Filter 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { RecordActions } from '../components/common/RecordEditor';
import { CROP_CYCLE_FIELDS } from '../components/common/recordFields';

export const CropsManagement: React.FC = () => {
  const { currentFarm } = useFarm();
  const [cycles, setCycles] = useState<any[]>([]);
  const [crops, setCrops] = useState<any[]>([]);
  const [parcels, setParcels] = useState<any[]>([]);
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddActivityModal, setShowAddActivityModal] = useState(false);
  const [selectedCycle, setSelectedCycle] = useState<any>(null);

  const [activityForm, setActivityForm] = useState({
    activity_type: 'fertilization',
    activity_date: new Date().toISOString().split('T')[0],
    description: '',
    quantity_applied: '',
    unit: 'bags',
    input_item_id: '',
    labour_hours: '4',
    cost_usd: ''
  });

  const loadData = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const [cycRes, cropsRes, pRes, invRes] = await Promise.all([
        api.get(`/crops/cycles?farmId=${currentFarm.id}`),
        api.get('/crops'),
        api.get(`/parcels?farmId=${currentFarm.id}`),
        api.get(`/inventory?farmId=${currentFarm.id}`)
      ]);

      if (cycRes.data?.success) setCycles(cycRes.data.cropCycles);
      if (cropsRes.data?.success) setCrops(cropsRes.data.crops);
      if (pRes.data?.success) setParcels(pRes.data.parcels);
      if (invRes.data?.success) setInventoryItems(invRes.data.inventory);
    } catch (err) {
      console.warn('Error loading crops:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentFarm]);

  const handleRecordActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCycle) return;

    try {
      const res = await api.post('/crops/activities', {
        ...activityForm,
        crop_cycle_id: selectedCycle.id,
        parcel_id: selectedCycle.parcel_id,
        quantity_applied: activityForm.quantity_applied ? parseFloat(activityForm.quantity_applied) : null,
        labour_hours: parseFloat(activityForm.labour_hours || '0'),
        cost_usd: activityForm.cost_usd ? parseFloat(activityForm.cost_usd) : 0
      });

      if (res.data?.success) {
        setShowAddActivityModal(false);
        setActivityForm({
          activity_type: 'fertilization',
          activity_date: new Date().toISOString().split('T')[0],
          description: '',
          quantity_applied: '',
          unit: 'bags',
          input_item_id: '',
          labour_hours: '4',
          cost_usd: ''
        });
        alert('Crop activity successfully logged! Inventory and production expenses updated.');
        loadData();
      }
    } catch (err: any) {
      alert('Failed to log activity: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Sprout className="w-4 h-4" />
            <span>Crop Lifecycle & Seasonal Agronomy</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Active Crops & Growth Tracking
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Monitor growing stages, input applications, and harvest forecasts across parcels
          </p>
        </div>
      </div>

      {/* Crop Cycles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cycles.map((cycle) => (
          <div
            key={cycle.id}
            className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:border-forest-400 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="font-extrabold text-xs text-forest-700 bg-forest-50 px-2 py-0.5 rounded border border-forest-100">
                  {cycle.parcel_name}
                </span>
                <div className="flex items-center space-x-2">
                  <StatusBadge status={cycle.status} size="sm" />
                  <RecordActions 
                    entity="crop_cycles" 
                    record={cycle} 
                    fields={CROP_CYCLE_FIELDS} 
                    label={`${cycle.crop_name} (${cycle.parcel_name})`} 
                    onChanged={loadData} 
                  />
                </div>
              </div>

              <div className="mt-3">
                <h3 className="font-black text-lg text-slate-800">
                  {cycle.crop_name}
                </h3>
                <span className="text-xs text-slate-500 font-medium block">
                  Variety: <span className="font-semibold text-slate-700">{cycle.variety_name || 'Standard Hybrid'}</span>
                </span>
              </div>

              {/* Growth Stage Progress */}
              <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400 font-medium">Stage:</span>
                  <span className="font-bold text-forest-800 capitalize">
                    {cycle.current_stage?.replace('_', ' ')}
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-forest-600 h-2 rounded-full transition-all"
                    style={{
                      width: cycle.current_stage === 'flowering_tasseling' ? '65%'
                        : cycle.current_stage === 'fruiting_harvest' ? '90%'
                        : cycle.current_stage === 'ripening_curing' ? '80%'
                        : '35%'
                    }}
                  ></div>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Planting Date</span>
                  <span className="font-semibold text-slate-800">
                    {new Date(cycle.planting_date).toLocaleDateString()}
                  </span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Target Harvest</span>
                  <span className="font-semibold text-slate-800">
                    {new Date(cycle.expected_harvest_date).toLocaleDateString()}
                  </span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Field Density</span>
                  <span className="font-semibold text-slate-800">
                    {cycle.planting_density_per_ha?.toLocaleString()} /ha
                  </span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Yield Target</span>
                  <span className="font-bold text-emerald-700">
                    {cycle.target_yield_tonnes} tonnes
                  </span>
                </div>
              </div>
            </div>

            {/* Action Button */}
            <div className="mt-5 pt-3 border-t border-slate-100">
              <button
                onClick={() => {
                  setSelectedCycle(cycle);
                  setShowAddActivityModal(true);
                }}
                className="w-full py-2 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-700 font-bold text-xs flex items-center justify-center space-x-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Input / Field Activity</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Log Activity Modal */}
      {showAddActivityModal && selectedCycle && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">
              Log Field Activity: {selectedCycle.crop_name}
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Recording an activity automatically updates inventory balances and production expenses.
            </p>

            <form onSubmit={handleRecordActivity} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Activity Type *</label>
                  <select
                    value={activityForm.activity_type}
                    onChange={(e) => setActivityForm({ ...activityForm, activity_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="fertilization">Fertilization (Basal / Top Dress)</option>
                    <option value="spraying">Crop Protection Spray</option>
                    <option value="irrigation">Irrigation Cycle</option>
                    <option value="weeding">Weeding & Cultivation</option>
                    <option value="scouting">Scouting & Assessment</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Activity Date *</label>
                  <input
                    type="date"
                    required
                    value={activityForm.activity_date}
                    onChange={(e) => setActivityForm({ ...activityForm, activity_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Applied 150kg/ha AN top-dressing along rows"
                  value={activityForm.description}
                  onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              {/* Input Item deduction */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Consumable Input Item (Optional)</label>
                <select
                  value={activityForm.input_item_id}
                  onChange={(e) => setActivityForm({ ...activityForm, input_item_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                >
                  <option value="">None / Manual labour only</option>
                  {inventoryItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.item_name} (Avail: {item.current_quantity} {item.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quantity Applied</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 10"
                    value={activityForm.quantity_applied}
                    onChange={(e) => setActivityForm({ ...activityForm, quantity_applied: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cost (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 420.00"
                    value={activityForm.cost_usd}
                    onChange={(e) => setActivityForm({ ...activityForm, cost_usd: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddActivityModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Log & Update Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
