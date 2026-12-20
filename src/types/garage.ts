export type CurrencyCode = 'USD' | 'RWF' | 'KES' | 'UGX' | 'EUR' | 'GBP';
export type LanguageCode = 'en' | 'fr' | 'rw' | 'sw';

export type UserRole =
  | 'Super Administrator'
  | 'Corporate CEO'
  | 'Garage Owner'
  | 'Garage Manager'
  | 'Receptionist'
  | 'Chief Mechanic'
  | 'Mechanic'
  | 'Storekeeper'
  | 'Accountant'
  | 'Customer'
  | 'Fleet Manager'
  | 'Supplier';

export type NavSection =
  | 'dashboard'
  | 'garages'
  | 'vehicles'
  | 'appointments'
  | 'diagnostics'
  | 'maintenance'
  | 'repairs'
  | 'parts'
  | 'customers'
  | 'employees'
  | 'finance'
  | 'mobile'
  | 'fleet'
  | 'ai'
  | 'training'
  | 'reports'
  | 'settings';

export type OperatingCondition =
  | 'Mixed Urban & Highway'
  | 'Heavy City Stop-Go'
  | 'Dusty / Rough Roads'
  | 'Highland / Heavy Haul'
  | 'Expressway / Long Distance';

export interface GarageBranch {
  id: string;
  name: string;
  city: string;
  country: string;
  region: 'Africa' | 'Europe' | 'Asia' | 'North America' | 'South America' | 'Oceania';
  address: string;
  phone: string;
  bays: number;
  occupiedBays: number;
  departments: string[];
  taxRate: number;
  currency: CurrencyCode;
  managerName: string;
  status: 'Operational' | 'Expanding' | 'Audit';
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: 'Individual' | 'Corporate' | 'Government';
  city: string;
  country: string;
  loyaltyPoints: number;
  preferredBranchId: string;
  lastVisit: string;
  notes?: string;
}

export interface Vehicle {
  id: string;
  plateNumber: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  engineType: string;
  fuelType: 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric';
  transmission: 'Automatic' | 'Manual' | 'CVT' | 'EV Single-Speed';
  mileageKm: number;
  operatingCondition: OperatingCondition;
  ownerId: string;
  branchId: string;
  category: 'Passenger' | 'SUV' | 'Commercial' | 'Bus' | 'Taxi' | 'Government';
  color: string;
  photoUrl?: string;
  lastServiceDate: string;
  nextServiceKm: number;
  status: 'Active' | 'In Workshop' | 'Awaiting Parts' | 'Ready';
}

export interface Employee {
  id: string;
  name: string;
  role: UserRole;
  branchId: string;
  department: string;
  specialization: string;
  phone: string;
  email: string;
  attendanceStatus: 'On Duty' | 'On Break' | 'Leave' | 'Off Shift';
  monthlySalaryUsd: number;
  certifications: string[];
  activeJobs: number;
  completedJobs: number;
}

export interface Appointment {
  id: string;
  vehicleId: string;
  customerId: string;
  branchId: string;
  serviceType: string;
  date: string;
  time: string;
  bay: string;
  assignedMechanicId?: string;
  status: 'Scheduled' | 'Checked In' | 'In Progress' | 'Completed' | 'Cancelled';
  notes?: string;
}

export interface DiagnosticCheckItem {
  system:
    | 'Engine'
    | 'OBD-II Scan'
    | 'Brakes'
    | 'Battery'
    | 'Electrical'
    | 'Transmission'
    | 'Suspension & Steering'
    | 'Tires';
  status: 'Pass' | 'Advisory' | 'Fail';
  reading: string;
}

export interface DiagnosticReport {
  id: string;
  vehicleId: string;
  branchId: string;
  mechanicId: string;
  date: string;
  obdCodes: string[];
  summary: string;
  batteryVoltage: string;
  brakePadMm: string;
  tireTreadMm: string;
  checks: DiagnosticCheckItem[];
  overallStatus: 'Healthy' | 'Attention Needed' | 'Critical';
}

export interface MaintenanceTask {
  id: string;
  vehicleId: string;
  activity:
    | 'Engine Oil & Filter'
    | 'Brake Inspection'
    | 'Tire Rotation & Alignment'
    | 'Battery Testing'
    | 'Coolant Replacement'
    | 'Transmission Service'
    | 'Air Conditioning Service'
    | 'Timing Belt Inspection'
    | 'EV Thermal & High-Voltage Check'
    | 'General Inspection';
  oemIntervalSpec: string;
  lastDoneKm: number;
  dueKm: number;
  dueDate: string;
  status: 'On Track' | 'Due Soon' | 'Overdue' | 'Completed';
  estimatedCostUsd: number;
}

