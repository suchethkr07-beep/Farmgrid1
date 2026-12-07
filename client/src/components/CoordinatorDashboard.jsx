import { useState } from "react";
import { AlertTriangle, CloudRain, CheckCircle, MapPin } from "lucide-react";

const RISK_STYLE = {
  LOW: "bg-emerald-50 text-emerald-700",
  MEDIUM: "bg-amber-50 text-amber-700",
  HIGH: "bg-orange-50 text-orange-700",
  SEVERE: "bg-rose-50 text-rose-700",
};

export function CoordinatorDashboard({ requests, conflicts, equipment, weatherRisks, onResolveConflict }) {
  const availableMachines = equipment.filter((e) => e.status === "AVAILABLE");
  const [replacementByConflict, setReplacementByConflict] = useState({});

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            <h2 className="text-lg font-semibold">Active Conflicts & Breakdowns</h2>
          </div>

          {conflicts.map((conflict) => (
            <div
              key={conflict.id}
              className={`rounded-xl border p-4 space-y-3 ${
                conflict.resolved ? "border-stone-200 bg-stone-50 opacity-75" : "border-rose-200 bg-rose-50/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                    {conflict.severity}
                  </span>
                  <span className="font-semibold text-stone-900">
                    {conflict.type.replace("_", " ")} — {conflict.equipment?.name}
                  </span>
                </div>
                <span className="text-xs font-semibold text-stone-600">
                  {conflict.resolved ? "RESOLVED" : "OPEN"}
                </span>
              </div>

              <div className="grid gap-2 text-xs text-stone-600 sm:grid-cols-2">
                <div className="rounded-lg bg-white p-2.5 border border-stone-200">
                  <span className="font-semibold">Request 1:</span> {conflict.request1?.farmer?.name} —{" "}
                  {conflict.request1?.notes}
                </div>
                <div className="rounded-lg bg-white p-2.5 border border-stone-200">
                  <span className="font-semibold">Request 2:</span> {conflict.request2?.farmer?.name} —{" "}
                  {conflict.request2?.notes}
                </div>
              </div>

              {!conflict.resolved && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    value={replacementByConflict[conflict.id] || availableMachines[0]?.id || ""}
                    onChange={(e) =>
                      setReplacementByConflict({ ...replacementByConflict, [conflict.id]: e.target.value })
                    }
                    className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium"
                  >
                    {availableMachines.map((m) => (
                      <option key={m.id} value={m.id}>
                        Reassign to: {m.name} ({m.type})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() =>
                      onResolveConflict(conflict.id, {
                        newEquipmentId: replacementByConflict[conflict.id] || availableMachines[0]?.id,
                        resolution: conflict.resolution || "Reassigned by coordinator",
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle className="h-3.5 w-3.5" /> Resolve & Reallocate
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <CloudRain className="h-5 w-5 text-sky-600" />
            <h2 className="text-lg font-semibold">Weather Risk Windows</h2>
          </div>
          <div className="space-y-3">
            {weatherRisks.map((w) => (
              <div key={w.id} className="flex items-center justify-between rounded-xl border border-stone-200 p-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold">
                    <MapPin className="h-3.5 w-3.5 text-stone-400" />
                    {w.location}
                  </div>
                  <div className="text-xs text-stone-500">{String(w.date).slice(0, 10)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold">{Math.round(w.rainProbability * 100)}% rain</div>
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${RISK_STYLE[w.riskLevel]}`}>
                    {w.riskLevel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold mb-4">Priority Dispatch Queue</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                <th className="py-2 pr-4">Priority</th>
                <th className="py-2 pr-4">Farmer</th>
                <th className="py-2 pr-4">Machine Needed</th>
                <th className="py-2 pr-4">Weather Risk</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {requests.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pr-4 font-bold text-emerald-700">{r.priorityScore}</td>
                  <td className="py-3 pr-4 font-medium">{r.farmer?.name}</td>
                  <td className="py-3 pr-4">{r.equipmentType.replace("_", " ")}</td>
                  <td className="py-3 pr-4">{r.weatherRisk}</td>
                  <td className="py-3">
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold">
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
