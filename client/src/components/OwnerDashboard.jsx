import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import {
  Tractor,
  Wrench,
  CheckCircle2,
  Plus,
  Search,
  Inbox,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  X,
  RotateCcw,
  MapPin,
  Phone,
} from "lucide-react";
import { FarmEquipmentMap } from "./FarmEquipmentMap";
import { AddressLocationInput, lookupAddressCoordinates } from "./AddressLocationInput";
import { VoiceInputButton } from "./VoiceInputButton";

const STATUS_BADGE = {
  AVAILABLE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  BOOKED: "bg-sky-50 text-sky-700 border-sky-200",
  MAINTENANCE: "bg-amber-50 text-amber-700 border-amber-200",
  BROKEN: "bg-rose-50 text-rose-700 border-rose-200",
};

const BOOKING_BAR_STYLE = {
  CONFIRMED: "bg-emerald-600 text-white border-emerald-700",
  ACTIVE: "bg-emerald-700 text-white border-emerald-800",
  PENDING: "bg-amber-100 text-amber-900 border-amber-300",
  COMPLETED: "bg-stone-200 text-stone-800 border-stone-300",
  CANCELLED: "bg-stone-100 text-stone-500 border-stone-200 line-through",
};

const OWNER_HUB_PRESETS = {
  "20000000-0000-4000-8000-000000000001": {
    location: "Nashik, Maharashtra",
    latitude: 20.012,
    longitude: 73.79,
  },
  "20000000-0000-4000-8000-000000000002": {
    location: "Karnal, Haryana",
    latitude: 29.692,
    longitude: 76.988,
  },
  "20000000-0000-4000-8000-000000000003": {
    location: "Warangal, Telangana",
    latitude: 17.978,
    longitude: 79.601,
  },
};

