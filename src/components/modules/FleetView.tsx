import React from 'react';
import { Truck } from 'lucide-react';
import { useGarage } from '../../context/GarageContext';
import { formatMoney } from '../../lib/i18n';
import { PageHeader, Surface } from '../ui/Primitives';

export function FleetView() {
  const { state } = useGarage();

  const avgAvailability =
    state.fleetLogs.length > 0
      ? (state.fleetLogs.reduce((s, f) => s + f.availabilityPct, 0) / state.fleetLogs.length).toFixed(1)
      : '0';
  const totalFuelCost = state.fleetLogs.reduce((s, f) => s + f.fuelCostUsd, 0);
  const totalMaintCost = state.fleetLogs.reduce((s, f) => s + f.maintenanceCostUsd, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fleet Maintenance Management"
        subtitle="Corporate, bus, heavy truck, taxi, and government fleets with fuel consumption, uptime availability, and inspection schedules."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Average Fleet Availability</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{avgAvailability}%</div>
        </Surface>
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Monthly Fuel Spend</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatMoney(totalFuelCost, state.settings.currency, true)}
          </div>
        </Surface>
        <Surface className="p-5">
          <div className="text-xs text-slate-500">Monthly Maintenance Cost</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatMoney(totalMaintCost, state.settings.currency, true)}
          </div>
        </Surface>
      </div>

      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <Truck className="w-4 h-4 text-slate-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">Managed Fleet Units</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-5">Organization & Sector</th>
                <th className="py-3 px-4">Vehicle</th>
                <th className="py-3 px-4 text-right">Fuel (L/mo)</th>
                <th className="py-3 px-4 text-right">Fuel Cost</th>
                <th className="py-3 px-4 text-right">Maint. Cost</th>
                <th className="py-3 px-4 text-right">Availability</th>
                <th className="py-3 px-5 text-right">Next Inspection</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {state.fleetLogs.map((log) => {
                const veh = state.vehicles.find((v) => v.id === log.vehicleId);
                return (
                  <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{log.organization}</div>
                      <div className="text-xs text-slate-500">{log.fleetType}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{veh ? `${veh.brand} ${veh.model}` : 'Fleet Unit'}</div>
                      <div className="font-mono text-xs text-slate-500">{veh?.plateNumber}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      {log.monthlyFuelLiters === 0 ? 'EV Charge' : `${log.monthlyFuelLiters.toLocaleString()} L`}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {formatMoney(log.fuelCostUsd, state.settings.currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {formatMoney(log.maintenanceCostUsd, state.settings.currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                      {log.availabilityPct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-5 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {log.nextInspectionDate}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
