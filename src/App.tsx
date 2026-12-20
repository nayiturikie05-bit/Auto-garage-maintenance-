import React, { Component, useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  Car,
  Calendar,
  Activity,
  CalendarCheck,
  Wrench,
  Package,
  Users,
  UserCog,
  Wallet,
  Navigation,
  Truck,
  Sparkles,
  GraduationCap,
  BarChart3,
  ShieldCheck,
  Menu,
  X,
  Sun,
  Moon,
  Plus,
} from 'lucide-react';
import { GarageProvider, useGarage } from './context/GarageContext';
import { NAV_LABELS, UI_COPY } from './lib/i18n';
import { ALL_USER_ROLES } from './lib/seedData';
import type { NavSection, UserRole } from './types/garage';

import { DashboardView } from './components/modules/DashboardView';
import { GaragesView } from './components/modules/GaragesView';
import { VehiclesView } from './components/modules/VehiclesView';
import { AppointmentsView } from './components/modules/AppointmentsView';
import { DiagnosticsView } from './components/modules/DiagnosticsView';
import { MaintenanceView } from './components/modules/MaintenanceView';
import { RepairsView } from './components/modules/RepairsView';
import { PartsView } from './components/modules/PartsView';
import { CustomersView } from './components/modules/CustomersView';
import { EmployeesView } from './components/modules/EmployeesView';
import { FinanceView } from './components/modules/FinanceView';
import { MobileAssistView } from './components/modules/MobileAssistView';
import { FleetView } from './components/modules/FleetView';
import { AiAssistantView } from './components/modules/AiAssistantView';
import { TrainingView } from './components/modules/TrainingView';
import { ReportsView } from './components/modules/ReportsView';
import { SettingsSecurityView } from './components/modules/SettingsSecurityView';

interface NavGroup {
  title: string;
  items: { id: NavSection; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Core Operations',
    items: [
      { id: 'dashboard', icon: LayoutDashboard },
      { id: 'vehicles', icon: Car },
      { id: 'appointments', icon: Calendar },
      { id: 'diagnostics', icon: Activity },
      { id: 'maintenance', icon: CalendarCheck },
      { id: 'repairs', icon: Wrench },
    ],
  },
  {
    title: 'Business & Supply',
    items: [
      { id: 'parts', icon: Package },
      { id: 'customers', icon: Users },
      { id: 'employees', icon: UserCog },
      { id: 'finance', icon: Wallet },
      { id: 'reports', icon: BarChart3 },
    ],
  },
  {
    title: 'Global Ecosystem',
    items: [
      { id: 'garages', icon: Building2 },
      { id: 'mobile', icon: Navigation },
      { id: 'fleet', icon: Truck },
      { id: 'ai', icon: Sparkles },
      { id: 'training', icon: GraduationCap },
      { id: 'settings', icon: ShieldCheck },
    ],
  },
];

