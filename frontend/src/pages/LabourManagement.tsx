import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Calendar, 
  Clock, 
  DollarSign, 
  CheckCircle2, 
  ShieldCheck, 
  FileText 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { useCurrency } from '../context/CurrencyContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { RecordActions } from '../components/common/RecordEditor';
import { WORKER_FIELDS } from '../components/common/recordFields';

export const LabourManagement: React.FC = () => {
  const { currentFarm } = useFarm();
  const { formatMoney } = useCurrency();
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState<any>(null);

  const [workerForm, setWorkerForm] = useState({
    full_name: '',
    role_title: 'General Hand',
    employment_type: 'permanent',
    phone: '',
    national_id: '',
    daily_rate_usd: '15.00',
    monthly_salary_usd: '350.00',
    date_hired: new Date().toISOString().split('T')[0]
  });

  const [attForm, setAttForm] = useState({
    date: new Date().toISOString().split('T')[0],
    hours_worked: '8.0',
    overtime_hours: '0',
    status: 'present',
    notes: 'Regular field operations'
  });

  const loadWorkers = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const res = await api.get(`/labour/workers?farmId=${currentFarm.id}`);
      if (res.data?.success) {
        setWorkers(res.data.workers);
      }
    } catch (err) {
      console.warn('Labour load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkers();
  }, [currentFarm]);

  const handleCreateWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;
    try {
      const res = await api.post('/labour/workers', {
        ...workerForm,
        farm_id: currentFarm.id,
        daily_rate_usd: parseFloat(workerForm.daily_rate_usd || '0'),
        monthly_salary_usd: parseFloat(workerForm.monthly_salary_usd || '0')
      });
      if (res.data?.success) {
        setShowAddModal(false);
        loadWorkers();
      }
    } catch (err: any) {
      alert('Failed to register worker: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRecordAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorker) return;
    try {
      const res = await api.post('/labour/attendance', {
        worker_id: selectedWorker.id,
        ...attForm,
        hours_worked: parseFloat(attForm.hours_worked || '8'),
        overtime_hours: parseFloat(attForm.overtime_hours || '0')
      });
      if (res.data?.success) {
        setShowAttendanceModal(false);
        alert('Daily attendance recorded!');
        loadWorkers();
      }
    } catch (err: any) {
      alert('Failed to record attendance: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Users className="w-4 h-4" />
            <span>Workforce Management & Human Resources</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Farm Workers & Attendance
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Tractor operators, supervisors, irrigation scouts, daily rosters, and wage tracking
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Worker</span>
        </button>
      </div>

      {/* Workers Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Worker Name</th>
                <th className="py-3 px-4">Role Title</th>
                <th className="py-3 px-4">Employment Type</th>
                <th className="py-3 px-4">Contact Phone</th>
                <th className="py-3 px-4">Monthly Rate</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
                <th className="py-3 px-4 text-right">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {workers.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-800">
                    <span className="block">{w.full_name}</span>
                    <span className="text-[10px] text-slate-400">ID: {w.national_id || 'On File'}</span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-700">
                    {w.role_title}
                  </td>
                  <td className="py-3 px-4 capitalize text-slate-600">
                    {w.employment_type}
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-mono">
                    {w.phone || 'N/A'}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800">
                    {formatMoney(parseFloat(w.monthly_salary_usd))}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={w.status} size="sm" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <RecordActions 
                      entity="workers" 
                      record={w} 
                      fields={WORKER_FIELDS} 
                      label={w.full_name} 
                      onChanged={loadWorkers} 
                    />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedWorker(w);
                        setShowAttendanceModal(true);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-forest-50 hover:bg-forest-100 text-forest-700 font-bold text-[11px]"
                    >
                      Log Attendance
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Worker Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Register Farm Worker</h2>
            <p className="text-xs text-slate-400 mb-4">Add staff member to farm payroll and task roster.</p>

            <form onSubmit={handleCreateWorker} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Farai Moyo"
                  value={workerForm.full_name}
                  onChange={(e) => setWorkerForm({ ...workerForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Role Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tractor Operator"
                    value={workerForm.role_title}
                    onChange={(e) => setWorkerForm({ ...workerForm, role_title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Employment Type</label>
                  <select
                    value={workerForm.employment_type}
                    onChange={(e) => setWorkerForm({ ...workerForm, employment_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="permanent">Permanent Full-Time</option>
                    <option value="seasonal">Seasonal Contract</option>
                    <option value="casual">Casual / Daily Hand</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+263 77 000 0000"
                    value={workerForm.phone}
                    onChange={(e) => setWorkerForm({ ...workerForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Monthly Salary (USD)</label>
                  <input
                    type="number"
                    step="1"
                    placeholder="350"
                    value={workerForm.monthly_salary_usd}
                    onChange={(e) => setWorkerForm({ ...workerForm, monthly_salary_usd: e.target.value })}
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
                  Save Worker
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Attendance Modal */}
      {showAttendanceModal && selectedWorker && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">
              Log Attendance: {selectedWorker.full_name}
            </h2>
            <p className="text-xs text-slate-400 mb-4">{selectedWorker.role_title}</p>

            <form onSubmit={handleRecordAttendance} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={attForm.date}
                    onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={attForm.status}
                    onChange={(e) => setAttForm({ ...attForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="present">Present (Full Day)</option>
                    <option value="half_day">Half Day</option>
                    <option value="on_leave">Approved Leave</option>
                    <option value="absent">Absent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hours Worked</label>
                  <input
                    type="number"
                    step="0.5"
                    value={attForm.hours_worked}
                    onChange={(e) => setAttForm({ ...attForm, hours_worked: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Overtime Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    value={attForm.overtime_hours}
                    onChange={(e) => setAttForm({ ...attForm, overtime_hours: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAttendanceModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Save Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
