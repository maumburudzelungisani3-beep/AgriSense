import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Download, 
  FileSpreadsheet, 
  FileText, 
  TrendingUp, 
  Calendar, 
  DollarSign, 
  Sprout 
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { useCurrency } from '../context/CurrencyContext';
import { PrivacyValue } from '../components/common/PrivacyShield';

export const ReportsAnalytics: React.FC = () => {
  const { currentFarm } = useFarm();
  const { formatMoney } = useCurrency();
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentFarm) return;
    const fetchReport = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/reports/analytics?farmId=${currentFarm.id}`);
        if (res.data?.success) {
          setReportData(res.data);
        }
      } catch (err) {
        console.warn('Reports load error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [currentFarm]);

  const exportPDF = () => {
    if (!reportData || !currentFarm) return;
    const doc = new jsPDF();

    // Document Header
    doc.setFontSize(18);
    doc.setTextColor(37, 99, 62); // Forest green
    doc.text(`AgriSense AI - Farm Performance Report`, 14, 20);

    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    doc.text(`Farm: ${currentFarm.name} (${currentFarm.district}, ${currentFarm.province})`, 14, 28);
    doc.text(`Generated: ${new Date().toLocaleDateString()} | Season ${new Date().getFullYear()}/${new Date().getFullYear() + 1}`, 14, 34);

    // Financial Summary
    const rev = Number(reportData.financials?.totalRevenueUSD ?? 0);
    const exp = Number(reportData.financials?.totalExpensesUSD ?? 0);
    const net = Number(reportData.financials?.netProfitUSD ?? 0);

    doc.setFontSize(13);
    doc.setTextColor(20, 20, 20);
    doc.text(`Financial Performance:`, 14, 46);
    doc.setFontSize(10);
    doc.text(`Total Gross Revenue: $${rev.toLocaleString()} USD`, 14, 52);
    doc.text(`Total Operating Expenses: $${exp.toLocaleString()} USD`, 14, 58);
    doc.text(`Net Operating Profit: $${net.toLocaleString()} USD`, 14, 64);

    // Crop Production Table
    const cropTableBody = reportData.cropProduction?.map((c: any) => [
      c.crop_name,
      `${(Number(c.total_harvested_tonnes) || 0).toFixed(2)} tonnes`,
      `${(Number(c.post_harvest_loss_tonnes) || 0).toFixed(2)} tonnes`
    ]) || [];

    autoTable(doc, {
      startY: 72,
      head: [['Crop Name', 'Total Harvested', 'Post-Harvest Losses']],
      body: cropTableBody,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 62] }
    });

    // Parcel Yield Table
    const parcelTableBody = reportData.parcelYields?.map((p: any) => [
      p.parcel_name,
      `${p.area_hectares ?? 0} ha`,
      `${(Number(p.harvested_tonnes) || 0).toFixed(2)} tonnes`,
      `${p.yield_tonnes_per_ha ?? 0} tonnes/ha`
    ]) || [];

    const finalY = (doc as any).lastAutoTable?.finalY || 120;
    doc.setFontSize(13);
    doc.text(`Field Parcel Yield Breakdown:`, 14, finalY + 12);

    autoTable(doc, {
      startY: finalY + 16,
      head: [['Parcel Name', 'Area (Ha)', 'Harvested Total', 'Average Yield / Ha']],
      body: parcelTableBody,
      theme: 'grid',
      headStyles: { fillColor: [45, 124, 76] }
    });

    doc.save(`AgriSense_${currentFarm.name.replace(/\s+/g, '_')}_Report.pdf`);
  };

  const exportExcel = () => {
    if (!reportData || !currentFarm) return;

    const wb = XLSX.utils.book_new();

    // Crop Production Sheet
    const cropWs = XLSX.utils.json_to_sheet(reportData.cropProduction || []);
    XLSX.utils.book_append_sheet(wb, cropWs, 'Crop Production');

    // Parcel Yield Sheet
    const parcelWs = XLSX.utils.json_to_sheet(reportData.parcelYields || []);
    XLSX.utils.book_append_sheet(wb, parcelWs, 'Parcel Yields');

    // Livestock Census
    const liveWs = XLSX.utils.json_to_sheet(reportData.livestockCensus || []);
    XLSX.utils.book_append_sheet(wb, liveWs, 'Livestock');

    XLSX.writeFile(wb, `AgriSense_${currentFarm.name.replace(/\s+/g, '_')}_Analytics.xlsx`);
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <BarChart3 className="w-4 h-4" />
            <span>Farm Performance Reporting & Exports</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Reports & Analytical Intelligence
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Audited agricultural production records, parcel yield comparisons, and financial statements
          </p>
        </div>

        <div className="flex items-center space-x-2.5 self-start sm:self-auto">
          <button
            onClick={exportPDF}
            className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-colors shadow-sm"
          >
            <FileText className="w-4 h-4 text-rose-600" />
            <span>Export PDF</span>
          </button>
          <button
            onClick={exportExcel}
            className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-1.5 transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Yield Comparisons Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800">Parcel Productivity & Yield Per Hectare</h3>
          <span className="text-xs text-slate-400">Current season crop cycle</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Field Parcel</th>
                <th className="py-3 px-4">Cultivated Area</th>
                <th className="py-3 px-4">Total Harvested</th>
                <th className="py-3 px-4">Productivity Rate</th>
                <th className="py-3 px-4 text-right">Performance Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportData?.parcelYields?.map((p: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-800">{p.parcel_name}</td>
                  <td className="py-3 px-4 font-semibold text-slate-700">{p.area_hectares} ha</td>
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {parseFloat(p.harvested_tonnes).toFixed(1)} tonnes
                  </td>
                  <td className="py-3 px-4 font-black text-emerald-700 text-sm">
                    {p.yield_tonnes_per_ha} tonnes/ha
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className="font-extrabold text-[11px] bg-forest-50 text-forest-700 px-2 py-0.5 rounded border border-forest-100">
                      Rank #{idx + 1}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
