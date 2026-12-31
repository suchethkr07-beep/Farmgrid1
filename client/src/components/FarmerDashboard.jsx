import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import {
  Grid3X3,
  Plus,
  Send,
  Clock,
  Search,
  CloudRain,
  Tractor,
  Pencil,
  X,
  RotateCcw,
  MapPin,
  Phone,
  Receipt,
  CalendarCheck,
  Printer,
} from "lucide-react";
import { FarmEquipmentMap } from "./FarmEquipmentMap";
import { AddressLocationInput, lookupAddressCoordinates } from "./AddressLocationInput";
import { VoiceInputButton } from "./VoiceInputButton";

const STATUS_COLORS = {
  idle: "bg-stone-100 border-stone-300 text-stone-700",
  land_preparation: "bg-amber-50 border-amber-300 text-amber-800",
  sowing: "bg-sky-50 border-sky-300 text-sky-800",
  growing: "bg-emerald-50 border-emerald-300 text-emerald-800",
  harvesting: "bg-orange-50 border-orange-300 text-orange-800",
};

const EQUIPMENT_STATUS_STYLE = {
  AVAILABLE: "text-emerald-700 bg-emerald-50 border-emerald-200",
  BOOKED: "text-sky-700 bg-sky-50 border-sky-200",
  MAINTENANCE: "text-amber-700 bg-amber-50 border-amber-200",
  BROKEN: "text-rose-700 bg-rose-50 border-rose-200",
};

const REQUEST_STATUS_STYLE = {
  PENDING: "text-amber-800 bg-amber-50 border-amber-200",
  SCHEDULED: "text-emerald-800 bg-emerald-50 border-emerald-200",
  FULFILLED: "text-stone-700 bg-stone-100 border-stone-200",
  REALLOCATION_NEEDED: "text-rose-800 bg-rose-50 border-rose-200",
  CANCELLED: "text-stone-500 bg-stone-100 border-stone-200",
};

const WEATHER_BANNER_STYLE = {
  SEVERE: "border-rose-200 bg-rose-50 text-rose-900",
  HIGH: "border-orange-200 bg-orange-50 text-orange-900",
  MEDIUM: "border-amber-200 bg-amber-50 text-amber-900",
  LOW: "border-emerald-200 bg-emerald-50 text-emerald-900",
};

function formatEquipmentType(type) {
  if (type === "COMBINE_HARVESTER") return "Combine Harvester";
  if (type === "ROTAVATOR") return "Rotavator";
  if (type === "TRACTOR") return "Tractor";
  return String(type || "").replace(/_/g, " ");
}

