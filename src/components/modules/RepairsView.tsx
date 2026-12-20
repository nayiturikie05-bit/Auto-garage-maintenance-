import React, { useMemo, useState } from 'react';
import { Wrench, Plus, CheckCircle2, FileText, Loader2 } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { formatMoney } from '../../lib/i18n';
import { EmptyState, Modal, PageHeader, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { RepairJob, RepairStage } from '../../types/garage';

const STAGES: RepairStage[] = [
  'Requested',
  'Inspected',
  'Quoted',
  'Approved',
  'In Repair',
  'Quality Control',
  'Completed',
];

export function RepairsView({ openNewTrigger, onClearNewTrigger }: { openNewTrigger?: boolean; onClearNewTrigger?: () => void }) {
  const { state, addRepairJob, updateRepairStage, approveRepairQc, saveRepairReport, notify } = useGarage();
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [selectedJob, setSelectedJob] = useState<RepairJob | null>(null);
  const [docLoading, setDocLoading] = useState(false);

  const openAdd = Boolean(openNewTrigger);
  const [localAdd, setLocalAdd] = useState(false);
  const showAddModal = openAdd || localAdd;

  const closeAdd = () => {
    setLocalAdd(false);
    onClearNewTrigger?.();
  };

  const [form, setForm] = useState({
    vehicleId: state.vehicles[0]?.id || '',
    mechanicId: state.employees.find((e) => e.role.includes('Mechanic'))?.id || '',
    issueSummary: '',
    priority: 'Standard' as RepairJob['priority'],
    laborHours: 2.5,
    laborRateUsd: 48,
    selectedPartId: state.parts[0]?.id || '',
    partQty: 1,
    targetDate: new Date().toISOString().slice(0, 10),
    mechanicNotes: '',
  });

  const filtered = useMemo(() => {
    return state.repairs.filter((r) => {
      if (state.settings.activeBranchId !== 'ALL' && r.branchId !== state.settings.activeBranchId) return false;
      if (stageFilter !== 'All' && r.stage !== stageFilter) return false;
      return true;
    });
  }, [state.repairs, state.settings.activeBranchId, stageFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const vehicle = state.vehicles.find((v) => v.id === form.vehicleId);
    if (!vehicle || !form.issueSummary.trim()) return;
    const part = state.parts.find((p) => p.id === form.selectedPartId);
    addRepairJob({
      vehicleId: vehicle.id,
      customerId: vehicle.ownerId,
      branchId: vehicle.branchId,
      mechanicId: form.mechanicId,
      issueSummary: form.issueSummary.trim(),
      stage: 'Requested',
      priority: form.priority,
      laborHours: Number(form.laborHours) || 1,
      laborRateUsd: Number(form.laborRateUsd) || 45,
      partsUsed: part ? [{ partId: part.id, name: part.name, quantity: Number(form.partQty) || 1, unitPriceUsd: part.retailPriceUsd }] : [],
      qcApproved: false,
      createdAt: new Date().toISOString().slice(0, 10),
      targetDate: form.targetDate,
      mechanicNotes: form.mechanicNotes.trim(),
    });
    closeAdd();
    setForm({ ...form, issueSummary: '', mechanicNotes: '' });
  };

  const generateReport = async (job: RepairJob) => {
    const veh = state.vehicles.find((v) => v.id === job.vehicleId);
    const partsTotal = job.partsUsed.reduce((s, p) => s + p.quantity * p.unitPriceUsd, 0);
    const total = partsTotal + job.laborHours * job.laborRateUsd;
    setDocLoading(true);
    try {
      const res = await fetch('/api/ai/repair-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobNumber: job.jobNumber,
          vehicle: veh ? `${veh.year} ${veh.brand} ${veh.model} (${veh.plateNumber})` : 'Vehicle',
          issue: job.issueSummary,
          partsUsed: job.partsUsed.map((p) => `${p.quantity}x ${p.name}`).join(', '),
          mechanicNotes: job.mechanicNotes,
          laborHours: job.laborHours,
          currency: state.settings.currency,
          totalAmount: formatMoney(total, state.settings.currency),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not draft service report.');
      const text = `${data.report}\n\n${data.disclaimer || ''}`;
      saveRepairReport(job.id, text);
      setSelectedJob({ ...job, digitalReport: text });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to generate report.', 'error');
    } finally {
      setDocLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Repair Job Cards"
        subtitle="Track repair requests, quotations, assigned mechanics, spare parts, labor costs, quality control, and digital handover reports."
        action={
          <button type="button" onClick={() => setLocalAdd(true)} className={primaryBtnCls}>
            <Plus className="w-4 h-4" />
            <span>New Job Card</span>
          </button>
        }
      />

      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto w-fit max-w-full">
        {['All', ...STAGES].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStageFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              stageFilter === st
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Surface>
          <EmptyState
            icon={Wrench}
            title="No job cards in this stage"
            description="Open a new repair job card or switch your workflow filter."
            actionLabel="New Job Card"
            onAction={() => setLocalAdd(true)}
          />
        </Surface>
      ) : (
        <div className="space-y-4">
          {filtered.map((job) => {
            const veh = state.vehicles.find((v) => v.id === job.vehicleId);
            const mech = state.employees.find((e) => e.id === job.mechanicId);
            const stageIndex = STAGES.indexOf(job.stage);
            const progressPct = Math.round(((stageIndex + 1) / STAGES.length) * 100);
            const partsTotal = job.partsUsed.reduce((s, p) => s + p.quantity * p.unitPriceUsd, 0);
            const laborTotal = job.laborHours * job.laborRateUsd;
            const totalUsd = partsTotal + laborTotal;

            return (
              <Surface key={job.id} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{job.jobNumber}</span>
                      <span>·</span>
                      <span>{veh ? `${veh.brand} ${veh.model} (${veh.plateNumber})` : 'Vehicle'}</span>
                      <span>·</span>
                      <span>Lead: {mech?.name || 'Unassigned'}</span>
                      <span>·</span>
                      <StatusText label={job.priority} />
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                      {job.issueSummary}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="text-right mr-2">
                      <div className="text-[11px] text-slate-500">Total Quote</div>
                      <div className="font-mono text-sm font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                        {formatMoney(totalUsd, state.settings.currency)}
                      </div>
                    </div>
                    <select
                      aria-label={`Stage for ${job.jobNumber}`}
                      value={job.stage}
                      onChange={(e) => updateRepairStage(job.id, e.target.value as RepairStage)}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    >
                      {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={() => setSelectedJob(job)}
                      className={secondaryBtnCls + ' !py-1.5 !px-3 !text-xs'}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Details & Report</span>
                    </button>
                    {!job.qcApproved && job.stage === 'Quality Control' && (
                      <button
                        type="button"
                        onClick={() => approveRepairQc(job.id)}
                        className={primaryBtnCls + ' !py-1.5 !px-3 !text-xs'}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve QC</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    <StatusText label={job.stage} />
                    <span className="font-mono tabular-nums">Target {job.targetDate} · {progressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        job.stage === 'Completed' ? 'bg-emerald-600' : 'bg-blue-600 dark:bg-blue-500'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">Labor:</span>{' '}
                    <span className="font-mono tabular-nums">{job.laborHours} hrs ({formatMoney(laborTotal, state.settings.currency)})</span>
                  </div>
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">Parts:</span>{' '}
                    <span className="font-mono tabular-nums">{job.partsUsed.length} item(s) ({formatMoney(partsTotal, state.settings.currency)})</span>
                  </div>
                  <div className="sm:text-right">
                    <span className="font-medium text-slate-800 dark:text-slate-200">QC Sign-Off:</span>{' '}
                    <span>{job.qcApproved ? 'Approved' : 'Pending'}</span>
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
      )}

      {/* New Job Card Modal */}
      <Modal open={showAddModal} onClose={closeAdd} title="Open Repair Job Card" subtitle="Create an itemized quotation, assign a technician, and reserve parts">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Vehicle</label>
              <select className={inputCls} value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
                {state.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plateNumber} — {v.brand} {v.model}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Assigned Mechanic</label>
              <select className={inputCls} value={form.mechanicId} onChange={(e) => setForm({ ...form, mechanicId: e.target.value })}>
                {state.employees.filter((e) => e.role.includes('Mechanic')).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Reported Issue / Repair Scope</label>
            <input required className={inputCls} value={form.issueSummary} onChange={(e) => setForm({ ...form, issueSummary: e.target.value })} placeholder="e.g. Replace front brake pads and flush brake fluid" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Priority</label>
              <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as RepairJob['priority'] })}>
                <option value="Standard">Standard</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Est. Labor Hours</label>
              <input type="number" step="0.5" min={0.5} className={inputCls + ' font-mono'} value={form.laborHours} onChange={(e) => setForm({ ...form, laborHours: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Rate / Hour (USD)</label>
              <input type="number" min={10} className={inputCls + ' font-mono'} value={form.laborRateUsd} onChange={(e) => setForm({ ...form, laborRateUsd: Number(e.target.value) })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Required Spare Part</label>
              <select className={inputCls} value={form.selectedPartId} onChange={(e) => setForm({ ...form, selectedPartId: e.target.value })}>
                <option value="">No part assigned yet</option>
                {state.parts.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({formatMoney(p.retailPriceUsd, state.settings.currency)})</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Quantity</label>
              <input type="number" min={1} className={inputCls + ' font-mono'} value={form.partQty} onChange={(e) => setForm({ ...form, partQty: Number(e.target.value) })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Target Delivery Date</label>
              <input type="date" className={inputCls} value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Mechanic Notes</label>
              <input className={inputCls} value={form.mechanicNotes} onChange={(e) => setForm({ ...form, mechanicNotes: e.target.value })} placeholder="Initial observations" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={closeAdd} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Create Job Card</button>
          </div>
        </form>
      </Modal>

      {/* Job Details & Digital Service Report Modal */}
      <Modal
        open={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `Job Card ${selectedJob.jobNumber}` : 'Job Card'}
        subtitle={selectedJob?.issueSummary}
        maxWidth="max-w-2xl"
      >
        {selectedJob && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Current Stage</div>
                <div className="mt-1"><StatusText label={selectedJob.stage} /></div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Quality Control</div>
                <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{selectedJob.qcApproved ? 'Approved for Handover' : 'Awaiting Final Inspection'}</div>
              </div>
            </div>

            {selectedJob.mechanicNotes && (
              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Technician Notes</div>
                <p className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg">{selectedJob.mechanicNotes}</p>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Parts Breakdown</div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {selectedJob.partsUsed.map((p) => (
                  <div key={p.partId} className="flex items-center justify-between px-3 py-2 text-sm">
                    <span className="text-slate-800 dark:text-slate-200">{p.quantity}× {p.name}</span>
                    <span className="font-mono text-xs tabular-nums">{formatMoney(p.quantity * p.unitPriceUsd, state.settings.currency)}</span>
                  </div>
                ))}
                {selectedJob.partsUsed.length === 0 && (
                  <div className="px-3 py-2 text-xs text-slate-500">No spare parts billed yet.</div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">Digital Service Report</h4>
                <button type="button" onClick={() => generateReport(selectedJob)} disabled={docLoading} className={secondaryBtnCls + ' !py-1.5 !px-3 !text-xs'}>
                  {docLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                  <span>{selectedJob.digitalReport ? 'Regenerate Draft' : 'Draft with AI'}</span>
                </button>
              </div>
              {selectedJob.digitalReport ? (
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {selectedJob.digitalReport}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Generate a structured customer handover report documenting inspection findings, replaced parts, labor, and post-service advice.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
