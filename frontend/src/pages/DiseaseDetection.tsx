import React, { useState, useEffect, useRef } from 'react';
import { 
  ScanLine, 
  Upload, 
  Camera, 
  AlertTriangle, 
  ShieldCheck, 
  CheckCircle2, 
  Sparkles, 
  History, 
  Leaf, 
  Layers 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { StatusBadge } from '../components/common/StatusBadge';

export const DiseaseDetection: React.FC = () => {
  const { currentFarm } = useFarm();
  const [selectedCrop, setSelectedCrop] = useState('Maize');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadHistory = async () => {
    if (!currentFarm) return;
    try {
      const res = await api.get(`/disease/scans?farmId=${currentFarm.id}`);
      if (res.data?.success) {
        setHistory(res.data.scans);
      }
    } catch (err) {
      console.warn('Scan history load error:', err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [currentFarm]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setPreviewUrl(URL.createObjectURL(selected));
      setResult(null);
    }
  };

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;
    if (!file) {
      alert('Please select or capture a crop leaf photo before running the scan.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('farm_id', currentFarm.id);
      formData.append('crop_name', selectedCrop);
      formData.append('photo', file);

      const res = await api.post('/disease/scan', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setResult(res.data.result);
        loadHistory();
      }
    } catch (err: any) {
      alert('AI Disease Scan Failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <ScanLine className="w-4 h-4" />
            <span>AI Computer Vision Diagnostic Engine</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            AI Crop Disease Identification
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Capture or upload foliage photos to identify pathogens, pests, and receive curative treatments
          </p>
        </div>
      </div>

      {/* Main Diagnostic Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Image Uploader & Crop Selection */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-slate-800">1. Select Crop & Upload Foliage Photo</h2>

          <form onSubmit={handleScanSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Affected Crop Species *</label>
              <select
                value={selectedCrop}
                onChange={(e) => setSelectedCrop(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-forest-500 outline-none"
              >
                <option value="Maize">Maize (Zea mays)</option>
                <option value="Tomato">Table Tomato (Solanum lycopersicum)</option>
                <option value="Virginia Tobacco">Flue-Cured Virginia Tobacco (Nicotiana tabacum)</option>
                <option value="Soybeans">Soybeans (Glycine max)</option>
                <option value="Potato">Irish Potato (Solanum tuberosum)</option>
              </select>
            </div>

            {/* Drag & Drop Upload Container */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-200 hover:border-forest-500 rounded-3xl p-8 text-center cursor-pointer transition-all bg-slate-50/50 hover:bg-forest-50/30 flex flex-col items-center justify-center min-h-[220px]"
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />

              {previewUrl ? (
                <div className="relative w-full max-h-48 overflow-hidden rounded-2xl">
                  <img src={previewUrl} alt="Leaf Preview" className="w-full h-48 object-cover rounded-2xl" />
                  <span className="absolute bottom-2 right-2 bg-slate-900/80 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                    Click to change photo
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 rounded-2xl bg-forest-100 text-forest-700 flex items-center justify-center mb-3">
                    <Camera className="w-6 h-6" />
                  </div>
                  <span className="font-bold text-sm text-slate-700">
                    Snap Photo or Browse Files
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    Supports JPEG, PNG, WEBP from mobile camera or storage
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-forest-600 hover:bg-forest-700 text-white font-extrabold text-xs flex items-center justify-center space-x-2 transition-all shadow-md shadow-forest-900/20 disabled:opacity-50"
            >
              <Sparkles className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Analyzing Foliage with AI...' : 'Submit Foliage for AI Analysis'}</span>
            </button>
          </form>
        </div>

        {/* Right Column: AI Diagnostic Results */}
        <div className="space-y-5">
          {result ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-800">AI Diagnostic Report</h3>
                </div>
                <div className="flex items-center space-x-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full text-xs font-black border border-emerald-200">
                  <span>Confidence:</span>
                  <span>{result.confidencePercentage}%</span>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Identified Condition
                </span>
                <h4 className="text-xl font-black text-rose-700 mt-0.5">
                  {result.aiDetectedDisease}
                </h4>
              </div>

              {/* Symptoms */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs">
                <span className="font-bold text-slate-700 block mb-1">Observed Symptoms:</span>
                <p className="text-slate-600 leading-relaxed">{result.symptoms}</p>
              </div>

              {/* Possible Causes */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs">
                <span className="font-bold text-slate-700 block mb-1">Underlying Causes & Weather Factors:</span>
                <p className="text-slate-600 leading-relaxed">{result.possibleCauses}</p>
              </div>

              {/* Treatment Protocols */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-xs">
                  <span className="font-bold text-emerald-900 block mb-1">🌿 Organic & Bio Control:</span>
                  <p className="text-emerald-800 leading-relaxed">{result.organicTreatment}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-100 text-xs">
                  <span className="font-bold text-amber-900 block mb-1">🧪 Chemical Recommendation:</span>
                  <p className="text-amber-800 leading-relaxed">{result.chemicalTreatment}</p>
                </div>
              </div>

              {/* Prevention */}
              <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs">
                <span className="font-bold text-indigo-900 block mb-1">🛡️ Prevention Protocol:</span>
                <p className="text-indigo-800 leading-relaxed">{result.preventionProtocol}</p>
              </div>

              <p className="text-[11px] text-slate-400 italic text-center pt-2">
                {result.disclaimer}
              </p>
            </div>
          ) : (
            <div className="h-full bg-slate-50/80 rounded-3xl border border-slate-200 border-dashed p-8 flex flex-col items-center justify-center text-center text-slate-400">
              <ScanLine className="w-12 h-12 text-slate-300 mb-3" />
              <h3 className="font-bold text-slate-600 text-sm">No Diagnosis Generated Yet</h3>
              <p className="text-xs max-w-sm mt-1">
                Upload a clear close-up photograph of diseased or discolored crop foliage on the left to receive immediate AI identification and treatment advice.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Historical Scans Archive */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center space-x-2 pb-4 border-b border-slate-100 mb-4">
          <History className="w-4 h-4 text-forest-600" />
          <h3 className="text-sm font-bold text-slate-800">Recent Disease Scanning History</h3>
        </div>

        <div className="divide-y divide-slate-100">
          {history.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No scans recorded yet for this farm.</p>
          ) : (
            history.map((scan) => (
              <div key={scan.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center space-x-3">
                  <img
                    src={scan.image_url}
                    alt={scan.crop_name}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                  />
                  <div>
                    <span className="font-bold text-slate-800 block text-sm">{scan.ai_detected_disease}</span>
                    <span className="text-slate-500 text-[11px]">
                      Crop: <span className="font-medium text-slate-700">{scan.crop_name}</span> • Scanned on {new Date(scan.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-3 self-end sm:self-auto">
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                    {scan.confidence_percentage}% confidence
                  </span>
                  <StatusBadge status={scan.status} size="sm" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
