import React from 'react';
import { Download } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useGarage } from '../../context/GarageContext';
import { formatMoney } from '../../lib/i18n';
import { PageHeader, Surface, secondaryBtnCls } from '../ui/Primitives';

const REVENUE_CHANNELS = [
  { name: 'Workshop Service & Repairs', value: 42600, color: '#2563eb' },
  { name: 'Spare Parts Counter Sales', value: 19400, color: '#0f172a' },
  { name: 'Fleet Contracts & Subscriptions', value: 14800, color: '#475569' },
  { name: 'Mobile Mechanic & Towing', value: 5200, color: '#0284c7' },
  { name: 'Training Academy & Diagnostics', value: 4900, color: '#64748b' },
];

export function ReportsView() {
  const { state, notify } = useGarage();

  const exportCsv = () => {
    const headers = ['JobNumber', 'Issue', 'Stage', 'LaborHours', 'LaborRateUSD', 'PartsUSD'];
    const rows = state.repairs.map((r) => {
      const partsUsd = r.partsUsed.reduce((s, p) => s + p.quantity * p.unitPriceUsd, 0);
      return [r.jobNumber, `"${r.issueSummary.replace(/"/g, '""')}"`, r.stage, r.laborHours, r.laborRateUsd, partsUsd].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auto-garage-repairs-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Repair operations CSV exported.');
  };

  const totalRevenue = REVENUE_CHANNELS.reduce((s, c) => s + c.value, 0);
  const completedJobs = state.repairs.filter((r) => r.stage === 'Completed').length;
  const totalPartsVal = state.parts.reduce((s, p) => s + p.stockQty * p.unitCostUsd, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Reports & Business Model"
        subtitle="Global revenue streams, operational KPIs, workshop subscriptions, and downloadable data exports."
        action={
          <button type="button" onClick={exportCsv} className={secondaryBtnCls}>
            <Download className="w-4 h-4" />
            <span>Export Repairs CSV</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Surface className="lg:col-span-5 p-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50 mb-1">Revenue Stream Mix</h2>
          <p className="text-xs text-slate-500 mb-4">December monthly breakdown ({formatMoney(totalRevenue, state.settings.currency)})</p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={REVENUE_CHANNELS} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={2}>
                  {REVENUE_CHANNELS.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => formatMoney(Number(v ?? 0), state.settings.currency)}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid rgba(148,163,184,0.3)',
                    backgroundColor: state.settings.darkMode ? '#0f172a' : '#fff',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-3">
            {REVENUE_CHANNELS.map((ch) => (
              <div key={ch.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: ch.color }} />
                  <span className="text-slate-700 dark:text-slate-300 truncate">{ch.name}</span>
                </div>
                <span className="font-mono font-medium tabular-nums shrink-0">{formatMoney(ch.value, state.settings.currency)}</span>
              </div>
            ))}
          </div>
        </Surface>

        <Surface className="lg:col-span-7 p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Operational Summary</h2>
            <p className="text-xs text-slate-500">Live platform metrics across registered records</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-1">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500">Global Branches</div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">{state.branches.length}</div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500">Registered Fleet</div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">{state.vehicles.length}</div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500">Jobs Completed</div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">{completedJobs}</div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500">Active Customers</div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">{state.customers.length}</div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500">Parts Stock Cost</div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">{formatMoney(totalPartsVal, state.settings.currency, true)}</div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <div className="text-xs text-slate-500">Certified Staff</div>
              <div className="mt-1 font-display text-xl font-bold tabular-nums">{state.employees.length}</div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">Active Monetization Channels</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Monthly garage subscriptions · Annual multinational enterprise licensing · Fleet management retainers · Spare parts marketplace commissions · Mobile mechanic dispatch fees · Premium diagnostic access · Mechanic training cohorts · Corporate maintenance contracts.
            </p>
          </div>
        </Surface>
      </div>
    </div>
  );
}
