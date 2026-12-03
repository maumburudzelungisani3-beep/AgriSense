import React, { useState, useEffect } from 'react';
import { 
  Package, 
  Plus, 
  AlertTriangle, 
  DollarSign, 
  Search, 
  Filter, 
  ArrowDownRight, 
  ArrowUpRight 
} from 'lucide-react';
import api from '../api/client';
import { NoFarmState } from '../components/common/NoFarmState';
import { useFarm } from '../context/FarmContext';
import { useCurrency } from '../context/CurrencyContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { RecordActions } from '../components/common/RecordEditor';
import { INVENTORY_ITEM_FIELDS } from '../components/common/recordFields';

export const InventoryManagement: React.FC = () => {
  const { currentFarm } = useFarm();
  const { formatMoney } = useCurrency();
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const [itemForm, setItemForm] = useState({
    item_name: '',
    category_id: '',
    unit: 'bags',
    current_quantity: '',
    reorder_level: '10',
    unit_cost_usd: '',
    supplier_id: '',
    storage_location: 'Central Farm Shed'
  });

  const [txForm, setTxForm] = useState({
    transaction_type: 'purchase',
    quantity: '',
    unit_price_usd: '',
    notes: 'Restock inventory'
  });

  const loadInventory = async () => {
    if (!currentFarm) return;
    setLoading(true);
    try {
      const res = await api.get(`/inventory?farmId=${currentFarm.id}`);
      if (res.data?.success) {
        setItems(res.data.inventory);
        setCategories(res.data.categories);
        setSuppliers(res.data.suppliers);
      }
    } catch (err) {
      console.warn('Inventory load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, [currentFarm]);

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentFarm) return;
    try {
      const res = await api.post('/inventory/items', {
        ...itemForm,
        farm_id: currentFarm.id,
        current_quantity: parseFloat(itemForm.current_quantity || '0'),
        reorder_level: parseFloat(itemForm.reorder_level || '10'),
        unit_cost_usd: parseFloat(itemForm.unit_cost_usd || '0')
      });
      if (res.data?.success) {
        setShowAddModal(false);
        loadInventory();
      }
    } catch (err: any) {
      alert('Failed to register item: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRecordTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    try {
      const qty = parseFloat(txForm.quantity);
      const unitPrice = parseFloat(txForm.unit_price_usd || '0');
      const totalUSD = qty * unitPrice;

      const res = await api.post('/inventory/transactions', {
        item_id: selectedItem.id,
        transaction_type: txForm.transaction_type,
        quantity: qty,
        unit_price_usd: unitPrice,
        total_amount_usd: totalUSD,
        notes: txForm.notes
      });

      if (res.data?.success) {
        setShowTransactionModal(false);
        alert('Inventory transaction logged! Central financial ledgers synchronized.');
        loadInventory();
      }
    } catch (err: any) {
      alert('Failed to record transaction: ' + (err.response?.data?.message || err.message));
    }
  };

  if (!currentFarm) return <NoFarmState />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Package className="w-4 h-4" />
            <span>Farm Inputs & Resource Management</span>
          </div>
          <h1 className="text-2xl font-black text-slate-800">
            Agricultural Supplies & Chemical Store
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Fertilizers, hybrid seeds, pesticides, veterinary medicines, and parts
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-bold text-xs flex items-center space-x-2 transition-colors shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Inventory Item</span>
        </button>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Item Name & Category</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Stock Level</th>
                <th className="py-3.5 px-4">Unit Cost</th>
                <th className="py-3.5 px-4">Supplier</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const isLow = parseFloat(item.current_quantity) <= parseFloat(item.reorder_level);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-800 block">{item.item_name}</span>
                      <span className="text-[11px] text-slate-400">{item.category_name}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{item.storage_location || 'General Store'}</td>
                    <td className="py-3 px-4">
                      <span className={`font-black text-sm ${isLow ? 'text-rose-600' : 'text-slate-800'}`}>
                        {item.current_quantity} {item.unit}
                      </span>
                      <span className="text-[10px] text-slate-400 block">Min: {item.reorder_level}</span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {formatMoney(parseFloat(item.unit_cost_usd))}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {item.supplier_name || 'Direct'}
                    </td>
                    <td className="py-3 px-4">
                      {isLow ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Adequate
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedItem(item);
                            setTxForm({ ...txForm, unit_price_usd: item.unit_cost_usd });
                            setShowTransactionModal(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-forest-50 hover:bg-forest-100 text-forest-700 font-bold text-[11px]"
                        >
                          Adjust / Restock
                        </button>
                        <RecordActions 
                          entity="inventory_items" 
                          record={item} 
                          fields={INVENTORY_ITEM_FIELDS} 
                          label={item.item_name} 
                          onChanged={loadInventory} 
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">Add Farm Inventory Item</h2>
            <p className="text-xs text-slate-400 mb-4">Register agricultural input into the farm inventory.</p>

            <form onSubmit={handleCreateItem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Belt 480 SC Insecticide 1L"
                  value={itemForm.item_name}
                  onChange={(e) => setItemForm({ ...itemForm, item_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    required
                    value={itemForm.category_id}
                    onChange={(e) => setItemForm({ ...itemForm, category_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit of Measure</label>
                  <select
                    value={itemForm.unit}
                    onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  >
                    <option value="bags">Bags (50kg)</option>
                    <option value="litres">Litres</option>
                    <option value="kg">Kilograms</option>
                    <option value="bottles">Bottles</option>
                    <option value="units">Units / Pieces</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Initial Qty</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="20"
                    value={itemForm.current_quantity}
                    onChange={(e) => setItemForm({ ...itemForm, current_quantity: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Reorder Level</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="10"
                    value={itemForm.reorder_level}
                    onChange={(e) => setItemForm({ ...itemForm, reorder_level: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cost (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="36.50"
                    value={itemForm.unit_cost_usd}
                    onChange={(e) => setItemForm({ ...itemForm, unit_cost_usd: e.target.value })}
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
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Restock / Adjust Transaction Modal */}
      {showTransactionModal && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <h2 className="text-lg font-black text-slate-800 mb-1">
              Adjust Stock: {selectedItem.item_name}
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Current quantity: {selectedItem.current_quantity} {selectedItem.unit}
            </p>

            <form onSubmit={handleRecordTransaction} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Transaction Type</label>
                <select
                  value={txForm.transaction_type}
                  onChange={(e) => setTxForm({ ...txForm, transaction_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                >
                  <option value="purchase">Purchase Restock (Adds to inventory & records expense)</option>
                  <option value="usage">Manual Usage / Field Application</option>
                  <option value="adjustment">Stocktake Audit Adjustment</option>
                  <option value="loss">Damaged / Spoilage Loss</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quantity ({selectedItem.unit}) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="e.g. 50"
                    value={txForm.quantity}
                    onChange={(e) => setTxForm({ ...txForm, quantity: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unit Price (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 36.50"
                    value={txForm.unit_price_usd}
                    onChange={(e) => setTxForm({ ...txForm, unit_price_usd: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Bulk restock from Windmill Harare"
                  value={txForm.notes}
                  onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-forest-500 outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowTransactionModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-bold transition-colors"
                >
                  Confirm & Sync Ledgers
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