function haversineKm(lat1, lon1, lat2, lon2) {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function toDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getDefaultWindowValues() {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(8, 0, 0, 0);
  const end = new Date(start.getTime() + 6 * 60 * 60 * 1000);
  return {
    startTime: toDatetimeLocalValue(start.toISOString()),
    endTime: toDatetimeLocalValue(end.toISOString()),
  };
}

function formatShortWindow(startIso, endIso) {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (Number.isNaN(s.getTime())) return "—";
  const datePart = s.toISOString().slice(0, 10);
  const startHm = s.toISOString().slice(11, 16);
  const endHm = Number.isNaN(e.getTime()) ? "" : e.toISOString().slice(11, 16);
  return endHm ? `${datePart} ${startHm}–${endHm}` : `${datePart} ${startHm}`;
}

const BOOKING_STATUS_STYLE = {
  CONFIRMED: "text-emerald-800 bg-emerald-50 border-emerald-200",
  ACTIVE: "text-emerald-800 bg-emerald-50 border-emerald-200",
  PENDING: "text-amber-800 bg-amber-50 border-amber-200",
  COMPLETED: "text-stone-700 bg-stone-100 border-stone-200",
  CANCELLED: "text-rose-700 bg-rose-50 border-rose-200",
};

export function FarmerDashboard({
  activeUser,
  farms,
  equipment = [],
  requests = [],
  bookings = [],
  weatherRisks = { available: false, message: "Forecast unavailable", forecasts: [] },
  isLive = false,
  onNotify,
  onUpdatePlot,
  onAddPlot,
  onCreateFarm,
  onUpdateFarm,
  onCreateRequest,
  onUpdateRequest,
  onUpdateBooking,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const placesLib = useMapsLibrary("places");
  const requestFormRef = useRef(null);
  const mapRef = useRef(null);

  const myFarms = farms.filter((f) => f.ownerId === activeUser?.id);
  const displayFarms = activeUser?.role === "FARMER" ? myFarms : farms;
  const farmFromUrl = searchParams.get("farm");
  const selectedFarm = displayFarms.find((f) => f.id === farmFromUrl) || displayFarms[0];
  const activeFarmerFarms = useMemo(() => {
    if (activeUser?.role === "FARMER") {
      return myFarms;
    }
    return selectedFarm ? [selectedFarm] : [];
  }, [activeUser, myFarms, selectedFarm]);

  const handleFarmChange = (farmId) => {
    const next = new URLSearchParams(searchParams);
    next.set("farm", farmId);
    setSearchParams(next, { replace: true });
  };

  // Farm add & address edit state
  const [showAddFarm, setShowAddFarm] = useState(false);
  const [newFarm, setNewFarm] = useState({
    name: "",
    location: "",
    latitude: Number(selectedFarm?.latitude ?? activeUser?.farmerProfile?.latitude ?? 20.011),
    longitude: Number(selectedFarm?.longitude ?? activeUser?.farmerProfile?.longitude ?? 73.79),
    areaHectares: "3.5",
    gridSize: "2x2",
    primaryCrop: activeUser?.farmerProfile?.crop || "Paddy",
    verified: false,
  });
  const [showEditFarmAddress, setShowEditFarmAddress] = useState(false);
  const [editFarmDraft, setEditFarmDraft] = useState({
    location: "",
    latitude: 20.011,
    longitude: 73.79,
    verified: false,
  });
  const [farmFormError, setFarmFormError] = useState("");
  const [savingFarm, setSavingFarm] = useState(false);

  // Plot editor state
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [plotCrop, setPlotCrop] = useState("");
  const [plotStatus, setPlotStatus] = useState("growing");

  // Request creation form state
  const [reqForm, setReqForm] = useState(() => {
    const defaults = getDefaultWindowValues();
    return {
      equipmentType: "TRACTOR",
      urgency: "HIGH",
      cropStage: activeUser?.farmerProfile?.cropStage || "GROWING",
      startTime: defaults.startTime,
      endTime: defaults.endTime,
      notes: "",
    };
  });
  const [reqError, setReqError] = useState("");
  const [submittingReq, setSubmittingReq] = useState(false);

  // Machinery table filters
  const [eqSearch, setEqSearch] = useState("");
  const [eqStatusFilter, setEqStatusFilter] = useState("ALL");
  const [eqTypeFilter, setEqTypeFilter] = useState("ALL");

  // Requests table filters & inline editing/cancelling
  const [reqSearch, setReqSearch] = useState("");
  const [reqStatusFilter, setReqStatusFilter] = useState("ALL");
  const [editingReqId, setEditingReqId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [busyReqId, setBusyReqId] = useState(null);
  const [focusedMapEntity, setFocusedMapEntity] = useState(null);
  const [farmForecastState, setFarmForecastState] = useState(null);
  const [receiptBookingId, setReceiptBookingId] = useState(null);
  const [confirmCancelBookingId, setConfirmCancelBookingId] = useState(null);
  const [busyBookingId, setBusyBookingId] = useState(null);
  const [bookingActionError, setBookingActionError] = useState("");

  useEffect(() => {
    let active = true;
    if (!isLive || !selectedFarm) {
      setFarmForecastState(null);
      return () => {
        active = false;
      };
    }
    const lat = Number(selectedFarm.latitude);
    const lng = Number(selectedFarm.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setFarmForecastState({ available: false, message: "Forecast unavailable", forecasts: [] });
      return () => {
        active = false;
      };
    }
    api
      .getWeatherRisks({ lat, lng, location: selectedFarm.location || selectedFarm.name })
      .then((res) => {
        if (!active) return;
        if (res && typeof res === "object" && !Array.isArray(res)) {
          setFarmForecastState(res);
        } else {
          setFarmForecastState({ available: false, message: "Forecast unavailable", forecasts: [] });
        }
      })
      .catch(() => {
        if (!active) return;
        setFarmForecastState({ available: false, message: "Forecast unavailable", forecasts: [] });
      });
    return () => {
      active = false;
    };
  }, [isLive, selectedFarm?.id, selectedFarm?.latitude, selectedFarm?.longitude, selectedFarm?.location, selectedFarm?.name]);

  // Match local weather risk to selected farm without ever generating fake weather
  const localWeatherState = useMemo(() => {
    if (farmForecastState) {
      const f = farmForecastState.forecasts?.[0] || null;
      return {
        available: Boolean(farmForecastState.available && f),
        message: farmForecastState.message || "Forecast unavailable",
        forecast: f ? { ...f, matchedToFarm: true } : null,
      };
    }

    const list = Array.isArray(weatherRisks)
      ? weatherRisks
      : weatherRisks?.forecasts || [];
    const available = Array.isArray(weatherRisks)
      ? list.length > 0
      : Boolean(weatherRisks?.available && list.length > 0);
    if (!available || list.length === 0) {
      return {
        available: false,
        message: (!Array.isArray(weatherRisks) && weatherRisks?.message) || "Forecast unavailable",
        forecast: null,
      };
    }

    const farmLoc = (selectedFarm?.location || "").toLowerCase();
    const cityToken = farmLoc.split(",")[0]?.trim();
    const exact = list.find(
      (w) =>
        w.location.toLowerCase() === farmLoc ||
        (cityToken && w.location.toLowerCase().includes(cityToken))
    );
    if (exact) {
      return { available: true, message: null, forecast: { ...exact, matchedToFarm: true } };
    }
    return { available: true, message: null, forecast: { ...list[0], matchedToFarm: false } };
  }, [farmForecastState, weatherRisks, selectedFarm]);

  // Compute machinery rows with distance from selected farm
  const enrichedEquipment = useMemo(() => {
    const farmLat = selectedFarm?.latitude ?? activeUser?.farmerProfile?.latitude;
    const farmLng = selectedFarm?.longitude ?? activeUser?.farmerProfile?.longitude;
    return equipment
      .map((item) => ({
        ...item,
        distanceKm: haversineKm(farmLat, farmLng, item.latitude, item.longitude),
      }))
      .sort((a, b) => {
        if (a.status === "AVAILABLE" && b.status !== "AVAILABLE") return -1;
        if (a.status !== "AVAILABLE" && b.status === "AVAILABLE") return 1;
        if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
        return a.name.localeCompare(b.name);
      });
  }, [equipment, selectedFarm, activeUser]);

  const availableCount = useMemo(
    () => equipment.filter((e) => e.status === "AVAILABLE").length,
    [equipment]
  );

  const filteredEquipment = useMemo(() => {
    const q = eqSearch.trim().toLowerCase();
    return enrichedEquipment.filter((item) => {
      if (eqStatusFilter !== "ALL" && item.status !== eqStatusFilter) return false;
      if (eqTypeFilter !== "ALL" && item.type !== eqTypeFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        formatEquipmentType(item.type).toLowerCase().includes(q) ||
        (item.address || "").toLowerCase().includes(q) ||
        (item.owner?.name || "").toLowerCase().includes(q)
      );
    });
  }, [enrichedEquipment, eqSearch, eqStatusFilter, eqTypeFilter]);

  const myRequests = useMemo(() => {
    return requests.filter((r) =>
      activeUser?.role === "FARMER" ? r.farmerId === activeUser.id : true
    );
  }, [requests, activeUser]);

  const myBookings = useMemo(() => {
    const order = { CONFIRMED: 0, ACTIVE: 1, PENDING: 2, COMPLETED: 3, CANCELLED: 4 };
    return bookings
      .filter((b) => (activeUser?.role === "FARMER" ? b.request?.farmerId === activeUser.id : true))
      .slice()
      .sort((a, b) => (order[a.status] ?? 5) - (order[b.status] ?? 5));
  }, [bookings, activeUser]);

  const receiptBooking = useMemo(
    () => myBookings.find((b) => b.id === receiptBookingId) || null,
    [myBookings, receiptBookingId]
  );

  const filteredRequests = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    return myRequests.filter((req) => {
      if (reqStatusFilter !== "ALL" && req.status !== reqStatusFilter) return false;
      if (!q) return true;
      return (
        formatEquipmentType(req.equipmentType).toLowerCase().includes(q) ||
        (req.notes || "").toLowerCase().includes(q) ||
        req.status.toLowerCase().includes(q) ||
        req.urgency.toLowerCase().includes(q)
      );
    });
  }, [myRequests, reqSearch, reqStatusFilter]);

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

  const handleOpenEditFarmAddress = () => {
    if (!selectedFarm) return;
    setEditFarmDraft({
      location: selectedFarm.location || "",
      latitude: Number(selectedFarm.latitude) || 20.011,
      longitude: Number(selectedFarm.longitude) || 73.79,
      verified: false,
    });
    setFarmFormError("");
    setShowAddFarm(false);
    setShowEditFarmAddress((prev) => !prev);
  };

  const handleSaveFarmAddress = async (e) => {
    e.preventDefault();
    if (!selectedFarm || !onUpdateFarm) return;
    setFarmFormError("");
    const addr = editFarmDraft.location.trim();
    if (!addr) {
      setFarmFormError("Please enter the farm address.");
      return;
    }

    setSavingFarm(true);
    try {
      let lat = Number(editFarmDraft.latitude);
      let lng = Number(editFarmDraft.longitude);
      if (placesLib && !editFarmDraft.verified) {
        const resolved = await lookupAddressCoordinates(placesLib, addr);
        if (resolved) {
          lat = resolved.latitude;
          lng = resolved.longitude;
        }
      }
      await onUpdateFarm(selectedFarm.id, {
        location: addr,
        latitude: lat,
        longitude: lng,
      });
      setShowEditFarmAddress(false);
    } catch (err) {
      setFarmFormError(err.message || "Could not update farm address.");
    } finally {
      setSavingFarm(false);
    }
  };

  const handleAddFarmSubmit = async (e) => {
    e.preventDefault();
    if (!onCreateFarm) return;
    setFarmFormError("");
    const farmName = newFarm.name.trim();
    const farmAddr = newFarm.location.trim();
    const areaVal = Number(newFarm.areaHectares);

    if (!farmName) {
      setFarmFormError("Please enter a name for this farm.");
      return;
    }
    if (!farmAddr) {
      setFarmFormError("Please enter the farm address.");
      return;
    }
    if (!Number.isFinite(areaVal) || areaVal <= 0) {
      setFarmFormError("Please enter a valid farm size in hectares.");
      return;
    }

    setSavingFarm(true);
    try {
      let lat = Number(newFarm.latitude);
      let lng = Number(newFarm.longitude);
      if (placesLib && !newFarm.verified) {
        const resolved = await lookupAddressCoordinates(placesLib, farmAddr);
        if (resolved) {
          lat = resolved.latitude;
          lng = resolved.longitude;
        }
      }

      const [gridRows, gridCols] = newFarm.gridSize.split("x").map(Number);
      const created = await onCreateFarm({
        name: farmName,
        location: farmAddr,
        areaHectares: areaVal,
        latitude: lat,
        longitude: lng,
        ownerId: activeUser?.id,
        gridRows: gridRows || 2,
        gridCols: gridCols || 2,
        primaryCrop: newFarm.primaryCrop.trim() || null,
      });

      if (created?.id) {
        handleFarmChange(created.id);
      }
      setNewFarm({
        name: "",
        location: "",
        latitude: lat,
        longitude: lng,
        areaHectares: "3.5",
        gridSize: "2x2",
        primaryCrop: activeUser?.farmerProfile?.crop || "Paddy",
        verified: false,
      });
      setShowAddFarm(false);
    } catch (err) {
      setFarmFormError(err.message || "Could not create farm.");
    } finally {
      setSavingFarm(false);
    }
  };

  const handlePrefillFromMachine = (machine) => {
    setReqForm((prev) => ({
      ...prev,
      equipmentType: machine.type,
      notes: prev.notes.trim()
        ? prev.notes
        : `Preferred unit: ${machine.name} (${machine.owner?.name || "Network owner"})`,
    }));
    setReqError("");
    requestFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleLocateMachine = (machine) => {
    const lat = Number(machine.latitude);
    const lng = Number(machine.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    setFocusedMapEntity({
      key: `eq-${machine.id}-${Date.now()}`,
      lat,
      lng,
      zoom: 12,
    });
    mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setReqError("");
    const start = new Date(reqForm.startTime);
    const end = new Date(reqForm.endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setReqError("Please select valid start and end times.");
      return;
    }
    if (start.getTime() < Date.now()) {
      setReqError("Start time cannot be in the past.");
      return;
    }
    if (end <= start) {
      setReqError("End time must be after start time.");
      return;
    }
    setSubmittingReq(true);
    try {
      await onCreateRequest({
        ...reqForm,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });
      setReqForm((prev) => ({ ...prev, notes: "" }));
    } catch (err) {
      setReqError(err.message || "Could not submit request.");
    } finally {
      setSubmittingReq(false);
    }
  };

  const startEditingRequest = (req) => {
    setEditingReqId(req.id);
    setConfirmCancelId(null);
    setEditDraft({
      equipmentType: req.equipmentType,
      urgency: req.urgency,
      startTime: toDatetimeLocalValue(req.startTime),
      endTime: toDatetimeLocalValue(req.endTime),
      notes: req.notes || "",
    });
  };

  const handleSaveEditRequest = async (e) => {
    e.preventDefault();
    if (!editingReqId || !editDraft) return;
    setReqError("");
    const start = new Date(editDraft.startTime);
    const end = new Date(editDraft.endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setReqError("Please enter valid start and end times.");
      return;
    }
    if (start.getTime() < Date.now()) {
      setReqError("Updated start time cannot be in the past.");
      return;
    }
    if (end <= start) {
      setReqError("Updated end time must be after start time.");
      return;
    }
    setBusyReqId(editingReqId);
    try {
      await onUpdateRequest(editingReqId, {
        equipmentType: editDraft.equipmentType,
        urgency: editDraft.urgency,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        notes: editDraft.notes,
      });
      setEditingReqId(null);
      setEditDraft(null);
    } catch (err) {
      setReqError(err.message || "Could not update request.");
    } finally {
      setBusyReqId(null);
    }
  };

  const handleCancelRequest = async (reqId) => {
    setBusyReqId(reqId);
    try {
      await onUpdateRequest(reqId, { status: "CANCELLED" });
      setConfirmCancelId(null);
      if (editingReqId === reqId) {
        setEditingReqId(null);
        setEditDraft(null);
      }
    } catch (err) {
      setReqError(err.message || "Could not cancel request.");
    } finally {
      setBusyReqId(null);
    }
  };

  return (
    <div className="space-y-6">
      {localWeatherState.available && localWeatherState.forecast ? (
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border px-5 py-3.5 ${
            WEATHER_BANNER_STYLE[localWeatherState.forecast.riskLevel] ||
            WEATHER_BANNER_STYLE.MEDIUM
          }`}
        >
          <div className="flex items-start gap-3">
            <CloudRain className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <div className="text-sm font-semibold">
                {localWeatherState.forecast.matchedToFarm
                  ? `Local Weather Forecast — ${localWeatherState.forecast.location}`
                  : `Regional Weather Forecast — ${localWeatherState.forecast.location}`}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs opacity-90">
                <span className="font-mono tabular-nums">
                  {String(localWeatherState.forecast.date).slice(0, 10)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-medium">
                  {Math.round(localWeatherState.forecast.rainProbability * 100)}% rain chance
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold">
                  Risk: {localWeatherState.forecast.riskLevel}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-5 py-3.5 text-stone-700">
          <CloudRain className="h-5 w-5 shrink-0 text-stone-400" />
          <div className="text-sm font-medium">
            {localWeatherState.message || "Forecast unavailable"}
            {selectedFarm?.location ? (
              <span className="ml-2 text-xs font-normal text-stone-500">
                ({selectedFarm.location})
              </span>
            ) : null}
          </div>
        </div>
      )}

      {/* My Booking Section (at top of Farmer Hub) */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-stone-900">My Booking</h2>
              <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 font-mono text-xs font-semibold text-stone-700 tabular-nums">
                {myBookings.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-stone-500">
              Track confirmed machines, call the owner when confirmed, view receipts, or cancel.
            </p>
          </div>
        </div>

        {bookingActionError && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
            <span>{bookingActionError}</span>
            <button
              type="button"
              onClick={() => setBookingActionError("")}
              className="rounded px-2 py-0.5 text-rose-700 hover:bg-rose-100"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-4 space-y-3">
          {myBookings.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-stone-200 bg-stone-50/70 px-4 py-5">
              <p className="text-sm text-stone-600">
                No confirmed or scheduled bookings yet. Request a machine below to get started.
              </p>
              <button
                type="button"
                onClick={() =>
                  requestFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Request Machinery
              </button>
            </div>
          ) : (
            myBookings.map((b) => {
              const canCancel =
                Boolean(onUpdateBooking) &&
                b.status !== "CANCELLED" &&
                b.status !== "COMPLETED";
              const isBusy = busyBookingId === b.id;

              return (
                <div
                  key={b.id}
                  className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                          BOOKING_STATUS_STYLE[b.status] ||
                          "border-stone-200 bg-stone-100 text-stone-700"
                        }`}
                      >
                        {b.status}
                      </span>
                      {b.isPaid && (
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          PAID
                        </span>
                      )}
                      <span className="text-sm font-semibold text-stone-900">
                        {b.equipment?.name || "Assigned Machine"}
                      </span>
                      {b.equipment?.type && (
                        <span className="text-xs text-stone-500">
                          ({formatEquipmentType(b.equipment.type)})
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
                      <span>
                        <span className="font-medium text-stone-500">Owner:</span>{" "}
                        {b.equipment?.owner?.name || "Equipment Owner"}
                      </span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        <span className="font-sans font-medium text-stone-500">Date:</span>{" "}
                        {formatShortWindow(b.startTime, b.endTime)}
                      </span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="font-mono font-semibold text-stone-900 tabular-nums">
                        <span className="font-sans font-medium text-stone-500">Cost:</span> ₹
                        {Number(b.totalCost || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {b.status === "CONFIRMED" && b.equipment?.owner?.phone && (
                      <a
                        href={`tel:${b.equipment.owner.phone}`}
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        <Phone className="h-3.5 w-3.5" /> Call
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setReceiptBookingId(b.id)}
                      className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                    >
                      <Receipt className="h-3.5 w-3.5 text-stone-600" /> Receipt
                    </button>

                    {canCancel &&
                      (confirmCancelBookingId === b.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBookingActionError("");
                              setBusyBookingId(b.id);
                              try {
                                await onUpdateBooking(b.id, { status: "CANCELLED" });
                                setConfirmCancelBookingId(null);
                              } catch (err) {
                                setBookingActionError(err.message || "Could not cancel booking.");
                              } finally {
                                setBusyBookingId(null);
                              }
                            }}
                            className="whitespace-nowrap shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                          >
                            {isBusy ? "Cancelling..." : "Confirm Cancel"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelBookingId(null)}
                            className="whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelBookingId(b.id)}
                          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <X className="h-3.5 w-3.5" /> Cancel
                        </button>
                      ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {receiptBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  FarmGrid Rental Receipt
                </div>
                <h3 className="mt-1 text-lg font-bold text-stone-900">
                  {receiptBooking.equipment?.name || "Equipment Booking"}
                </h3>
                <div className="mt-0.5 font-mono text-xs text-stone-500">
                  ID: {receiptBooking.id}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReceiptBookingId(null)}
                className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Booking Status</dt>
                <dd className="font-semibold text-stone-900">{receiptBooking.status}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Payment</dt>
                <dd className="font-semibold text-stone-900">
                  {receiptBooking.isPaid ? "Paid" : "Payment Pending"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Farmer</dt>
                <dd className="font-medium text-stone-900">
                  {receiptBooking.request?.farmer?.name || activeUser?.name}
                </dd>
              </div>
              {selectedFarm && (
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Farm</dt>
                  <dd className="text-right font-medium text-stone-900">
                    {selectedFarm.name} ({selectedFarm.location})
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Equipment Owner</dt>
                <dd className="font-medium text-stone-900">
                  {receiptBooking.equipment?.owner?.name || "Equipment Owner"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Machine Type</dt>
                <dd className="font-medium text-stone-900">
                  {formatEquipmentType(receiptBooking.equipment?.type)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Scheduled Window</dt>
                <dd className="font-mono text-xs font-medium text-stone-900 tabular-nums">
                  {formatShortWindow(receiptBooking.startTime, receiptBooking.endTime)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-stone-200 pt-3 text-base">
                <dt className="font-semibold text-stone-900">Total Cost</dt>
                <dd className="font-mono font-bold text-emerald-700 tabular-nums">
                  ₹{Number(receiptBooking.totalCost || 0).toLocaleString("en-IN")}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                <Printer className="h-3.5 w-3.5" /> Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setReceiptBookingId(null)}
                className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Grid3X3 className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-stone-900">Interactive Farm Plot Grid</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {displayFarms.length > 0 && (
                <select
                  value={selectedFarm?.id || ""}
                  onChange={(e) => {
                    handleFarmChange(e.target.value);
                    setShowEditFarmAddress(false);
                  }}
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-800 focus:border-emerald-500 focus:outline-none"
                >
                  {displayFarms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.location})
                    </option>
                  ))}
                </select>
              )}
              {onCreateFarm && (
                <button
                  type="button"
                  onClick={() => {
                    setFarmFormError("");
                    setShowEditFarmAddress(false);
                    setShowAddFarm((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {showAddFarm ? "Close" : "Add Farm"}
                </button>
              )}
            </div>
          </div>

          {selectedFarm && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-stone-50 px-3.5 py-2 text-xs text-stone-600">
              <div className="flex flex-wrap items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="font-medium text-stone-800">{selectedFarm.location}</span>
                {selectedFarm.areaHectares && (
                  <>
                    <span aria-hidden="true" className="text-stone-300">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">{selectedFarm.areaHectares} ha</span>
                  </>
                )}
              </div>
              {onUpdateFarm && (
                <button
                  type="button"
                  onClick={handleOpenEditFarmAddress}
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  <Pencil className="h-3 w-3" />
                  {showEditFarmAddress ? "Cancel Edit" : "Edit Farm Address"}
                </button>
              )}
            </div>
          )}

          {showEditFarmAddress && selectedFarm && (
            <form
              onSubmit={handleSaveFarmAddress}
              className="mt-3 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4"
            >
              <div className="text-xs font-semibold text-stone-900">
                Update Farm Address — {selectedFarm.name}
              </div>
              {farmFormError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700">
                  {farmFormError}
                </div>
              )}
              <AddressLocationInput
                compact
                required
                label="Farm Address"
                value={editFarmDraft.location}
                latitude={editFarmDraft.latitude}
                longitude={editFarmDraft.longitude}
                onChange={({ address, latitude, longitude, verified }) =>
                  setEditFarmDraft({
                    location: address,
                    latitude,
                    longitude,
                    verified: Boolean(verified),
                  })
                }
                placeholder="Enter farm village, road, or district..."
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingFarm}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {savingFarm ? "Saving..." : "Save Farm Address"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditFarmAddress(false)}
                  className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {(showAddFarm || displayFarms.length === 0) && onCreateFarm && (
            <form
              onSubmit={handleAddFarmSubmit}
              className="mt-3 space-y-3 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/30 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-900">
                  <Plus className="h-3.5 w-3.5 text-emerald-600" />
                  Add New Farm &amp; Address
                </div>
                <span className="text-[11px] text-stone-500">One by one</span>
              </div>

              {farmFormError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700">
                  {farmFormError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-stone-700">
                    Farm Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={newFarm.name}
                    onChange={(e) => setNewFarm({ ...newFarm, name: e.target.value })}
                    placeholder="e.g. Riverbend East Farm"
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-stone-700">Area (Hectares)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.2"
                    value={newFarm.areaHectares}
                    onChange={(e) => setNewFarm({ ...newFarm, areaHectares: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-mono text-xs tabular-nums focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <AddressLocationInput
                compact
                required
                label="Farm Address"
                value={newFarm.location}
                latitude={newFarm.latitude}
                longitude={newFarm.longitude}
                onChange={({ address, latitude, longitude, verified }) =>
                  setNewFarm((prev) => ({
                    ...prev,
                    location: address,
                    latitude,
                    longitude,
                    verified: Boolean(verified),
                  }))
                }
                placeholder="Enter village, road, or district for this farm..."
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-stone-700">Primary Crop</label>
                  <input
                    type="text"
                    value={newFarm.primaryCrop}
                    onChange={(e) => setNewFarm({ ...newFarm, primaryCrop: e.target.value })}
                    placeholder="e.g. Paddy"
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-stone-700">Plot Grid</label>
                  <select
                    value={newFarm.gridSize}
                    onChange={(e) => setNewFarm({ ...newFarm, gridSize: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="1x1">1×1 (1 Plot)</option>
                    <option value="2x2">2×2 (4 Plots)</option>
                    <option value="2x3">2×3 (6 Plots)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={savingFarm}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {savingFarm ? "Adding Farm..." : "Add Farm"}
                </button>
                {displayFarms.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAddFarm(false)}
                    className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(selectedFarm?.plots || []).map((plot) => (
              <button
                key={plot.id}
                type="button"
                onClick={() => handlePlotClick(plot)}
                className={`rounded-xl border p-4 text-left transition hover:shadow-xs ${
                  STATUS_COLORS[plot.status] || STATUS_COLORS.idle
                }`}
              >
                <div className="font-mono text-xs font-medium opacity-75 tabular-nums">
                  Plot ({plot.rowIndex}, {plot.colIndex})
                </div>
                <div className="mt-1 font-semibold">{plot.cropName || "Unplanted"}</div>
                <div className="mt-1 text-xs capitalize">{plot.status.replace("_", " ")}</div>
              </button>
            ))}

            {selectedFarm && (
              <button
                type="button"
                onClick={() => {
                  const count = selectedFarm.plots?.length || 0;
                  onAddPlot(selectedFarm.id, {
                    rowIndex: Math.floor(count / 3),
                    colIndex: count % 3,
                    cropName: "New Crop",
                    status: "land_preparation",
                  });
                }}
                className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 p-4 text-sm font-medium text-stone-500 transition hover:border-emerald-500 hover:text-emerald-700"
              >
                <Plus className="mb-1 h-5 w-5" />
                Add Plot Cell
              </button>
            )}
          </div>

          {selectedPlot && (
            <form
              onSubmit={handlePlotSave}
              className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4"
            >
              <div className="text-sm font-semibold text-stone-900">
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
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <form
          ref={requestFormRef}
          onSubmit={handleCreateRequest}
          className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Send className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-stone-900">Request Machinery</h2>
            </div>
            <span className="text-xs text-stone-500">
              {selectedFarm?.name || "Active Farm"}
            </span>
          </div>

          {reqError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {reqError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-stone-600">Equipment Type</label>
              <select
                value={reqForm.equipmentType}
                onChange={(e) => setReqForm({ ...reqForm, equipmentType: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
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
                className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-stone-600">Start Time</label>
              <input
                type="datetime-local"
                value={reqForm.startTime}
                onChange={(e) => setReqForm({ ...reqForm, startTime: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 font-mono text-sm tabular-nums focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-stone-600">End Time</label>
              <input
                type="datetime-local"
                value={reqForm.endTime}
                onChange={(e) => setReqForm({ ...reqForm, endTime: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 font-mono text-sm tabular-nums focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-stone-600">Field Notes</label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="text"
                value={reqForm.notes}
                onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })}
                placeholder="e.g., Paddy harvest before forecast rain"
                className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <VoiceInputButton
                onTranscript={(text) =>
                  setReqForm((prev) => ({
                    ...prev,
                    notes: prev.notes.trim() ? `${prev.notes.trim()} ${text}` : text,
                  }))
                }
                onError={(msg) => onNotify?.(msg)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingReq}
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submittingReq ? "Submitting..." : "Submit Priority Request"}
          </button>
        </form>
      </div>

      {/* Interactive Active Farm & Machinery Map */}
      <div ref={mapRef}>
        <FarmEquipmentMap
          title="My Farm & Available Machinery Map"
          farms={activeFarmerFarms}
          selectedFarm={selectedFarm}
          equipment={filteredEquipment}
          focusedEntity={focusedMapEntity}
          farmLegendLabel="My Farm (F)"
          farmsTabLabel="My Farm"
          onSelectFarm={handleFarmChange}
          onRequestEquipment={handlePrefillFromMachine}
        />
      </div>

      {/* Compact Available Machinery Table */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Tractor className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-stone-900">Available Machinery Network</h2>
            </div>
            <p className="mt-0.5 text-xs text-stone-500">
              <span className="font-mono font-medium text-emerald-700 tabular-nums">
                {availableCount}
              </span>{" "}
              available now out of{" "}
              <span className="font-mono tabular-nums">{equipment.length}</span> tracked machines
              {selectedFarm?.location ? ` · distances from ${selectedFarm.location}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={eqSearch}
                onChange={(e) => setEqSearch(e.target.value)}
                placeholder="Search machine or owner..."
                className="w-48 rounded-lg border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <select
              value={eqTypeFilter}
              onChange={(e) => setEqTypeFilter(e.target.value)}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">All Types</option>
              <option value="TRACTOR">Tractor</option>
              <option value="COMBINE_HARVESTER">Combine Harvester</option>
              <option value="ROTAVATOR">Rotavator</option>
            </select>

            <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1">
              {[
                { key: "ALL", label: "All" },
                { key: "AVAILABLE", label: "Available" },
                { key: "BOOKED", label: "Booked" },
                { key: "MAINTENANCE", label: "Maintenance" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setEqStatusFilter(tab.key)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    eqStatusFilter === tab.key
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
          {filteredEquipment.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-sm text-stone-600">No machinery matches your current filters.</p>
              <button
                type="button"
                onClick={() => {
                  setEqSearch("");
                  setEqStatusFilter("ALL");
                  setEqTypeFilter("ALL");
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
                  <th className="py-2.5 pr-4">Machine</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Owner</th>
                  <th className="py-2.5 pr-4 text-right">Distance</th>
                  <th className="py-2.5 pr-4">Availability</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredEquipment.map((item) => (
                  <tr key={item.id} className="h-11 transition hover:bg-stone-50/70">
                    <td className="py-2 pr-4">
                      <div className="font-semibold text-stone-900">{item.name}</div>
                      {item.address && (
                        <div className="text-xs text-stone-500">{item.address}</div>
                      )}
                    </td>
                    <td className="py-2 pr-4 text-stone-600">{formatEquipmentType(item.type)}</td>
                    <td className="py-2 pr-4 text-stone-600">
                      {item.owner?.name || "Registered Owner"}
                    </td>
                    <td className="py-2 pr-4 text-right font-mono text-xs text-stone-600 tabular-nums">
                      {item.distanceKm !== null ? `${item.distanceKm} km` : "—"}
                    </td>
                    <td className="py-2 pr-4">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${
                          EQUIPMENT_STATUS_STYLE[item.status] ||
                          "border-stone-200 bg-stone-100 text-stone-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleLocateMachine(item)}
                          title="Locate machine on map"
                          className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                        >
                          <MapPin className="h-3 w-3 text-emerald-600" /> Map
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrefillFromMachine(item)}
                          className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                            item.status === "AVAILABLE"
                              ? "bg-emerald-600 text-white hover:bg-emerald-700"
                              : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                          }`}
                        >
                          {item.status === "AVAILABLE" ? "Request Machine" : "Queue Type"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Farmer Resource Requests Table with Edit & Cancel */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-stone-900">My Resource Requests</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={reqSearch}
                onChange={(e) => setReqSearch(e.target.value)}
                placeholder="Search requests or notes..."
                className="w-48 rounded-lg border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1">
              {[
                { key: "ALL", label: "All" },
                { key: "PENDING", label: "Pending" },
                { key: "SCHEDULED", label: "Scheduled" },
                { key: "REALLOCATION_NEEDED", label: "Reallocate" },
                { key: "CANCELLED", label: "Cancelled" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setReqStatusFilter(tab.key)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    reqStatusFilter === tab.key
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
          {filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-sm text-stone-600">
                {myRequests.length === 0
                  ? "No machinery requests submitted yet."
                  : "No requests match the selected filter."}
              </p>
              {myRequests.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setReqSearch("");
                    setReqStatusFilter("ALL");
                  }}
                  className="mt-3 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    requestFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                  }
                  className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Create First Request
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 text-xs font-semibold text-stone-500">
                <tr>
                  <th className="py-2.5 pr-4">Equipment</th>
                  <th className="py-2.5 pr-4">Time Window</th>
                  <th className="py-2.5 pr-4">Urgency &amp; Stage</th>
                  <th className="py-2.5 pr-4 text-right">Priority</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Notes</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredRequests.map((req) => {
                  const canModify =
                    req.status === "PENDING" || req.status === "REALLOCATION_NEEDED";
                  const isEditing = editingReqId === req.id;
                  const isBusy = busyReqId === req.id;

                  return (
                    <tr key={req.id} className="align-top transition hover:bg-stone-50/70">
                      <td className="py-3 pr-4 font-medium text-stone-900">
                        {formatEquipmentType(req.equipmentType)}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-stone-600 tabular-nums whitespace-nowrap">
                        {formatShortWindow(req.startTime, req.endTime)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-stone-600 whitespace-nowrap">
                        <span>{req.urgency}</span>
                        <span aria-hidden="true" className="mx-1.5 text-stone-300">
                          ·
                        </span>
                        <span className="capitalize">
                          {String(req.cropStage || "GROWING").replace(/_/g, " ").toLowerCase()}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                        {req.priorityScore}/100
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${
                            REQUEST_STATUS_STYLE[req.status] ||
                            "border-stone-200 bg-stone-100 text-stone-700"
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs text-stone-600 max-w-xs">
                        {isEditing && editDraft ? (
                          <form onSubmit={handleSaveEditRequest} className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
                            <div className="grid gap-2 sm:grid-cols-2">
                              <select
                                value={editDraft.equipmentType}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, equipmentType: e.target.value })
                                }
                                className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                              >
                                <option value="TRACTOR">Tractor</option>
                                <option value="COMBINE_HARVESTER">Combine Harvester</option>
                                <option value="ROTAVATOR">Rotavator</option>
                              </select>
                              <select
                                value={editDraft.urgency}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, urgency: e.target.value })
                                }
                                className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                              >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                                <option value="CRITICAL">Critical</option>
                              </select>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2">
                              <input
                                type="datetime-local"
                                value={editDraft.startTime}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, startTime: e.target.value })
                                }
                                className="rounded border border-stone-300 bg-white px-2 py-1 font-mono text-xs tabular-nums"
                              />
                              <input
                                type="datetime-local"
                                value={editDraft.endTime}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, endTime: e.target.value })
                                }
                                className="rounded border border-stone-300 bg-white px-2 py-1 font-mono text-xs tabular-nums"
                              />
                            </div>
                            <input
                              type="text"
                              value={editDraft.notes}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, notes: e.target.value })
                              }
                              placeholder="Notes"
                              className="w-full rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="submit"
                                disabled={isBusy}
                                className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                              >
                                {isBusy ? "Saving..." : "Save"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReqId(null);
                                  setEditDraft(null);
                                }}
                                className="rounded border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-600"
                              >
                                Close
                              </button>
                            </div>
                          </form>
                        ) : (
                          req.notes || "—"
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {canModify ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {!isEditing && (
                              <button
                                type="button"
                                onClick={() => startEditingRequest(req)}
                                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                              >
                                <Pencil className="h-3 w-3" /> Edit
                              </button>
                            )}
                            {confirmCancelId === req.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleCancelRequest(req.id)}
                                  className="whitespace-nowrap shrink-0 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                                >
                                  {isBusy ? "..." : "Confirm"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs text-stone-600 hover:bg-stone-100"
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(req.id)}
                                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                              >
                                <X className="h-3 w-3" /> Cancel
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-stone-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
