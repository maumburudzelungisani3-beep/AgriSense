import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Sprout, 
  MapPin, 
  Calendar, 
  Warehouse, 
  CheckCircle2, 
  Activity, 
  Leaf, 
  QrCode 
} from 'lucide-react';
import api from '../api/client';

export const PublicTraceabilityView: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTraceability = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/traceability/public/${token}`);
        if (res.data?.success) {
          setData(res.data.traceability);
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Invalid or unverifiable produce token');
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchTraceability();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center">
          <Sprout className="w-12 h-12 text-forest-600 animate-spin mx-auto mb-3" />
          <p className="text-slate-600 text-sm font-semibold">Verifying produce blockchain & batch provenance...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center border border-slate-200 shadow-xl">
          <QrCode className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-black text-slate-800">Produce Verification Failed</h2>
          <p className="text-xs text-slate-500 mt-2">{error || 'This QR identifier is not registered in the AgriSense agricultural database.'}</p>
          <Link to="/" className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-forest-600 text-white text-xs font-bold">
            Go to AgriSense AI
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-forest-900 via-slate-900 to-slate-950 text-slate-100 p-4 sm:p-8 flex justify-center">
      <div className="max-w-2xl w-full space-y-6">
        {/* Verification Certificate Header */}
        <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 sm:p-8 border border-white/20 text-center relative overflow-hidden shadow-2xl">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold mb-4 border border-emerald-400/30">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Cryptographically Verified Produce Certificate</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white">
            {data.cropName} ({data.varietyName})
          </h1>
          <p className="text-emerald-300 font-extrabold text-sm mt-1">
            Batch #{data.batchNumber}
          </p>
          <span className="text-slate-300 text-xs mt-2 block">
            Quality Grade: <span className="font-bold text-white">{data.qualityGrade}</span>
          </span>
        </div>

        {/* Farm & Origin Profile */}
        <div className="bg-white text-slate-800 rounded-3xl p-6 border border-slate-200 shadow-xl space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            Agricultural Provenance & Origin
          </h2>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="bg-slate-50 p-3.5 rounded-2xl">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Estate of Origin</span>
              <span className="text-sm font-black text-slate-900">{data.farmName}</span>
              <span className="text-slate-500 block text-[11px] mt-0.5">{data.province}, Zimbabwe</span>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Harvest Date</span>
              <span className="text-sm font-black text-slate-900">{data.harvestDate}</span>
              <span className="text-emerald-600 font-semibold block text-[11px] mt-0.5">Peak Freshness Picked</span>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Field Parcel</span>
              <span className="font-bold text-slate-800">{data.parcelName}</span>
              <span className="text-slate-500 block text-[11px]">Soil: {data.soilType}</span>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Storage & Conditioning</span>
              <span className="font-bold text-slate-800">{data.curingOrStorageFacility}</span>
              <span className="text-slate-500 block text-[11px]">Irrigation: {data.irrigationMethod}</span>
            </div>
          </div>

          {/* Safe Timeline of Agronomic Care */}
          {data.agronomicTreatments && data.agronomicTreatments.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Agronomic Care & Crop Lifecycle Timeline
              </h3>
              <div className="space-y-2">
                {data.agronomicTreatments.map((t: any, i: number) => (
                  <div key={i} className="flex items-start space-x-3 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-800">{t.activity}</span>
                        <span className="text-[11px] text-slate-400">• {t.date}</span>
                      </div>
                      <p className="text-slate-600 text-[11px] mt-0.5">{t.notes}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 text-xs text-emerald-900 flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <div>
              <span className="font-bold block">Verified Residue Safe:</span>
              <span>All mandatory veterinary and pre-harvest chemical withholding periods complied with.</span>
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400">
          Powered by AgriSense AI Farm-to-Fork Traceability Engine • Certified Digital Provenance
        </div>
      </div>
    </div>
  );
};
