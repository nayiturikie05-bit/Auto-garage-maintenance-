import React, { useMemo, useState } from 'react';
import { Package, Plus, Search, ScanBarcode, Truck } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { ASSETS } from '../../lib/seedData';
import { formatMoney } from '../../lib/i18n';
import { Modal, PageHeader, SafeImage, StatusText, Surface, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from '../ui/Primitives';
import type { PurchaseOrder, SparePart } from '../../types/garage';

export function PartsView() {
  const { state, addPart, adjustPartStock, addPurchaseOrder, updatePurchaseOrderStatus } = useGarage();
  const [tab, setTab] = useState<'inventory' | 'suppliers' | 'orders'>('inventory');
  const [search, setSearch] = useState('');
  const [originFilter, setOriginFilter] = useState<'All' | 'Genuine OEM' | 'Aftermarket'>('All');
  const [openAddPart, setOpenAddPart] = useState(false);
  const [openPo, setOpenPo] = useState(false);

  const [partForm, setPartForm] = useState({
    sku: '',
    barcode: '',
    name: '',
    category: 'Filters' as SparePart['category'],
    origin: 'Genuine OEM' as SparePart['origin'],
    stockQty: 10,
    reorderLevel: 5,
    unitCostUsd: 30,
    retailPriceUsd: 52,
    supplierId: state.suppliers[0]?.id || '',
    branchId: state.branches[0]?.id || '',
    locationBin: 'A-01-1',
  });

  const [poForm, setPoForm] = useState({
    supplierId: state.suppliers[0]?.id || '',
    partName: state.parts[0]?.name || '',
    quantity: 10,
    totalUsd: 900,
  });

  const filteredParts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.parts.filter((p) => {
      if (originFilter !== 'All' && p.origin !== originFilter) return false;
      if (!q) return true;
      return `${p.sku} ${p.barcode} ${p.name} ${p.category} ${p.locationBin}`.toLowerCase().includes(q);
    });
  }, [state.parts, search, originFilter]);

  const inventoryValueUsd = state.parts.reduce((acc, p) => acc + p.stockQty * p.unitCostUsd, 0);
  const retailValueUsd = state.parts.reduce((acc, p) => acc + p.stockQty * p.retailPriceUsd, 0);
  const lowCount = state.parts.filter((p) => p.stockQty <= p.reorderLevel).length;

  const handleAddPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partForm.name.trim() || !partForm.sku.trim()) return;
    addPart({
      ...partForm,
      sku: partForm.sku.trim().toUpperCase(),
      barcode: partForm.barcode.trim() || `600980${Math.floor(1000000 + Math.random() * 8999999)}`,
      stockQty: Number(partForm.stockQty) || 0,
      reorderLevel: Number(partForm.reorderLevel) || 3,
      unitCostUsd: Number(partForm.unitCostUsd) || 0,
      retailPriceUsd: Number(partForm.retailPriceUsd) || 0,
    });
    setOpenAddPart(false);
    setPartForm({ ...partForm, sku: '', barcode: '', name: '' });
  };

  const handleAddPo = (e: React.FormEvent) => {
    e.preventDefault();
    addPurchaseOrder({
      supplierId: poForm.supplierId,
      partName: poForm.partName,
      quantity: Number(poForm.quantity) || 1,
      totalUsd: Number(poForm.totalUsd) || 0,
      status: 'Ordered',
      orderDate: new Date().toISOString().slice(0, 10),
    });
    setOpenPo(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Spare Parts & Suppliers"
        subtitle="Track Genuine OEM and aftermarket inventory, barcode/QR identifiers, low-stock thresholds, valuation, and purchase orders."
        action={
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpenPo(true)} className={secondaryBtnCls}>
              <Truck className="w-4 h-4" />
              <span>New PO</span>
            </button>
            <button type="button" onClick={() => setOpenAddPart(true)} className={primaryBtnCls}>
              <Plus className="w-4 h-4" />
              <span>Add Part</span>
            </button>
          </div>
        }
      />

      {/* Valuation Banner */}
      <Surface className="overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-4 relative min-h-[160px] bg-slate-900">
          <SafeImage
            src={ASSETS.spareParts}
            alt="Precision automotive brake rotor, filter, spark plugs, and torque wrench"
            className="w-full h-full object-cover"
            fallbackTitle="Genuine OEM Spare Parts"
          />
        </div>
        <div className="lg:col-span-8 p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Stock Cost Valuation</div>
            <div className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
              {formatMoney(inventoryValueUsd, state.settings.currency, true)}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">{state.parts.reduce((s, p) => s + p.stockQty, 0)} total units</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Projected Retail Value</div>
            <div className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
              {formatMoney(retailValueUsd, state.settings.currency, true)}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">Margin {formatMoney(retailValueUsd - inventoryValueUsd, state.settings.currency, true)}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Low-Stock Alerts</div>
            <div className={`mt-1 font-display text-2xl font-bold tabular-nums ${lowCount > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
              {lowCount}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{state.suppliers.length} verified suppliers</div>
          </div>
        </div>
      </Surface>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit">
          {([
            ['inventory', 'Inventory'],
            ['suppliers', 'Suppliers'],
            ['orders', 'Purchase Orders'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === key
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'inventory' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                className={inputCls + ' pl-9'}
                placeholder="Scan barcode, SKU, or part name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className={inputCls + ' sm:w-44'}
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value as 'All' | 'Genuine OEM' | 'Aftermarket')}
            >
              <option value="All">All Classifications</option>
              <option value="Genuine OEM">Genuine OEM</option>
              <option value="Aftermarket">Aftermarket</option>
            </select>
          </div>
        )}
      </div>

      {tab === 'inventory' && (
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-3 px-5">Part & SKU</th>
                  <th className="py-3 px-4">Barcode / Bin</th>
                  <th className="py-3 px-4">Origin</th>
                  <th className="py-3 px-4 text-right">Stock</th>
                  <th className="py-3 px-4 text-right">Retail Price</th>
                  <th className="py-3 px-5 text-right">Adjust Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredParts.map((part) => {
                  const low = part.stockQty <= part.reorderLevel;
                  return (
                    <tr key={part.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{part.name}</div>
                        <div className="font-mono text-xs text-slate-500">{part.sku} · {part.category}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <ScanBarcode className="w-3.5 h-3.5 text-slate-400" />
                          <span>{part.barcode}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">Bin {part.locationBin}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">{part.origin}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {part.stockQty}
                        </div>
                        {low && <StatusText label="Low Stock" />}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatMoney(part.retailPriceUsd, state.settings.currency)}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => adjustPartStock(part.id, -1)}
                            className="w-7 h-7 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            aria-label={`Decrease stock for ${part.name}`}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustPartStock(part.id, 1)}
                            className="w-7 h-7 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            aria-label={`Increase stock for ${part.name}`}
                          >
                            +
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Surface>
      )}

      {tab === 'suppliers' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {state.suppliers.map((sup) => (
            <Surface key={sup.id} className="p-5 space-y-2.5">
              <div className="text-xs text-slate-500">{sup.country} · {sup.leadTimeDays} day lead time</div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">{sup.name}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">{sup.specialization}</p>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                <div>Contact: {sup.contactName}</div>
                <div className="font-mono">{sup.phone}</div>
                <div className="truncate">{sup.email}</div>
              </div>
            </Surface>
          ))}
        </div>
      )}

      {tab === 'orders' && (
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-3 px-5">PO Number</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {state.purchaseOrders.map((po) => {
                  const sup = state.suppliers.find((s) => s.id === po.supplierId);
                  return (
                    <tr key={po.id}>
                      <td className="py-3 px-5 font-mono text-xs font-semibold">{po.poNumber}</td>
                      <td className="py-3 px-4">{sup?.name || 'Supplier'}</td>
                      <td className="py-3 px-4">{po.partName}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{po.quantity}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatMoney(po.totalUsd, state.settings.currency)}</td>
                      <td className="py-3 px-5 text-right">
                        <select
                          value={po.status}
                          onChange={(e) => updatePurchaseOrderStatus(po.id, e.target.value as PurchaseOrder['status'])}
                          className="px-2.5 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="Ordered">Ordered</option>
                          <option value="In Transit">In Transit</option>
                          <option value="Received">Received</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Surface>
      )}

      <Modal open={openAddPart} onClose={() => setOpenAddPart(false)} title="Add Spare Part to Inventory">
        <form onSubmit={handleAddPart} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Part Name</label>
              <input required className={inputCls} value={partForm.name} onChange={(e) => setPartForm({ ...partForm, name: e.target.value })} placeholder="Oil Filter Cartridge" />
            </div>
            <div>
              <label className={labelCls}>SKU Code</label>
              <input required className={inputCls + ' font-mono uppercase'} value={partForm.sku} onChange={(e) => setPartForm({ ...partForm, sku: e.target.value })} placeholder="FLT-TOY-091" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={partForm.category} onChange={(e) => setPartForm({ ...partForm, category: e.target.value as SparePart['category'] })}>
                {['Engine', 'Brakes', 'Filters', 'Electrical', 'Suspension', 'Tires', 'Fluids', 'Transmission'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Classification</label>
              <select className={inputCls} value={partForm.origin} onChange={(e) => setPartForm({ ...partForm, origin: e.target.value as SparePart['origin'] })}>
                <option value="Genuine OEM">Genuine OEM</option>
                <option value="Aftermarket">Aftermarket</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Bin Location</label>
              <input className={inputCls + ' font-mono'} value={partForm.locationBin} onChange={(e) => setPartForm({ ...partForm, locationBin: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Stock Qty</label>
              <input type="number" min={0} className={inputCls + ' font-mono'} value={partForm.stockQty} onChange={(e) => setPartForm({ ...partForm, stockQty: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Reorder Level</label>
              <input type="number" min={0} className={inputCls + ' font-mono'} value={partForm.reorderLevel} onChange={(e) => setPartForm({ ...partForm, reorderLevel: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Unit Cost (USD)</label>
              <input type="number" min={0} className={inputCls + ' font-mono'} value={partForm.unitCostUsd} onChange={(e) => setPartForm({ ...partForm, unitCostUsd: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Retail (USD)</label>
              <input type="number" min={0} className={inputCls + ' font-mono'} value={partForm.retailPriceUsd} onChange={(e) => setPartForm({ ...partForm, retailPriceUsd: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenAddPart(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Save Part</button>
          </div>
        </form>
      </Modal>

      <Modal open={openPo} onClose={() => setOpenPo(false)} title="Create Purchase Order">
        <form onSubmit={handleAddPo} className="space-y-4">
          <div>
            <label className={labelCls}>Supplier</label>
            <select className={inputCls} value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}>
              {state.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.country})</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Part Description</label>
            <input required className={inputCls} value={poForm.partName} onChange={(e) => setPoForm({ ...poForm, partName: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Quantity</label>
              <input type="number" min={1} className={inputCls + ' font-mono'} value={poForm.quantity} onChange={(e) => setPoForm({ ...poForm, quantity: Number(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls}>Total Cost (USD)</label>
              <input type="number" min={1} className={inputCls + ' font-mono'} value={poForm.totalUsd} onChange={(e) => setPoForm({ ...poForm, totalUsd: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenPo(false)} className={secondaryBtnCls}>Cancel</button>
            <button type="submit" className={primaryBtnCls}>Submit PO</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
