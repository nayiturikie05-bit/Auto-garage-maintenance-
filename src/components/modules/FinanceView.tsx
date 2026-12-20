import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Wallet, Plus, CheckCircle2 } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { formatMoney, CURRENCY_META } from '../../lib/i18n';
import { MONTHLY_REVENUE_SERIES } from '../../lib/seedData';
import { Modal, PageHeader, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { FinancialEntry, Invoice } from '../../types/garage';

export function FinanceView() {
  const { state, addInvoice, markInvoicePaid, addFinancialEntry } = useGarage();
  const [tab, setTab] = useState<'invoices' | 'ledger'>('invoices');
  const [openInv, setOpenInv] = useState(false);
  const [openEntry, setOpenEntry] = useState(false);

  const [invForm, setInvForm] = useState({
    customerId: state.customers[0]?.id || '',
    vehicleId: state.vehicles[0]?.id || '',
    branchId: state.branches[0]?.id || '',
    subtotalUsd: 350,
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  });

  const [entryForm, setEntryForm] = useState({
    type: 'Income' as FinancialEntry['type'],
    category: 'Service & Repairs',
    description: '',
    branchId: state.branches[0]?.id || '',
    amountUsd: 500,
  });

  const totalIncomeUsd = state.financials.filter((f) => f.type === 'Income').reduce((s, f) => s + f.amountUsd, 0);
  const totalExpenseUsd = state.financials.filter((f) => f.type === 'Expense').reduce((s, f) => s + f.amountUsd, 0);
  const netProfitUsd = totalIncomeUsd - totalExpenseUsd;
  const taxCollectedUsd = state.invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + i.taxUsd, 0);

  const chartData = useMemo(() => {
    const rate = CURRENCY_META[state.settings.currency].rateFromUsd;
    return MONTHLY_REVENUE_SERIES.map((d) => ({
      month: d.month,
      Income: Math.round((d.service + d.parts + d.fleet) * rate),
      Expenses: Math.round(d.expenses * rate),
    }));
  }, [state.settings.currency]);

  const handleAddInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const branch = state.branches.find((b) => b.id === invForm.branchId);
    const taxRate = branch?.taxRate ?? 18;
    const subtotalUsd = Number(invForm.subtotalUsd) || 0;
    const taxUsd = Number(((subtotalUsd * taxRate) / 100).toFixed(2));
    addInvoice({
      customerId: invForm.customerId,
      vehicleId: invForm.vehicleId || undefined,
      branchId: invForm.branchId,
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: invForm.dueDate,
      subtotalUsd,
      taxRate,
      taxUsd,
      totalUsd: subtotalUsd + taxUsd,
      status: 'Pending',
    });
    setOpenInv(false);
  };

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryForm.description.trim()) return;
    addFinancialEntry({
      date: new Date().toISOString().slice(0, 10),
      type: entryForm.type,
      category: entryForm.category.trim(),
      description: entryForm.description.trim(),
      branchId: entryForm.branchId,
      amountUsd: Number(entryForm.amountUsd) || 0,
    });
    setOpenEntry(false);
    setEntryForm({ ...entryForm, description: '' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance & Accounting"
        subtitle={`Profit & loss tracking, customer invoices, regional tax compliance, and multi-currency ledger (${state.settings.currency}).`}
        action={
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpenEntry(true)} className={secondaryBtnCls}>
              <Wallet className="w-4 h-4" />
              <span>Log Entry</span>
            </button>
            <button type="button" onClick={() => setOpenInv(true)} className={primaryBtnCls}>
              <Plus className="w-4 h-4" />
              <span>Create Invoice</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Total Income</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatMoney(totalIncomeUsd, state.settings.currency, true)}
          </div>
        </Surface>
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Total Expenditure</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatMoney(totalExpenseUsd, state.settings.currency, true)}
          </div>
        </Surface>
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Net Profit / Loss</div>
          <div className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${netProfitUsd >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
            {formatMoney(netProfitUsd, state.settings.currency, true)}
          </div>
        </Surface>
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Tax Collected (Paid)</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatMoney(taxCollectedUsd, state.settings.currency, true)}
          </div>
        </Surface>
      </div>

      <Surface className="p-6">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50 mb-4">Monthly Income vs. Expenses</h2>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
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
              />
              <Bar dataKey="Income" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Expenses" fill="#94a3b8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Surface>

      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setTab('invoices')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            tab === 'invoices' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Customer Invoices
        </button>
        <button
          type="button"
          onClick={() => setTab('ledger')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
            tab === 'ledger' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Income & Expense Ledger
        </button>
      </div>

      {tab === 'invoices' ? (
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-3 px-5">Invoice</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Subtotal + Tax</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {state.invoices.map((inv) => {
                  const cust = state.customers.find((c) => c.id === inv.customerId);
                  return (
                    <tr key={inv.id}>
                      <td className="py-3 px-5 font-mono text-xs font-semibold">{inv.invoiceNumber}</td>
                      <td className="py-3 px-4">{cust?.name || 'Customer'}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">{inv.dueDate}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatMoney(inv.subtotalUsd, state.settings.currency)} + {inv.taxRate}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                        {formatMoney(inv.totalUsd, state.settings.currency)}
                      </td>
                      <td className="py-3 px-4"><StatusText label={inv.status} /></td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        {inv.status === 'Paid' ? (
                          <span className="text-xs text-slate-500">{inv.paymentMethod || 'Settled'}</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => markInvoicePaid(inv.id, 'Mobile Money' as NonNullable<Invoice['paymentMethod']>)}
                            className={secondaryBtnCls + ' !py-1 !px-2.5 !text-xs'}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Paid</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Surface>
      ) : (
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {state.financials.map((f) => (
                  <tr key={f.id}>
                    <td className="py-3 px-5 font-mono text-xs tabular-nums whitespace-nowrap">{f.date}</td>
                    <td className="py-3 px-4"><StatusText label={f.type === 'Income' ? 'Active' : 'Pending'} /></td>
                    <td className="py-3 px-4 text-xs font-medium">{f.category}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">{f.description}</td>
                    <td className={`py-3 px-5 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${f.type === 'Income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                      {f.type === 'Income' ? '+' : '−'}{formatMoney(f.amountUsd, state.settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Surface>
      )}

      <Modal open={openInv} onClose={() => setOpenInv(false)} title="Create Digital Invoice">
        <form onSubmit={handleAddInvoice} className="space-y-4">
          <div>
            <label className={labelCls}>Customer</label>
            <select className={inputCls} value={invForm.customerId} onChange={(e) => setInvForm({ ...invForm, customerId: e.target.value })}>
              {state.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Branch (sets tax rate)</label>
              <select className={inputCls} value={invForm.branchId} onChange={(e) => setInvForm({ ...invForm, branchId: e.target.value })}>
                {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.taxRate}%)</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Vehicle (Optional)</label>
              <select className={inputCls} value={invForm.vehicleId} onChange={(e) => setInvForm({ ...invForm, vehicleId: e.target.value })}>
                <option value="">General Account</option>
                {state.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plateNumber} — {v.model}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Subtotal (USD)</label>
              <input type="number" min={1} className={inputCls + ' font-mono'} value={invForm.subtotalUsd} onChange={(e) => setInvForm({ ...invForm, subtotalUsd: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Due Date</label>
              <input type="date" className={inputCls} value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenInv(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Issue Invoice</button>
          </div>
        </form>
      </Modal>

      <Modal open={openEntry} onClose={() => setOpenEntry(false)} title="Record Income or Expense">
        <form onSubmit={handleAddEntry} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Type</label>
              <select className={inputCls} value={entryForm.type} onChange={(e) => setEntryForm({ ...entryForm, type: e.target.value as FinancialEntry['type'] })}>
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Amount (USD)</label>
              <input type="number" min={1} className={inputCls + ' font-mono'} value={entryForm.amountUsd} onChange={(e) => setEntryForm({ ...entryForm, amountUsd: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Category</label>
            <input required className={inputCls} value={entryForm.category} onChange={(e) => setEntryForm({ ...entryForm, category: e.target.value })} placeholder="Service & Repairs, Payroll, Rent, Parts" />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <input required className={inputCls} value={entryForm.description} onChange={(e) => setEntryForm({ ...entryForm, description: e.target.value })} placeholder="Brief accounting note" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenEntry(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Save Entry</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
