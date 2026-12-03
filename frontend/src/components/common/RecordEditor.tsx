import React, { useState } from 'react';
import { Pencil, Trash2, X, Save, Loader2 } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

/**
 * Shared record editing UI.
 *
 * Usage:
 *   <RecordActions entity="machinery" record={m} fields={MACHINERY_FIELDS} label={m.name} onChanged={reload} />
 *
 * Entities map to backend PUT/DELETE /api/records/:entity/:id
 * (farms, parcels, crop_cycles, soil_tests, livestock, inventory_items, warehouses,
 *  machinery, workers, tasks, customers, suppliers, expenses, sales).
 */

export type EditableEntity =
  | 'farms' | 'parcels' | 'crop_cycles' | 'soil_tests' | 'livestock' | 'inventory_items'
  | 'warehouses' | 'machinery' | 'workers' | 'tasks' | 'customers' | 'suppliers' | 'expenses' | 'sales' | 'harvests';

export interface FieldDef {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select' | 'textarea';
  options?: { value: string; label: string }[];
  step?: string;
  required?: boolean;
}

const EDIT_ROLES: Record<EditableEntity, string[]> = {
  farms: ['farm_owner'],
  soil_tests: ['farm_owner', 'farm_manager', 'extension_officer'],
  tasks: ['farm_owner', 'farm_manager', 'field_worker'],
  parcels: ['farm_owner', 'farm_manager'], crop_cycles: ['farm_owner', 'farm_manager'],
  livestock: ['farm_owner', 'farm_manager'], inventory_items: ['farm_owner', 'farm_manager'],
  warehouses: ['farm_owner', 'farm_manager'], machinery: ['farm_owner', 'farm_manager'],
  workers: ['farm_owner', 'farm_manager'], customers: ['farm_owner', 'farm_manager'],
  suppliers: ['farm_owner', 'farm_manager'], expenses: ['farm_owner', 'farm_manager'],
  sales: ['farm_owner', 'farm_manager'], harvests: ['farm_owner', 'farm_manager'],
};
const DELETE_ROLES: Record<EditableEntity, string[]> = {
  ...Object.fromEntries(Object.keys(EDIT_ROLES).map(k => [k, ['farm_owner', 'farm_manager']])) as Record<EditableEntity, string[]>,
  farms: ['farm_owner'],
};

const toInputValue = (value: any, type?: string) => {
  if (value === null || value === undefined) return '';
  if (type === 'date') {
    const s = String(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    if (isNaN(d.getTime())) return '';
    // use local date to avoid timezone off-by-one
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tz).toISOString().slice(0, 10);
  }
  return String(value);
};

const errorMessage = (err: any) =>
  err?.response?.data?.message || err?.message || 'Something went wrong. Please try again.';

interface EditModalProps {
  entity: EditableEntity;
  record: any;
  fields: FieldDef[];
  title?: string;
  onClose: () => void;
  onSaved: (record: any) => void;
}

export const EditRecordModal: React.FC<EditModalProps> = ({ entity, record, fields, title, onClose, onSaved }) => {
  const [form, setForm] = useState<Record<string, string>>(
    () => Object.fromEntries(fields.map(f => [f.name, toInputValue(record[f.name], f.type)]))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      // only send changed fields
      const changed: Record<string, any> = {};
      for (const f of fields) {
        if (form[f.name] !== toInputValue(record[f.name], f.type)) changed[f.name] = form[f.name];
      }
      if (Object.keys(changed).length === 0) { onClose(); return; }
      const res = await api.put(`/records/${entity}/${record.id}`, changed);
      if (res.data?.success) onSaved(res.data.record);
      else setError(res.data?.message || 'Update failed');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const inputClass = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-forest-500 focus:border-forest-500 bg-white';

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-900/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="font-bold text-slate-800">{title || 'Edit record'}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col min-h-0">
          <div className="px-5 py-4 space-y-3 overflow-y-auto">
            {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}
            {fields.map(f => (
              <div key={f.name}>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{f.label}{f.required && ' *'}</label>
                {f.type === 'select' ? (
                  <select className={inputClass} value={form[f.name]} required={f.required}
                    onChange={e => setForm({ ...form, [f.name]: e.target.value })}>
                    {!f.required && <option value="">—</option>}
                    {f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    {form[f.name] && !f.options?.some(o => o.value === form[f.name]) && (
                      <option value={form[f.name]}>{form[f.name]}</option>
                    )}
                  </select>
                ) : f.type === 'textarea' ? (
                  <textarea className={inputClass} rows={3} value={form[f.name]} required={f.required}
                    onChange={e => setForm({ ...form, [f.name]: e.target.value })} />
                ) : (
                  <input className={inputClass} type={f.type || 'text'} step={f.step || (f.type === 'number' ? 'any' : undefined)}
                    value={form[f.name]} required={f.required}
                    onChange={e => setForm({ ...form, [f.name]: e.target.value })} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-forest-600 hover:bg-forest-700 text-white disabled:opacity-60">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface RecordActionsProps {
  entity: EditableEntity;
  record: any;
  fields: FieldDef[];
  /** Human-readable name used in the edit title and delete confirmation */
  label?: string;
  onChanged: () => void;
  allowDelete?: boolean;
  className?: string;
}

/** Edit + Delete icon buttons, shown only to roles permitted by the backend. */
export const RecordActions: React.FC<RecordActionsProps> = ({ entity, record, fields, label, onChanged, allowDelete = true, className }) => {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const role = user?.role || '';
  const canEdit = EDIT_ROLES[entity]?.includes(role);
  const canDelete = allowDelete && DELETE_ROLES[entity]?.includes(role);
  if (!canEdit && !canDelete) return null;

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const name = label || 'this record';
    if (!window.confirm(`Delete "${name}"?\n\nThis cannot be undone from the app (a copy is kept in the audit log).`)) return;
    setDeleting(true);
    try {
      await api.delete(`/records/${entity}/${record.id}`);
      onChanged();
    } catch (err) {
      window.alert(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className={`inline-flex items-center gap-1 ${className || ''}`} onClick={e => e.stopPropagation()}>
        {canEdit && (
          <button type="button" title="Edit" aria-label="Edit"
            onClick={() => setEditing(true)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-forest-700 hover:bg-forest-50 transition-colors">
            <Pencil className="w-4 h-4" />
          </button>
        )}
        {canDelete && (
          <button type="button" title="Delete" aria-label="Delete" disabled={deleting}
            onClick={handleDelete}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50">
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          </button>
        )}
      </div>
      {editing && (
        <EditRecordModal
          entity={entity}
          record={record}
          fields={fields}
          title={`Edit ${label || 'record'}`}
          onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); onChanged(); }}
        />
      )}
    </>
  );
};
