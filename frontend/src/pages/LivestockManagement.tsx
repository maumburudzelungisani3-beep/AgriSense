import React, { useState, useEffect } from 'react';
import { 
  Beef, 
  Plus, 
  Activity, 
  AlertTriangle, 
  ShieldCheck, 
  Calendar, 
  Milk, 
  Egg, 
  ChevronRight 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { RecordActions } from '../components/common/RecordEditor';
import { LIVESTOCK_FIELDS } from '../components/common/recordFields';

export const LivestockManagement: React.FC = () => {
  const { currentFarm } = useFarm();
  const [livestock, setLivestock] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddAnimalModal, setShowAddAnimalModal] = useState(false);
  const [showHealthModal, setShowHealthModal] = useState(false);
  const [selectedAnimal, setSelectedAnimal] = useState<any>(null);

  const [animalForm, setAnimalForm] = useState({
    tag_number: '',
    species: 'cattle',
    breed: 'Brahman Cross',
    birth_date: '2023-01-15',
    gender: 'Female',
    current_weight_kg: '480',
    current_pen: 'Pasture Camp 1'
  });

  const [healthForm, setHealthForm] = useState({
    event_type: 'vaccination',
    event_date: new Date().toISOString().split('T')[0],
    medication_name: 'Anthrax / Blackleg Booster',
    dosage: '5ml Subcutaneous',
    administered_by: 'Farm Veterinary Officer',
    withdrawal_period_days: '0',
    cost_usd: '15.00',
    notes: 'Routine quarterly booster injection'
  });

  const loadLivestock = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const res = await api.get(`/livestock?farmId=${currentFarm.id}`);
      if (res.data?.success) {
        setLivestock(res.data.livestock);
      }
    } catch (err) {
      console.warn('Livestock load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLivestock();
  }, [currentFarm]);

  const handleCreateAnimal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;
    try {
      const res = await api.post('/livestock', {
        ...animalForm,
        farm_id: currentFarm.id,
        current_weight_kg: parseFloat(animalForm.current_weight_kg)
      });
      if (res.data?.success) {
        setShowAddAnimalModal(false);
        loadLivestock();
      }
    } catch (err: any) {
      alert('Failed to register animal: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRecordHealth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAnimal) return;
    try {
      const res = await api.post('/livestock/health', {
        ...healthForm,
        animal_id: selectedAnimal.id,
        withdrawal_period_days: parseInt(healthForm.withdrawal_period_days || '0'),
        cost_usd: parseFloat(healthForm.cost_usd || '0')
      });
      if (res.data?.success) {
        setShowHealthModal(false);
        alert('Health treatment recorded! Veterinary withdrawal period and expense logged.');
        loadLivestock();
      }
    } catch (err: any) {
      alert('Failed to log health event: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Beef className="w-4 h-4" />
            <span>Livestock & Herd Operations</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Animal Health, Breeding & Production
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Ear tag registration, veterinary withdrawal monitoring, and daily dairy/egg output
          </p>
        </div>

        <button
          onClick={() => setShowAddAnimalModal(true)}
          className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Animal</span>
        </button>
      </div>

      {/* Animals Directory Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Tag Number</th>
                <th className="py-3.5 px-4">Species & Breed</th>
                <th className="py-3.5 px-4">Gender & Pen</th>
                <th className="py-3.5 px-4">Weight</th>
                <th className="py-3.5 px-4">Health Status</th>
                <th className="py-3.5 px-4">Withdrawal Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {livestock.map((animal) => (
                <tr key={animal.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4 font-black text-slate-800">
                    {animal.tag_number}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-800 block capitalize">{animal.species}</span>
                    <span className="text-[11px] text-slate-500">{animal.breed}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-medium text-slate-700 block">{animal.gender}</span>
                    <span className="text-[11px] text-slate-400">{animal.current_pen || 'Main Pen'}</span>
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800">
                    {animal.current_weight_kg ? `${animal.current_weight_kg} kg` : 'N/A'}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={animal.health_status} size="sm" />
                  </td>
                  <td className="py-3 px-4">
                    {(() => {
                      const today = new Date().toISOString().split('T')[0];
                      const activeWithdrawal = (animal.health_records || []).find(
                        (hr: any) => hr.withdrawal_end_date && String(hr.withdrawal_end_date).split('T')[0] >= today
                      );
                      if (activeWithdrawal) {
                        return (
                          <span className="inline-flex items-center text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                            Withhold until {new Date(activeWithdrawal.withdrawal_end_date).toLocaleDateString()}
                          </span>
                        );
                      }
                      return (
                        <span className="inline-flex items-center text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                          Zero Residue (Safe)
                        </span>
                      );
                    })()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => {
                          setSelectedAnimal(animal);
                          setShowHealthModal(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-forest-50 hover:bg-forest-100 text-forest-700 font-bold text-[11px]"
                      >
                        Log Treatment
                      </button>
                      <RecordActions 
                        entity="livestock" 
                        record={animal} 
                        fields={LIVESTOCK_FIELDS} 
                        label={animal.tag_number} 
                        onChanged={loadLivestock} 
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Animal Modal */}
      {showAddAnimalModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Register Livestock Animal</h2>
            <p className="text-xs text-slate-400 mb-4">Add a new animal into the farm livestock registry.</p>

            <form onSubmit={handleCreateAnimal} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ear Tag Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. COW-MZ-092"
                  value={animalForm.tag_number}
                  onChange={(e) => setAnimalForm({ ...animalForm, tag_number: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Species</label>
                  <select
                    value={animalForm.species}
                    onChange={(e) => setAnimalForm({ ...animalForm, species: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="cattle">Beef Cattle</option>
                    <option value="dairy">Dairy Cattle</option>
                    <option value="goat">Boer Goat</option>
                    <option value="sheep">Dorper Sheep</option>
                    <option value="pig">Pig</option>
                    <option value="poultry">Poultry</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Breed *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Brahman Cross"
                    value={animalForm.breed}
                    onChange={(e) => setAnimalForm({ ...animalForm, breed: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                  <select
                    value={animalForm.gender}
                    onChange={(e) => setAnimalForm({ ...animalForm, gender: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Castrated">Castrated</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Weight (kg)</label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="e.g. 520"
                    value={animalForm.current_weight_kg}
                    onChange={(e) => setAnimalForm({ ...animalForm, current_weight_kg: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Paddock / Pen</label>
                <input
                  type="text"
                  placeholder="e.g. Paddock 3 or Dairy Milking Shed"
                  value={animalForm.current_pen}
                  onChange={(e) => setAnimalForm({ ...animalForm, current_pen: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddAnimalModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Save Animal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Health Treatment Modal */}
      {showHealthModal && selectedAnimal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">
              Log Health Record: #{selectedAnimal.tag_number}
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Recording an injection or medication automatically updates withdrawal dates and veterinary expenses.
            </p>

            <form onSubmit={handleRecordHealth} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Treatment Type</label>
                  <select
                    value={healthForm.event_type}
                    onChange={(e) => setHealthForm({ ...healthForm, event_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="vaccination">Vaccination</option>
                    <option value="deworming">Deworming</option>
                    <option value="treatment">Antibiotic / Disease Treatment</option>
                    <option value="checkup">Veterinary Checkup</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={healthForm.event_date}
                    onChange={(e) => setHealthForm({ ...healthForm, event_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Medication Name & Active Ingredient *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Terramycin LA 20%"
                  value={healthForm.medication_name}
                  onChange={(e) => setHealthForm({ ...healthForm, medication_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Dosage</label>
                  <input
                    type="text"
                    placeholder="e.g. 25ml IM"
                    value={healthForm.dosage}
                    onChange={(e) => setHealthForm({ ...healthForm, dosage: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Withdrawal Days (Meat/Milk)</label>
                  <input
                    type="number"
                    placeholder="e.g. 14"
                    value={healthForm.withdrawal_period_days}
                    onChange={(e) => setHealthForm({ ...healthForm, withdrawal_period_days: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowHealthModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Save & Update Ledgers
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
