import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type {
  Appointment,
  CurrencyCode,
  Customer,
  DiagnosticReport,
  Employee,
  FinancialEntry,
  GarageAppState,
  GarageBranch,
  Invoice,
  LanguageCode,
  MaintenanceTask,
  MobileDispatch,
  PurchaseOrder,
  RepairJob,
  RepairStage,
  SparePart,
  Supplier,
  UserRole,
  Vehicle,
} from '../types/garage';
import { INITIAL_STATE } from '../lib/seedData';

const STORAGE_KEY = 'auto_garage_pro_state_v1';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function nowStamp(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function loadState(): GarageAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<GarageAppState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      settings: {
        ...INITIAL_STATE.settings,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return INITIAL_STATE;
  }
}

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface GarageContextValue {
  state: GarageAppState;
  toasts: ToastMessage[];
  notify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  updateSettings: (patch: Partial<GarageAppState['settings']>) => void;
  addBranch: (b: Omit<GarageBranch, 'id'>) => void;
  addCustomer: (c: Omit<Customer, 'id'>) => void;
  addVehicle: (v: Omit<Vehicle, 'id'>) => void;
  deleteVehicle: (id: string) => void;
  addEmployee: (e: Omit<Employee, 'id'>) => void;
  updateEmployeeAttendance: (id: string, status: Employee['attendanceStatus']) => void;
  addAppointment: (a: Omit<Appointment, 'id'>) => void;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => void;
  addDiagnostic: (d: Omit<DiagnosticReport, 'id'>) => void;
  addMaintenanceTask: (m: Omit<MaintenanceTask, 'id'>) => void;
  updateMaintenanceStatus: (id: string, status: MaintenanceTask['status']) => void;
  addRepairJob: (r: Omit<RepairJob, 'id' | 'jobNumber'>) => void;
  updateRepairStage: (id: string, stage: RepairStage) => void;
  approveRepairQc: (id: string) => void;
  saveRepairReport: (id: string, report: string) => void;
  addPart: (p: Omit<SparePart, 'id'>) => void;
  adjustPartStock: (id: string, delta: number) => void;
  addSupplier: (s: Omit<Supplier, 'id'>) => void;
  addPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'poNumber'>) => void;
  updatePurchaseOrderStatus: (id: string, status: PurchaseOrder['status']) => void;
  addInvoice: (inv: Omit<Invoice, 'id' | 'invoiceNumber'>) => void;
  markInvoicePaid: (id: string, method: NonNullable<Invoice['paymentMethod']>) => void;
  addFinancialEntry: (entry: Omit<FinancialEntry, 'id'>) => void;
  addMobileDispatch: (d: Omit<MobileDispatch, 'id' | 'requestCode'>) => void;
  updateDispatchStatus: (id: string, status: MobileDispatch['status']) => void;
  exportBackup: () => void;
  importBackup: (jsonStr: string) => boolean;
  resetDemoData: () => void;
}

const GarageContext = createContext<GarageContextValue | null>(null);

