import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Tractor, Wrench, CheckCircle2, Plus } from "lucide-react";

const STATUS_BADGE = {
  AVAILABLE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  BOOKED: "bg-sky-50 text-sky-700 border-sky-200",
  MAINTENANCE: "bg-amber-50 text-amber-700 border-amber-200",
  BROKEN: "bg-rose-50 text-rose-700 border-rose-200",
};

export function OwnerDashboard({ activeUser, equipment, bookings, onUpdateEquipment, onCreateEquipment, onUpdateBooking }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [newMachine, setNewMachine] = useState({ name: "", type: "TRACTOR", latitude: 20.01, longitude: 73.79 });
  const defaultFilter = activeUser?.role === "OWNER" ? "mine" : "all";
  const urlFilter = searchParams.get("fleet");
  const fleetFilter = urlFilter === "mine" || urlFilter === "all" ? urlFilter : defaultFilter;

  const setFleetFilter = (nextFilter) => {
    const next = new URLSearchParams(searchParams);
    next.set("fleet", nextFilter);
    setSearchParams(next, { replace: true });
  };

  const myEquipment = equipment.filter((item) => item.ownerId === activeUser?.id);
  const displayedEquipment = fleetFilter === "mine" && activeUser?.role === "OWNER" ? myEquipment : equipment;
  const myBookings =
    activeUser?.role === "OWNER"
      ? bookings.filter((b) => myEquipment.some((m) => m.id === b.equipmentId))
      : bookings;
  const displayedBookings = myBookings.length > 0 ? myBookings : bookings;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newMachine.name) return;
    await onCreateEquipment({
      ...newMachine,
      latitude: Number(newMachine.latitude),
      longitude: Number(newMachine.longitude),
      ownerId: activeUser.id,
    });
    setNewMachine({ name: "", type: "TRACTOR", latitude: 20.01, longitude: 73.79 });
  };

  return (
    <div className="space-y-6">
      {activeUser?.role === "OWNER" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-3.5 shadow-xs">
          <div className="text-sm text-stone-700">
            Signed in as <span className="font-semibold text-stone-900">{activeUser.name}</span> ·{" "}
            <span className="text-emerald-700 font-medium">{myEquipment.length}</span>{" "}
            {myEquipment.length === 1 ? "machine" : "machines"} in your fleet
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-stone-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFleetFilter("mine")}
              className={`rounded-lg px-3 py-1.5 transition ${
                fleetFilter === "mine" ? "bg-white text-emerald-700 shadow-xs" : "text-stone-600"
              }`}
            >
              My Fleet ({myEquipment.length})
            </button>
            <button
              type="button"
              onClick={() => setFleetFilter("all")}
              className={`rounded-lg px-3 py-1.5 transition ${
                fleetFilter === "all" ? "bg-white text-emerald-700 shadow-xs" : "text-stone-600"
              }`}
            >
              All Network ({equipment.length})
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {displayedEquipment.map((item) => (
          <div key={item.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-stone-700">
                  <Tractor className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-stone-900">{item.name}</h3>
                  <p className="text-xs text-stone-500">{item.type.replace("_", " ")}</p>
                </div>
              </div>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[item.status]}`}>
                {item.status}
              </span>
            </div>

            <div className="text-xs text-stone-500">
              Owner: {item.owner?.name || "Registered Owner"} · GPS ({item.latitude.toFixed(2)}, {item.longitude.toFixed(2)})
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-stone-100">
              {["AVAILABLE", "MAINTENANCE", "BROKEN"].map((st) => (
                <button
                  key={st}
                  onClick={() => onUpdateEquipment(item.id, { status: st })}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    item.status === st
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        ))}

        <form onSubmit={handleAdd} className="rounded-2xl border border-dashed border-stone-300 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-stone-800">
            <Plus className="h-4 w-4 text-emerald-600" />
            Add Fleet Machine
          </div>
          <input
            type="text"
            value={newMachine.name}
            onChange={(e) => setNewMachine({ ...newMachine, name: e.target.value })}
            placeholder="Model name (e.g. Kubota MU4501)"
            className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm"
          />
          <select
            value={newMachine.type}
            onChange={(e) => setNewMachine({ ...newMachine, type: e.target.value })}
            className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm"
          >
            <option value="TRACTOR">Tractor</option>
            <option value="COMBINE_HARVESTER">Combine Harvester</option>
            <option value="ROTAVATOR">Rotavator</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.001"
              value={newMachine.latitude}
              onChange={(e) => setNewMachine({ ...newMachine, latitude: e.target.value })}
              placeholder="Latitude"
              className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-xs"
            />
            <input
              type="number"
              step="0.001"
              value={newMachine.longitude}
              onChange={(e) => setNewMachine({ ...newMachine, longitude: e.target.value })}
              placeholder="Longitude"
              className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-xs"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Register Machine
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Wrench className="h-5 w-5 text-amber-600" />
          <h2 className="text-lg font-semibold">Scheduled Bookings</h2>
        </div>
        <div className="space-y-3">
          {displayedBookings.length === 0 ? (
            <p className="text-sm text-stone-500">No bookings scheduled yet.</p>
          ) : (
            displayedBookings.map((b) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 p-4"
            >
              <div>
                <div className="font-semibold">{b.equipment?.name}</div>
                <div className="text-xs text-stone-500">
                  Farmer: {b.request?.farmer?.name || "Farmer"} · Travel {b.travelTime}m · Buffer {b.bufferTime}m
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold">{b.status}</span>
                {b.status === "PENDING" && (
                  <button
                    onClick={() => onUpdateBooking(b.id, { status: "CONFIRMED" })}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                  </button>
                )}
              </div>
            </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
