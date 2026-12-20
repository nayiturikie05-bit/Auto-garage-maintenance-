import React, { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  ArrowUpRight,
  Calendar,
  Car,
  Wrench,
  Package,
  Sparkles,
  Plus,
  Building2,
} from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { ASSETS, MONTHLY_REVENUE_SERIES } from '../../lib/seedData';
import { formatMoney, CURRENCY_META } from '../../lib/i18n';
import { SafeImage, StatusText, Surface, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { NavSection, UserRole } from '../../types/garage';

const ROLE_FOCUS_NOTE: Record<UserRole, string> = {
  'Super Administrator': 'Full platform governance across global garages, access controls, and system audit records.',
  'Corporate CEO': 'Global performance overview for AUTO MOBILE MULTINATIONAL CORPORATION.',
  'Garage Owner': 'Daily profitability, bay throughput, parts valuation, and customer retention.',
  'Garage Manager': 'Active workshop bays, technician workload, scheduling, and delivery turnaround.',
  Receptionist: 'Today’s check-ins, upcoming customer bookings, estimates, and vehicle handovers.',
  'Chief Mechanic': 'Diagnostic escalations, quality-control sign-offs, and repair bay allocation.',
  Mechanic: 'Assigned repair job cards, inspection checklists, and parts requisitions.',
  Storekeeper: 'Spare parts stock thresholds, supplier deliveries, and counter sales.',
  Accountant: 'Multi-currency invoicing, receivables, tax compliance, and monthly P&L.',
  Customer: 'Vehicle service status, upcoming maintenance reminders, and digital invoices.',
  'Fleet Manager': 'Corporate and heavy-duty vehicle availability, fuel spend, and preventive schedules.',
  Supplier: 'Active purchase orders, OEM replenishment alerts, and branch lead times.',
};

export function DashboardView({
  onNavigate,
  onOpenNewJob,
}: {
  onNavigate: (sec: NavSection) => void;
  onOpenNewJob: () => void;
}) {
  const { state } = useGarage();
  const { activeBranchId, currency, role } = state.settings;

  const branches = useMemo(
    () => (activeBranchId === 'ALL' ? state.branches : state.branches.filter((b) => b.id === activeBranchId)),
    [state.branches, activeBranchId]
  );

  const vehicles = useMemo(
    () => (activeBranchId === 'ALL' ? state.vehicles : state.vehicles.filter((v) => v.branchId === activeBranchId)),
    [state.vehicles, activeBranchId]
  );

  const repairs = useMemo(
    () => (activeBranchId === 'ALL' ? state.repairs : state.repairs.filter((r) => r.branchId === activeBranchId)),
    [state.repairs, activeBranchId]
  );

  const appointments = useMemo(
    () => (activeBranchId === 'ALL' ? state.appointments : state.appointments.filter((a) => a.branchId === activeBranchId)),
    [state.appointments, activeBranchId]
  );

  const parts = useMemo(
    () => (activeBranchId === 'ALL' ? state.parts : state.parts.filter((p) => p.branchId === activeBranchId)),
    [state.parts, activeBranchId]
  );

  const totalBays = branches.reduce((acc, b) => acc + b.bays, 0);
  const occupiedBays = branches.reduce((acc, b) => acc + b.occupiedBays, 0);
  const bayUtilPct = totalBays > 0 ? Math.round((occupiedBays / totalBays) * 100) : 0;

  const activeJobsCount = repairs.filter((r) => r.stage !== 'Completed').length;
  const lowStockParts = parts.filter((p) => p.stockQty <= p.reorderLevel);

  const monthIncomeUsd = state.financials
    .filter((f) => f.type === 'Income' && (activeBranchId === 'ALL' || f.branchId === activeBranchId))
    .reduce((acc, f) => acc + f.amountUsd, 0);

  const chartData = useMemo(() => {
    const rate = CURRENCY_META[currency].rateFromUsd;
    const scale = activeBranchId === 'ALL' ? 1 : 0.42;
    return MONTHLY_REVENUE_SERIES.map((d) => ({
      month: d.month,
      revenue: Math.round((d.service + d.parts + d.fleet) * rate * scale),
      expenses: Math.round(d.expenses * rate * scale),
    }));
  }, [currency, activeBranchId]);

  const activeBranchName =
    activeBranchId === 'ALL'
      ? `${state.branches.length} Global Branches`
      : state.branches.find((b) => b.id === activeBranchId)?.name || 'Branch';

  return (
    <div className="space-y-6">
      {/* Executive Flagship Hero Banner */}
      <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[210px] flex items-end">
        <SafeImage
          src={ASSETS.heroWorkshop}
          alt="AUTO GARAGE & MAINTENANCE PRO flagship service workshop"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
          fallbackTitle="Kigali Flagship Service Bay"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/55 to-slate-950/20" />
        <div className="relative z-10 w-full p-6 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mb-2">
              <span>{role} View</span>
              <span aria-hidden="true">·</span>
              <span>{activeBranchName}</span>
              <span aria-hidden="true">·</span>
              <span>Kigali HQ</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
              Keep every vehicle moving.
            </h1>
            <p className="mt-1.5 text-sm text-slate-200/90 max-w-xl leading-relaxed">
              {ROLE_FOCUS_NOTE[role]}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button type="button" onClick={onOpenNewJob} className={primaryBtnCls + ' !bg-white !text-slate-900 hover:!bg-slate-100'}>
              <Plus className="w-4 h-4" />
              <span>New Job Card</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Diagnostics</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Tabular KPI Strip (full width below hero, zero nested card clutter) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Surface className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Recorded Revenue (MTD)</span>
            <ArrowUpRight className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {formatMoney(monthIncomeUsd, currency, true)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.invoices.filter((i) => i.status === 'Paid').length} paid invoices · {state.invoices.filter((i) => i.status === 'Pending' || i.status === 'Overdue').length} open
          </div>
        </Surface>

        <Surface className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Active Repair Jobs</span>
            <Wrench className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {activeJobsCount}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {occupiedBays} of {totalBays} bays active ({bayUtilPct}%)
          </div>
        </Surface>

        <Surface className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Registered Vehicles</span>
            <Car className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {vehicles.length}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {vehicles.filter((v) => v.status === 'In Workshop').length} currently in workshop
          </div>
        </Surface>

        <Surface className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Inventory Alerts</span>
            <Package className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {lowStockParts.length}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {parts.length} tracked SKUs · {state.purchaseOrders.filter((p) => p.status !== 'Received').length} POs inbound
          </div>
        </Surface>
      </div>

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Surface className="xl:col-span-2 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                Revenue vs. Operating Expense
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Six-month workshop performance in {currency} (Service, Spare Parts, and Fleet Contracts)
              </p>
            </div>
            <button type="button" onClick={() => onNavigate('finance')} className={secondaryBtnCls + ' !py-1.5 !px-3 !text-xs'}>
              Open Ledger
            </button>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid rgba(148,163,184,0.35)',
                    backgroundColor: state.settings.darkMode ? '#0f172a' : '#ffffff',
                    color: state.settings.darkMode ? '#f8fafc' : '#0f172a',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [
                    `${CURRENCY_META[currency].symbol}${Number(value ?? 0).toLocaleString()}`,
                    '',
                  ]}
                />
                <Area type="monotone" dataKey="revenue" name="Total Revenue" stroke="#2563eb" strokeWidth={2.2} fill="url(#revFill)" />
                <Area type="monotone" dataKey="expenses" name="Operating Expense" stroke="#64748b" strokeWidth={1.8} fill="transparent" strokeDasharray="4 4" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        {/* Global Branch Bay Utilization */}
        <Surface className="p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Workshop Bays</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Live branch capacity</p>
            </div>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {branches.map((branch) => {
              const pct = Math.round((branch.occupiedBays / branch.bays) * 100);
              return (
                <div key={branch.id} className="py-3 first:pt-0">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate pr-2">{branch.name}</span>
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
                      {branch.occupiedBays}/{branch.bays}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {branch.city}, {branch.country}
                    </span>
                    <span className="tabular-nums">{pct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct >= 85 ? 'bg-amber-500' : 'bg-blue-600 dark:bg-blue-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <button type="button" onClick={() => onNavigate('garages')} className={secondaryBtnCls + ' w-full mt-4 !text-xs'}>
            Manage Global Garages
          </button>
        </Surface>
      </div>

      {/* Bottom Split: Active Job Cards & Upcoming Bookings */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Surface className="xl:col-span-2 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Active Repair Job Cards</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Current bay work and quality-control queue</p>
            </div>
            <button type="button" onClick={() => onNavigate('repairs')} className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap">
              View all jobs
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-2.5 px-5">Job Card</th>
                  <th className="py-2.5 px-4">Vehicle</th>
                  <th className="py-2.5 px-4">Stage</th>
                  <th className="py-2.5 px-5 text-right">Estimate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {repairs.slice(0, 5).map((job) => {
                  const vehicle = state.vehicles.find((v) => v.id === job.vehicleId);
                  const partsCost = job.partsUsed.reduce((s, p) => s + p.quantity * p.unitPriceUsd, 0);
                  const total = partsCost + job.laborHours * job.laborRateUsd;
                  return (
                    <tr
                      key={job.id}
                      onClick={() => onNavigate('repairs')}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-5">
                        <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">{job.jobNumber}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[230px]">{job.issueSummary}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Vehicle'}
                        </div>
                        <div className="font-mono text-xs text-slate-500">{vehicle?.plateNumber}</div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusText label={job.stage} />
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-xs font-medium text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatMoney(total, currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Surface>

        <Surface className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Upcoming Bookings</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Service appointments</p>
            </div>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {appointments.slice(0, 4).map((apt) => {
              const veh = state.vehicles.find((v) => v.id === apt.vehicleId);
              return (
                <div key={apt.id} className="py-3 first:pt-0">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <span>
                      {apt.date} · {apt.time}
                    </span>
                    <span>{apt.bay}</span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {veh ? `${veh.plateNumber} — ${veh.brand} ${veh.model}` : 'Vehicle'}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{apt.serviceType}</span>
                    <StatusText label={apt.status} />
                  </div>
                </div>
              );
            })}
          </div>
          <button type="button" onClick={() => onNavigate('appointments')} className={secondaryBtnCls + ' w-full mt-4 !text-xs'}>
            Open Calendar
          </button>
        </Surface>
      </div>
    </div>
  );
}