class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
          <div className="max-w-md text-center space-y-3">
            <h1 className="font-display text-xl font-bold">Unable to display workspace</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Please reload the page to restore your automotive workshop session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-sm font-medium"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function WorkspaceShell() {
  const { state, updateSettings, toasts, dismissToast } = useGarage();
  const [active, setActive] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openNewJobTrigger, setOpenNewJobTrigger] = useState(false);

  const labels = NAV_LABELS[state.settings.language];
  const copy = UI_COPY[state.settings.language];

  const handleNavigate = (sec: NavSection) => {
    setActive(sec);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleQuickNewJob = () => {
    setActive('repairs');
    setOpenNewJobTrigger(true);
    setMobileMenuOpen(false);
  };

  const renderSection = () => {
    switch (active) {
      case 'dashboard':
        return <DashboardView onNavigate={handleNavigate} onOpenNewJob={handleQuickNewJob} />;
      case 'garages':
        return <GaragesView />;
      case 'vehicles':
        return <VehiclesView />;
      case 'appointments':
        return <AppointmentsView />;
      case 'diagnostics':
        return <DiagnosticsView />;
      case 'maintenance':
        return <MaintenanceView />;
      case 'repairs':
        return <RepairsView openNewTrigger={openNewJobTrigger} onClearNewTrigger={() => setOpenNewJobTrigger(false)} />;
      case 'parts':
        return <PartsView />;
      case 'customers':
        return <CustomersView />;
      case 'employees':
        return <EmployeesView />;
      case 'finance':
        return <FinanceView />;
      case 'mobile':
        return <MobileAssistView />;
      case 'fleet':
        return <FleetView />;
      case 'ai':
        return <AiAssistantView />;
      case 'training':
        return <TrainingView />;
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return <SettingsSecurityView />;
      default:
        return <DashboardView onNavigate={handleNavigate} onOpenNewJob={handleQuickNewJob} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] dark:bg-[#0B111A] text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[248px] shrink-0 flex flex-col bg-white dark:bg-[#0F1724] border-r border-slate-200 dark:border-slate-800/90 transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-blue-600 flex items-center justify-center shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 15L7 8H17L20 15" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3 15H21V18H3V15Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                <circle cx="7.5" cy="18" r="1.5" fill="white" />
                <circle cx="16.5" cy="18" r="1.5" fill="white" />
              </svg>
            </div>
            <div className="min-w-0 leading-tight">
              <div className="font-display text-sm font-extrabold tracking-tight text-slate-900 dark:text-slate-50 truncate">
                AUTO GARAGE PRO
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                Auto Mobile Multinational
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="px-2.5 mb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {group.title}
              </div>
              <ul className="space-y-0.5">
                {group.items.map(({ id, icon: Icon }) => {
                  const isActive = active === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => handleNavigate(id)}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-slate-900 text-white dark:bg-blue-600/20 dark:text-blue-300'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'opacity-100' : 'opacity-75'}`} />
                        <span className="truncate">{labels[id]}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800/90 space-y-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            <div className="font-semibold text-slate-700 dark:text-slate-300 truncate">Founder: Nayituriki Emmanuel</div>
            <div className="truncate">Headquarters · Rwanda</div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-white/95 dark:bg-[#0F1724]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800/90">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              <span className="truncate">AUTO GARAGE & MAINTENANCE PRO</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">{labels[active]}</span>
            </div>
            <span className="sm:hidden font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {labels[active]}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <select
              aria-label="Active Branch Filter"
              value={state.settings.activeBranchId}
              onChange={(e) => updateSettings({ activeBranchId: e.target.value })}
              className="hidden md:block px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 max-w-[180px]"
            >
              <option value="ALL">{copy.allBranches}</option>
              {state.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.city} — {b.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Active Role Dashboard"
              value={state.settings.role}
              onChange={(e) => updateSettings({ role: e.target.value as UserRole })}
              className="hidden xl:block px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 max-w-[170px]"
            >
              {ALL_USER_ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => updateSettings({ darkMode: !state.settings.darkMode })}
              aria-label={state.settings.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {state.settings.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleQuickNewJob}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900 dark:bg-blue-600 text-white hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{copy.newJob}</span>
            </button>
          </div>
        </header>

        {/* Active Module Canvas */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {renderSection()}
        </main>

        {/* Clean Corporate Footer */}
        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200 dark:border-slate-800/90 text-xs text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            © 2026 AUTO MOBILE MULTINATIONAL CORPORATION · AUTO GARAGE & MAINTENANCE PRO
          </span>
          <span>Smart Maintenance. Professional Repairs. Global Mobility.</span>
        </footer>
      </div>

      {/* Non-intrusive Toast Feedback Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className={`px-4 py-3 rounded-lg shadow-lg border text-xs font-medium cursor-pointer transition-opacity ${
                t.tone === 'error'
                  ? 'bg-red-900 text-white border-red-800'
                  : t.tone === 'info'
                    ? 'bg-slate-800 text-white border-slate-700'
                    : 'bg-slate-900 dark:bg-blue-600 text-white border-slate-800 dark:border-blue-500'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GarageProvider>
        <WorkspaceShell />
      </GarageProvider>
    </ErrorBoundary>
  );
}
