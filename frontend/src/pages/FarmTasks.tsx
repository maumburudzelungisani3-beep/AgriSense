import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, 
  Plus, 
  Calendar, 
  Clock, 
  User, 
  CheckCircle2, 
  Filter 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { RecordActions } from '../components/common/RecordEditor';
import { TASK_FIELDS } from '../components/common/recordFields';

export const FarmTasks: React.FC = () => {
  const { currentFarm } = useFarm();
  const [tasks, setTasks] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [parcels, setParcels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    category: 'crop',
    parcel_id: '',
    assigned_to_worker_id: '',
    priority: 'medium',
    due_date: new Date().toISOString().split('T')[0]
  });

  const loadTasks = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const url = statusFilter
        ? `/tasks?farmId=${currentFarm.id}&status=${statusFilter}`
        : `/tasks?farmId=${currentFarm.id}`;
      const [tRes, wRes, pRes] = await Promise.all([
        api.get(url),
        api.get(`/labour/workers?farmId=${currentFarm.id}`),
        api.get(`/parcels?farmId=${currentFarm.id}`)
      ]);

      if (tRes.data?.success) setTasks(tRes.data.tasks);
      if (wRes.data?.success) setWorkers(wRes.data.workers);
      if (pRes.data?.success) setParcels(pRes.data.parcels);
    } catch (err) {
      console.warn('Tasks load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [currentFarm, statusFilter]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;
    try {
      const res = await api.post('/tasks', {
        ...taskForm,
        farm_id: currentFarm.id,
        parcel_id: taskForm.parcel_id || null,
        assigned_to_worker_id: taskForm.assigned_to_worker_id || null
      });
      if (res.data?.success) {
        setShowAddModal(false);
        setTaskForm({
          title: '',
          description: '',
          category: 'crop',
          parcel_id: '',
          assigned_to_worker_id: '',
          priority: 'medium',
          due_date: new Date().toISOString().split('T')[0]
        });
        loadTasks();
      }
    } catch (err: any) {
      alert('Failed to create task: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      loadTasks();
    } catch (err: any) {
      alert('Failed to update status: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <CheckSquare className="w-4 h-4" />
            <span>Field Activity Dispatch & Execution</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Farm Tasks & Assignments
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Assign operations to workers, set deadlines, and track field completion
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-forest-500 outline-none bg-slate-50"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Task Title & Details</th>
                <th className="py-3 px-4">Field Parcel</th>
                <th className="py-3 px-4">Assigned Worker</th>
                <th className="py-3 px-4">Deadline</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-800 block">{task.title}</span>
                    <span className="text-[11px] text-slate-500">{task.description}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-medium">
                    {task.parcel_name || 'General Farm'}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    {task.assigned_worker_name || 'Unassigned'}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {new Date(task.due_date).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={task.priority} size="sm" />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={task.status} size="sm" />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      {task.status !== 'completed' ? (
                        <button
                          onClick={() => handleStatusChange(task.id, 'completed')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center space-x-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Done</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-semibold">Completed</span>
                      )}
                      <RecordActions 
                        entity="tasks" 
                        record={task} 
                        fields={TASK_FIELDS} 
                        label={task.title} 
                        onChanged={loadTasks} 
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Create Farm Task</h2>
            <p className="text-xs text-slate-400 mb-4">Assign work to operators and set completion targets.</p>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apply top dressing on North Pivot Maize"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Instructions, chemical ratios or machinery to use..."
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target Field / Parcel</label>
                  <select
                    value={taskForm.parcel_id}
                    onChange={(e) => setTaskForm({ ...taskForm, parcel_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="">Farm General / Yard</option>
                    {parcels.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} ({p.parcel_code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Assign Worker</label>
                  <select
                    value={taskForm.assigned_to_worker_id}
                    onChange={(e) => setTaskForm({ ...taskForm, assigned_to_worker_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="">Unassigned</option>
                    {workers.map((w) => (
                      <option key={w.id} value={w.id}>{w.full_name} ({w.role_title})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={taskForm.due_date}
                    onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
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
                  Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
