import React, { useState } from 'react';
import { MapPin, Phone, Plus, Navigation } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { formatMoney } from '../../lib/i18n';
import { Modal, PageHeader, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { MobileDispatch } from '../../types/garage';

export function MobileAssistView() {
  const { state, addMobileDispatch, updateDispatchStatus } = useGarage();
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    serviceType: 'Roadside Assistance' as MobileDispatch['serviceType'],
    locationLabel: '',
    coordinates: '-1.9441, 30.0619',
    vehicleInfo: '',
    assignedMechanicId: state.employees.find((e) => e.role.includes('Mechanic'))?.id || '',
    etaMinutes: 20,
    feeUsd: 75,
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.locationLabel.trim()) return;
    addMobileDispatch({
      ...form,
      etaMinutes: Number(form.etaMinutes) || 20,
      feeUsd: Number(form.feeUsd) || 65,
      status: 'Dispatched',
      createdAt: new Date().toTimeString().slice(0, 5),
    });
    setOpen(false);
    setForm({ ...form, customerName: '', phone: '', locationLabel: '', vehicleInfo: '' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mobile Mechanic & Roadside Assistance"
        subtitle="Dispatch technicians for emergency breakdowns, mobile appointments, GPS coordinates tracking, and towing requests."
        action={
          <button type="button" onClick={() => setOpen(true)} className={primaryBtnCls}>
            <Plus className="w-4 h-4" />
            <span>Dispatch Unit</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {state.mobileDispatches.map((req) => {
          const mech = state.employees.find((e) => e.id === req.assignedMechanicId);
          return (
            <Surface key={req.id} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-xs text-slate-500">
                    {req.requestCode} · Logged {req.createdAt} · ETA {req.etaMinutes} min
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 mt-0.5">{req.serviceType}</h3>
                  <div className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{req.customerName}</div>
                </div>
                <StatusText label={req.status} />
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 py-3 border-y border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{req.locationLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Navigation className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-mono">{req.coordinates}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-mono">{req.phone}</span>
                </div>
                <div className="pt-1 font-medium text-slate-800 dark:text-slate-200">{req.vehicleInfo}</div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  Mechanic: <span className="font-medium text-slate-800 dark:text-slate-200">{mech?.name || 'Standby'}</span> ·{' '}
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{formatMoney(req.feeUsd, state.settings.currency)}</span>
                </div>
                <select
                  aria-label={`Dispatch status for ${req.requestCode}`}
                  value={req.status}
                  onChange={(e) => updateDispatchStatus(req.id, e.target.value as MobileDispatch['status'])}
                  className="px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="Dispatched">Dispatched</option>
                  <option value="En Route">En Route</option>
                  <option value="On Site">On Site</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </Surface>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Dispatch Mobile Mechanic / Towing">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Customer Name</label>
              <input required className={inputCls} value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Phone Number</label>
              <input required className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+250 ..." />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Service Type</label>
              <select className={inputCls} value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value as MobileDispatch['serviceType'] })}>
                <option value="Roadside Assistance">Roadside Assistance</option>
                <option value="Emergency Breakdown">Emergency Breakdown</option>
                <option value="Mobile Maintenance">Mobile Maintenance</option>
                <option value="Vehicle Towing">Vehicle Towing</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Assigned Mechanic</label>
              <select className={inputCls} value={form.assignedMechanicId} onChange={(e) => setForm({ ...form, assignedMechanicId: e.target.value })}>
                {state.employees.filter((e) => e.role.includes('Mechanic')).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Location Description</label>
            <input required className={inputCls} value={form.locationLabel} onChange={(e) => setForm({ ...form, locationLabel: e.target.value })} placeholder="Road, landmark, district" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>GPS Coordinates</label>
              <input className={inputCls + ' font-mono'} value={form.coordinates} onChange={(e) => setForm({ ...form, coordinates: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>ETA (min)</label>
              <input type="number" min={1} className={inputCls + ' font-mono'} value={form.etaMinutes} onChange={(e) => setForm({ ...form, etaMinutes: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Callout Fee (USD)</label>
              <input type="number" min={0} className={inputCls + ' font-mono'} value={form.feeUsd} onChange={(e) => setForm({ ...form, feeUsd: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Vehicle Info</label>
            <input required className={inputCls} value={form.vehicleInfo} onChange={(e) => setForm({ ...form, vehicleInfo: e.target.value })} placeholder="Year, Make, Model, Plate" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpen(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Send Dispatch</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
