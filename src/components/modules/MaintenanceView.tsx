import React, { useState } from 'react';
import { CalendarCheck, Plus, Loader2, Sparkles, ShieldAlert } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { formatMoney } from '../../lib/i18n';
import { Modal, PageHeader, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { MaintenanceTask } from '../../types/garage';

interface AiScheduleTask {
  activity: string;
  intervalSpec: string;
  nextDueKm: string;
  priority: string;
  estimatedCost: string;
  notes: string;
}

export function MaintenanceView() {
  const { state, addMaintenanceTask, updateMaintenanceStatus } = useGarage();
  const [selectedVehicleId, setSelectedVehicleId] = useState(state.vehicles[0]?.id || '');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSchedule, setAiSchedule] = useState<{ vehicleSummary: string; conditionNote: string; tasks: AiScheduleTask[] } | null>(null);
  const [aiDisclaimer, setAiDisclaimer] = useState('');

  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({
    vehicleId: state.vehicles[0]?.id || '',
    activity: 'Engine Oil & Filter' as MaintenanceTask['activity'],
    oemIntervalSpec: 'According to manufacturer spec',
    lastDoneKm: 30000,
    dueKm: 40000,
    dueDate: new Date().toISOString().slice(0, 10),
    estimatedCostUsd: 120,
  });

  const handleGenerateSchedule = async () => {
    const veh = state.vehicles.find((v) => v.id === selectedVehicleId);
    if (!veh) return;
    setAiError('');
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: veh.brand,
          model: veh.model,
          year: veh.year,
          fuelType: veh.fuelType,
          transmission: veh.transmission,
          mileageKm: veh.mileageKm,
          operatingCondition: veh.operatingCondition,
          currency: state.settings.currency,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate schedule.');
      setAiSchedule(data.schedule);
      setAiDisclaimer(data.disclaimer || '');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate OEM schedule.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addMaintenanceTask({
      ...form,
      lastDoneKm: Number(form.lastDoneKm) || 0,
      dueKm: Number(form.dueKm) || 0,
      estimatedCostUsd: Number(form.estimatedCostUsd) || 0,
      status: 'On Track',
    });
    setOpenAdd(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Preventive Maintenance"
        subtitle="Intervals are calculated from each vehicle manufacturer's specifications, current odometer reading, and operating conditions."
        action={
          <button type="button" onClick={() => setOpenAdd(true)} className={primaryBtnCls}>
            <Plus className="w-4 h-4" />
            <span>Schedule Task</span>
          </button>
        }
      />

      {/* Active Maintenance Ledger */}
      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-slate-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Maintenance Schedule</h2>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">{state.maintenance.length} tracked activities</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-5">Vehicle</th>
                <th className="py-3 px-4">Activity & OEM Interval</th>
                <th className="py-3 px-4 text-right">Due Mileage</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Est. Cost</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {state.maintenance.map((task) => {
                const veh = state.vehicles.find((v) => v.id === task.vehicleId);
                return (
                  <tr key={task.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-5 whitespace-nowrap">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{veh ? `${veh.brand} ${veh.model}` : 'Vehicle'}</div>
                      <div className="font-mono text-xs text-slate-500">{veh?.plateNumber}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{task.activity}</div>
                      <div className="text-xs text-slate-500">{task.oemIntervalSpec}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {task.dueKm.toLocaleString()} km
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {task.dueDate}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatMoney(task.estimatedCostUsd, state.settings.currency)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText label={task.status} />
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <select
                        aria-label={`Update ${task.activity} status`}
                        value={task.status}
                        onChange={(e) => updateMaintenanceStatus(task.id, e.target.value as MaintenanceTask['status'])}
                        className="px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                      >
                        <option value="On Track">On Track</option>
                        <option value="Due Soon">Due Soon</option>
                        <option value="Overdue">Overdue</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Surface>

      {/* AI OEM-Aware Schedule Planner */}
      <Surface className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              Vehicle-Specific Maintenance Planner
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate tailored service intervals using exact brand, powertrain, mileage, and driving environment.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              className={inputCls + ' sm:w-64'}
            >
              {state.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber} — {v.brand} {v.model}
                </option>
              ))}
            </select>
            <button type="button" onClick={handleGenerateSchedule} disabled={aiLoading} className={primaryBtnCls}>
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{aiLoading ? 'Generating...' : 'Generate Plan'}</span>
            </button>
          </div>
        </div>

        {aiError && (
          <div className="p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
            {aiError}
          </div>
        )}

        {aiSchedule && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">{aiSchedule.vehicleSummary}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{aiSchedule.conditionNote}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 pr-4">Activity</th>
                    <th className="py-2 pr-4">Interval Spec</th>
                    <th className="py-2 pr-4">Next Due</th>
                    <th className="py-2 pr-4">Priority</th>
                    <th className="py-2 text-right">Est. Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {aiSchedule.tasks.map((t, i) => (
                    <tr key={i}>
                      <td className="py-2.5 pr-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{t.activity}</div>
                        <div className="text-xs text-slate-500">{t.notes}</div>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">{t.intervalSpec}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs tabular-nums whitespace-nowrap">{t.nextDueKm}</td>
                      <td className="py-2.5 pr-4"><StatusText label={t.priority} /></td>
                      <td className="py-2.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">{t.estimatedCost}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {aiDisclaimer && (
              <div className="flex items-start gap-2 text-xs text-slate-500">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <span>{aiDisclaimer}</span>
              </div>
            )}
          </div>
        )}
      </Surface>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Schedule Maintenance Activity">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className={labelCls}>Vehicle</label>
            <select className={inputCls} value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
              {state.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plateNumber} — {v.brand} {v.model}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Activity</label>
            <select className={inputCls} value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value as MaintenanceTask['activity'] })}>
              {[
                'Engine Oil & Filter',
                'Brake Inspection',
                'Tire Rotation & Alignment',
                'Battery Testing',
                'Coolant Replacement',
                'Transmission Service',
                'Air Conditioning Service',
                'Timing Belt Inspection',
                'EV Thermal & High-Voltage Check',
                'General Inspection',
              ].map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Manufacturer Interval Spec</label>
            <input className={inputCls} value={form.oemIntervalSpec} onChange={(e) => setForm({ ...form, oemIntervalSpec: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Last Done (km)</label>
              <input type="number" className={inputCls + ' font-mono'} value={form.lastDoneKm} onChange={(e) => setForm({ ...form, lastDoneKm: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Due At (km)</label>
              <input type="number" className={inputCls + ' font-mono'} value={form.dueKm} onChange={(e) => setForm({ ...form, dueKm: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Est. Cost (USD)</label>
              <input type="number" className={inputCls + ' font-mono'} value={form.estimatedCostUsd} onChange={(e) => setForm({ ...form, estimatedCostUsd: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Target Due Date</label>
            <input type="date" className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenAdd(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Save Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