const DEFAULT_HOURLY_RATE = {
  TRACTOR: 650,
  COMBINE_HARVESTER: 1800,
  ROTAVATOR: 450,
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);
  if (
    !Number.isFinite(nLat1) ||
    !Number.isFinite(nLon1) ||
    !Number.isFinite(nLat2) ||
    !Number.isFinite(nLon2)
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(nLat2 - nLat1);
  const dLon = toRad(nLon2 - nLon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(nLat1)) * Math.cos(toRad(nLat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function estimateRequestEarnings(reqItem, machine) {
  const startMs = new Date(reqItem.startTime).getTime();
  const endMs = new Date(reqItem.endTime).getTime();
  const hours =
    Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs
      ? Math.max(1, (endMs - startMs) / 3600000)
      : 1;
  const rate =
    Number(machine?.hourlyRate) > 0
      ? Number(machine.hourlyRate)
      : DEFAULT_HOURLY_RATE[machine?.type || reqItem.equipmentType] || 650;
  return Math.round(hours * rate);
}

function formatEquipmentType(type) {
  if (type === "COMBINE_HARVESTER") return "Combine Harvester";
  if (type === "ROTAVATOR") return "Rotavator";
  if (type === "TRACTOR") return "Tractor";
  return String(type || "").replace(/_/g, " ");
}

function formatWindow(startIso, endIso) {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (Number.isNaN(s.getTime())) return "—";
  const datePart = s.toISOString().slice(0, 10);
  const startHm = s.toISOString().slice(11, 16);
  const endHm = Number.isNaN(e.getTime()) ? "" : e.toISOString().slice(11, 16);
  return endHm ? `${datePart} ${startHm}–${endHm}` : `${datePart} ${startHm}`;
}

function startOfUtcDay(dateInput) {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function addDaysUtc(date, days) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export function OwnerDashboard({
  activeUser,
  equipment = [],
  bookings = [],
  requests = [],
  farms = [],
  onNotify,
  onUpdateEquipment,
  onCreateEquipment,
  onUpdateBooking,
  onAcceptRequest,
  onDeclineRequest,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const placesLib = useMapsLibrary("places");
  const mapRef = useRef(null);
  const vehiclesSectionRef = useRef(null);
  const [focusedMapEntity, setFocusedMapEntity] = useState(null);
  const [pinFilterRequest, setPinFilterRequest] = useState(null);
  const [newMachine, setNewMachine] = useState({
    name: "",
    type: "TRACTOR",
    address: "",
    latitude: Number(activeUser?.latitude) || 20.01,
    longitude: Number(activeUser?.longitude) || 73.79,
  });
  const [addingMachine, setAddingMachine] = useState(false);
  const [addMachineError, setAddMachineError] = useState("");

  const defaultFilter = activeUser?.role === "OWNER" ? "mine" : "all";
  const urlFilter = searchParams.get("fleet");
  const fleetFilter = urlFilter === "mine" || urlFilter === "all" ? urlFilter : defaultFilter;

  const setFleetFilter = (nextFilter) => {
    const next = new URLSearchParams(searchParams);
    next.set("fleet", nextFilter);
    setSearchParams(next, { replace: true });
  };

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [requestScope, setRequestScope] = useState(
    activeUser?.role === "OWNER" ? "matching" : "all"
  );

  // Incoming request assignment & decline state
  const [selectedMachineByReq, setSelectedMachineByReq] = useState({});
  const [decliningReqId, setDecliningReqId] = useState(null);
  const [declineReason, setDeclineReason] = useState("");
  const [busyReqId, setBusyReqId] = useState(null);
  const [reqActionError, setReqActionError] = useState("");

  // Visual timeline state
  const [timelineStatusFilter, setTimelineStatusFilter] = useState("ALL");
  const [windowOffsetDays, setWindowOffsetDays] = useState(0);
  const [selectedBookingId, setSelectedBookingId] = useState(null);

  const myEquipment = useMemo(
    () => equipment.filter((item) => item.ownerId === activeUser?.id),
    [equipment, activeUser]
  );

  const scopeEquipment =
    fleetFilter === "mine" && activeUser?.role === "OWNER" ? myEquipment : equipment;

  const displayedEquipment = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopeEquipment.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        formatEquipmentType(item.type).toLowerCase().includes(q) ||
        (item.address || "").toLowerCase().includes(q) ||
        (item.owner?.name || "").toLowerCase().includes(q)
      );
    });
  }, [scopeEquipment, statusFilter, searchQuery]);

  const ownerFleetTypes = useMemo(
    () => new Set(myEquipment.map((m) => m.type)),
    [myEquipment]
  );

  const assignablePool = useMemo(() => {
    const pool = activeUser?.role === "OWNER" ? myEquipment : equipment;
    return pool.filter((m) => m.status !== "BROKEN" && m.status !== "MAINTENANCE");
  }, [activeUser, myEquipment, equipment]);

  const incomingRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests
      .filter((r) => r.status === "PENDING" || r.status === "REALLOCATION_NEEDED")
      .filter((r) => {
        if (
          requestScope === "matching" &&
          activeUser?.role === "OWNER" &&
          ownerFleetTypes.size > 0 &&
          !ownerFleetTypes.has(r.equipmentType)
        ) {
          return false;
        }
        if (!q) return true;
        const farmerFarm = farms.find((f) => f.ownerId === r.farmerId);
        return (
          (r.farmer?.name || "").toLowerCase().includes(q) ||
          (farmerFarm?.location || "").toLowerCase().includes(q) ||
          (farmerFarm?.name || "").toLowerCase().includes(q) ||
          formatEquipmentType(r.equipmentType).toLowerCase().includes(q) ||
          (r.notes || "").toLowerCase().includes(q)
        );
      });
  }, [requests, requestScope, activeUser, ownerFleetTypes, searchQuery, farms]);

  const myBookings = useMemo(
    () =>
      activeUser?.role === "OWNER"
        ? bookings.filter((b) => myEquipment.some((m) => m.id === b.equipmentId))
        : bookings,
    [activeUser, bookings, myEquipment]
  );

  const scopedBookings = useMemo(() => {
    const base = activeUser?.role === "OWNER" ? myBookings : bookings;
    const q = searchQuery.trim().toLowerCase();
    return base.filter((b) => {
      if (timelineStatusFilter !== "ALL" && b.status !== timelineStatusFilter) return false;
      if (!q) return true;
      return (
        (b.equipment?.name || "").toLowerCase().includes(q) ||
        (b.request?.farmer?.name || "").toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q)
      );
    });
  }, [activeUser, myBookings, bookings, timelineStatusFilter, searchQuery]);

  // Anchor timeline to earliest active booking so scoped bookings are visible immediately
  const baseAnchorDate = useMemo(() => {
    const activeDates = myBookings
      .filter((b) => b.status !== "CANCELLED")
      .map((b) => new Date(b.startTime))
      .filter((d) => !Number.isNaN(d.getTime()))
      .sort((a, b) => a - b);
    return startOfUtcDay(activeDates[0] || new Date());
  }, [myBookings]);

  const timelineStart = useMemo(
    () => addDaysUtc(baseAnchorDate, windowOffsetDays),
    [baseAnchorDate, windowOffsetDays]
  );
  const timelineDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysUtc(timelineStart, i)),
    [timelineStart]
  );
  const timelineEnd = useMemo(() => addDaysUtc(timelineStart, 7), [timelineStart]);

  const selectedBooking = useMemo(
    () => myBookings.find((b) => b.id === selectedBookingId) || null,
    [myBookings, selectedBookingId]
  );

  const handleAdd = async (e) => {
    e.preventDefault();
    setAddMachineError("");
    const trimmedName = newMachine.name.trim();
    const trimmedAddr = newMachine.address.trim();
    if (!trimmedName) {
      setAddMachineError("Please enter the machine name or model.");
      return;
    }
    if (!trimmedAddr) {
      setAddMachineError("Please enter this machine's address.");
      return;
    }

    setAddingMachine(true);
    try {
      let finalAddress = trimmedAddr;
      let finalLat = Number(newMachine.latitude);
      let finalLng = Number(newMachine.longitude);

      if (placesLib) {
        const resolved = await lookupAddressCoordinates(placesLib, trimmedAddr);
        if (resolved) {
          finalLat = resolved.latitude;
          finalLng = resolved.longitude;
        }
      }

      if (!Number.isFinite(finalLat) || !Number.isFinite(finalLng)) {
        finalLat = ownerHub?.latitude ?? 20.01;
        finalLng = ownerHub?.longitude ?? 73.79;
      }

      await onCreateEquipment({
        name: trimmedName,
        type: newMachine.type,
        address: finalAddress,
        latitude: finalLat,
        longitude: finalLng,
        ownerId: activeUser.id,
      });

      setNewMachine({
        name: "",
        type: "TRACTOR",
        address: "",
        latitude: ownerHub?.latitude ?? 20.01,
        longitude: ownerHub?.longitude ?? 73.79,
      });
    } catch (err) {
      setAddMachineError(err.message || "Could not add machine.");
    } finally {
      setAddingMachine(false);
    }
  };

  const hasOverlapForMachine = (machineId, reqItem) => {
    const reqStart = new Date(reqItem.startTime).getTime();
    const reqEnd = new Date(reqItem.endTime).getTime();
    if (!Number.isFinite(reqStart) || !Number.isFinite(reqEnd)) return false;
    return bookings.some(
      (b) =>
        b.equipmentId === machineId &&
        (b.status === "CONFIRMED" || b.status === "ACTIVE") &&
        new Date(b.startTime).getTime() < reqEnd &&
        new Date(b.endTime).getTime() > reqStart
    );
  };

  const getCandidateMachines = (reqType) => {
    const exact = assignablePool.filter((m) => m.type === reqType);
    const others = assignablePool.filter((m) => m.type !== reqType);
    return [...exact, ...others];
  };

  const handleAccept = async (reqItem) => {
    const candidates = getCandidateMachines(reqItem.equipmentType);
    const chosenId = selectedMachineByReq[reqItem.id] || candidates[0]?.id;
    if (!chosenId) return;
    setReqActionError("");
    setBusyReqId(reqItem.id);
    try {
      await onAcceptRequest(reqItem, chosenId);
    } catch (err) {
      setReqActionError(err.message || "Could not accept request.");
    } finally {
      setBusyReqId(null);
    }
  };

  const handleConfirmDecline = async (reqItem) => {
    setReqActionError("");
    setBusyReqId(reqItem.id);
    try {
      await onDeclineRequest(reqItem, declineReason);
      setDecliningReqId(null);
      setDeclineReason("");
    } catch (err) {
      setReqActionError(err.message || "Could not reject request.");
    } finally {
      setBusyReqId(null);
    }
  };

  const timelineMachines = displayedEquipment.length > 0 ? displayedEquipment : scopeEquipment;

  const ownerHub = useMemo(() => {
    if (activeUser?.role !== "OWNER") return null;
    const preset = OWNER_HUB_PRESETS[activeUser.id];
    const validEqCoords = myEquipment.filter(
      (m) => Number.isFinite(Number(m.latitude)) && Number.isFinite(Number(m.longitude))
    );
    const centroidLat =
      validEqCoords.length > 0
        ? validEqCoords.reduce((sum, m) => sum + Number(m.latitude), 0) / validEqCoords.length
        : null;
    const centroidLng =
      validEqCoords.length > 0
        ? validEqCoords.reduce((sum, m) => sum + Number(m.longitude), 0) / validEqCoords.length
        : null;

    const lat = Number.isFinite(Number(activeUser.latitude))
      ? Number(activeUser.latitude)
      : preset?.latitude ?? centroidLat;
    const lng = Number.isFinite(Number(activeUser.longitude))
      ? Number(activeUser.longitude)
      : preset?.longitude ?? centroidLng;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    return {
      name: activeUser.name,
      location: activeUser.companyLocation || preset?.location || "Registered Equipment Base",
      latitude: lat,
      longitude: lng,
      fleetCount: myEquipment.length,
      availableCount: myEquipment.filter((m) => m.status === "AVAILABLE").length,
    };
  }, [activeUser, myEquipment]);

  const mapEquipment = useMemo(() => {
    const pool = activeUser?.role === "OWNER" ? myEquipment : displayedEquipment;
    const q = searchQuery.trim().toLowerCase();
    return pool.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        formatEquipmentType(item.type).toLowerCase().includes(q) ||
        (item.address || "").toLowerCase().includes(q) ||
        (item.owner?.name || "").toLowerCase().includes(q)
      );
    });
  }, [activeUser, myEquipment, displayedEquipment, statusFilter, searchQuery]);

  const requestingFarms = useMemo(() => {
    const grouped = {};
    incomingRequests.forEach((reqItem) => {
      if (!reqItem.farmerId) return;
      if (!grouped[reqItem.farmerId]) grouped[reqItem.farmerId] = [];
      grouped[reqItem.farmerId].push(reqItem);
    });

    return Object.entries(grouped)
      .map(([farmerId, farmerReqs]) => {
        const matchedFarm = farms.find((f) => f.ownerId === farmerId);
        const primaryReq = farmerReqs[0];
        const reqTypes = [
          ...new Set(farmerReqs.map((r) => formatEquipmentType(r.equipmentType))),
        ].join(", ");
        const requestedSummary = `Requested: ${reqTypes} (${farmerReqs.length} open ${
          farmerReqs.length === 1 ? "request" : "requests"
        })`;

        if (
          matchedFarm &&
          Number.isFinite(Number(matchedFarm.latitude)) &&
          Number.isFinite(Number(matchedFarm.longitude))
        ) {
          return { ...matchedFarm, requestedSummary };
        }
        if (
          Number.isFinite(Number(primaryReq.latitude)) &&
          Number.isFinite(Number(primaryReq.longitude))
        ) {
          return {
            id: `req-farm-${farmerId}`,
            ownerId: farmerId,
            name: `${primaryReq.farmer?.name || "Farmer"}'s Farm`,
            location: "Request GPS Location",
            latitude: primaryReq.latitude,
            longitude: primaryReq.longitude,
            requestedSummary,
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [incomingRequests, farms]);

  const handleLocateOnMap = (kind, item) => {
    const lat = Number(item?.latitude);
    const lng = Number(item?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    setFocusedMapEntity({
      key: `${kind}-${item.id}-${Date.now()}`,
      lat,
      lng,
      zoom: 12,
    });
    mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleShowMyVehiclesOnMap = () => {
    setFocusedMapEntity(null);
    setPinFilterRequest({ mode: "VEHICLES", nonce: Date.now() });
    mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  useEffect(() => {
    if (location.hash === "#my-vehicles") {
      vehiclesSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location.hash]);

  return (
    <div className="space-y-6">
      {/* Top Toolbar: Account Info, Search, Fleet Scope & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4">
        <div>
          <div className="text-sm text-stone-700">
            Signed in as <span className="font-semibold text-stone-900">{activeUser?.name}</span>
            {ownerHub?.location && (
              <>
                <span aria-hidden="true" className="mx-2 text-stone-300">
                  ·
                </span>
                <span className="text-stone-600">{ownerHub.location}</span>
              </>
            )}
            <span aria-hidden="true" className="mx-2 text-stone-300">
              ·
            </span>
            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
              {myEquipment.length}
            </span>{" "}
            {myEquipment.length === 1 ? "machine" : "machines"} in fleet
            <span aria-hidden="true" className="mx-2 text-stone-300">
              ·
            </span>
            <span className="font-mono font-semibold text-stone-900 tabular-nums">
              {incomingRequests.length}
            </span>{" "}
            open {incomingRequests.length === 1 ? "request" : "requests"}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search machine, farmer, location..."
              className="w-56 rounded-lg border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <VoiceInputButton
            onTranscript={(text) => setSearchQuery(text)}
            onError={(msg) => onNotify?.(msg)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="BOOKED">Booked</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="BROKEN">Broken</option>
          </select>

          {activeUser?.role === "OWNER" && (
            <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setFleetFilter("mine")}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 transition ${
                  fleetFilter === "mine"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                My Vehicles ({myEquipment.length})
              </button>
              <button
                type="button"
                onClick={() => setFleetFilter("all")}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 transition ${
                  fleetFilter === "all"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                All Network ({equipment.length})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New Requests Panel */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Inbox className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-stone-900">New Requests</h2>
            </div>
            <p className="mt-0.5 text-xs text-stone-500">
              Review farmer, village, date, distance, and estimated earnings before accepting or rejecting.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRequestScope("matching")}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 transition ${
                requestScope === "matching"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Matching My Fleet Types
            </button>
            <button
              type="button"
              onClick={() => setRequestScope("all")}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 transition ${
                requestScope === "all"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              All Open Requests
            </button>
          </div>
        </div>

        {reqActionError && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
            <span>{reqActionError}</span>
            <button
              type="button"
              onClick={() => setReqActionError("")}
              className="rounded px-2 py-0.5 text-rose-700 hover:bg-rose-100"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-4 divide-y divide-stone-100">
          {incomingRequests.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-stone-600">
                No new farmer requests match the current filter.
              </p>
              {requestScope === "matching" && (
                <button
                  type="button"
                  onClick={() => setRequestScope("all")}
                  className="mt-3 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Show All Open Requests
                </button>
              )}
            </div>
          ) : (
            incomingRequests.map((reqItem) => {
              const farmerFarm = farms.find((f) => f.ownerId === reqItem.farmerId);
              const candidates = getCandidateMachines(reqItem.equipmentType);
              const selectedId = selectedMachineByReq[reqItem.id] || candidates[0]?.id || "";
              const selectedMachine = candidates.find((m) => m.id === selectedId) || candidates[0];
              const originLat = selectedMachine?.latitude ?? ownerHub?.latitude;
              const originLng = selectedMachine?.longitude ?? ownerHub?.longitude;
              const targetLat = farmerFarm?.latitude ?? reqItem.latitude;
              const targetLng = farmerFarm?.longitude ?? reqItem.longitude;
              const distanceKm = haversineKm(originLat, originLng, targetLat, targetLng);
              const estimatedEarnings = estimateRequestEarnings(reqItem, selectedMachine);
              const isOverlapping = selectedMachine
                ? hasOverlapForMachine(selectedMachine.id, reqItem)
                : false;
              const isBusy = busyReqId === reqItem.id;
              const isDeclining = decliningReqId === reqItem.id;

              return (
                <div
                  key={reqItem.id}
                  className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-stone-900">
                        {reqItem.farmer?.name || "Registered Farmer"}
                      </span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="text-xs font-medium text-stone-700">
                        {formatEquipmentType(reqItem.equipmentType)}
                      </span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                        Priority {reqItem.priorityScore}/100
                      </span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="text-xs font-medium text-amber-800">
                        {reqItem.urgency} urgency
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
                      <span>
                        <span className="font-medium text-stone-500">Village:</span>{" "}
                        {farmerFarm?.location ||
                          `GPS (${Number(reqItem.latitude).toFixed(2)}, ${Number(reqItem.longitude).toFixed(2)})`}
                      </span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        <span className="font-sans font-medium text-stone-500">Date:</span>{" "}
                        {formatWindow(reqItem.startTime, reqItem.endTime)}
                      </span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        <span className="font-sans font-medium text-stone-500">Distance:</span>{" "}
                        {distanceKm !== null ? `${distanceKm} km` : "—"}
                      </span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                        <span className="font-sans font-medium text-stone-500">Earnings:</span> ₹
                        {estimatedEarnings.toLocaleString("en-IN")}
                      </span>
                    </div>

                    {isOverlapping && selectedMachine && (
                      <div className="text-xs font-medium text-amber-800">
                        Note: {selectedMachine.name} already has a confirmed booking in this window.
                      </div>
                    )}

                    {reqItem.notes && (
                      <p className="text-xs text-stone-500">{reqItem.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isDeclining ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={declineReason}
                          onChange={(e) => setDeclineReason(e.target.value)}
                          placeholder="Optional reason..."
                          className="w-40 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs focus:border-rose-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleConfirmDecline(reqItem)}
                          className="whitespace-nowrap shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                        >
                          {isBusy ? "Rejecting..." : "Confirm Reject"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDecliningReqId(null);
                            setDeclineReason("");
                          }}
                          className="whitespace-nowrap shrink-0 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        {candidates.length > 0 ? (
                          <select
                            value={selectedId}
                            onChange={(e) =>
                              setSelectedMachineByReq({
                                ...selectedMachineByReq,
                                [reqItem.id]: e.target.value,
                              })
                            }
                            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 focus:border-emerald-500 focus:outline-none"
                          >
                            {candidates.map((m) => {
                              const conflictInSlot = hasOverlapForMachine(m.id, reqItem);
                              const rate = Number(m.hourlyRate) || DEFAULT_HOURLY_RATE[m.type] || 650;
                              return (
                                <option key={m.id} value={m.id}>
                                  {m.name} (₹{rate}/hr
                                  {m.type !== reqItem.equipmentType ? " · alt type" : ""}
                                  {conflictInSlot ? " · booked in slot" : ""})
                                </option>
                              );
                            })}
                          </select>
                        ) : (
                          <span className="text-xs font-medium text-amber-700">
                            No machine in fleet
                          </span>
                        )}

                        <button
                          type="button"
                          disabled={isBusy || candidates.length === 0}
                          onClick={() => handleAccept(reqItem)}
                          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isBusy ? "Accepting..." : "Accept"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleLocateOnMap(
                              "req-farm",
                              farmerFarm || {
                                id: reqItem.id,
                                latitude: reqItem.latitude,
                                longitude: reqItem.longitude,
                              }
                            )
                          }
                          title="Locate requesting farm on map"
                          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
                        >
                          <MapPin className="h-3.5 w-3.5 text-emerald-600" /> Map
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setDecliningReqId(reqItem.id);
                            setDeclineReason("");
                          }}
                          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Fleet Grid + Add Machine */}
      <section ref={vehiclesSectionRef} id="my-vehicles" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Tractor className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-stone-900">
              {fleetFilter === "mine" && activeUser?.role === "OWNER"
                ? "My Vehicles"
                : "All Network Vehicles"}
            </h2>
            <span className="rounded-md border border-stone-200 bg-white px-2 py-0.5 font-mono text-xs font-semibold text-stone-700 tabular-nums">
              {displayedEquipment.length}
            </span>
          </div>

          {activeUser?.role === "OWNER" && (
            <button
              type="button"
              onClick={handleShowMyVehiclesOnMap}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              Show My Vehicles on Map
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {displayedEquipment.length === 0 && (
          <div className="md:col-span-2 flex flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white p-8 text-center">
            <p className="text-sm text-stone-600">No fleet machines match your active filters.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
            </button>
          </div>
        )}

        {displayedEquipment.map((item) => (
          <div
            key={item.id}
            className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-100 text-stone-700">
                  <Tractor className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-stone-900">{item.name}</h3>
                  <p className="text-xs text-stone-500">{formatEquipmentType(item.type)}</p>
                </div>
              </div>
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                  STATUS_BADGE[item.status] || "border-stone-200 bg-stone-100 text-stone-700"
                }`}
              >
                {item.status}
              </span>
            </div>

            {item.address && (
              <div className="flex items-start gap-1.5 text-xs text-stone-600">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{item.address}</span>
              </div>
            )}

            <div className="text-xs text-stone-500">
              Owner: {item.owner?.name || "Registered Owner"}
              <span aria-hidden="true" className="mx-1.5 text-stone-300">
                ·
              </span>
              <span className="font-mono tabular-nums">
                GPS ({Number(item.latitude).toFixed(2)}, {Number(item.longitude).toFixed(2)})
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2">
              {item.ownerId === activeUser?.id || activeUser?.role === "COORDINATOR" ? (
                <div className="flex flex-wrap gap-1.5">
                  {["AVAILABLE", "MAINTENANCE", "BROKEN"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateEquipment(item.id, { status: st })}
                      className={`whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        item.status === st
                          ? "bg-stone-900 text-white"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-stone-400">Read-only network machine</span>
              )}
              <button
                type="button"
                onClick={() => handleLocateOnMap("eq", item)}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <MapPin className="h-3 w-3 text-emerald-600" /> Map
              </button>
            </div>
          </div>
        ))}

        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-2xl border border-dashed border-stone-300 bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-stone-800">
              <Plus className="h-4 w-4 text-emerald-600" />
              Add Fleet Machine
            </div>
            <span className="text-[11px] text-stone-500">One by one</span>
          </div>

          {addMachineError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700">
              {addMachineError}
            </div>
          )}

          <input
            type="text"
            value={newMachine.name}
            onChange={(e) => setNewMachine({ ...newMachine, name: e.target.value })}
            placeholder="Model name (e.g. Kubota MU4501)"
            className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <select
            value={newMachine.type}
            onChange={(e) => setNewMachine({ ...newMachine, type: e.target.value })}
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="TRACTOR">Tractor</option>
            <option value="COMBINE_HARVESTER">Combine Harvester</option>
            <option value="ROTAVATOR">Rotavator</option>
          </select>

          <AddressLocationInput
            compact
            required
            label="Machine Address"
            value={newMachine.address}
            latitude={newMachine.latitude}
            longitude={newMachine.longitude}
            onChange={({ address, latitude, longitude }) =>
              setNewMachine((prev) => ({
                ...prev,
                address,
                latitude,
                longitude,
              }))
            }
            placeholder="Where is this machine stationed?"
            quickAction={
              ownerHub
                ? {
                    label: "Use HQ Address",
                    addressValue: ownerHub.location,
                    onClick: () =>
                      setNewMachine((prev) => ({
                        ...prev,
                        address: ownerHub.location,
                        latitude: ownerHub.latitude,
                        longitude: ownerHub.longitude,
                      })),
                  }
                : null
            }
          />

          <button
            type="submit"
            disabled={addingMachine}
            className="w-full rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {addingMachine ? "Adding Machine..." : "Register Machine"}
          </button>
        </form>
        </div>
      </section>

      {/* Fleet, Company Base & Requesting Farms Map */}
      <div ref={mapRef}>
        <FarmEquipmentMap
          title={
            activeUser?.role === "OWNER"
              ? "My Fleet, Company Base & Requesting Farms Map"
              : "Fleet & Requesting Farms Map"
          }
          subtitle={
            <>
              {ownerHub?.location ? `${ownerHub.location} · ` : ""}
              <span className="font-mono font-medium text-emerald-700 tabular-nums">
                {mapEquipment.length}
              </span>{" "}
              {activeUser?.role === "OWNER" ? "of my vehicles" : "vehicles"}
              <span aria-hidden="true" className="mx-1.5 text-stone-300">
                ·
              </span>
              <span className="font-mono font-medium text-stone-800 tabular-nums">
                {requestingFarms.length}
              </span>{" "}
              requesting {requestingFarms.length === 1 ? "farm" : "farms"}
            </>
          }
          farms={requestingFarms}
          ownerHub={ownerHub}
          equipment={mapEquipment}
          focusedEntity={focusedMapEntity}
          farmLegendLabel="Requesting Farm (F)"
          farmsTabLabel="Requesting Farms"
          availableTabLabel="Available Vehicles"
          vehiclesTabLabel={activeUser?.role === "OWNER" ? "My Vehicles" : ""}
          pinFilterRequest={pinFilterRequest}
        />
      </div>

      {/* Visual Booking Timeline */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarRange className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-stone-900">Visual Booking Timeline</h2>
            </div>
            <p className="mt-0.5 font-mono text-xs text-stone-500 tabular-nums">
              {timelineStart.toISOString().slice(0, 10)} to{" "}
              {addDaysUtc(timelineEnd, -1).toISOString().slice(0, 10)} (7-day window · click any
              booking block for details)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1 text-xs font-medium">
              {[
                { key: "ALL", label: "All" },
                { key: "CONFIRMED", label: "Confirmed" },
                { key: "PENDING", label: "Pending" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTimelineStatusFilter(tab.key)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 transition ${
                    timelineStatusFilter === tab.key
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setWindowOffsetDays((d) => d - 7)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev 7d
              </button>
              <button
                type="button"
                onClick={() => setWindowOffsetDays(0)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setWindowOffsetDays((d) => d + 7)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Next 7d <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-12 border-b border-stone-200 pb-2 text-xs font-semibold text-stone-500">
              <div className="col-span-3 pr-3">Machine</div>
              <div className="col-span-9 grid grid-cols-7 text-center font-mono tabular-nums">
                {timelineDays.map((day) => (
                  <div key={day.toISOString()} className="border-l border-stone-100 px-1">
                    {day.toISOString().slice(5, 10)}
                  </div>
                ))}
              </div>
            </div>

            <div className="divide-y divide-stone-100">
              {timelineMachines.map((machine) => {
                const machineBookings = scopedBookings.filter(
                  (b) => b.equipmentId === machine.id || b.equipment?.id === machine.id
                );
                const windowMs = timelineEnd.getTime() - timelineStart.getTime();
                const visibleBars = machineBookings.filter((b) => {
                  const s = new Date(b.startTime).getTime();
                  const e = new Date(b.endTime).getTime();
                  return e > timelineStart.getTime() && s < timelineEnd.getTime();
                });

                return (
                  <div key={machine.id} className="grid grid-cols-12 items-center py-3">
                    <div className="col-span-3 pr-3">
                      <div className="truncate text-xs font-semibold text-stone-900">
                        {machine.name}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {formatEquipmentType(machine.type)} · {machine.status}
                      </div>
                    </div>

                    <div className="col-span-9 relative h-10 rounded-lg bg-stone-50 border border-stone-200">
                      <div className="absolute inset-0 grid grid-cols-7 pointer-events-none">
                        {timelineDays.map((day) => (
                          <div
                            key={day.toISOString()}
                            className="border-l border-stone-200/70 first:border-l-0"
                          />
                        ))}
                      </div>

                      {visibleBars.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-[11px] text-stone-400">
                          No bookings in this 7-day window
                        </div>
                      ) : (
                        visibleBars.map((b) => {
                          const s = Math.max(
                            timelineStart.getTime(),
                            new Date(b.startTime).getTime()
                          );
                          const e = Math.min(
                            timelineEnd.getTime(),
                            new Date(b.endTime).getTime()
                          );
                          const leftPct = ((s - timelineStart.getTime()) / windowMs) * 100;
                          const widthPct = Math.max(
                            8,
                            ((e - s) / windowMs) * 100
                          );
                          const isSelected = selectedBookingId === b.id;

                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() =>
                                setSelectedBookingId(isSelected ? null : b.id)
                              }
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                              title={`${b.request?.farmer?.name || "Farmer"} · ${formatWindow(
                                b.startTime,
                                b.endTime
                              )} (${b.status})`}
                              className={`absolute top-1.5 bottom-1.5 truncate rounded-md border px-2 text-left text-[11px] font-semibold transition ${
                                BOOKING_BAR_STYLE[b.status] || BOOKING_BAR_STYLE.PENDING
                              } ${isSelected ? "ring-2 ring-stone-900 ring-offset-1" : ""}`}
                            >
                              {b.request?.farmer?.name || "Booking"}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {selectedBooking && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-semibold text-stone-900">
                {selectedBooking.equipment?.name} —{" "}
                {selectedBooking.request?.farmer?.name || "Farmer"} ({selectedBooking.status})
              </div>
              <div className="font-mono text-stone-600 tabular-nums">
                {formatWindow(selectedBooking.startTime, selectedBooking.endTime)} · Travel{" "}
                {selectedBooking.travelTime}m · Buffer {selectedBooking.bufferTime}m
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedBooking.status === "CONFIRMED" && selectedBooking.request?.farmer?.phone && (
                <a
                  href={`tel:${selectedBooking.request.farmer.phone}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <Phone className="h-3.5 w-3.5" /> Call Farmer
                </a>
              )}
              {selectedBooking.status === "PENDING" && (
                <button
                  type="button"
                  onClick={() => onUpdateBooking(selectedBooking.id, { status: "CONFIRMED" })}
                  className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-700"
                >
                  Confirm Booking
                </button>
              )}
              {(selectedBooking.status === "CONFIRMED" ||
                selectedBooking.status === "ACTIVE") && (
                <button
                  type="button"
                  onClick={() => onUpdateBooking(selectedBooking.id, { status: "COMPLETED" })}
                  className="rounded-lg bg-stone-900 px-3 py-1 font-semibold text-white hover:bg-stone-800"
                >
                  Mark Completed
                </button>
              )}
              {selectedBooking.status !== "CANCELLED" &&
                selectedBooking.status !== "COMPLETED" && (
                  <button
                    type="button"
                    onClick={() => onUpdateBooking(selectedBooking.id, { status: "CANCELLED" })}
                    className="rounded-lg border border-rose-200 bg-white px-3 py-1 font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Cancel Booking
                  </button>
                )}
            </div>
          </div>
        )}
      </section>

      {/* Scheduled Bookings List */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Wrench className="h-5 w-5 text-amber-600" />
          <h2 className="text-lg font-semibold text-stone-900">Scheduled Bookings</h2>
        </div>
        <div className="space-y-3">
          {scopedBookings.length === 0 ? (
            <p className="text-sm text-stone-500">No bookings match your active filters.</p>
          ) : (
            scopedBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 p-4"
              >
                <div>
                  <div className="font-semibold text-stone-900">
                    {b.equipment?.name || "Machine"}
                  </div>
                  <div className="mt-0.5 text-xs text-stone-500">
                    Farmer: {b.request?.farmer?.name || "Farmer"}
                    <span aria-hidden="true" className="mx-1.5 text-stone-300">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatWindow(b.startTime, b.endTime)}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-stone-300">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      Travel {b.travelTime}m · Buffer {b.bufferTime}m
                    </span>
                    {Number(b.totalCost) > 0 && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 text-stone-300">
                          ·
                        </span>
                        <span className="font-mono font-semibold text-stone-700 tabular-nums">
                          ₹{Number(b.totalCost).toLocaleString("en-IN")}
                        </span>
                      </>
                    )}
                    {b.status === "CANCELLED" && b.equipment?.status === "BROKEN" && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 text-stone-300">
                          ·
                        </span>
                        <span className="font-medium text-rose-700">
                          Cancelled due to {b.equipment.name} breakdown
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700">
                    {b.status}
                  </span>
                  {b.isPaid && (
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      PAID
                    </span>
                  )}
                  {b.status === "CONFIRMED" && b.request?.farmer?.phone && (
                    <a
                      href={`tel:${b.request.farmer.phone}`}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <Phone className="h-3.5 w-3.5" /> Call
                    </a>
                  )}
                  {b.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => onUpdateBooking(b.id, { status: "CONFIRMED" })}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                    </button>
                  )}
                  {!b.isPaid && b.status !== "CANCELLED" && (
                    <button
                      type="button"
                      onClick={() => onUpdateBooking(b.id, { isPaid: true })}
                      className="whitespace-nowrap shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      Mark Paid
                    </button>
                  )}
                  {(b.status === "CONFIRMED" || b.status === "ACTIVE") && (
                    <button
                      type="button"
                      onClick={() => onUpdateBooking(b.id, { status: "COMPLETED" })}
                      className="whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                    >
                      Complete
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
