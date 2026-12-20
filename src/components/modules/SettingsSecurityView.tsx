import React, { useRef } from 'react';
import { Shield, Download, Upload, RotateCcw, Globe } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { ALL_USER_ROLES, GLOBAL_REGIONS } from '../../lib/seedData';
import { CURRENCY_META, LANGUAGE_LABELS } from '../../lib/i18n';
import { PageHeader, Surface, inputCls, labelCls, secondaryBtnCls } from '../ui/Primitives';
import type { CurrencyCode, LanguageCode, UserRole } from '../../types/garage';

export function SettingsSecurityView() {
  const { state, updateSettings, exportBackup, importBackup, resetDemoData } = useGarage();
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') importBackup(reader.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="International Operations & Security"
        subtitle="Configure role-based dashboards (12 roles), multilingual UI, currencies, regions, backups, and security audit logs."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* International Operations */}
        <Surface className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-slate-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Localization & Active Role</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Dashboard Role View</label>
              <select
                className={inputCls}
                value={state.settings.role}
                onChange={(e) => updateSettings({ role: e.target.value as UserRole })}
              >
                {ALL_USER_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Interface Language</label>
              <select
                className={inputCls}
                value={state.settings.language}
                onChange={(e) => updateSettings({ language: e.target.value as LanguageCode })}
              >
                {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((lang) => (
                  <option key={lang} value={lang}>{LANGUAGE_LABELS[lang]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Display Currency</label>
              <select
                className={inputCls}
                value={state.settings.currency}
                onChange={(e) => updateSettings({ currency: e.target.value as CurrencyCode })}
              >
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
                  <option key={c} value={c}>{CURRENCY_META[c].label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Operating Region</label>
              <select
                className={inputCls}
                value={state.settings.activeRegion}
                onChange={(e) => updateSettings({ activeRegion: e.target.value })}
              >
                {GLOBAL_REGIONS.map((reg) => (
                  <option key={reg} value={reg}>{reg}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">Dark Mode Appearance</div>
              <div className="text-xs text-slate-500">Switch between crisp light and obsidian dark workspace themes</div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ darkMode: !state.settings.darkMode })}
              className={secondaryBtnCls + ' !py-1.5 !px-3 !text-xs'}
            >
              {state.settings.darkMode ? 'Switch to Light' : 'Switch to Dark'}
            </button>
          </div>
        </Surface>

        {/* Security & Data Controls */}
        <Surface className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-slate-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Security & Backups</h2>
          </div>

          <div className="space-y-3 text-sm">
            {[
              { key: 'mfaEnabled' as const, title: 'Multi-Factor Authentication Policy', desc: 'Require secondary verification for privileged staff roles' },
              { key: 'dataEncryption' as const, title: 'Encrypted Customer Records Policy', desc: 'Protect personal contact details, VINs, and billing history' },
              { key: 'autoBackup' as const, title: 'Automated Snapshot Reminders', desc: 'Encourage periodic JSON backup exports of local workshop records' },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800 last:border-b-0">
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100 text-xs sm:text-sm">{item.title}</div>
                  <div className="text-xs text-slate-500">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={state.settings[item.key]}
                  onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-blue-600 cursor-pointer shrink-0"
                />
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
            <button type="button" onClick={exportBackup} className={secondaryBtnCls + ' !text-xs'}>
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON Backup</span>
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className={secondaryBtnCls + ' !text-xs'}>
              <Upload className="w-3.5 h-3.5" />
              <span>Restore Backup</span>
            </button>
            <input ref={fileRef} type="file" accept="application/json" onChange={handleFileImport} className="hidden" />
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Workspace</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Records persist locally in this browser. Export regular JSON backups before clearing browser storage.
          </p>
        </Surface>
      </div>

      {/* Audit Log Trail */}
      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Recent Audit Logs</h2>
          <p className="text-xs text-slate-500">Traceable operational events across vehicles, repairs, finance, and inventory</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-2.5 px-5">Timestamp</th>
                <th className="py-2.5 px-4">Actor & Role</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-5 text-right">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {state.auditLogs.slice(0, 15).map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">{log.timestamp}</td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{log.actor}</div>
                    <div className="text-[11px] text-slate-500">{log.role}</div>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-700 dark:text-slate-300">{log.action}</td>
                  <td className="py-2.5 px-5 text-right font-mono text-xs text-slate-500 whitespace-nowrap">{log.entity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
