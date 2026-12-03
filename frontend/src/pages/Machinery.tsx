import React, { useState, useEffect } from 'react';
import { 
  Tractor, 
  Plus, 
  Wrench, 
  Fuel, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Calendar 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { RecordActions } from '../components/common/RecordEditor';
import { MACHINERY_FIELDS } from '../components/common/recordFields';

export const Machinery: React.FC = () => {
  const { currentFarm } = useFarm();
  const [machinery, setMachinery] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState<any>(null);

  const [machForm, setMachForm] = useState({
    name: '',
    equipment_type: 'tractor',
    model: '',
    operating_hours: '0',
    fuel_type: 'diesel',
    next_service_due_hours: '250'
  });

  const [serviceForm, setServiceForm] = useState({
    service_type: 'Routine 250hr Service',
    service_date: new Date().toISOString().split('T')[0],
    service_provider: 'Farmec Zimbabwe',
    cost_usd: '450.00',
    operating_hours_at_service: '',
    parts_replaced: 'Engine oil, fuel filter, hydraulic oil',
    next_service_hours_interval: '250',
    notes: 'All filters replaced and hydraulic pressure certified'
  });

  const loadMachinery = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const res = await api.get(`/machinery?farmId=${currentFarm.id}`);
      if (res.data?.success) {
        setMachinery(res.data.machinery);
      }
    } catch (err) {
      console.warn('Machinery load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMachinery();
  }, [currentFarm]);

  const handleCreateMachinery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;
    try {
      const res = await api.post('/machinery', {
        ...machForm,
        farm_id: currentFarm.id,
        operating_hours: parseFloat(machForm.operating_hours || '0'),
        next_service_due_hours: parseFloat(machForm.next_service_due_hours || '0')
      });
      if (res.data?.success) {
        setShowAddModal(false);
        loadMachinery();
      }
    } catch (err: any) {
      alert('Failed to register machine: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRecordService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMachine) return;
    try {
      const res = await api.post('/machinery/maintenance', {
        ...serviceForm,
        machinery_id: selectedMachine.id,
        cost_usd: parseFloat(serviceForm.cost_usd || '0'),
        operating_hours_at_service: parseFloat(serviceForm.operating_hours_at_service || selectedMachine.operating_hours)
      });
      if (res.data?.success) {
        setShowServiceModal(false);
        alert('Machinery maintenance recorded! Operating condition updated and expense posted.');
        loadMachinery();
      }
    } catch (err: any) {
      alert('Failed to record maintenance: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Tractor className="w-4 h-4" />
            <span>Farm Machinery & Equipment Fleet</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Tractors, Implements & Center Pivots
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Operating hour tracking, maintenance schedules, diesel logs, and repair histories
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Equipment</span>
        </button>
      </div>

      {/* Machinery Fleet Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {machinery.map((m) => {
          const hours = parseFloat(m.operating_hours || '0');
          const nextDue = parseFloat(m.next_service_due_hours || '0');
          const isServiceDue = m.current_condition === 'needs_service' || (nextDue > 0 && hours >= nextDue - 25);

          return (
            <div
              key={m.id}
              className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:border-forest-400 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="font-extrabold text-xs text-forest-700 bg-forest-50 px-2 py-0.5 rounded border border-forest-100 uppercase">
                    {m.equipment_type?.replace('_', ' ')}
                  </span>
                  <div className="flex items-center space-x-2">
                    <StatusBadge status={m.current_condition} size="sm" />
                    <RecordActions 
                      entity="machinery" 
                      record={m} 
                      fields={MACHINERY_FIELDS} 
                      label={m.name} 
                      onChanged={loadMachinery} 
                    />
                  </div>
                </div>

                <h3 className="font-black text-base text-slate-800 mt-3">{m.name}</h3>
                <span className="text-xs text-slate-400 block mt-0.5">{m.model || 'Standard OEM Specs'}</span>

                <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Hours</span>
                    <span className="text-sm font-black text-slate-800">{hours} hrs</span>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Next Service</span>
                    <span className={`text-sm font-black ${isServiceDue ? 'text-rose-600' : 'text-slate-800'}`}>
                      {nextDue ? `${nextDue} hrs` : 'N/A'}
                    </span>
                  </div>
                </div>

                {isServiceDue && (
                  <div className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>Scheduled maintenance interval reached!</span>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400">Fuel: {m.fuel_type}</span>
                <button
                  onClick={() => {
                    setSelectedMachine(m);
                    setServiceForm({
                      ...serviceForm,
                      operating_hours_at_service: m.operating_hours
                    });
                    setShowServiceModal(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-700 font-bold text-xs flex items-center space-x-1"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Log Service</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Machinery Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Add Farm Machinery</h2>
            <p className="text-xs text-slate-400 mb-4">Register tractor, pump, or implement.</p>

            <form onSubmit={handleCreateMachinery} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Equipment Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Deere 6120M Heavy Utility Tractor"
                  value={machForm.name}
                  onChange={(e) => setMachForm({ ...machForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Equipment Type</label>
                  <select
                    value={machForm.equipment_type}
                    onChange={(e) => setMachForm({ ...machForm, equipment_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="tractor">Tractor</option>
                    <option value="sprayer">Boom Sprayer</option>
                    <option value="planter">Precision Planter</option>
                    <option value="irrigation_pivot">Center Pivot</option>
                    <option value="pump">Water Pump</option>
                    <option value="bakkie">Field Vehicle / Bakkie</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Model / Serial</label>
                  <input
                    type="text"
                    placeholder="e.g. 6120M 4WD Cab"
                    value={machForm.model}
                    onChange={(e) => setMachForm({ ...machForm, model: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Operating Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="e.g. 1420"
                    value={machForm.operating_hours}
                    onChange={(e) => setMachForm({ ...machForm, operating_hours: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Next Service Due Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="e.g. 1500"
                    value={machForm.next_service_due_hours}
                    onChange={(e) => setMachForm({ ...machForm, next_service_due_hours: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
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
                  Save Equipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Maintenance Modal */}
      {showServiceModal && selectedMachine && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">
              Service Log: {selectedMachine.name}
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Recording service resets condition to 'good' and registers equipment expense.
            </p>

            <form onSubmit={handleRecordService} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Service Type *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 500-Hour Full Major Service"
                  value={serviceForm.service_type}
                  onChange={(e) => setServiceForm({ ...serviceForm, service_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Date *</label>
                  <input
                    type="date"
                    required
                    value={serviceForm.service_date}
                    onChange={(e) => setServiceForm({ ...serviceForm, service_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cost (USD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 680.00"
                    value={serviceForm.cost_usd}
                    onChange={(e) => setServiceForm({ ...serviceForm, cost_usd: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Parts Replaced</label>
                <input
                  type="text"
                  placeholder="e.g. Engine oil, air filter, fuel filter"
                  value={serviceForm.parts_replaced}
                  onChange={(e) => setServiceForm({ ...serviceForm, parts_replaced: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowServiceModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Confirm & Post Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
