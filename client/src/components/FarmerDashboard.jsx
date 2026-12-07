import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Grid3X3, Plus, Send, Clock } from "lucide-react";

const STATUS_COLORS = {
  idle: "bg-stone-100 border-stone-300 text-stone-700",
  land_preparation: "bg-amber-50 border-amber-300 text-amber-800",
  sowing: "bg-sky-50 border-sky-300 text-sky-800",
  growing: "bg-emerald-50 border-emerald-300 text-emerald-800",
  harvesting: "bg-orange-50 border-orange-300 text-orange-800",
};

export function FarmerDashboard({ activeUser, farms, requests, onUpdatePlot, onAddPlot, onCreateRequest }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const myFarms = farms.filter((f) => f.ownerId === activeUser?.id);
  const displayFarms = myFarms.length > 0 ? myFarms : farms;
  const farmFromUrl = searchParams.get("farm");
  const selectedFarm =
    displayFarms.find((f) => f.id === farmFromUrl) || displayFarms[0];

  const handleFarmChange = (farmId) => {
    const next = new URLSearchParams(searchParams);
    next.set("farm", farmId);
    setSearchParams(next, { replace: true });
  };

  const [selectedPlot, setSelectedPlot] = useState(null);
  const [plotCrop, setPlotCrop] = useState("");
  const [plotStatus, setPlotStatus] = useState("growing");

  const [reqForm, setReqForm] = useState({
    equipmentType: "TRACTOR",
    urgency: "HIGH",
    cropStage: "GROWING",
    weatherRisk: "MEDIUM",
    startTime: "2026-11-24T06:00",
    endTime: "2026-11-24T12:00",
    notes: "",
  });

  const handlePlotClick = (plot) => {
    setSelectedPlot(plot);
    setPlotCrop(plot.cropName || "");
    setPlotStatus(plot.status || "idle");
  };

  const handlePlotSave = async (e) => {
    e.preventDefault();
    if (!selectedPlot) return;
    await onUpdatePlot(selectedPlot.id, { cropName: plotCrop, status: plotStatus });
    setSelectedPlot(null);
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    await onCreateRequest({
      farmerId: activeUser.id,
      ...reqForm,
      startTime: new Date(reqForm.startTime).toISOString(),
      endTime: new Date(reqForm.endTime).toISOString(),
    });
    setReqForm((prev) => ({ ...prev, notes: "" }));
  };

  const myRequests = requests.filter((r) =>
    activeUser?.role === "FARMER" ? r.farmerId === activeUser.id : true
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Grid3X3 className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-semibold">Interactive Farm Plot Grid</h2>
            </div>
            {displayFarms.length > 0 && (
              <select
                value={selectedFarm?.id || ""}
                onChange={(e) => handleFarmChange(e.target.value)}
                className="rounded-lg border border-stone-200 px-2.5 py-1 text-sm"
              >
                {displayFarms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.location})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(selectedFarm?.plots || []).map((plot) => (
              <button
                key={plot.id}
                onClick={() => handlePlotClick(plot)}
                className={`rounded-xl border p-4 text-left transition hover:shadow-sm ${
                  STATUS_COLORS[plot.status] || STATUS_COLORS.idle
                }`}
              >
                <div className="text-xs font-semibold uppercase opacity-75">
                  Plot ({plot.rowIndex}, {plot.colIndex})
                </div>
                <div className="mt-1 font-semibold">{plot.cropName || "Unplanted"}</div>
                <div className="mt-1 text-xs capitalize">{plot.status.replace("_", " ")}</div>
              </button>
            ))}

            {selectedFarm && (
              <button
                onClick={() => {
                  const count = selectedFarm.plots?.length || 0;
                  onAddPlot(selectedFarm.id, {
                    rowIndex: Math.floor(count / 3),
                    colIndex: count % 3,
                    cropName: "New Crop",
                    status: "land_preparation",
                  });
                }}
                className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 p-4 text-sm font-medium text-stone-500 hover:border-emerald-500 hover:text-emerald-700"
              >
                <Plus className="mb-1 h-5 w-5" />
                Add Plot Cell
              </button>
            )}
          </div>

          {selectedPlot && (
            <form onSubmit={handlePlotSave} className="mt-4 rounded-xl bg-stone-50 p-4 space-y-3 border border-stone-200">
              <div className="text-sm font-semibold">
                Edit Plot ({selectedPlot.rowIndex}, {selectedPlot.colIndex})
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={plotCrop}
                  onChange={(e) => setPlotCrop(e.target.value)}
                  placeholder="Crop name"
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
                />
                <select
                  value={plotStatus}
                  onChange={(e) => setPlotStatus(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="idle">Idle</option>
                  <option value="land_preparation">Land Preparation</option>
                  <option value="sowing">Sowing</option>
                  <option value="growing">Growing</option>
                  <option value="harvesting">Harvesting</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Save Plot
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlot(null)}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-600"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <form onSubmit={handleCreateRequest} className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Send className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold">Request Machinery</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-stone-600">Equipment Type</label>
              <select
                value={reqForm.equipmentType}
                onChange={(e) => setReqForm({ ...reqForm, equipmentType: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm"
              >
                <option value="TRACTOR">Tractor</option>
                <option value="COMBINE_HARVESTER">Combine Harvester</option>
                <option value="ROTAVATOR">Rotavator</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-stone-600">Urgency</label>
              <select
                value={reqForm.urgency}
                onChange={(e) => setReqForm({ ...reqForm, urgency: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-stone-600">Start Time</label>
              <input
                type="datetime-local"
                value={reqForm.startTime}
                onChange={(e) => setReqForm({ ...reqForm, startTime: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-stone-600">End Time</label>
              <input
                type="datetime-local"
                value={reqForm.endTime}
                onChange={(e) => setReqForm({ ...reqForm, endTime: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-stone-600">Field Notes</label>
            <input
              type="text"
              value={reqForm.notes}
              onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })}
              placeholder="e.g., Paddy harvest before forecast rain"
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Submit Priority Request
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-semibold">Resource Requests</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                <th className="py-2 pr-4">Equipment</th>
                <th className="py-2 pr-4">Urgency</th>
                <th className="py-2 pr-4">Priority</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {myRequests.map((req) => (
                <tr key={req.id}>
                  <td className="py-3 pr-4 font-medium">{req.equipmentType.replace("_", " ")}</td>
                  <td className="py-3 pr-4">{req.urgency}</td>
                  <td className="py-3 pr-4 font-semibold text-emerald-700">{req.priorityScore}/100</td>
                  <td className="py-3 pr-4">
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium">
                      {req.status}
                    </span>
                  </td>
                  <td className="py-3 text-stone-600">{req.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
