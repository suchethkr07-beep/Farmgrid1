import { useCallback, useEffect, useMemo, useState } from "react";
import {
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from "@vis.gl/react-google-maps";
import { Building2, LocateFixed, MapPin, Maximize2, Send } from "lucide-react";

const EQUIPMENT_PIN_STYLE = {
  AVAILABLE: { background: "#059669", borderColor: "#064e3b", glyphColor: "#ffffff", label: "Available" },
  BOOKED: { background: "#0284c7", borderColor: "#0c4a6e", glyphColor: "#ffffff", label: "Booked" },
  MAINTENANCE: { background: "#d97706", borderColor: "#78350f", glyphColor: "#ffffff", label: "Maintenance" },
  BROKEN: { background: "#e11d48", borderColor: "#881337", glyphColor: "#ffffff", label: "Broken" },
};

function formatEquipmentType(type) {
  if (type === "COMBINE_HARVESTER") return "Combine Harvester";
  if (type === "ROTAVATOR") return "Rotavator";
  if (type === "TRACTOR") return "Tractor";
  return String(type || "").replace(/_/g, " ");
}

function equipmentGlyph(type) {
  if (type === "COMBINE_HARVESTER") return "H";
  if (type === "ROTAVATOR") return "R";
  return "T";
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
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function OwnerHubPin({ hub, isSelected, onSelect }) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const lat = Number(hub?.latitude);
  const lng = Number(hub?.longitude);
  if (!hub || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat, lng }}
      zIndex={isSelected ? 550 : 450}
      title={`${hub.name} — Company HQ`}
      onClick={() => {
        if (marker) {
          onSelect(marker, { kind: "ownerHub", item: hub });
        }
      }}
    >
      <Pin
        background="#4338ca"
        borderColor={isSelected ? "#1e1b4b" : "#ffffff"}
        glyphColor="#ffffff"
        scale={isSelected ? 1.25 : 1.15}
        glyphText="HQ"
      />
    </AdvancedMarker>
  );
}

function FarmPin({ farm, isSelected, onSelect }) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const lat = Number(farm.latitude);
  const lng = Number(farm.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat, lng }}
      zIndex={isSelected ? 400 : 100}
      title={`${farm.name} (${farm.location || "Farm"})`}
      onClick={() => {
        if (marker) {
          onSelect(marker, { kind: "farm", item: farm });
        }
      }}
    >
      <Pin
        background={isSelected ? "#065f46" : "#44403c"}
        borderColor="#ffffff"
        glyphColor="#ffffff"
        scale={isSelected ? 1.2 : 1.0}
        glyphText="F"
      />
    </AdvancedMarker>
  );
}

function EquipmentPin({ machine, isSelected, onSelect }) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const lat = Number(machine.latitude);
  const lng = Number(machine.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const pinPalette = EQUIPMENT_PIN_STYLE[machine.status] || EQUIPMENT_PIN_STYLE.MAINTENANCE;
  const baseZ = machine.status === "AVAILABLE" ? 300 : 200;

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat, lng }}
      zIndex={isSelected ? 500 : baseZ}
      title={`${machine.name} — ${machine.status}`}
      onClick={() => {
        if (marker) {
          onSelect(marker, { kind: "equipment", item: machine });
        }
      }}
    >
      <Pin
        background={pinPalette.background}
        borderColor={isSelected ? "#1c1917" : pinPalette.borderColor}
        glyphColor={pinPalette.glyphColor}
        scale={isSelected ? 1.2 : 1.05}
        glyphText={equipmentGlyph(machine.type)}
      />
    </AdvancedMarker>
  );
}

function MapViewportController({ pointsKey, focusKey, focusLat, focusLng, focusZoom, fitTrigger }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !pointsKey || typeof window === "undefined" || !window.google?.maps) return;
    const coords = pointsKey
      .split(";")
      .filter(Boolean)
      .map((pair) => {
        const [latStr, lngStr] = pair.split(",");
        return { lat: Number(latStr), lng: Number(lngStr) };
      })
      .filter((pt) => Number.isFinite(pt.lat) && Number.isFinite(pt.lng));

    if (coords.length === 0) return;
    if (coords.length === 1) {
      map.panTo(coords[0]);
      map.setZoom(12);
      return;
    }

    const bounds = new window.google.maps.LatLngBounds();
    coords.forEach((pt) => bounds.extend(pt));
    map.fitBounds(bounds, 48);
  }, [map, pointsKey, fitTrigger]);

  useEffect(() => {
    if (!map || !focusKey) return;
    if (!Number.isFinite(focusLat) || !Number.isFinite(focusLng)) return;
    map.panTo({ lat: focusLat, lng: focusLng });
    map.setZoom(focusZoom || 12);
  }, [map, focusKey, focusLat, focusLng, focusZoom]);

  return null;
}