export type RepairStage =
  | 'Requested'
  | 'Inspected'
  | 'Quoted'
  | 'Approved'
  | 'In Repair'
  | 'Quality Control'
  | 'Completed';

export interface RepairJobPart {
  partId: string;
  name: string;
  quantity: number;
  unitPriceUsd: number;
}

export interface RepairJob {
  id: string;
  jobNumber: string;
  vehicleId: string;
  customerId: string;
  branchId: string;
  mechanicId: string;
  issueSummary: string;
  stage: RepairStage;
  priority: 'Standard' | 'High' | 'Urgent';
  laborHours: number;
  laborRateUsd: number;
  partsUsed: RepairJobPart[];
  qcApproved: boolean;
  digitalReport?: string;
  createdAt: string;
  targetDate: string;
  mechanicNotes?: string;
}

export interface SparePart {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: 'Engine' | 'Brakes' | 'Filters' | 'Electrical' | 'Suspension' | 'Tires' | 'Fluids' | 'Transmission';
  origin: 'Genuine OEM' | 'Aftermarket';
  stockQty: number;
  reorderLevel: number;
  unitCostUsd: number;
  retailPriceUsd: number;
  supplierId: string;
  branchId: string;
  locationBin: string;
}

export interface Supplier {
  id: string;
  name: string;
  country: string;
  contactName: string;
  phone: string;
  email: string;
  leadTimeDays: number;
  specialization: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  partName: string;
  quantity: number;
  totalUsd: number;
  status: 'Ordered' | 'In Transit' | 'Received';
  orderDate: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  vehicleId?: string;
  jobId?: string;
  branchId: string;
  issueDate: string;
  dueDate: string;
  subtotalUsd: number;
  taxRate: number;
  taxUsd: number;
  totalUsd: number;
  status: 'Paid' | 'Pending' | 'Overdue' | 'Draft';
  paymentMethod?: 'Card' | 'Mobile Money' | 'Bank Transfer' | 'Cash';
}

export interface FinancialEntry {
  id: string;
  date: string;
  type: 'Income' | 'Expense';
  category: string;
  description: string;
  branchId: string;
  amountUsd: number;
}

export interface MobileDispatch {
  id: string;
  requestCode: string;
  customerName: string;
  phone: string;
  serviceType: 'Roadside Assistance' | 'Emergency Breakdown' | 'Mobile Maintenance' | 'Vehicle Towing';
  locationLabel: string;
  coordinates: string;
  vehicleInfo: string;
  assignedMechanicId: string;
  status: 'Dispatched' | 'En Route' | 'On Site' | 'Resolved';
  etaMinutes: number;
  feeUsd: number;
  createdAt: string;
}

export interface FleetLog {
  id: string;
  organization: string;
  fleetType: 'Corporate' | 'Bus & Truck' | 'Taxi Fleet' | 'Government';
  vehicleId: string;
  monthlyFuelLiters: number;
  fuelCostUsd: number;
  maintenanceCostUsd: number;
  availabilityPct: number;
  nextInspectionDate: string;
}

export interface TrainingCourse {
  id: string;
  title: string;
  track: 'Mechanical' | 'Electrical' | 'Diagnostics' | 'Safety' | 'EV & Hybrid';
  level: 'Foundation' | 'Intermediate' | 'Master';
  durationHours: number;
  enrolledCount: number;
  completionPct: number;
  provider: string;
  certificateEligible: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole;
  action: string;
  entity: string;
}

export interface GarageAppState {
  branches: GarageBranch[];
  customers: Customer[];
  vehicles: Vehicle[];
  employees: Employee[];
  appointments: Appointment[];
  diagnostics: DiagnosticReport[];
  maintenance: MaintenanceTask[];
  repairs: RepairJob[];
  parts: SparePart[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  invoices: Invoice[];
  financials: FinancialEntry[];
  mobileDispatches: MobileDispatch[];
  fleetLogs: FleetLog[];
  trainingCourses: TrainingCourse[];
  auditLogs: AuditLogEntry[];
  settings: {
    activeBranchId: string | 'ALL';
    currency: CurrencyCode;
    language: LanguageCode;
    role: UserRole;
    darkMode: boolean;
    mfaEnabled: boolean;
    autoBackup: boolean;
    dataEncryption: boolean;
    activeRegion: string;
  };
}
