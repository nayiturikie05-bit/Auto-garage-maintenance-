import React, { useState } from 'react';
import { Building2, Plus, MapPin, Phone } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { Modal, PageHeader, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { CurrencyCode, GarageBranch } from '../../types/garage';

export function GaragesView() {
  const { state, addBranch, updateSettings } = useGarage();
  const [open, setOpen] = useState(false);
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [form, setForm] = useState({
    name: '',
    city: '',
    country: 'Rwanda',
    region: 'Africa' as GarageBranch['region'],
    address: '',
    phone: '',
    bays: 8,
    taxRate: 18,
    currency: 'RWF' as CurrencyCode,
    managerName: '',
    departments: 'Mechanical, Diagnostics, Spare Parts',
  });

  const regions = ['All', 'Africa', 'Europe', 'Asia', 'North America', 'South America', 'Oceania'];
  const visible = regionFilter === 'All' ? state.branches : state.branches.filter((b) => b.region === regionFilter);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.city.trim()) return;
    addBranch({
      name: form.name.trim(),
      city: form.city.trim(),
      country: form.country.trim(),
      region: form.region,
      address: form.address.trim() || 'Main Automotive District',
      phone: form.phone.trim() || '+250 788 000 000',
      bays: Number(form.bays) || 6,
      occupiedBays: 0,
      departments: form.departments
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      taxRate: Number(form.taxRate) || 0,
      currency: form.currency,
      managerName: form.managerName.trim() || 'Assigned Manager',
      status: 'Operational',
    });
    setOpen(false);
    setForm({
      name: '',
      city: '',
      country: 'Rwanda',
      region: 'Africa',
      address: '',
      phone: '',
      bays: 8,
      taxRate: 18,
      currency: 'RWF',
      managerName: '',
      departments: 'Mechanical, Diagnostics, Spare Parts',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Global Garages & Branches"
        subtitle="Manage multinational workshops, service bays, departments, local tax compliance, and branch currencies."
        action={
          <button type="button" onClick={() => setOpen(true)} className={primaryBtnCls}>
            <Plus className="w-4 h-4" />
            <span>Register Garage</span>
          </button>
        }
      />

      {/* Interactive Region Filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
        {regions.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegionFilter(r)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              regionFilter === r
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visible.map((branch) => {
          const util = Math.round((branch.occupiedBays / Math.max(1, branch.bays)) * 100);
          const branchStaff = state.employees.filter((e) => e.branchId === branch.id).length;
          const branchVehicles = state.vehicles.filter((v) => v.branchId === branch.id).length;
          const isSelected = state.settings.activeBranchId === branch.id;

          return (
            <Surface key={branch.id} className="p-6 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{branch.region}</span>
                    <span aria-hidden="true">·</span>
                    <span>{branch.currency}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Tax {branch.taxRate}%</span>
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-slate-50 truncate">
                    {branch.name}
                  </h2>
                </div>
                <StatusText label={branch.status} />
              </div>

              <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="truncate">
                    {branch.address}, {branch.city}, {branch.country}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="font-mono text-xs">{branch.phone}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 py-3 border-y border-slate-100 dark:border-slate-800 text-sm">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Active Bays</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {branch.occupiedBays}/{branch.bays} ({util}%)
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Staff</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {branchStaff}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Vehicles</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {branchVehicles}
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Departments:</span>{' '}
                {branch.departments.join(' · ')}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Manager: <span className="font-medium text-slate-800 dark:text-slate-200">{branch.managerName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => updateSettings({ activeBranchId: isSelected ? 'ALL' : branch.id, currency: branch.currency })}
                  className={isSelected ? primaryBtnCls + ' !py-1.5 !px-3 !text-xs' : secondaryBtnCls + ' !py-1.5 !px-3 !text-xs'}
                >
                  {isSelected ? 'Focused Branch' : 'Focus Branch'}
                </button>
              </div>
            </Surface>
          );
        })}
      </div>

      {visible.length === 0 && (
        <Surface className="p-10 text-center">
          <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No garage branches registered in {regionFilter} yet.</p>
          <button type="button" onClick={() => setOpen(true)} className={primaryBtnCls + ' mt-4'}>
            Register First {regionFilter} Branch
          </button>
        </Surface>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Register New Garage Branch" subtitle="Connect a new workshop to AUTO MOBILE MULTINATIONAL CORPORATION">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelCls}>Garage / Branch Name</label>
            <input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Kigali Industrial Service Hub" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>City</label>
              <input required className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Kigali" />
            </div>
            <div>
              <label className={labelCls}>Country</label>
              <input required className={inputCls} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Region</label>
              <select className={inputCls} value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value as GarageBranch['region'] })}>
                {regions.filter((r) => r !== 'All').map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Currency</label>
              <select className={inputCls} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })}>
                {(['USD', 'RWF', 'KES', 'UGX', 'EUR', 'GBP'] as CurrencyCode[]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Local Tax (%)</label>
              <input type="number" min={0} max={40} className={inputCls} value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Service Bays</label>
              <input type="number" min={1} max={100} className={inputCls} value={form.bays} onChange={(e) => setForm({ ...form, bays: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Branch Manager</label>
              <input className={inputCls} value={form.managerName} onChange={(e) => setForm({ ...form, managerName: e.target.value })} placeholder="Full name" />
            </div>
          </div>
          <div>
            <label className={labelCls}>Address</label>
            <input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Street / industrial zone" />
          </div>
          <div>
            <label className={labelCls}>Phone</label>
            <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+250 ..." />
          </div>
          <div>
            <label className={labelCls}>Departments (comma separated)</label>
            <input className={inputCls} value={form.departments} onChange={(e) => setForm({ ...form, departments: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpen(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Register Branch</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
