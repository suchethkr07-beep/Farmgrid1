import { useMemo, useState } from "react";
import { AlertTriangle, CloudRain, CheckCircle, MapPin, Search, RotateCcw } from "lucide-react";
import { FarmEquipmentMap } from "./FarmEquipmentMap";

const RISK_STYLE = {
  LOW: "bg-emerald-50 text-emerald-700 border-emerald-200",
  MEDIUM: "bg-amber-50 text-amber-700 border-amber-200",
  HIGH: "bg-orange-50 text-orange-700 border-orange-200",
  SEVERE: "bg-rose-50 text-rose-700 border-rose-200",
};

function formatEquipmentType(type) {
  if (type === "COMBINE_HARVESTER") return "Combine Harvester";
  if (type === "ROTAVATOR") return "Rotavator";
  if (type === "TRACTOR") return "Tractor";
  return String(type || "").replace(/_/g, " ");
}

export function CoordinatorDashboard({
  requests = [],
  conflicts = [],
  equipment = [],
  farms = [],
  weatherRisks = { available: false, message: "Forecast unavailable", forecasts: [] },
  onResolveConflict,
}) {
  const weatherForecasts = Array.isArray(weatherRisks)
    ? weatherRisks
    : weatherRisks?.available
      ? weatherRisks?.forecasts || []
      : [];
  const weatherUnavailableMessage =
    (!Array.isArray(weatherRisks) && weatherRisks?.message) || "Forecast unavailable";

  const availableMachines = equipment.filter((e) => e.status === "AVAILABLE");
  const [replacementByConflict, setReplacementByConflict] = useState({});

  const [conflictSearch, setConflictSearch] = useState("");
  const [conflictFilter, setConflictFilter] = useState("ALL");

  const [queueSearch, setQueueSearch] = useState("");
  const [queueStatusFilter, setQueueStatusFilter] = useState("ALL");

  const filteredConflicts = useMemo(() => {
    const q = conflictSearch.trim().toLowerCase();
    return conflicts.filter((c) => {
      if (conflictFilter === "OPEN" && c.resolved) return false;
      if (conflictFilter === "RESOLVED" && !c.resolved) return false;
      if (!q) return true;
      return (
        (c.equipment?.name || "").toLowerCase().includes(q) ||
        (c.request1?.farmer?.name || "").toLowerCase().includes(q) ||
        (c.request2?.farmer?.name || "").toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q)
      );
    });
  }, [conflicts, conflictSearch, conflictFilter]);

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return requests.filter((r) => {
      if (queueStatusFilter !== "ALL" && r.status !== queueStatusFilter) return false;
      if (!q) return true;
      return (
        (r.farmer?.name || "").toLowerCase().includes(q) ||
        formatEquipmentType(r.equipmentType).toLowerCase().includes(q) ||
        (r.notes || "").toLowerCase().includes(q) ||
        (r.cropStage || "").toLowerCase().includes(q)
      );
    });
  }, [requests, queueSearch, queueStatusFilter]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
              <h2 className="text-lg font-semibold text-stone-900">
                Active Conflicts & Breakdowns
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={conflictSearch}
                  onChange={(e) => setConflictSearch(e.target.value)}
                  placeholder="Search conflicts..."
                  className="w-40 rounded-lg border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1 text-xs font-medium">
                {[
                  { key: "ALL", label: "All" },
                  { key: "OPEN", label: "Open" },
                  { key: "RESOLVED", label: "Resolved" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setConflictFilter(tab.key)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 transition ${
                      conflictFilter === tab.key
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredConflicts.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-stone-600">No conflicts match your filter.</p>
              <button
                type="button"
                onClick={() => {
                  setConflictSearch("");
                  setConflictFilter("ALL");
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
              </button>
            </div>
          ) : (
            filteredConflicts.map((conflict) => (
              <div
                key={conflict.id}
                className={`space-y-3 rounded-xl border p-4 ${
                  conflict.resolved
                    ? "border-stone-200 bg-stone-50 opacity-80"
                    : "border-rose-200 bg-rose-50/40"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                      {conflict.severity}
                    </span>
                    <span className="font-semibold text-stone-900">
                      {conflict.type.replace(/_/g, " ")} — {conflict.equipment?.name}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-stone-600">
                    {conflict.resolved ? "RESOLVED" : "OPEN"}
                  </span>
                </div>

                <div className="grid gap-2 text-xs text-stone-600 sm:grid-cols-2">
                  <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                    <span className="font-semibold text-stone-800">Request 1:</span>{" "}
                    {conflict.request1?.farmer?.name} — {conflict.request1?.notes}
                  </div>
                  <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                    <span className="font-semibold text-stone-800">Request 2:</span>{" "}
                    {conflict.request2?.farmer?.name} — {conflict.request2?.notes}
                  </div>
                </div>

                {!conflict.resolved && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <select
                      value={replacementByConflict[conflict.id] || availableMachines[0]?.id || ""}
                      onChange={(e) =>
                        setReplacementByConflict({
                          ...replacementByConflict,
                          [conflict.id]: e.target.value,
                        })
                      }
                      className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium"
                    >
                      {availableMachines.map((m) => (
                        <option key={m.id} value={m.id}>
                          Reassign to: {m.name} ({formatEquipmentType(m.type)})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={availableMachines.length === 0}
                      onClick={() =>
                        onResolveConflict(conflict.id, {
                          newEquipmentId:
                            replacementByConflict[conflict.id] || availableMachines[0]?.id,
                          resolution: conflict.resolution || "Reassigned by coordinator",
                        })
                      }
                      className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle className="h-3.5 w-3.5" /> Resolve & Reallocate
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center gap-2 border-b border-stone-200 pb-4">
            <CloudRain className="h-5 w-5 text-sky-600" />
            <h2 className="text-lg font-semibold text-stone-900">Weather Forecast</h2>
          </div>
          <div className="space-y-3">
            {weatherForecasts.length === 0 ? (
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm font-medium text-stone-600">
                {weatherUnavailableMessage}
              </div>
            ) : (
              weatherForecasts.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-xl border border-stone-200 p-3"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                      <MapPin className="h-3.5 w-3.5 text-stone-400" />
                      {w.location}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-stone-500 tabular-nums">
                      {String(w.date).slice(0, 10)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold text-stone-900 tabular-nums">
                      {Math.round(w.rainProbability * 100)}% rain
                    </div>
                    <span
                      className={`mt-0.5 inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${
                        RISK_STYLE[w.riskLevel] || "border-stone-200 bg-stone-100 text-stone-700"
                      }`}
                    >
                      {w.riskLevel}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <FarmEquipmentMap
        title="Network Dispatch Map"
        farms={farms}
        equipment={equipment}
      />

      <div className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <h2 className="text-lg font-semibold text-stone-900">Priority Dispatch Queue</h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder="Search farmer, machine, notes..."
                className="w-52 rounded-lg border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1 text-xs font-medium">
              {[
                { key: "ALL", label: "All" },
                { key: "PENDING", label: "Pending" },
                { key: "REALLOCATION_NEEDED", label: "Reallocate" },
                { key: "SCHEDULED", label: "Scheduled" },
                { key: "CANCELLED", label: "Cancelled" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setQueueStatusFilter(tab.key)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 transition ${
                    queueStatusFilter === tab.key
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          {filteredQueue.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-stone-600">No requests match your active filter.</p>
              <button
                type="button"
                onClick={() => {
                  setQueueSearch("");
                  setQueueStatusFilter("ALL");
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
              </button>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 text-xs font-semibold text-stone-500">
                <tr>
                  <th className="py-2.5 pr-4">Priority</th>
                  <th className="py-2.5 pr-4">Farmer</th>
                  <th className="py-2.5 pr-4">Machine Needed</th>
                  <th className="py-2.5 pr-4">Crop Stage</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredQueue.map((r) => (
                  <tr key={r.id} className="h-11 transition hover:bg-stone-50/70">
                    <td className="py-2.5 pr-4 font-mono font-bold text-emerald-700 tabular-nums">
                      {r.priorityScore}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-stone-900">{r.farmer?.name}</td>
                    <td className="py-2.5 pr-4 text-stone-700">
                      {formatEquipmentType(r.equipmentType)}
                    </td>
                    <td className="py-2.5 pr-4 text-xs font-medium capitalize text-stone-700">
                      {String(r.cropStage || "GROWING").replace(/_/g, " ").toLowerCase()}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-semibold text-stone-700">
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-stone-600">{r.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