function MapSurface({
  farms,
  selectedFarm,
  ownerHub,
  equipment,
  pinFilter,
  focusTarget,
  fitTrigger,
  onSelectFarm,
  onRequestEquipment,
}) {
  const status = useApiLoadingStatus();
  const [selectedAnchor, setSelectedAnchor] = useState(null);
  const [selectedEntity, setSelectedEntity] = useState(null);

  const visibleFarms = useMemo(() => {
    if (pinFilter === "VEHICLES") return [];
    if (pinFilter === "AVAILABLE") return selectedFarm ? [selectedFarm] : [];
    return farms.filter(
      (f) => Number.isFinite(Number(f.latitude)) && Number.isFinite(Number(f.longitude))
    );
  }, [farms, selectedFarm, pinFilter]);

  const visibleEquipment = useMemo(() => {
    if (pinFilter === "FARMS") return [];
    return equipment.filter((m) => {
      if (!Number.isFinite(Number(m.latitude)) || !Number.isFinite(Number(m.longitude))) {
        return false;
      }
      if (pinFilter === "AVAILABLE") return m.status === "AVAILABLE";
      return true;
    });
  }, [equipment, pinFilter]);

  const showOwnerHub = Boolean(
    ownerHub &&
      Number.isFinite(Number(ownerHub.latitude)) &&
      Number.isFinite(Number(ownerHub.longitude))
  );

  const pointsKey = useMemo(() => {
    const coords = [
      ...(showOwnerHub
        ? [`${Number(ownerHub.latitude).toFixed(4)},${Number(ownerHub.longitude).toFixed(4)}`]
        : []),
      ...visibleFarms.map(
        (f) => `${Number(f.latitude).toFixed(4)},${Number(f.longitude).toFixed(4)}`
      ),
      ...visibleEquipment.map(
        (m) => `${Number(m.latitude).toFixed(4)},${Number(m.longitude).toFixed(4)}`
      ),
    ];
    return coords.join(";");
  }, [showOwnerHub, ownerHub, visibleFarms, visibleEquipment]);

  const defaultCenter = useMemo(() => {
    const hubLat = Number(ownerHub?.latitude);
    const hubLng = Number(ownerHub?.longitude);
    if (Number.isFinite(hubLat) && Number.isFinite(hubLng)) {
      return { lat: hubLat, lng: hubLng };
    }
    const farmLat = Number(selectedFarm?.latitude);
    const farmLng = Number(selectedFarm?.longitude);
    if (Number.isFinite(farmLat) && Number.isFinite(farmLng)) {
      return { lat: farmLat, lng: farmLng };
    }
    return { lat: 21.1458, lng: 79.0882 };
  }, [ownerHub, selectedFarm]);

  const handleMarkerSelect = useCallback((marker, payload) => {
    setSelectedAnchor(marker);
    setSelectedEntity(payload);
  }, []);

  const handleCloseInfo = useCallback(() => {
    setSelectedAnchor(null);
    setSelectedEntity(null);
  }, []);

  if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
    return (
      <div className="flex h-[380px] w-full flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50/70 px-6 text-center">
        <MapPin className="h-6 w-6 text-amber-700" />
        <p className="mt-2 text-sm font-semibold text-stone-900">Unable to load interactive map tiles</p>
        <p className="mt-1 max-w-md text-xs text-stone-600">
          Check your Google Maps Platform API key restrictions or daily quota. All farm and machinery tables remain fully active.
        </p>
      </div>
    );
  }

  const distanceRef = ownerHub || selectedFarm;
  const distanceLabel = ownerHub ? ownerHub.name : selectedFarm?.name;

  return (
    <div className="h-[380px] w-full overflow-hidden rounded-xl border border-stone-200">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
        defaultCenter={defaultCenter}
        defaultZoom={6}
        gestureHandling="greedy"
        mapTypeControl={false}
        streetViewControl={false}
        fullscreenControl
        style={{ width: "100%", height: "100%" }}
        onClick={handleCloseInfo}
      >
        <MapViewportController
          pointsKey={pointsKey}
          focusKey={focusTarget?.key || ""}
          focusLat={focusTarget?.lat}
          focusLng={focusTarget?.lng}
          focusZoom={focusTarget?.zoom}
          fitTrigger={fitTrigger}
        />

        {showOwnerHub && (
          <OwnerHubPin
            hub={ownerHub}
            isSelected={selectedEntity?.kind === "ownerHub"}
            onSelect={handleMarkerSelect}
          />
        )}

        {visibleFarms.map((farm) => (
          <FarmPin
            key={`farm-${farm.id}`}
            farm={farm}
            isSelected={
              selectedFarm?.id === farm.id ||
              (selectedEntity?.kind === "farm" && selectedEntity?.item?.id === farm.id)
            }
            onSelect={handleMarkerSelect}
          />
        ))}

        {visibleEquipment.map((machine) => (
          <EquipmentPin
            key={`eq-${machine.id}`}
            machine={machine}
            isSelected={selectedEntity?.kind === "equipment" && selectedEntity?.item?.id === machine.id}
            onSelect={handleMarkerSelect}
          />
        ))}

        {selectedAnchor && selectedEntity && (
          <InfoWindow anchor={selectedAnchor} maxWidth={270} onCloseClick={handleCloseInfo}>
            {selectedEntity.kind === "ownerHub" ? (
              <div className="space-y-1.5 text-xs text-stone-700">
                <div className="font-semibold text-stone-900">{selectedEntity.item.name}</div>
                <div className="text-indigo-700 font-medium">
                  Company / Owner Base{selectedEntity.item.location ? ` · ${selectedEntity.item.location}` : ""}
                </div>
                <div className="font-mono text-[11px] text-stone-500 tabular-nums">
                  {selectedEntity.item.fleetCount} fleet machines · {selectedEntity.item.availableCount} available
                </div>
                <div className="font-mono text-[11px] text-stone-500 tabular-nums">
                  GPS {Number(selectedEntity.item.latitude).toFixed(3)},{" "}
                  {Number(selectedEntity.item.longitude).toFixed(3)}
                </div>
              </div>
            ) : selectedEntity.kind === "farm" ? (
              <div className="space-y-1.5 text-xs text-stone-700">
                <div className="font-semibold text-stone-900">{selectedEntity.item.name}</div>
                <div className="text-stone-600">{selectedEntity.item.location || "Registered Farm"}</div>
                {selectedEntity.item.requestedSummary && (
                  <div className="rounded bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900">
                    {selectedEntity.item.requestedSummary}
                  </div>
                )}
                <div className="font-mono text-[11px] text-stone-500 tabular-nums">
                  {selectedEntity.item.areaHectares ? `${selectedEntity.item.areaHectares} ha · ` : ""}
                  {selectedEntity.item.plots?.length ?? 0} plots · GPS{" "}
                  {Number(selectedEntity.item.latitude).toFixed(3)},{" "}
                  {Number(selectedEntity.item.longitude).toFixed(3)}
                </div>
                {onSelectFarm && selectedFarm?.id !== selectedEntity.item.id && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFarm(selectedEntity.item.id);
                      handleCloseInfo();
                    }}
                    className="mt-1 inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    Switch to Farm
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-1.5 text-xs text-stone-700">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-stone-900">{selectedEntity.item.name}</span>
                  <span className="font-semibold text-stone-700">{selectedEntity.item.status}</span>
                </div>
                <div className="text-stone-600">
                  {formatEquipmentType(selectedEntity.item.type)} ·{" "}
                  {selectedEntity.item.owner?.name || "Registered Owner"}
                </div>
                {selectedEntity.item.address && (
                  <div className="text-[11px] text-stone-600">{selectedEntity.item.address}</div>
                )}
                <div className="font-mono text-[11px] text-stone-500 tabular-nums">
                  {distanceRef
                    ? `${haversineKm(
                        Number(distanceRef.latitude),
                        Number(distanceRef.longitude),
                        Number(selectedEntity.item.latitude),
                        Number(selectedEntity.item.longitude)
                      )} km from ${distanceLabel} · `
                    : ""}
                  GPS {Number(selectedEntity.item.latitude).toFixed(3)},{" "}
                  {Number(selectedEntity.item.longitude).toFixed(3)}
                </div>
                {onRequestEquipment && (
                  <button
                    type="button"
                    onClick={() => {
                      onRequestEquipment(selectedEntity.item);
                      handleCloseInfo();
                    }}
                    className="mt-1 inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    <Send className="h-3 w-3" />
                    {selectedEntity.item.status === "AVAILABLE" ? "Request Machine" : "Queue Type"}
                  </button>
                )}
              </div>
            )}
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export function FarmEquipmentMap({
  title = "Regional Farm & Machinery Map",
  subtitle,
  farms = [],
  selectedFarm = null,
  ownerHub = null,
  equipment = [],
  focusedEntity = null,
  farmLegendLabel = "Farm (F)",
  farmsTabLabel = "Farms Only",
  availableTabLabel = "Available Machinery",
  vehiclesTabLabel = "",
  pinFilterRequest = null,
  onSelectFarm,
  onRequestEquipment,
}) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const [pinFilter, setPinFilter] = useState("ALL");
  const [fitTrigger, setFitTrigger] = useState(0);
  const [manualFocus, setManualFocus] = useState(null);

  useEffect(() => {
    if (pinFilterRequest?.mode) {
      setPinFilter(pinFilterRequest.mode);
      setManualFocus(null);
      setFitTrigger((n) => n + 1);
    }
  }, [pinFilterRequest]);

  const activeFocus = focusedEntity || manualFocus;

  const handleCenterOnFarm = () => {
    if (!selectedFarm) return;
    setManualFocus({
      key: `farm-${selectedFarm.id}-${Date.now()}`,
      lat: Number(selectedFarm.latitude),
      lng: Number(selectedFarm.longitude),
      zoom: 12,
    });
  };

  const handleCenterOnHub = () => {
    if (!ownerHub) return;
    setManualFocus({
      key: `hub-${Date.now()}`,
      lat: Number(ownerHub.latitude),
      lng: Number(ownerHub.longitude),
      zoom: 12,
    });
  };

  const handleFitAll = () => {
    setManualFocus(null);
    setFitTrigger((n) => n + 1);
  };

  const availableCount = useMemo(
    () => equipment.filter((m) => m.status === "AVAILABLE").length,
    [equipment]
  );

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
          </div>
          <p className="mt-0.5 text-xs text-stone-500">
            {subtitle || (
              <>
                <span className="font-mono font-medium text-stone-800 tabular-nums">
                  {farms.length}
                </span>{" "}
                {farms.length === 1 ? "farm" : "farms"}
                <span aria-hidden="true" className="mx-1.5 text-stone-300">
                  ·
                </span>
                <span className="font-mono font-medium text-emerald-700 tabular-nums">
                  {availableCount}
                </span>{" "}
                available /{" "}
                <span className="font-mono tabular-nums">{equipment.length}</span> machines
                {selectedFarm?.name ? ` · active: ${selectedFarm.name}` : ""}
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1 text-xs font-medium">
            {[
              { key: "ALL", label: "All Pins" },
              ...(vehiclesTabLabel ? [{ key: "VEHICLES", label: vehiclesTabLabel }] : []),
              { key: "AVAILABLE", label: availableTabLabel },
              { key: "FARMS", label: farmsTabLabel },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPinFilter(tab.key)}
                className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 transition ${
                  pinFilter === tab.key
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {ownerHub && (
            <button
              type="button"
              onClick={handleCenterOnHub}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <Building2 className="h-3.5 w-3.5 text-indigo-700" /> Company HQ
            </button>
          )}

          {selectedFarm && (
            <button
              type="button"
              onClick={handleCenterOnFarm}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <LocateFixed className="h-3.5 w-3.5 text-emerald-600" /> My Farm
            </button>
          )}

          <button
            type="button"
            onClick={handleFitAll}
            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            <Maximize2 className="h-3.5 w-3.5 text-stone-500" /> Fit All
          </button>
        </div>
      </div>

      <div className="mt-3 mb-3 flex flex-wrap items-center gap-4 text-xs text-stone-600">
        {ownerHub && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-700" /> Company HQ (HQ)
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-stone-700" /> {farmLegendLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Available Machine
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Maintenance
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Broken
        </span>
        <span className="text-stone-400">· Click any marker for details</span>
      </div>

      {!apiKey ? (
        <div className="flex h-[320px] w-full flex-col items-center justify-center rounded-xl border border-stone-200 bg-stone-50 px-6 text-center">
          <MapPin className="h-6 w-6 text-stone-400" />
          <p className="mt-2 text-sm font-semibold text-stone-800">Google Maps API key required</p>
          <p className="mt-1 max-w-md text-xs text-stone-500">
            Configure <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> to display live farm and machinery locations.
          </p>
        </div>
      ) : (
        <MapSurface
          farms={farms}
          selectedFarm={selectedFarm}
          ownerHub={ownerHub}
          equipment={equipment}
          pinFilter={pinFilter}
          focusTarget={activeFocus}
          fitTrigger={fitTrigger}
          onSelectFarm={onSelectFarm}
          onRequestEquipment={onRequestEquipment}
        />
      )}
    </section>
  );
}
