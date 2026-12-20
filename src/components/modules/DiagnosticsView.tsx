import React, { useState } from 'react';
import { Activity, Plus, Search, Loader2, ShieldAlert } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { Modal, PageHeader, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { DiagnosticCheckItem, DiagnosticReport } from '../../types/garage';

interface DtcLookupResult {
  code: string;
  title: string;
  system: string;
  severity: string;
  driveSafety: string;
  summary: string;
  commonCauses: string[];
  inspectionSteps: string[];
  estimatedLaborHours: string;
  estimatedCostRange: string;
  relatedParts: string[];
}

const DEFAULT_CHECKS: DiagnosticCheckItem[] = [
  { system: 'Engine', status: 'Pass', reading: 'Idle smooth' },
  { system: 'OBD-II Scan', status: 'Pass', reading: 'No DTC stored' },
  { system: 'Brakes', status: 'Pass', reading: '7.5 mm pads' },
  { system: 'Battery', status: 'Pass', reading: '12.6V resting' },
  { system: 'Electrical', status: 'Pass', reading: 'Charging 14.1V' },
  { system: 'Transmission', status: 'Pass', reading: 'Fluid level normal' },
  { system: 'Suspension & Steering', status: 'Pass', reading: 'No looseness' },
  { system: 'Tires', status: 'Pass', reading: '6.2 mm uniform' },
];

export function DiagnosticsView() {
  const { state, addDiagnostic, notify } = useGarage();
  const [dtcCode, setDtcCode] = useState('P0401');
  const [dtcVehicle, setDtcVehicle] = useState('2024 Toyota Land Cruiser Prado 2.8D');
  const [dtcLoading, setDtcLoading] = useState(false);
  const [dtcError, setDtcError] = useState('');
  const [dtcResult, setDtcResult] = useState<DtcLookupResult | null>(null);
  const [dtcDisclaimer, setDtcDisclaimer] = useState('');

  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({
    vehicleId: state.vehicles[0]?.id || '',
    mechanicId: state.employees.find((e) => e.role.includes('Mechanic'))?.id || '',
    obdCodes: '',
    summary: '',
    batteryVoltage: '12.6V',
    brakePadMm: '6.5 mm',
    tireTreadMm: '6.0 mm',
    overallStatus: 'Healthy' as DiagnosticReport['overallStatus'],
  });

  const handleDtcLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setDtcError('');
    setDtcLoading(true);
    try {
      const res = await fetch('/api/ai/dtc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: dtcCode.trim().toUpperCase(),
          vehicleSummary: dtcVehicle,
          currency: state.settings.currency,
          region: state.settings.activeRegion,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to look up DTC code.');
      setDtcResult(data.result);
      setDtcDisclaimer(data.disclaimer || '');
    } catch (err) {
      setDtcError(err instanceof Error ? err.message : 'Unable to analyze trouble code.');
      setDtcResult(null);
    } finally {
      setDtcLoading(false);
    }
  };

  const handleAddReport = (e: React.FormEvent) => {
    e.preventDefault();
    const vehicle = state.vehicles.find((v) => v.id === form.vehicleId);
    if (!vehicle) return;
    const codes = form.obdCodes
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    addDiagnostic({
      vehicleId: vehicle.id,
      branchId: vehicle.branchId,
      mechanicId: form.mechanicId,
      date: new Date().toISOString().slice(0, 10),
      obdCodes: codes,
      summary: form.summary.trim() || 'Routine multi-point diagnostic scan completed.',
      batteryVoltage: form.batteryVoltage,
      brakePadMm: form.brakePadMm,
      tireTreadMm: form.tireTreadMm,
      overallStatus: form.overallStatus,
      checks: DEFAULT_CHECKS.map((c) =>
        c.system === 'OBD-II Scan' && codes.length > 0
          ? { ...c, status: 'Advisory', reading: codes.join(', ') }
          : c
      ),
    });
    setOpenAdd(false);
    notify('Inspection checklist logged to vehicle history.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Car Diagnostics & OBD-II Lab"
        subtitle="Computerized 8-system inspections, live trouble code interpretation, battery testing, brakes, and tire wear reports."
        action={
          <button type="button" onClick={() => setOpenAdd(true)} className={primaryBtnCls}>
            <Plus className="w-4 h-4" />
            <span>Log Inspection</span>
          </button>
        }
      />

      {/* Real Gemini OBD-II DTC Code Interpreter */}
      <Surface className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              OBD-II Diagnostic Trouble Code Interpreter
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Analyze fault codes (e.g. P0300, P0401, P0299, C0035, U0100) with regional cost estimates in {state.settings.currency}
            </p>
          </div>
          <Activity className="w-4 h-4 text-slate-400 shrink-0" />
        </div>

        <form onSubmit={handleDtcLookup} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3">
            <input
              required
              className={inputCls + ' font-mono uppercase'}
              placeholder="Code (e.g. P0401)"
              value={dtcCode}
              onChange={(e) => setDtcCode(e.target.value.toUpperCase())}
              maxLength={6}
            />
          </div>
          <div className="md:col-span-6">
            <input
              className={inputCls}
              placeholder="Vehicle make, model, engine (optional)"
              value={dtcVehicle}
              onChange={(e) => setDtcVehicle(e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <button type="submit" disabled={dtcLoading} className={primaryBtnCls + ' w-full'}>
              {dtcLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>{dtcLoading ? 'Analyzing...' : 'Decode DTC'}</span>
            </button>
          </div>
        </form>

        {dtcError && (
          <div className="mt-4 p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
            {dtcError}
          </div>
        )}

        {dtcResult && (
          <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{dtcResult.code}</span>
                  <span>·</span>
                  <span>{dtcResult.system}</span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">Est. {dtcResult.estimatedCostRange}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50 mt-0.5">{dtcResult.title}</h3>
              </div>
              <StatusText label={dtcResult.severity} />
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{dtcResult.summary}</p>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Drive safety guidance:</span> {dtcResult.driveSafety} · Est. labor: {dtcResult.estimatedLaborHours}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">Common Causes</h4>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
                  {dtcResult.commonCauses.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">Recommended Inspection Steps</h4>
                <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-decimal pl-4">
                  {dtcResult.inspectionSteps.map((item, i) => <li key={i}>{item}</li>)}
                </ol>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">Related Spare Parts</h4>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
                  {dtcResult.relatedParts.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>
            </div>

            {dtcDisclaimer && (
              <div className="flex items-start gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>{dtcDisclaimer}</span>
              </div>
            )}
          </div>
        )}
      </Surface>

      {/* Logged 8-System Inspection Reports */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">Recent Mechanic Inspection Reports</h2>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {state.diagnostics.map((rep) => {
            const veh = state.vehicles.find((v) => v.id === rep.vehicleId);
            const mech = state.employees.find((e) => e.id === rep.mechanicId);
            return (
              <Surface key={rep.id} className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {rep.date} · {veh?.plateNumber} · {mech?.name || 'Technician'}
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                      {veh ? `${veh.brand} ${veh.model}` : 'Vehicle'}
                    </h3>
                  </div>
                  <StatusText label={rep.overallStatus} />
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{rep.summary}</p>

                <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <div className="text-slate-500">Battery</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{rep.batteryVoltage}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Brake Pads</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{rep.brakePadMm}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Tire Tread</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{rep.tireTreadMm}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {rep.checks.map((chk) => (
                    <div key={chk.system} className="flex items-center justify-between gap-2 text-xs py-1">
                      <span className="text-slate-700 dark:text-slate-300 truncate">{chk.system}</span>
                      <StatusText label={chk.status} />
                    </div>
                  ))}
                </div>

                {rep.obdCodes.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">Stored DTCs: <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{rep.obdCodes.join(', ')}</span></span>
                    <button
                      type="button"
                      onClick={() => {
                        setDtcCode(rep.obdCodes[0]);
                        if (veh) setDtcVehicle(`${veh.year} ${veh.brand} ${veh.model}`);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Inspect {rep.obdCodes[0]}
                    </button>
                  </div>
                )}
              </Surface>
            );
          })}
        </div>
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Log Diagnostic Inspection" subtitle="Record computerized OBD-II scan and safety readings">
        <form onSubmit={handleAddReport} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Vehicle</label>
              <select className={inputCls} value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
                {state.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plateNumber} — {v.brand} {v.model}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Inspector</label>
              <select className={inputCls} value={form.mechanicId} onChange={(e) => setForm({ ...form, mechanicId: e.target.value })}>
                {state.employees.filter((e) => e.role.includes('Mechanic')).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Battery Voltage</label>
              <input className={inputCls + ' font-mono'} value={form.batteryVoltage} onChange={(e) => setForm({ ...form, batteryVoltage: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Brake Pad Depth</label>
              <input className={inputCls + ' font-mono'} value={form.brakePadMm} onChange={(e) => setForm({ ...form, brakePadMm: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Tire Tread Depth</label>
              <input className={inputCls + ' font-mono'} value={form.tireTreadMm} onChange={(e) => setForm({ ...form, tireTreadMm: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>OBD-II Codes (comma separated)</label>
              <input className={inputCls + ' font-mono uppercase'} value={form.obdCodes} onChange={(e) => setForm({ ...form, obdCodes: e.target.value })} placeholder="e.g. P0300, P0420" />
            </div>
            <div>
              <label className={labelCls}>Overall Status</label>
              <select className={inputCls} value={form.overallStatus} onChange={(e) => setForm({ ...form, overallStatus: e.target.value as DiagnosticReport['overallStatus'] })}>
                <option value="Healthy">Healthy</option>
                <option value="Attention Needed">Attention Needed</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Inspection Summary</label>
            <textarea rows={3} required className={inputCls} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder="Describe key findings, wear items, and recommended follow-up" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenAdd(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Save Report</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
