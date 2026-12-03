import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  MapPin, 
  Layers, 
  Plus, 
  CheckCircle2, 
  Eye, 
  Compass, 
  ShieldCheck, 
  Search,
  Navigation,
  Globe2,
  Trash2,
  Edit,
  X
} from 'lucide-react';
import api from '../api/client';
import { useFarm, Farm } from '../context/FarmContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { RecordActions } from '../components/common/RecordEditor';
import { FARM_FIELDS, PARCEL_FIELDS } from '../components/common/recordFields';

const ZIM_PROVINCES = [
  'Mashonaland Central',
  'Mashonaland East',
  'Mashonaland West',
  'Manicaland',
  'Midlands',
  'Masvingo',
  'Matabeleland North',
  'Matabeleland South',
  'Harare',
  'Bulawayo'
];

const FARM_TYPES = [
  { value: 'mixed', label: 'Mixed (Crops & Livestock)' },
  { value: 'crop', label: 'Crops & Grains' },
  { value: 'horticulture', label: 'Horticulture & Vegetables' },
  { value: 'livestock', label: 'Livestock & Ranching' },
  { value: 'dairy', label: 'Dairy Farm' },
  { value: 'poultry', label: 'Poultry' }
];

export const FarmsParcels: React.FC = () => {
  const { currentFarm, farms, setCurrentFarm, refreshFarms } = useFarm();
  const [parcels, setParcels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [showAddFarmModal, setShowAddFarmModal] = useState(false);
  const [showAddParcelModal, setShowAddParcelModal] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  // New Farm Form State
  const [newFarm, setNewFarm] = useState({
    name: '',
    registration_number: '',
    province: 'Mashonaland Central',
    district: '',
    ward: '',
    address: '',
    latitude: '-17.5250000',
    longitude: '30.9750000',
    total_area_hectares: '',
    farm_type: 'mixed',
    description: ''
  });

  // New Parcel Form State
  const [newParcel, setNewParcel] = useState({
    parcel_code: '',
    name: '',
    area_hectares: '',
    soil_type: 'Red Sandy Clay Loam',
    slope: 'Gentle (<2%)',
    irrigation_type: 'center_pivot'
  });

  const loadParcels = async () => {
    if (!currentFarm) {
      setParcels([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/parcels?farmId=${currentFarm.id}`);
      if (res.data?.success) {
        setParcels(res.data.parcels);
      }
    } catch (err) {
      console.warn('Error loading parcels:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadParcels();
  }, [currentFarm]);

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNewFarm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(7),
          longitude: pos.coords.longitude.toFixed(7)
        }));
        setGpsLoading(false);
      },
      (err) => {
        alert('Could not retrieve GPS coordinates: ' + err.message);
        setGpsLoading(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleCreateFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/farms', {
        ...newFarm,
        latitude: parseFloat(newFarm.latitude),
        longitude: parseFloat(newFarm.longitude),
        total_area_hectares: parseFloat(newFarm.total_area_hectares)
      });

      if (res.data?.success && res.data.farm) {
        setShowAddFarmModal(false);
        setNewFarm({
          name: '',
          registration_number: '',
          province: 'Mashonaland Central',
          district: '',
          ward: '',
          address: '',
          latitude: '-17.5250000',
          longitude: '30.9750000',
          total_area_hectares: '',
          farm_type: 'mixed',
          description: ''
        });
        await refreshFarms(res.data.farm.id);
      }
    } catch (err: any) {
      alert('Failed to register farm: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleCreateParcel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;

    try {
      const res = await api.post('/parcels', {
        ...newParcel,
        farm_id: currentFarm.id,
        area_hectares: parseFloat(newParcel.area_hectares)
      });

      if (res.data?.success) {
        setShowAddParcelModal(false);
        setNewParcel({
          parcel_code: '',
          name: '',
          area_hectares: '',
          soil_type: 'Red Sandy Clay Loam',
          slope: 'Gentle (<2%)',
          irrigation_type: 'center_pivot'
        });
        loadParcels();
      }
    } catch (err: any) {
      alert('Failed to register parcel: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Farm Switcher & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Building2 className="w-4 h-4" />
            <span>Farm & Parcel Administration</span>
          </div>
          
          {currentFarm ? (
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-slate-800">{currentFarm.name}</h1>
                <RecordActions 
                  entity="farms" 
                  record={currentFarm} 
                  fields={FARM_FIELDS} 
                  label={currentFarm.name} 
                  onChanged={refreshFarms} 
                />
              </div>
              <p className="text-slate-500 text-xs mt-0.5">
                {currentFarm.ward ? `${currentFarm.ward}, ` : ''}{currentFarm.district}, {currentFarm.province} • Total Area: {currentFarm.total_area_hectares} ha • Type: <span className="capitalize">{currentFarm.farm_type}</span>
              </p>
            </div>
          ) : (
            <div>
              <h1 className="text-2xl font-black text-slate-800">No Farm Registered Yet</h1>
              <p className="text-slate-500 text-xs mt-0.5">
                Register your commercial estate or smallholding to start tracking parcels, crops, and operations.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {farms.length > 1 && (
            <select
              value={currentFarm?.id || ''}
              onChange={(e) => {
                const selected = farms.find(f => f.id === e.target.value);
                if (selected) setCurrentFarm(selected);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none hover:border-forest-400"
            >
              {farms.map(f => (
                <option key={f.id} value={f.id}>{f.name} ({f.total_area_hectares} ha)</option>
              ))}
            </select>
          )}

          <button
            onClick={() => setShowAddFarmModal(true)}
            className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Farm</span>
          </button>

          {currentFarm && (
            <button
              onClick={() => setShowAddParcelModal(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm"
            >
              <Layers className="w-4 h-4" />
              <span>Add Field Parcel</span>
            </button>
          )}
        </div>
      </div>

      {/* When no farms exist */}
      {!currentFarm && (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
          <div className="w-16 h-16 bg-forest-50 text-forest-600 rounded-2xl flex items-center justify-center mb-4">
            <Building2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Ready to Add Your First Farm?</h2>
          <p className="text-slate-500 text-sm max-w-md mt-1 mb-6">
            Enter your farm details including province, district, total hectares, and GPS coordinates to activate GIS mapping, satellite NDVI, and AI advisory.
          </p>
          <button
            onClick={() => setShowAddFarmModal(true)}
            className="px-5 py-3 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-sm flex items-center space-x-2 transition-colors shadow-md"
          >
            <Plus className="w-5 h-5" />
            <span>Register Your Farm</span>
          </button>
        </div>
      )}

      {/* Parcels Grid */}
      {currentFarm && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center space-x-2">
              <Layers className="w-4 h-4 text-forest-600" />
              <span>Surveyed Field Parcels ({parcels.length})</span>
            </h2>
            <span className="text-xs text-slate-500">
              Cultivated: {parcels.reduce((sum, p) => sum + parseFloat(p.area_hectares || 0), 0).toFixed(1)} ha / {currentFarm.total_area_hectares} ha
            </span>
          </div>

          {parcels.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
              <Layers className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-600">No field parcels added yet for this farm.</p>
              <p className="text-xs text-slate-400 mt-1 mb-4">Divide your farm into parcels to monitor soil, crops, and irrigation.</p>
              <button
                onClick={() => setShowAddParcelModal(true)}
                className="px-4 py-2 bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold rounded-xl transition-colors"
              >
                + Register First Parcel
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {parcels.map((parcel) => (
                <div
                  key={parcel.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-forest-400 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <span className="font-extrabold text-xs text-forest-700 bg-forest-50 px-2 py-0.5 rounded-md border border-forest-100">
                        {parcel.parcel_code}
                      </span>
                      <div className="flex items-center space-x-2">
                        <StatusBadge status={parcel.current_status || 'idle'} size="sm" />
                        <RecordActions 
                          entity="parcels" 
                          record={parcel} 
                          fields={PARCEL_FIELDS} 
                          label={parcel.name} 
                          onChanged={loadParcels} 
                        />
                      </div>
                    </div>

                    <h3 className="font-bold text-base text-slate-800 mt-3">{parcel.name}</h3>

                    <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Cultivated Area</span>
                        <span className="text-sm font-black text-slate-800">{parcel.area_hectares} ha</span>
                      </div>

                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Soil pH</span>
                        <span className="text-sm font-black text-slate-800">{parcel.latest_ph || 'N/A'}</span>
                      </div>

                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Irrigation</span>
                        <span className="font-semibold text-slate-700 capitalize">{parcel.irrigation_type?.replace('_', ' ')}</span>
                      </div>

                      <div className="bg-slate-50 p-2.5 rounded-xl">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Vegetation NDVI</span>
                        <span className="font-bold text-emerald-700">{parcel.latest_ndvi || 'N/A'}</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 text-xs">
                      <span className="font-semibold text-slate-400 text-[11px] block">Current Planted Crop:</span>
                      <span className="font-bold text-slate-800 mt-0.5 block">
                        {parcel.crop_name ? `${parcel.crop_name} (${parcel.variety_name || 'Standard'})` : 'Fallow / Rest Period'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Soil: {parcel.soil_type}</span>
                    <span className="text-forest-700 font-bold">
                      Slope: {parcel.slope}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal 1: Register New Farm */}
      {showAddFarmModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full shadow-2xl border border-slate-100 my-8">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Building2 className="w-5 h-5 text-forest-600" />
                <h2 className="text-lg font-black text-slate-800">Register New Farm</h2>
              </div>
              <button 
                onClick={() => setShowAddFarmModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateFarm} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Farm Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kushinga Estate"
                  value={newFarm.name}
                  onChange={(e) => setNewFarm({ ...newFarm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Farm Type *</label>
                  <select
                    value={newFarm.farm_type}
                    onChange={(e) => setNewFarm({ ...newFarm, farm_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    {FARM_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Area (Hectares) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="e.g. 120"
                    value={newFarm.total_area_hectares}
                    onChange={(e) => setNewFarm({ ...newFarm, total_area_hectares: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Province *</label>
                  <select
                    value={newFarm.province}
                    onChange={(e) => setNewFarm({ ...newFarm, province: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    {ZIM_PROVINCES.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">District *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mazowe, Goromonzi, Marondera"
                    value={newFarm.district}
                    onChange={(e) => setNewFarm({ ...newFarm, district: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ward / Area</label>
                  <input
                    type="text"
                    placeholder="e.g. Ward 12"
                    value={newFarm.ward}
                    onChange={(e) => setNewFarm({ ...newFarm, ward: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Registration / Plot Number</label>
                  <input
                    type="text"
                    placeholder="e.g. AGR-ZW-2025-01"
                    value={newFarm.registration_number}
                    onChange={(e) => setNewFarm({ ...newFarm, registration_number: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              {/* Coordinates & GPS */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center space-x-1">
                    <Navigation className="w-3.5 h-3.5 text-forest-600" />
                    <span>GPS Coordinates (Latitude & Longitude) *</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleUseGPS}
                    disabled={gpsLoading}
                    className="text-[11px] font-bold text-forest-700 hover:text-forest-800 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-xs flex items-center space-x-1"
                  >
                    <Compass className={`w-3 h-3 ${gpsLoading ? 'animate-spin' : ''}`} />
                    <span>{gpsLoading ? 'Locating...' : 'Use Current Device GPS'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <input
                      type="number"
                      step="0.0000001"
                      required
                      placeholder="Latitude (e.g. -17.5250000)"
                      value={newFarm.latitude}
                      onChange={(e) => setNewFarm({ ...newFarm, latitude: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      step="0.0000001"
                      required
                      placeholder="Longitude (e.g. 30.9750000)"
                      value={newFarm.longitude}
                      onChange={(e) => setNewFarm({ ...newFarm, longitude: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Physical Address / Directions</label>
                <input
                  type="text"
                  placeholder="e.g. Off Bindura Highway, Concession"
                  value={newFarm.address}
                  onChange={(e) => setNewFarm({ ...newFarm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Farm Description & Notes</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Family commercial estate focusing on seed maize, irrigated tobacco, and Brahman cattle."
                  value={newFarm.description}
                  onChange={(e) => setNewFarm({ ...newFarm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddFarmModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors shadow-sm"
                >
                  Register Farm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Register New Field Parcel */}
      {showAddParcelModal && currentFarm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Layers className="w-5 h-5 text-forest-600" />
                <h2 className="text-lg font-black text-slate-800">Register Field Parcel</h2>
              </div>
              <button 
                onClick={() => setShowAddParcelModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Add a newly surveyed agricultural boundary to <span className="font-bold text-slate-700">{currentFarm.name}</span>.
            </p>

            <form onSubmit={handleCreateParcel} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Parcel Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PARCEL-04"
                    value={newParcel.parcel_code}
                    onChange={(e) => setNewParcel({ ...newParcel, parcel_code: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Area (Hectares) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="e.g. 25.5"
                    value={newParcel.area_hectares}
                    onChange={(e) => setNewParcel({ ...newParcel, area_hectares: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Field Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. South Soya Ridge Field"
                  value={newParcel.name}
                  onChange={(e) => setNewParcel({ ...newParcel, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Soil Type</label>
                  <select
                    value={newParcel.soil_type}
                    onChange={(e) => setNewParcel({ ...newParcel, soil_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="Red Sandy Clay Loam">Red Sandy Clay Loam</option>
                    <option value="Alluvial Deep Loam">Alluvial Deep Loam</option>
                    <option value="Granite Sandveld">Granite Sandveld</option>
                    <option value="Black Vertisol Clay">Black Vertisol Clay</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Irrigation System</label>
                  <select
                    value={newParcel.irrigation_type}
                    onChange={(e) => setNewParcel({ ...newParcel, irrigation_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="center_pivot">Center Pivot</option>
                    <option value="drip">Drip Irrigation</option>
                    <option value="overhead_sprinkler">Overhead Sprinkler</option>
                    <option value="rainfed">Rainfed Only</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddParcelModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Save Parcel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