export function GarageProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GarageAppState>(loadState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors on private browsing
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.settings.darkMode]);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const withAudit = (prev: GarageAppState, action: string, entity: string): GarageAppState['auditLogs'] => [
    {
      id: uid('aud'),
      timestamp: nowStamp(),
      actor: prev.settings.role === 'Corporate CEO' ? 'Nayituriki Emmanuel' : `${prev.settings.role} User`,
      role: prev.settings.role,
      action,
      entity,
    },
    ...prev.auditLogs.slice(0, 49),
  ];

  const updateSettings = useCallback((patch: Partial<GarageAppState['settings']>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const addBranch = useCallback(
    (b: Omit<GarageBranch, 'id'>) => {
      setState((prev) => ({
        ...prev,
        branches: [{ ...b, id: uid('br') }, ...prev.branches],
        auditLogs: withAudit(prev, `Registered branch ${b.name} (${b.city}, ${b.country})`, b.name),
      }));
      notify(`Branch "${b.name}" registered.`);
    },
    [notify]
  );

  const addCustomer = useCallback(
    (c: Omit<Customer, 'id'>) => {
      setState((prev) => ({
        ...prev,
        customers: [{ ...c, id: uid('cu') }, ...prev.customers],
        auditLogs: withAudit(prev, `Registered customer ${c.name}`, c.name),
      }));
      notify(`Customer "${c.name}" saved.`);
    },
    [notify]
  );

  const addVehicle = useCallback(
    (v: Omit<Vehicle, 'id'>) => {
      setState((prev) => ({
        ...prev,
        vehicles: [{ ...v, id: uid('veh') }, ...prev.vehicles],
        auditLogs: withAudit(prev, `Registered vehicle ${v.brand} ${v.model} (${v.plateNumber})`, v.plateNumber),
      }));
      notify(`Vehicle ${v.plateNumber} added to registry.`);
    },
    [notify]
  );

  const deleteVehicle = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.vehicles.find((v) => v.id === id);
        return {
          ...prev,
          vehicles: prev.vehicles.filter((v) => v.id !== id),
          auditLogs: withAudit(prev, `Removed vehicle record`, target?.plateNumber || id),
        };
      });
      notify('Vehicle record removed.', 'info');
    },
    [notify]
  );

  const addEmployee = useCallback(
    (e: Omit<Employee, 'id'>) => {
      setState((prev) => ({
        ...prev,
        employees: [{ ...e, id: uid('emp') }, ...prev.employees],
        auditLogs: withAudit(prev, `Added staff member ${e.name} (${e.role})`, e.name),
      }));
      notify(`Employee "${e.name}" added.`);
    },
    [notify]
  );

  const updateEmployeeAttendance = useCallback((id: string, status: Employee['attendanceStatus']) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === id ? { ...e, attendanceStatus: status } : e)),
    }));
  }, []);

  const addAppointment = useCallback(
    (a: Omit<Appointment, 'id'>) => {
      setState((prev) => ({
        ...prev,
        appointments: [{ ...a, id: uid('apt') }, ...prev.appointments],
        auditLogs: withAudit(prev, `Scheduled booking for ${a.serviceType}`, a.date),
      }));
      notify('Appointment booked successfully.');
    },
    [notify]
  );

  const updateAppointmentStatus = useCallback(
    (id: string, status: Appointment['status']) => {
      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
      }));
      notify(`Appointment marked ${status}.`, 'info');
    },
    [notify]
  );

  const addDiagnostic = useCallback(
    (d: Omit<DiagnosticReport, 'id'>) => {
      setState((prev) => ({
        ...prev,
        diagnostics: [{ ...d, id: uid('diag') }, ...prev.diagnostics],
        auditLogs: withAudit(prev, `Logged diagnostic inspection (${d.overallStatus})`, d.vehicleId),
      }));
      notify('Diagnostic report saved.');
    },
    [notify]
  );

  const addMaintenanceTask = useCallback(
    (m: Omit<MaintenanceTask, 'id'>) => {
      setState((prev) => ({
        ...prev,
        maintenance: [{ ...m, id: uid('mnt') }, ...prev.maintenance],
        auditLogs: withAudit(prev, `Scheduled maintenance: ${m.activity}`, m.dueDate),
      }));
      notify('Maintenance task scheduled.');
    },
    [notify]
  );

  const updateMaintenanceStatus = useCallback(
    (id: string, status: MaintenanceTask['status']) => {
      setState((prev) => ({
        ...prev,
        maintenance: prev.maintenance.map((m) => (m.id === id ? { ...m, status } : m)),
      }));
      notify(`Maintenance marked ${status}.`, 'info');
    },
    [notify]
  );

  const addRepairJob = useCallback(
    (r: Omit<RepairJob, 'id' | 'jobNumber'>) => {
      const jobNumber = `JC-2026-${Math.floor(1050 + Math.random() * 8900)}`;
      setState((prev) => ({
        ...prev,
        repairs: [{ ...r, id: uid('rep'), jobNumber }, ...prev.repairs],
        auditLogs: withAudit(prev, `Opened repair job card ${jobNumber}`, jobNumber),
      }));
      notify(`Job card ${jobNumber} created.`);
    },
    [notify]
  );

  const updateRepairStage = useCallback(
    (id: string, stage: RepairStage) => {
      setState((prev) => {
        const job = prev.repairs.find((r) => r.id === id);
        return {
          ...prev,
          repairs: prev.repairs.map((r) =>
            r.id === id ? { ...r, stage, qcApproved: stage === 'Completed' ? true : r.qcApproved } : r
          ),
          auditLogs: withAudit(prev, `Advanced job card to ${stage}`, job?.jobNumber || id),
        };
      });
      notify(`Job card updated to ${stage}.`);
    },
    [notify]
  );

  const approveRepairQc = useCallback(
    (id: string) => {
      setState((prev) => {
        const job = prev.repairs.find((r) => r.id === id);
        return {
          ...prev,
          repairs: prev.repairs.map((r) => (r.id === id ? { ...r, qcApproved: true, stage: 'Completed' } : r)),
          auditLogs: withAudit(prev, `Approved quality control & final handover`, job?.jobNumber || id),
        };
      });
      notify('Quality control approved & job completed.');
    },
    [notify]
  );

  const saveRepairReport = useCallback(
    (id: string, report: string) => {
      setState((prev) => ({
        ...prev,
        repairs: prev.repairs.map((r) => (r.id === id ? { ...r, digitalReport: report } : r)),
      }));
      notify('Digital service report attached to job card.');
    },
    [notify]
  );

  const addPart = useCallback(
    (p: Omit<SparePart, 'id'>) => {
      setState((prev) => ({
        ...prev,
        parts: [{ ...p, id: uid('prt') }, ...prev.parts],
        auditLogs: withAudit(prev, `Added spare part ${p.name} (${p.sku})`, p.sku),
      }));
      notify(`Part "${p.name}" added to inventory.`);
    },
    [notify]
  );

  const adjustPartStock = useCallback((id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      parts: prev.parts.map((p) => (p.id === id ? { ...p, stockQty: Math.max(0, p.stockQty + delta) } : p)),
    }));
  }, []);

  const addSupplier = useCallback(
    (s: Omit<Supplier, 'id'>) => {
      setState((prev) => ({
        ...prev,
        suppliers: [{ ...s, id: uid('sup') }, ...prev.suppliers],
      }));
      notify(`Supplier "${s.name}" registered.`);
    },
    [notify]
  );

  const addPurchaseOrder = useCallback(
    (po: Omit<PurchaseOrder, 'id' | 'poNumber'>) => {
      const poNumber = `PO-2026-${Math.floor(450 + Math.random() * 500)}`;
      setState((prev) => ({
        ...prev,
        purchaseOrders: [{ ...po, id: uid('po'), poNumber }, ...prev.purchaseOrders],
        auditLogs: withAudit(prev, `Created purchase order ${poNumber}`, poNumber),
      }));
      notify(`Purchase order ${poNumber} created.`);
    },
    [notify]
  );

  const updatePurchaseOrderStatus = useCallback(
    (id: string, status: PurchaseOrder['status']) => {
      setState((prev) => ({
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((p) => (p.id === id ? { ...p, status } : p)),
      }));
      notify(`Purchase order marked ${status}.`, 'info');
    },
    [notify]
  );

  const addInvoice = useCallback(
    (inv: Omit<Invoice, 'id' | 'invoiceNumber'>) => {
      const invoiceNumber = `INV-2026-${Math.floor(8830 + Math.random() * 900)}`;
      setState((prev) => ({
        ...prev,
        invoices: [{ ...inv, id: uid('inv'), invoiceNumber }, ...prev.invoices],
        auditLogs: withAudit(prev, `Issued invoice ${invoiceNumber}`, invoiceNumber),
      }));
      notify(`Invoice ${invoiceNumber} issued.`);
    },
    [notify]
  );

  const markInvoicePaid = useCallback(
    (id: string, method: NonNullable<Invoice['paymentMethod']>) => {
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === id);
        if (!inv) return prev;
        return {
          ...prev,
          invoices: prev.invoices.map((i) => (i.id === id ? { ...i, status: 'Paid', paymentMethod: method } : i)),
          financials: [
            {
              id: uid('fin'),
              date: new Date().toISOString().slice(0, 10),
              type: 'Income',
              category: 'Invoice Payment',
              description: `${inv.invoiceNumber} settled via ${method}`,
              branchId: inv.branchId,
              amountUsd: inv.totalUsd,
            },
            ...prev.financials,
          ],
          auditLogs: withAudit(prev, `Marked invoice ${inv.invoiceNumber} paid via ${method}`, inv.invoiceNumber),
        };
      });
      notify('Payment recorded and ledger updated.');
    },
    [notify]
  );

  const addFinancialEntry = useCallback(
    (entry: Omit<FinancialEntry, 'id'>) => {
      setState((prev) => ({
        ...prev,
        financials: [{ ...entry, id: uid('fin') }, ...prev.financials],
        auditLogs: withAudit(prev, `Logged ${entry.type}: ${entry.category}`, entry.category),
      }));
      notify(`${entry.type} entry recorded.`);
    },
    [notify]
  );

  const addMobileDispatch = useCallback(
    (d: Omit<MobileDispatch, 'id' | 'requestCode'>) => {
      const requestCode = `SOS-${Math.floor(910 + Math.random() * 80)}`;
      setState((prev) => ({
        ...prev,
        mobileDispatches: [{ ...d, id: uid('mob'), requestCode }, ...prev.mobileDispatches],
        auditLogs: withAudit(prev, `Dispatched mobile unit ${requestCode}`, requestCode),
      }));
      notify(`Mobile dispatch ${requestCode} sent.`);
    },
    [notify]
  );

  const updateDispatchStatus = useCallback(
    (id: string, status: MobileDispatch['status']) => {
      setState((prev) => ({
        ...prev,
        mobileDispatches: prev.mobileDispatches.map((m) => (m.id === id ? { ...m, status } : m)),
      }));
      notify(`Dispatch status updated to ${status}.`, 'info');
    },
    [notify]
  );

  const exportBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auto-garage-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Workspace backup downloaded.');
  }, [state, notify]);

  const importBackup = useCallback(
    (jsonStr: string): boolean => {
      try {
        const parsed = JSON.parse(jsonStr) as GarageAppState;
        if (!Array.isArray(parsed.vehicles) || !Array.isArray(parsed.branches)) {
          notify('Invalid backup file format.', 'error');
          return false;
        }
        setState({ ...INITIAL_STATE, ...parsed });
        notify('Workspace backup restored successfully.');
        return true;
      } catch {
        notify('Unable to parse backup JSON file.', 'error');
        return false;
      }
    },
    [notify]
  );

  const resetDemoData = useCallback(() => {
    setState(INITIAL_STATE);
    localStorage.removeItem(STORAGE_KEY);
    notify('Workspace reset to default operational records.', 'info');
  }, [notify]);

  return (
    <GarageContext.Provider
      value={{
        state,
        toasts,
        notify,
        dismissToast,
        updateSettings,
        addBranch,
        addCustomer,
        addVehicle,
        deleteVehicle,
        addEmployee,
        updateEmployeeAttendance,
        addAppointment,
        updateAppointmentStatus,
        addDiagnostic,
        addMaintenanceTask,
        updateMaintenanceStatus,
        addRepairJob,
        updateRepairStage,
        approveRepairQc,
        saveRepairReport,
        addPart,
        adjustPartStock,
        addSupplier,
        addPurchaseOrder,
        updatePurchaseOrderStatus,
        addInvoice,
        markInvoicePaid,
        addFinancialEntry,
        addMobileDispatch,
        updateDispatchStatus,
        exportBackup,
        importBackup,
        resetDemoData,
      }}
    >
      {children}
    </GarageContext.Provider>
  );
}

export function useGarage() {
  const ctx = useContext(GarageContext);
  if (!ctx) throw new Error('useGarage must be used inside GarageProvider');
  return ctx;
}

export type { CurrencyCode, LanguageCode, UserRole };
