import React, { useMemo, useState } from 'react';
import { Calendar, Plus } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { EmptyState, Modal, PageHeader, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { Appointment } from '../../types/garage';

export function AppointmentsView() {
  const { state, addAppointment, updateAppointmentStatus } = useGarage();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    vehicleId: state.vehicles[0]?.id || '',
    branchId: state.branches[0]?.id || '',
    serviceType: 'Scheduled Preventive Maintenance',
    date: new Date().toISOString().slice(0, 10),
    time: '09:30',
    bay: 'Bay 03',
    assignedMechanicId: state.employees.find((e) => e.role.includes('Mechanic'))?.id || '',
    notes: '',
  });

  const filtered = useMemo(() => {
    return state.appointments.filter((a) => {
      if (state.settings.activeBranchId !== 'ALL' && a.branchId !== state.settings.activeBranchId) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      return true;
    });
  }, [state.appointments, state.settings.activeBranchId, statusFilter]);

  const calendarDays = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    filtered.forEach((apt) => {
      const list = map.get(apt.date) || [];
      list.push(apt);
      map.set(apt.date, list);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const vehicle = state.vehicles.find((v) => v.id === form.vehicleId);
    if (!vehicle) return;
    addAppointment({
      vehicleId: vehicle.id,
      customerId: vehicle.ownerId,
      branchId: form.branchId,
      serviceType: form.serviceType.trim(),
      date: form.date,
      time: form.time,
      bay: form.bay.trim() || 'Bay 01',
      assignedMechanicId: form.assignedMechanicId || undefined,
      status: 'Scheduled',
      notes: form.notes.trim() || undefined,
    });
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Appointments"
        subtitle="Schedule vehicle drop-offs, assign workshop bays and technicians, and track check-in progress."
        action={
          <button type="button" onClick={() => setOpen(true)} className={primaryBtnCls}>
            <Plus className="w-4 h-4" />
            <span>Book Service</span>
          </button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto">
          {['All', 'Scheduled', 'Checked In', 'In Progress', 'Completed'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
          {(['list', 'calendar'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                viewMode === m
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {m} view
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Surface>
          <EmptyState
            icon={Calendar}
            title="No appointments found"
            description="Create a new service booking to allocate bays and technicians."
            actionLabel="Book Service"
            onAction={() => setOpen(true)}
          />
        </Surface>
      ) : viewMode === 'list' ? (
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-3 px-5">Date & Time</th>
                  <th className="py-3 px-4">Vehicle & Customer</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Bay / Technician</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.map((apt) => {
                  const veh = state.vehicles.find((v) => v.id === apt.vehicleId);
                  const cust = state.customers.find((c) => c.id === apt.customerId);
                  const mech = state.employees.find((e) => e.id === apt.assignedMechanicId);
                  return (
                    <tr key={apt.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-5 font-mono text-xs tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{apt.date}</div>
                        <div className="text-slate-500">{apt.time}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {veh ? `${veh.brand} ${veh.model}` : 'Vehicle'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {veh?.plateNumber} · {cust?.name}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300 max-w-[260px]">
                        <div className="truncate">{apt.serviceType}</div>
                        {apt.notes && <div className="text-xs text-slate-500 truncate">{apt.notes}</div>}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        <div className="font-medium text-slate-800 dark:text-slate-200">{apt.bay}</div>
                        <div>{mech?.name || 'Unassigned'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusText label={apt.status} />
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <select
                          aria-label={`Update status for ${veh?.plateNumber || 'appointment'}`}
                          value={apt.status}
                          onChange={(e) => updateAppointmentStatus(apt.id, e.target.value as Appointment['status'])}
                          className="px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                        >
                          {(['Scheduled', 'Checked In', 'In Progress', 'Completed', 'Cancelled'] as const).map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {calendarDays.map(([date, list]) => (
            <Surface key={date} className="p-5">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-50 font-mono tabular-nums">{date}</span>
                <span className="text-xs text-slate-500 tabular-nums">{list.length} bookings</span>
              </div>
              <div className="space-y-3">
                {list.map((apt) => {
                  const veh = state.vehicles.find((v) => v.id === apt.vehicleId);
                  return (
                    <div key={apt.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                        <span>{apt.time}</span>
                        <span>{apt.bay}</span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {veh?.plateNumber} — {veh?.model}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 truncate">{apt.serviceType}</div>
                      <div className="pt-1">
                        <StatusText label={apt.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Surface>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Book Service Appointment" subtitle="Reserve a service bay and assign a mechanic">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className={labelCls}>Vehicle</label>
            <select className={inputCls} value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
              {state.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plateNumber} — {v.brand} {v.model}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Service Description</label>
            <input required className={inputCls} value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Date</label>
              <input type="date" required className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Time</label>
              <input type="time" required className={inputCls} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Bay</label>
              <input className={inputCls} value={form.bay} onChange={(e) => setForm({ ...form, bay: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Branch</label>
              <select className={inputCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Assigned Technician</label>
              <select className={inputCls} value={form.assignedMechanicId} onChange={(e) => setForm({ ...form, assignedMechanicId: e.target.value })}>
                {state.employees.filter((e) => e.role.includes('Mechanic')).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Intake Notes</label>
            <textarea rows={2} className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Customer symptom report or special instructions" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpen(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Confirm Booking</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
