import React, { useMemo, useState } from 'react';
import { Users, Plus, Search, Mail, Phone } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { EmptyState, Modal, PageHeader, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { Customer } from '../../types/garage';

export function CustomersView() {
  const { state, addCustomer } = useGarage();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | Customer['type']>('All');
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    type: 'Individual' as Customer['type'],
    city: 'Kigali',
    country: 'Rwanda',
    preferredBranchId: state.branches[0]?.id || '',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.customers.filter((c) => {
      if (typeFilter !== 'All' && c.type !== typeFilter) return false;
      if (!q) return true;
      return `${c.name} ${c.email} ${c.phone} ${c.city} ${c.country}`.toLowerCase().includes(q);
    });
  }, [state.customers, search, typeFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addCustomer({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      type: form.type,
      city: form.city.trim(),
      country: form.country.trim(),
      loyaltyPoints: 100,
      preferredBranchId: form.preferredBranchId,
      lastVisit: new Date().toISOString().slice(0, 10),
      notes: form.notes.trim() || undefined,
    });
    setOpen(false);
    setForm({ ...form, name: '', email: '', phone: '', notes: '' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers & Loyalty"
        subtitle="Manage individual owners, corporate accounts, and government contracts with vehicle portfolios and service reminders."
        action={
          <button type="button" onClick={() => setOpen(true)} className={primaryBtnCls}>
            <Plus className="w-4 h-4" />
            <span>Register Customer</span>
          </button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input className={inputCls + ' pl-9'} placeholder="Search customer name, email, city..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
          {(['All', 'Individual', 'Corporate', 'Government'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === t
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Surface>
          <EmptyState icon={Users} title="No customers found" description="Add a customer profile to link vehicles, estimates, and invoices." actionLabel="Register Customer" onAction={() => setOpen(true)} />
        </Surface>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((cust) => {
            const ownedVehicles = state.vehicles.filter((v) => v.ownerId === cust.id);
            const openInvoices = state.invoices.filter((i) => i.customerId === cust.id && i.status !== 'Paid').length;
            return (
              <Surface key={cust.id} className="p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">{cust.type} · {cust.city}, {cust.country}</div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50 truncate mt-0.5">{cust.name}</h3>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-slate-500">Loyalty</div>
                    <div className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">{cust.loyaltyPoints.toLocaleString()} pts</div>
                  </div>
                </div>

                <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{cust.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span className="font-mono">{cust.phone}</span>
                  </div>
                </div>

                <div className="pt-3 mt-auto border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-slate-500">Vehicles</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{ownedVehicles.length}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Open Bills</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{openInvoices}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-500">Last Visit</div>
                    <div className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">{cust.lastVisit}</div>
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Register Customer Account">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className={labelCls}>Full Name / Organization</label>
            <input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input required className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Account Type</label>
              <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Customer['type'] })}>
                <option value="Individual">Individual</option>
                <option value="Corporate">Corporate</option>
                <option value="Government">Government</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>City</label>
              <input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Country</label>
              <input className={inputCls} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Notes</label>
            <textarea rows={2} className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Preferences, fleet terms, reminders" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpen(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Save Customer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
