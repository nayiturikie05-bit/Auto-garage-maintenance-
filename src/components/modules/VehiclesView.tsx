import React, { useMemo, useState } from 'react';
import { Car, Plus, Search, Trash2, Upload, Eye } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { ASSETS, calculateOemServiceIntervalKm } from '../../lib/seedData';
import { EmptyState, Modal, PageHeader, SafeImage, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { OperatingCondition, Vehicle } from '../../types/garage';

const CONDITIONS: OperatingCondition[] = [
  'Mixed Urban & Highway',
  'Heavy City Stop-Go',
  'Dusty / Rough Roads',
  'Highland / Heavy Haul',
  'Expressway / Long Distance',
];

export function VehiclesView() {
  const { state, addVehicle, deleteVehicle } = useGarage();
  const [search, setSearch] = useState('');
  const [fuelFilter, setFuelFilter] = useState<string>('All');
  const [openAdd, setOpenAdd] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const [form, setForm] = useState({
    plateNumber: '',
    vin: '',
    brand: '',
    model: '',
    year: 2024,
    engineType: '',
    fuelType: 'Petrol' as Vehicle['fuelType'],
    transmission: 'Automatic' as Vehicle['transmission'],
    mileageKm: 15000,
    operatingCondition: 'Mixed Urban & Highway' as OperatingCondition,
    ownerId: state.customers[0]?.id || '',
    branchId: state.branches[0]?.id || '',
    category: 'SUV' as Vehicle['category'],
    color: 'Silver',
    photoUrl: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.vehicles.filter((v) => {
      if (state.settings.activeBranchId !== 'ALL' && v.branchId !== state.settings.activeBranchId) return false;
      if (fuelFilter !== 'All' && v.fuelType !== fuelFilter) return false;
      if (!q) return true;
      const owner = state.customers.find((c) => c.id === v.ownerId)?.name || '';
      return `${v.plateNumber} ${v.vin} ${v.brand} ${v.model} ${owner}`.toLowerCase().includes(q);
    });
  }, [state.vehicles, state.customers, state.settings.activeBranchId, search, fuelFilter]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, photoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.plateNumber.trim() || !form.brand.trim() || !form.model.trim()) return;
    const interval = calculateOemServiceIntervalKm({
      fuelType: form.fuelType,
      operatingCondition: form.operatingCondition,
      category: form.category,
    });
    const fallbackPhoto =
      form.category === 'Commercial' || form.category === 'Bus'
        ? ASSETS.heavyTruck
        : form.fuelType === 'Electric'
          ? ASSETS.sedanEv
          : ASSETS.landCruiser;

    addVehicle({
      ...form,
      plateNumber: form.plateNumber.trim().toUpperCase(),
      vin: form.vin.trim().toUpperCase() || `VIN${Date.now().toString().slice(-11)}`,
      brand: form.brand.trim(),
      model: form.model.trim(),
      engineType: form.engineType.trim() || 'Standard OEM',
      mileageKm: Number(form.mileageKm) || 0,
      year: Number(form.year) || 2024,
      photoUrl: form.photoUrl || fallbackPhoto,
      lastServiceDate: new Date().toISOString().slice(0, 10),
      nextServiceKm: (Number(form.mileageKm) || 0) + interval,
      status: 'Active',
    });
    setOpenAdd(false);
    setForm({
      ...form,
      plateNumber: '',
      vin: '',
      brand: '',
      model: '',
      engineType: '',
      photoUrl: '',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vehicle Registry"
        subtitle="Complete vehicle profiles including VIN, powertrain specifications, operating conditions, owner details, and service history."
        action={
          <button type="button" onClick={() => setOpenAdd(true)} className={primaryBtnCls}>
            <Plus className="w-4 h-4" />
            <span>Register Vehicle</span>
          </button>
        }
      />

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            className={inputCls + ' pl-9'}
            placeholder="Search plate number, VIN, brand, model, or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto">
          {['All', 'Petrol', 'Diesel', 'Hybrid', 'Electric'].map((fuel) => (
            <button
              key={fuel}
              type="button"
              onClick={() => setFuelFilter(fuel)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                fuelFilter === fuel
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {fuel}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((vehicle) => {
            const owner = state.customers.find((c) => c.id === vehicle.ownerId);
            const kmToService = vehicle.nextServiceKm - vehicle.mileageKm;
            return (
              <Surface key={vehicle.id} className="overflow-hidden flex flex-col">
                <div className="relative h-44 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <SafeImage
                    src={vehicle.photoUrl}
                    alt={`${vehicle.brand} ${vehicle.model}`}
                    className="w-full h-full object-cover"
                    fallbackTitle={`${vehicle.brand} ${vehicle.model}`}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {vehicle.plateNumber} · {vehicle.year}
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50 truncate">
                        {vehicle.brand} {vehicle.model}
                      </h3>
                    </div>
                    <StatusText label={vehicle.status} />
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    <div className="flex justify-between">
                      <span>Owner</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[170px]">{owner?.name || 'Unassigned'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Powertrain</span>
                      <span className="text-slate-800 dark:text-slate-200">{vehicle.fuelType} · {vehicle.transmission}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Odometer</span>
                      <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{vehicle.mileageKm.toLocaleString()} km</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Next Service</span>
                      <span className={`font-mono tabular-nums font-medium ${kmToService <= 3000 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-800 dark:text-slate-200'}`}>
                        {vehicle.nextServiceKm.toLocaleString()} km
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedVehicle(vehicle)}
                      className={secondaryBtnCls + ' !py-1.5 !px-3 !text-xs flex-1'}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>History & Specs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteVehicle(vehicle.id)}
                      aria-label={`Delete ${vehicle.plateNumber}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
      ) : (
        <Surface>
          <EmptyState
            icon={Car}
            title="No matching vehicles"
            description="Adjust your search filter or register a new vehicle with its VIN and owner profile."
            actionLabel="Register Vehicle"
            onAction={() => setOpenAdd(true)}
          />
        </Surface>
      )}

      {/* Vehicle Registration Modal */}
      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Register Vehicle" subtitle="Record full OEM specifications and operating conditions for accurate maintenance intervals" maxWidth="max-w-2xl">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Registration Plate Number</label>
              <input required className={inputCls} value={form.plateNumber} onChange={(e) => setForm({ ...form, plateNumber: e.target.value })} placeholder="e.g. RAE 512 D" />
            </div>
            <div>
              <label className={labelCls}>VIN (17 characters)</label>
              <input className={inputCls + ' font-mono'} value={form.vin} onChange={(e) => setForm({ ...form, vin: e.target.value })} placeholder="JTMHV05J..." />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Brand</label>
              <input required className={inputCls} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Toyota" />
            </div>
            <div>
              <label className={labelCls}>Model</label>
              <input required className={inputCls} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="Land Cruiser" />
            </div>
            <div>
              <label className={labelCls}>Year</label>
              <input type="number" min={1980} max={2027} className={inputCls} value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Fuel Type</label>
              <select className={inputCls} value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value as Vehicle['fuelType'] })}>
                {['Petrol', 'Diesel', 'Hybrid', 'Electric'].map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Transmission</label>
              <select className={inputCls} value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value as Vehicle['transmission'] })}>
                {['Automatic', 'Manual', 'CVT', 'EV Single-Speed'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Vehicle['category'] })}>
                {['Passenger', 'SUV', 'Commercial', 'Bus', 'Taxi', 'Government'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Engine Specification</label>
              <input className={inputCls} value={form.engineType} onChange={(e) => setForm({ ...form, engineType: e.target.value })} placeholder="e.g. 2.8L D-4D Turbo" />
            </div>
            <div>
              <label className={labelCls}>Current Mileage (km)</label>
              <input type="number" min={0} className={inputCls + ' font-mono'} value={form.mileageKm} onChange={(e) => setForm({ ...form, mileageKm: Number(e.target.value) })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Operating Condition (sets OEM interval)</label>
              <select className={inputCls} value={form.operatingCondition} onChange={(e) => setForm({ ...form, operatingCondition: e.target.value as OperatingCondition })}>
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Vehicle Owner</label>
              <select className={inputCls} value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })}>
                {state.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className={labelCls}>Home Branch</label>
              <select className={inputCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Vehicle Photograph (Optional)</label>
              <label className={secondaryBtnCls + ' w-full justify-center'}>
                <Upload className="w-4 h-4" />
                <span>{form.photoUrl ? 'Photo Attached' : 'Upload Vehicle Photo'}</span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenAdd(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Save Vehicle</button>
          </div>
        </form>
      </Modal>

      {/* Vehicle Detail & Service History Modal */}
      <Modal
        open={!!selectedVehicle}
        onClose={() => setSelectedVehicle(null)}
        title={selectedVehicle ? `${selectedVehicle.brand} ${selectedVehicle.model}` : 'Vehicle Details'}
        subtitle={selectedVehicle ? `${selectedVehicle.plateNumber} · VIN ${selectedVehicle.vin}` : ''}
        maxWidth="max-w-2xl"
      >
        {selectedVehicle && (
          <div className="space-y-5">
            <SafeImage
              src={selectedVehicle.photoUrl}
              alt={selectedVehicle.model}
              className="w-full h-52 object-cover rounded-lg border border-slate-200 dark:border-slate-800"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Engine</div>
                <div className="font-medium text-slate-900 dark:text-slate-100">{selectedVehicle.engineType}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Fuel & Gearbox</div>
                <div className="font-medium text-slate-900 dark:text-slate-100">{selectedVehicle.fuelType} · {selectedVehicle.transmission}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Odometer</div>
                <div className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">{selectedVehicle.mileageKm.toLocaleString()} km</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Operating Profile</div>
                <div className="font-medium text-slate-900 dark:text-slate-100">{selectedVehicle.operatingCondition}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Calculated Interval</div>
                <div className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">
                  Every {calculateOemServiceIntervalKm(selectedVehicle).toLocaleString()} km
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Next Service Due</div>
                <div className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100">{selectedVehicle.nextServiceKm.toLocaleString()} km</div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50 mb-3">Repair & Service History</h3>
              <div className="space-y-2.5">
                {state.repairs
                  .filter((r) => r.vehicleId === selectedVehicle.id)
                  .map((job) => (
                    <div key={job.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">{job.jobNumber} · {job.createdAt}</div>
                        <div className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">{job.issueSummary}</div>
                      </div>
                      <StatusText label={job.stage} />
                    </div>
                  ))}
                {state.repairs.filter((r) => r.vehicleId === selectedVehicle.id).length === 0 && (
                  <p className="text-xs text-slate-500">No repair job cards logged for this vehicle yet.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
