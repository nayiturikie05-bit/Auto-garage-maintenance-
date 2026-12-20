import React, { useState } from 'react';
import { UserCog, Plus } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { ALL_USER_ROLES } from '../../lib/seedData';
import { formatMoney } from '../../lib/i18n';
import { Modal, PageHeader, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { Employee, UserRole } from '../../types/garage';

export function EmployeesView() {
  const { state, addEmployee, updateEmployeeAttendance } = useGarage();
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    role: 'Mechanic' as UserRole,
    branchId: state.branches[0]?.id || '',
    department: 'Mechanical',
    specialization: '',
    phone: '',
    email: '',
    monthlySalaryUsd: 1100,
  });

  const totalPayrollUsd = state.employees.reduce((s, e) => s + e.monthlySalaryUsd, 0);
  const onDutyCount = state.employees.filter((e) => e.attendanceStatus === 'On Duty').length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addEmployee({
      ...form,
      name: form.name.trim(),
      monthlySalaryUsd: Number(form.monthlySalaryUsd) || 0,
      attendanceStatus: 'On Duty',
      certifications: ['Workshop Safety Compliant'],
      activeJobs: 0,
      completedJobs: 0,
    });
    setOpen(false);
    setForm({ ...form, name: '', specialization: '', phone: '', email: '' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employees & Mechanics"
        subtitle="Staff profiles, technical specializations, daily attendance tracking, certifications, and monthly payroll."
        action={
          <button type="button" onClick={() => setOpen(true)} className={primaryBtnCls}>
            <Plus className="w-4 h-4" />
            <span>Register Staff</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Total Staff</div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">{state.employees.length}</div>
        </Surface>
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Currently On Duty</div>
          <div className="mt-1 font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{onDutyCount}</div>
        </Surface>
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Monthly Payroll</div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatMoney(totalPayrollUsd, state.settings.currency, true)}
          </div>
        </Surface>
      </div>

      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <UserCog className="w-4 h-4 text-slate-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Workshop Team Directory</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-5">Name & Role</th>
                <th className="py-3 px-4">Branch / Department</th>
                <th className="py-3 px-4">Specialization</th>
                <th className="py-3 px-4 text-right">Jobs Done</th>
                <th className="py-3 px-4 text-right">Salary</th>
                <th className="py-3 px-5 text-right">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {state.employees.map((emp) => {
                const branch = state.branches.find((b) => b.id === emp.branchId);
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{emp.name}</div>
                      <div className="text-xs text-slate-500">{emp.role}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{branch?.city || 'HQ'}</div>
                      <div>{emp.department}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-[230px]">
                      <div className="truncate">{emp.specialization}</div>
                      <div className="text-[11px] text-slate-400 truncate">{emp.certifications.join(' · ')}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{emp.completedJobs}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {formatMoney(emp.monthlySalaryUsd, state.settings.currency)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <StatusText label={emp.attendanceStatus} />
                        <select
                          aria-label={`Attendance for ${emp.name}`}
                          value={emp.attendanceStatus}
                          onChange={(e) => updateEmployeeAttendance(emp.id, e.target.value as Employee['attendanceStatus'])}
                          className="px-2 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="On Duty">On Duty</option>
                          <option value="On Break">On Break</option>
                          <option value="Leave">Leave</option>
                          <option value="Off Shift">Off Shift</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Surface>

      <Modal open={open} onClose={() => setOpen(false)} title="Register Employee / Mechanic">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Full Name</label>
              <input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Role</label>
              <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
                {ALL_USER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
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
              <label className={labelCls}>Department</label>
              <input className={inputCls} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Technical Specialization</label>
            <input className={inputCls} value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="e.g. Transmission, Hybrid Systems, Alignment" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Phone</label>
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Monthly Salary (USD)</label>
              <input type="number" min={0} className={inputCls + ' font-mono'} value={form.monthlySalaryUsd} onChange={(e) => setForm({ ...form, monthlySalaryUsd: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpen(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Save Employee</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
