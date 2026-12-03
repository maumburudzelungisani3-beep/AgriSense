import React, { useState, useEffect } from 'react';
import { 
  QrCode, 
  Plus, 
  Calendar, 
  Layers, 
  CheckCircle2, 
  ExternalLink, 
  Printer, 
  ShieldCheck, 
  Sparkles, 
  Warehouse 
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { RecordActions } from '../components/common/RecordEditor';
import { HARVEST_FIELDS } from '../components/common/recordFields';

export const HarvestsTraceability: React.FC = () => {
  const { currentFarm } = useFarm();
  const [harvests, setHarvests] = useState<any[]>([]);
  const [cycles, setCycles] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<any>(null);

  const [harvestForm, setHarvestForm] = useState({
    crop_cycle_id: '',
    harvest_date: new Date().toISOString().split('T')[0],
    quantity_kg: '',
    quality_grade: 'Grade A Export',
    post_harvest_loss_kg: '0',
    storage_warehouse_id: '',
    notes: 'Hand harvested and sorted in field'
  });

  const loadData = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const [hRes, cRes, wRes] = await Promise.all([
        api.get(`/harvests?farmId=${currentFarm.id}`),
        api.get(`/crops/cycles?farmId=${currentFarm.id}`),
        api.get(`/warehouses?farmId=${currentFarm.id}`)
      ]);

      if (hRes.data?.success) setHarvests(hRes.data.harvests);
      if (cRes.data?.success) setCycles(cRes.data.cropCycles);
      if (wRes.data?.success) setWarehouses(wRes.data.warehouses);
    } catch (err) {
      console.warn('Harvests load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentFarm]);

  const handleRecordHarvest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm || !harvestForm.crop_cycle_id) return;

    const matchedCycle = cycles.find(c => c.id === harvestForm.crop_cycle_id);
    if (!matchedCycle) return;

    try {
      const res = await api.post('/harvests', {
        ...harvestForm,
        farm_id: currentFarm.id,
        parcel_id: matchedCycle.parcel_id,
        quantity_kg: parseFloat(harvestForm.quantity_kg),
        post_harvest_loss_kg: parseFloat(harvestForm.post_harvest_loss_kg || '0')
      });

      if (res.data?.success) {
        setShowAddModal(false);
        alert(`Harvest recorded! Batch ${res.data.batch?.batch_number} created with QR traceability code.`);
        loadData();
      }
    } catch (err: any) {
      alert('Failed to record harvest: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <QrCode className="w-4 h-4" />
            <span>Produce Traceability & Batch Certification</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Harvest Records & Farm-to-Fork QR Tracking
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Every harvested lot receives a cryptographic QR code linking crop, soil, treatments and warehouse intake
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Record New Harvest</span>
        </button>
      </div>

      {/* Harvests Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Batch ID & QR</th>
                <th className="py-3.5 px-4">Crop & Variety</th>
                <th className="py-3.5 px-4">Field Parcel</th>
                <th className="py-3.5 px-4">Harvest Date</th>
                <th className="py-3.5 px-4">Harvested Quantity</th>
                <th className="py-3.5 px-4">Quality Grade</th>
                <th className="py-3.5 px-4">Storage Location</th>
                <th className="py-3.5 px-4 text-right">QR Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {harvests.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4 font-black text-slate-800">
                    <span className="block">{h.batch_number || 'BATCH-PENDING'}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{h.qr_code_identifier}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-800 block">{h.crop_name}</span>
                    <span className="text-[11px] text-slate-500">{h.variety_name}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-medium">
                    {h.parcel_name}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {new Date(h.harvest_date).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {(parseFloat(h.quantity_kg) / 1000.0).toFixed(2)} tonnes
                    <span className="text-[10px] text-slate-400 block font-normal">({h.quantity_kg} kg)</span>
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={h.quality_grade || 'Grade A'} size="sm" />
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-medium">
                    {h.warehouse_name || 'Central Silo'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => setSelectedBatch(h)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] inline-flex items-center space-x-1"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>View QR</span>
                      </button>
                      <RecordActions 
                        entity="harvests" 
                        record={h} 
                        fields={HARVEST_FIELDS} 
                        label={`${h.crop_name} (${h.parcel_name})`} 
                        onChanged={loadData} 
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Harvest Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Record Crop Harvest</h2>
            <p className="text-xs text-slate-400 mb-4">
              Log harvested produce, generate cryptographic QR batch code and assign storage.
            </p>

            <form onSubmit={handleRecordHarvest} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Planted Crop Field *</label>
                <select
                  required
                  value={harvestForm.crop_cycle_id}
                  onChange={(e) => setHarvestForm({ ...harvestForm, crop_cycle_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                >
                  <option value="">Select Field & Crop</option>
                  {cycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.crop_name} ({c.variety_name}) - {c.parcel_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Harvest Date *</label>
                  <input
                    type="date"
                    required
                    value={harvestForm.harvest_date}
                    onChange={(e) => setHarvestForm({ ...harvestForm, harvest_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gross Quantity (kg) *</label>
                  <input
                    type="number"
                    step="1"
                    required
                    placeholder="e.g. 8500"
                    value={harvestForm.quantity_kg}
                    onChange={(e) => setHarvestForm({ ...harvestForm, quantity_kg: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quality Grade</label>
                  <select
                    value={harvestForm.quality_grade}
                    onChange={(e) => setHarvestForm({ ...harvestForm, quality_grade: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="Grade A Export">Grade A Export Choice</option>
                    <option value="Grade B Standard">Grade B Commercial Standard</option>
                    <option value="Processing Grade">Processing / Cannery Grade</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Storage Warehouse</label>
                  <select
                    value={harvestForm.storage_warehouse_id}
                    onChange={(e) => setHarvestForm({ ...harvestForm, storage_warehouse_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="">Select Storage</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>{w.name} ({w.facility_type})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sorting Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Grade A packed into 10kg crates with zero pest blemishes"
                  value={harvestForm.notes}
                  onChange={(e) => setHarvestForm({ ...harvestForm, notes: e.target.value })}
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
                  Confirm Harvest & Generate QR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View QR Code & Batch Passport Modal */}
      {selectedBatch && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 text-center">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
                <QRCodeSVG
                  value={`${window.location.origin}/traceability/${selectedBatch.traceability_token || selectedBatch.qr_code_identifier}`}
                  size={180}
                  level="H"
                />
              </div>
            </div>

            <span className="text-xs font-bold text-forest-700 bg-forest-50 px-2 py-0.5 rounded border border-forest-100">
              {selectedBatch.batch_number}
            </span>

            <h3 className="font-black text-lg text-slate-800 mt-2">
              {selectedBatch.crop_name} ({selectedBatch.variety_name})
            </h3>
            <p className="text-xs text-slate-500">
              Harvested on {new Date(selectedBatch.harvest_date).toLocaleDateString()} from {selectedBatch.parcel_name}
            </p>

            <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100 text-left text-xs space-y-1">
              <p><span className="font-semibold text-slate-400">Quality Grade:</span> {selectedBatch.quality_grade}</p>
              <p><span className="font-semibold text-slate-400">Warehouse:</span> {selectedBatch.warehouse_name || 'Central Silo'}</p>
              <p><span className="font-semibold text-slate-400">Farm:</span> {currentFarm.name}</p>
            </div>

            <div className="flex space-x-2 mt-5">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center space-x-1"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print QR Tag</span>
              </button>
              <button
                onClick={() => setSelectedBatch(null)}
                className="flex-1 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
