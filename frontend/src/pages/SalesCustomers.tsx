import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Plus, 
  DollarSign, 
  Receipt, 
  Calendar, 
  User, 
  Printer, 
  CheckCircle2, 
  FileText 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { useCurrency } from '../context/CurrencyContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrivacyValue } from '../components/common/PrivacyShield';
import { RecordActions } from '../components/common/RecordEditor';
import { SALE_FIELDS } from '../components/common/recordFields';

export const SalesCustomers: React.FC = () => {
  const { currentFarm } = useFarm();
  const { formatMoney, exchangeRateUSDToZiG } = useCurrency();
  const [sales, setSales] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddSaleModal, setShowAddSaleModal] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);

  const [customerForm, setCustomerForm] = useState({
    company_name: '',
    contact_name: '',
    phone: '',
    customer_type: 'wholesaler',
    payment_terms: 'cash_on_delivery'
  });

  const [saleForm, setSaleForm] = useState({
    customer_id: '',
    batch_id: '',
    product_name: '',
    quantity: '',
    unit: 'kg',
    unit_price_usd: '',
    currency_paid: 'USD',
    exchange_rate_used: '28.50',
    payment_status: 'paid',
    payment_method: 'bank_transfer',
    notes: ''
  });

  const loadData = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const [sRes, cRes, bRes] = await Promise.all([
        api.get(`/sales?farmId=${currentFarm.id}`),
        api.get(`/sales/customers?farmId=${currentFarm.id}`),
        api.get(`/harvests?farmId=${currentFarm.id}`)
      ]);

      if (sRes.data?.success) setSales(sRes.data.sales);
      if (cRes.data?.success) setCustomers(cRes.data.customers);
      if (bRes.data?.success) setBatches(bRes.data.harvests);
    } catch (err) {
      console.warn('Sales load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentFarm]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;
    try {
      const res = await api.post('/sales/customers', {
        ...customerForm,
        farm_id: currentFarm.id
      });
      if (res.data?.success) {
        setShowAddCustomerModal(false);
        loadData();
      }
    } catch (err: any) {
      alert('Failed to register customer: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRecordSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;
    try {
      const res = await api.post('/sales', {
        ...saleForm,
        farm_id: currentFarm.id,
        quantity: parseFloat(saleForm.quantity),
        unit_price_usd: parseFloat(saleForm.unit_price_usd),
        batch_id: saleForm.batch_id || null
      });
      if (res.data?.success) {
        setShowAddSaleModal(false);
        alert(`Sale invoice ${res.data.sale?.invoice_number} created and revenue updated!`);
        loadData();
      }
    } catch (err: any) {
      alert('Failed to record sale: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <ShoppingBag className="w-4 h-4" />
            <span>Commercial Invoicing & Buyer Relations</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Agricultural Sales & Invoices
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Customer directories, produce sales orders, deliveries, and payment receipts in USD & ZiG
          </p>
        </div>

        <div className="flex items-center space-x-2.5 self-start sm:self-auto">
          <button
            onClick={() => setShowAddCustomerModal(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs"
          >
            + New Customer
          </button>
          <button
            onClick={() => setShowAddSaleModal(true)}
            className="px-4 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Record Produce Sale</span>
          </button>
        </div>
      </div>

      {/* Sales Invoices Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800">Sales Invoices & Commercial Deliveries</h3>
          <span className="text-xs text-slate-400">{sales.length} invoices issued</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Customer & Buyer</th>
                <th className="py-3 px-4">Product Sold</th>
                <th className="py-3 px-4">Quantity</th>
                <th className="py-3 px-4">Unit Price</th>
                <th className="py-3 px-4">Total Revenue</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.map((sale) => (
                <tr key={sale.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">
                    {sale.invoice_number}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800">
                    <span className="block">{sale.customer_name}</span>
                    <span className="text-[10px] text-slate-400">{sale.contact_name}</span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-700">
                    {sale.product_name}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {sale.quantity} {sale.unit}
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-semibold">
                    ${parseFloat(sale.unit_price_usd).toFixed(2)}
                  </td>
                  <td className="py-3 px-4 font-black text-emerald-700 text-sm">
                    <PrivacyValue value={`$${parseFloat(sale.total_amount_usd).toLocaleString(undefined, { minimumFractionDigits: 2 })}`} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={sale.payment_status} size="sm" />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => window.print()}
                        className="p-1.5 text-slate-400 hover:text-forest-700 transition-colors"
                        title="Print Invoice"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <RecordActions 
                        entity="sales" 
                        record={sale} 
                        fields={SALE_FIELDS} 
                        label={sale.invoice_number || sale.product_name} 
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

      {/* Record Sale Modal */}
      {showAddSaleModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Create Produce Sale & Invoice</h2>
            <p className="text-xs text-slate-400 mb-4">
              Recording a sale deducts batch inventory and logs revenue in the financial ledger.
            </p>

            <form onSubmit={handleRecordSale} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer / Offtaker *</label>
                <select
                  required
                  value={saleForm.customer_id}
                  onChange={(e) => setSaleForm({ ...saleForm, customer_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                >
                  <option value="">Select Customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.company_name} ({c.customer_type})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Link to Harvested Produce Batch (Optional)</label>
                <select
                  value={saleForm.batch_id}
                  onChange={(e) => setSaleForm({ ...saleForm, batch_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                >
                  <option value="">None / Direct Farm Crop</option>
                  {batches.filter((b) => b.batch_id || b.id).map((b) => (
                    <option key={b.batch_id || b.id} value={b.batch_id || b.id}>
                      {b.crop_name} - {b.batch_number || 'Batch'} (Avail: {b.remaining_quantity_kg ?? b.quantity_kg} kg)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Product Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Fresh Table Tomatoes (10kg crate)"
                  value={saleForm.product_name}
                  onChange={(e) => setSaleForm({ ...saleForm, product_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quantity *</label>
                  <input
                    type="number"
                    step="1"
                    required
                    placeholder="100"
                    value={saleForm.quantity}
                    onChange={(e) => setSaleForm({ ...saleForm, quantity: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    required
                    placeholder="crates"
                    value={saleForm.unit}
                    onChange={(e) => setSaleForm({ ...saleForm, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit Price (USD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="7.50"
                    value={saleForm.unit_price_usd}
                    onChange={(e) => setSaleForm({ ...saleForm, unit_price_usd: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddSaleModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Issue Invoice & Record Sale
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddCustomerModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Register Agricultural Buyer</h2>
            <p className="text-xs text-slate-400 mb-4">Add customer to CRM database.</p>

            <form onSubmit={handleCreateCustomer} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Company / Buyer Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. OK Zimbabwe Limited"
                  value={customerForm.company_name}
                  onChange={(e) => setCustomerForm({ ...customerForm, company_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Contact Person</label>
                  <input
                    type="text"
                    placeholder="e.g. Vimbai Nhira"
                    value={customerForm.contact_name}
                    onChange={(e) => setCustomerForm({ ...customerForm, contact_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+263 242 000000"
                    value={customerForm.phone}
                    onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddCustomerModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Save Buyer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
