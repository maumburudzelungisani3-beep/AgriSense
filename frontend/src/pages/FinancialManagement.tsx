import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  ArrowUpRight, 
  Eye, 
  EyeOff, 
  Calendar, 
  FileText, 
  Layers 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { useCurrency } from '../context/CurrencyContext';
import { usePrivacyShield } from '../context/PrivacyShieldContext';
import { PrivacyValue } from '../components/common/PrivacyShield';
import { RecordActions } from '../components/common/RecordEditor';
import { EXPENSE_FIELDS } from '../components/common/recordFields';

export const FinancialManagement: React.FC = () => {
  const { currentFarm } = useFarm();
  const { formatMoney, currency, exchangeRateUSDToZiG } = useCurrency();
  const { isShieldActive, toggleShield } = usePrivacyShield();
  const [overview, setOverview] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);

  const [expenseForm, setExpenseForm] = useState({
    category: 'fertilizer',
    description: '',
    amount_usd: '',
    expense_date: new Date().toISOString().split('T')[0],
    payment_method: 'bank_transfer'
  });

  const loadFinances = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const [ovRes, expRes] = await Promise.all([
        api.get(`/finance/overview?farmId=${currentFarm.id}`),
        api.get(`/finance/expenses?farmId=${currentFarm.id}`)
      ]);

      if (ovRes.data?.success) setOverview(ovRes.data);
      if (expRes.data?.success) setExpenses(expRes.data.expenses);
    } catch (err) {
      console.warn('Finance load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinances();
  }, [currentFarm]);

  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;

    try {
      const res = await api.post('/finance/expenses', {
        ...expenseForm,
        farm_id: currentFarm.id,
        amount_usd: parseFloat(expenseForm.amount_usd)
      });

      if (res.data?.success) {
        setShowAddExpenseModal(false);
        setExpenseForm({
          category: 'fertilizer',
          description: '',
          amount_usd: '',
          expense_date: new Date().toISOString().split('T')[0],
          payment_method: 'bank_transfer'
        });
        loadFinances();
      }
    } catch (err: any) {
      alert('Failed to record expense: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  const s = overview?.summary;
  const totalRev = s?.totalRevenueUSD ?? 0;
  const totalExp = s?.totalExpensesUSD ?? 0;
  const netProf = s?.netProfitUSD ?? (totalRev - totalExp);
  const marginPct = totalRev > 0 ? ((netProf / totalRev) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <DollarSign className="w-4 h-4" />
            <span>Farm Enterprise Accounting & Multi-Currency Ledger</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Financial Health, Cash Flow & P&L
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Real-time accounting in USD and Zimbabwe Gold (ZiG @ 28.50) • Audited transaction trail
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={toggleShield}
            className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center space-x-1.5 transition-colors ${
              isShieldActive ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {isShieldActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Privacy Shield</span>
          </button>

          <button
            onClick={() => setShowAddExpenseModal(true)}
            className="px-4 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Record Expense</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Revenue</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            <PrivacyValue value={formatMoney(totalRev)} />
          </div>
          <span className="text-xs text-slate-500 mt-1 block">
            ZiG equivalent: <PrivacyValue value={`ZiG ${(totalRev * 28.5).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
          </span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Operational Expenses</span>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            <PrivacyValue value={formatMoney(totalExp)} />
          </div>
          <span className="text-xs text-slate-500 mt-1 block">
            ZiG equivalent: <PrivacyValue value={`ZiG ${(totalExp * 28.5).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
          </span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Net Operating Profit</span>
            <div className="w-10 h-10 rounded-xl bg-forest-50 text-forest-600 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-2">
            <PrivacyValue value={formatMoney(netProf)} />
          </div>
          <span className="text-xs text-emerald-600 font-bold mt-1 block">
            {marginPct}% Operating Margin
          </span>
        </div>
      </div>

      {/* Expense History Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800">Direct Expense Ledger</h3>
          <span className="text-xs text-slate-400">{expenses.length} recorded line items</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4 text-right">Amount (USD)</th>
                <th className="py-3 px-4 text-right">Amount (ZiG)</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4 text-slate-600 font-medium">
                    {new Date(exp.expense_date).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-700 capitalize px-2 py-0.5 rounded bg-slate-100 text-[11px]">
                      {exp.category?.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{exp.description}</td>
                  <td className="py-3 px-4 text-slate-500 capitalize">{exp.payment_method?.replace('_', ' ')}</td>
                  <td className="py-3 px-4 text-right font-black text-slate-900">
                    <PrivacyValue value={`$${parseFloat(exp.amount_usd).toLocaleString(undefined, { minimumFractionDigits: 2 })}`} />
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-slate-600">
                    <PrivacyValue value={`ZiG ${parseFloat(exp.amount_zig).toLocaleString(undefined, { minimumFractionDigits: 2 })}`} />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <RecordActions 
                      entity="expenses" 
                      record={exp} 
                      fields={EXPENSE_FIELDS} 
                      label={exp.description || exp.category} 
                      onChanged={loadFinances} 
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Record Farm Operational Expense</h2>
            <p className="text-xs text-slate-400 mb-4">Post a new expense to the agricultural financial ledger.</p>

            <form onSubmit={handleRecordExpense} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="fertilizer">Fertilizer</option>
                    <option value="seeds">Certified Seeds</option>
                    <option value="chemicals">Chemicals & Pesticides</option>
                    <option value="labour">Labour & Workforce</option>
                    <option value="fuel">Fuel & Diesel</option>
                    <option value="machinery_repair">Machinery Service & Parts</option>
                    <option value="electricity_zinwa">ZESA Power & ZINWA Water</option>
                    <option value="veterinary">Veterinary & Animal Health</option>
                    <option value="transport">Transport & Logistics</option>
                    <option value="other">Other Operational</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={expenseForm.expense_date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 50 bags Ammonium Nitrate from Windmill"
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Amount (USD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 2100.00"
                    value={expenseForm.amount_usd}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount_usd: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={expenseForm.payment_method}
                    onChange={(e) => setExpenseForm({ ...expenseForm, payment_method: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="bank_transfer">Bank Transfer (RTGS / Nostro)</option>
                    <option value="ecocash">EcoCash</option>
                    <option value="cash_usd">Cash (USD)</option>
                    <option value="cash_zig">Cash (ZiG)</option>
                    <option value="innbucks">InnBucks</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Post Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
