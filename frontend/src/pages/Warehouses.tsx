import React, { useState, useEffect } from 'react';
import { 
  Warehouse as WarehouseIcon, 
  Plus, 
  Layers, 
  TrendingUp, 
  AlertTriangle, 
  ArrowDownRight, 
  ArrowUpRight 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { RecordActions } from '../components/common/RecordEditor';
import { WAREHOUSE_FIELDS } from '../components/common/recordFields';

export const Warehouses: React.FC = () => {
  const { currentFarm } = useFarm();
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  const [whForm, setWhForm] = useState({
    name: '',
    facility_type: 'silo',
    capacity_tonnes: '',
    address_location: 'Central Compound',
    manager_name: ''
  });

  const loadWarehouses = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const res = await api.get(`/warehouses?farmId=${currentFarm.id}`);
      if (res.data?.success) {
        setWarehouses(res.data.warehouses);
        setTransactions(res.data.recentTransactions);
      }
    } catch (err) {
      console.warn('Warehouses load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWarehouses();
  }, [currentFarm]);

  const handleCreateWh = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;
    try {
      const res = await api.post('/warehouses', {
        ...whForm,
        farm_id: currentFarm.id,
        capacity_tonnes: parseFloat(whForm.capacity_tonnes)
      });
      if (res.data?.success) {
        setShowAddModal(false);
        loadWarehouses();
      }
    } catch (err: any) {
      alert('Failed to add warehouse: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <WarehouseIcon className="w-4 h-4" />
            <span>Produce Storage & Inventory Hub</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Warehouses, Grain Silos & Cold Storage
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Aerated grain silos, packhouses, climate-controlled cold storage, and spoilage control
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Storage Facility</span>
        </button>
      </div>

      {/* Warehouses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {warehouses.map((wh) => {
          const utilPct = parseFloat(wh.current_utilization_pct || '0');
          return (
            <div
              key={wh.id}
              className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:border-forest-400 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="font-extrabold text-xs text-forest-700 bg-forest-50 px-2 py-0.5 rounded border border-forest-100 uppercase">
                    {wh.facility_type?.replace('_', ' ')}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-700">{wh.capacity_tonnes} tonnes cap</span>
                    <RecordActions 
                      entity="warehouses" 
                      record={wh} 
                      fields={WAREHOUSE_FIELDS} 
                      label={wh.name} 
                      onChanged={loadWarehouses} 
                    />
                  </div>
                </div>

                <h3 className="font-black text-base text-slate-800 mt-3">{wh.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Manager: {wh.manager_name || 'Assigned Supervisor'}</p>

                {/* Utilization Bar */}
                <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-500 font-medium">Capacity Utilization</span>
                    <span className="font-bold text-slate-800">{utilPct}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full ${utilPct > 85 ? 'bg-rose-500' : utilPct > 60 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(utilPct, 100)}%` }}
                    ></div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div className="bg-slate-50 p-2 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Stored Lots</span>
                    <span className="font-black text-slate-800">{wh.stored_batches_count || 0} batches</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Current Weight</span>
                    <span className="font-black text-slate-800">{parseFloat(wh.current_stored_tonnes || 0).toFixed(1)} tonnes</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
                Location: {wh.address_location || 'Main Farm Yard'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Add Storage Facility</h2>
            <p className="text-xs text-slate-400 mb-4">Register a silo, shed, or cold room.</p>

            <form onSubmit={handleCreateWh} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Facility Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Grain Aerated Silo #2"
                  value={whForm.name}
                  onChange={(e) => setWhForm({ ...whForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Facility Type</label>
                  <select
                    value={whForm.facility_type}
                    onChange={(e) => setWhForm({ ...whForm, facility_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="silo">Grain Silo</option>
                    <option value="cold_storage">Cold Storage</option>
                    <option value="shed">Dry Seed / Storage Shed</option>
                    <option value="packhouse">Grading & Packhouse</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Capacity (Tonnes) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 500"
                    value={whForm.capacity_tonnes}
                    onChange={(e) => setWhForm({ ...whForm, capacity_tonnes: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Manager In Charge</label>
                <input
                  type="text"
                  placeholder="e.g. Tendai Mutsvangwa"
                  value={whForm.manager_name}
                  onChange={(e) => setWhForm({ ...whForm, manager_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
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
                  Save Facility
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
