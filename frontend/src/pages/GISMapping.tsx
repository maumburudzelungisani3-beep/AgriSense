import React, { useState, useEffect } from 'react';
import {
  Globe2,
  Layers,
  Activity,
  MapPin,
  Crosshair,
  Info,
  Calendar,
  ArrowUpRight,
  ShieldAlert
} from 'lucide-react';
import api from '../api/client';
import { useFarm } from '../context/FarmContext';
import { MapViewer } from '../components/common/MapViewer';

export const GISMapping: React.FC = () => {
  const { currentFarm } = useFarm();
  const [parcels, setParcels] = useState<any[]>([]);
  const [satelliteData, setSatelliteData] = useState<any>(null);
  const [selectedParcel, setSelectedParcel] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentFarm) return;

    const loadData = async () => {
      setLoading(true);
      try {
        const [pRes, sRes] = await Promise.all([
          api.get(`/parcels?farmId=${currentFarm.id}`),
          api.get(`/satellite?farmId=${currentFarm.id}`)
        ]);

        if (pRes.data?.success) {
          setParcels(pRes.data.parcels);
          setSelectedParcel(pRes.data.parcels.length > 0 ? pRes.data.parcels[0] : null);
        }
        if (sRes.data?.success) {
          setSatelliteData(sRes.data);
        }
      } catch (err) {
        console.warn('GIS data load error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [currentFarm]);

  if (!currentFarm) return null;

  const farmCenter: [number, number] = [
    parseFloat(currentFarm.latitude as any) || -17.525,
    parseFloat(currentFarm.longitude as any) || 30.975
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Globe2 className="w-4 h-4" />
            <span>GIS & Satellite Farm Intelligence</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Field Boundaries & Sentinel-2 NDVI Analysis
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Normalized Difference Vegetation Index (NDVI) mapping • Ground resolution 10m x 10m
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center space-x-2 text-xs bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200">
          <span className="font-bold text-slate-500 mr-1 text-[11px]">NDVI Scale:</span>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded-full bg-[#15803d]"></span>
            <span className="text-[11px] text-slate-700">&gt;0.75 (Vigorous)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded-full bg-[#65a30d]"></span>
            <span className="text-[11px] text-slate-700">0.60-0.75 (Healthy)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded-full bg-[#eab308]"></span>
            <span className="text-[11px] text-slate-700">&lt;0.60 (Stress/Ripening)</span>
          </div>
        </div>
      </div>

      {/* Main Map & Parcel Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Interactive Map (2 Columns) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
            <MapViewer
              center={farmCenter}
              zoom={14}
              parcels={parcels}
              selectedParcelId={selectedParcel?.id}
              onSelectParcel={(p) => setSelectedParcel(p)}
              height="540px"
            />
          </div>

          {/* Scientific Disclaimer Note */}
          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-start space-x-3 text-xs text-blue-900">
            <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Scientific Agronomic Disclaimer:</span>
              <p className="text-blue-800 mt-0.5">
                {satelliteData?.statistics?.disclaimer ||
                  'NDVI (Normalized Difference Vegetation Index) is an optical multispectral indicator of relative chlorophyll density and biomass. It should guide targeted field scouting rather than replace physical inspection.'}
              </p>
            </div>
          </div>
        </div>

        {/* Selected Parcel Inspector (Right Column) */}
        <div className="space-y-5">
          {selectedParcel ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-forest-700 bg-forest-50 px-2 py-0.5 rounded border border-forest-100">
                  {selectedParcel.parcel_code}
                </span>
                <h3 className="text-lg font-black text-slate-800 mt-2">{selectedParcel.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Centroid Lat: {selectedParcel.centroid_lat || farmCenter[0]}, Lng: {selectedParcel.centroid_lng || farmCenter[1]}
                </p>
              </div>

              {/* NDVI Status Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-forest-50 border border-emerald-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-forest-700">
                    Latest Mean NDVI
                  </span>
                  <Activity className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-3xl font-black text-emerald-800 mt-1">
                  {selectedParcel.latest_ndvi != null ? selectedParcel.latest_ndvi : 'N/A'}
                </div>
                <span className="text-xs text-emerald-700 font-semibold block mt-1">
                  {selectedParcel.latest_ndvi != null ? 'Photosynthetic Canopy: Analyzed' : 'No satellite scan available'}
                </span>
              </div>

              {/* Parcel Details */}
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Cultivated Area</span>
                  <span className="font-bold text-slate-800">{selectedParcel.area_hectares} ha</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Planted Crop</span>
                  <span className="font-bold text-slate-800">{selectedParcel.crop_name || 'Idle'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Growth Stage</span>
                  <span className="font-bold text-slate-800">{selectedParcel.current_stage || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Soil Classification</span>
                  <span className="font-bold text-slate-800">{selectedParcel.soil_type}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Latest Laboratory pH</span>
                  <span className="font-bold text-slate-800">{selectedParcel.latest_ph != null ? selectedParcel.latest_ph : 'N/A'}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 font-medium">Irrigation Setup</span>
                  <span className="font-bold text-slate-800 capitalize">
                    {selectedParcel.irrigation_type?.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-xs">
              Click any field on the map to inspect its geospatial and vegetation properties.
            </div>
          )}

          {/* Satellite Platform Telemetry */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm text-xs space-y-2">
            <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
              Satellite Sensor Telemetry
            </h4>
            <div className="text-slate-600 space-y-1">
              <p><span className="font-semibold text-slate-400">Platform:</span> Sentinel-2 MSI MultiSpectral</p>
              <p><span className="font-semibold text-slate-400">Resolution:</span> 10 meters Band 4 (Red) & Band 8 (NIR)</p>
              <p><span className="font-semibold text-slate-400">Revisit Frequency:</span> Every 5 days</p>
              <p><span className="font-semibold text-slate-400">Atmospheric Correction:</span> Sen2Cor Level-2A BOA Reflectance</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
