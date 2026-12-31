import { useCallback, useEffect, useRef, useState } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { CheckCircle2, Crosshair, Loader2, MapPin, SlidersHorizontal } from "lucide-react";

function isQuotaError(err) {
  const msg = `${err?.message || ""} ${err?.code || ""} ${err?.status || ""}`.toUpperCase();
  return (
    msg.includes("OVER_QUERY_LIMIT") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("QUOTA") ||
    msg.includes("429")
  );
}

function readLatLng(loc) {
  if (!loc) return null;
  const lat = typeof loc.lat === "function" ? loc.lat() : Number(loc.lat);
  const lng = typeof loc.lng === "function" ? loc.lng() : Number(loc.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    latitude: Number(lat.toFixed(5)),
    longitude: Number(lng.toFixed(5)),
  };
}

export async function lookupAddressCoordinates(placesLib, textQuery) {
  const query = String(textQuery || "").trim();
  if (!placesLib?.Place || query.length < 3) return null;
  try {
    const { places } = await placesLib.Place.searchByText({
      textQuery: query,
      fields: ["formattedAddress", "location", "displayName"],
      region: "in",
      language: "en",
      maxResultCount: 1,
      internalUsageAttributionIds: ["gmp_mcp_codeassist_v1_aistudio"],
    });
    const top = places?.[0];
    if (!top) return null;
    const coords = readLatLng(top.location);
    if (!coords) return null;
    return {
      address: top.formattedAddress || top.displayName || query,
      latitude: coords.latitude,
      longitude: coords.longitude,
    };
  } catch (err) {
    if (isQuotaError(err)) {
      window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
    }
    return null;
  }
}

export function AddressLocationInput({
  label,
  value = "",
  latitude,
  longitude,
  onChange,
  placeholder = "Start typing an address, village, or city...",
  helperText = "",
  quickAction = null,
  compact = false,
  required = false,
}) {
  const placesLib = useMapsLibrary("places");

  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [lookupStatus, setLookupStatus] = useState("");
  const [showCoords, setShowCoords] = useState(false);
  const [resolvedAddress, setResolvedAddress] = useState("");

  const containerRef = useRef(null);
  const sessionTokenRef = useRef(null);
  const lastFetchedKeyRef = useRef(null);
  const suppressFetchValueRef = useRef(value);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsFocused(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const trimmed = String(value || "").trim();

  useEffect(() => {
    if (!placesLib?.AutocompleteSuggestion || !isFocused) return;

    if (trimmed.length < 3) {
      lastFetchedKeyRef.current = null;
      setSuggestions([]);
      setIsLoadingSuggestions(false);
      return;
    }

    if (suppressFetchValueRef.current === value) {
      return;
    }

    const requestKey = `${trimmed}::in::en`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsLoadingSuggestions(true);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ["in"],
        language: "en",
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res?.suggestions || []);
          setIsLoadingSuggestions(false);
        })
        .catch((err) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setIsLoadingSuggestions(false);
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
          }
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoadingSuggestions(false);
      }
    };
  }, [placesLib, trimmed, value, isFocused]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setSuggestions([]);
    setIsLoadingSuggestions(false);
  }, []);

  const handleSelectSuggestion = async (suggestion) => {
    const prediction = suggestion?.placePrediction;
    if (!placesLib || !prediction) return;

    const fallbackLabel = prediction.text?.text || value;
    setIsLocating(true);
    setLookupStatus("");

    try {
      const place = prediction.toPlace();
      await place.fetchFields({
        fields: ["formattedAddress", "location", "displayName"],
      });
      const coords = readLatLng(place.location);
      const nextAddress = place.formattedAddress || place.displayName || fallbackLabel;
      suppressFetchValueRef.current = nextAddress;
      setResolvedAddress(nextAddress);
      onChange({
        address: nextAddress,
        latitude: coords ? coords.latitude : latitude,
        longitude: coords ? coords.longitude : longitude,
        verified: Boolean(coords),
      });
      setIsFocused(false);
      setLookupStatus(coords ? "Verified coordinates" : "");
      resetSession();
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
      }
      suppressFetchValueRef.current = fallbackLabel;
      onChange({
        address: fallbackLabel,
        latitude,
        longitude,
        verified: false,
      });
      setIsFocused(false);
    } finally {
      setIsLocating(false);
    }
  };

  const handleManualLocate = async () => {
    if (!trimmed) return;
    if (!placesLib?.Place) {
      setShowCoords(true);
      setLookupStatus("Enter GPS coordinates below or continue with defaults.");
      return;
    }

    setIsLocating(true);
    setLookupStatus("");
    try {
      const resolved = await lookupAddressCoordinates(placesLib, trimmed);
      if (resolved) {
        suppressFetchValueRef.current = resolved.address;
        setResolvedAddress(resolved.address);
        onChange({ ...resolved, verified: true });
        setIsFocused(false);
        setLookupStatus("Address located on map");
        resetSession();
      } else {
        setLookupStatus("Exact match not found — adjust GPS below if needed.");
        setShowCoords(true);
      }
    } finally {
      setIsLocating(false);
    }
  };

  const latNum = Number(latitude);
  const lngNum = Number(longitude);
  const hasValidCoords = Number.isFinite(latNum) && Number.isFinite(lngNum);
  const isVerified = Boolean(resolvedAddress && resolvedAddress === value);

  return (
    <div ref={containerRef} className="space-y-1.5">
      {(label || quickAction) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {label && (
            <label
              className={
                compact
                  ? "text-xs font-medium text-stone-700"
                  : "block text-xs font-semibold uppercase tracking-wide text-stone-600"
              }
            >
              {label}
              {required && <span className="ml-0.5 text-rose-600">*</span>}
            </label>
          )}
          {quickAction && (
            <button
              type="button"
              onClick={() => {
                suppressFetchValueRef.current = quickAction.addressValue || "";
                setResolvedAddress(quickAction.addressValue || "");
                setLookupStatus("Applied saved HQ coordinates");
                setIsFocused(false);
                quickAction.onClick();
              }}
              className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
            >
              {quickAction.label}
            </button>
          )}
        </div>
      )}

      <div className="relative">
        <div className="flex items-stretch gap-1.5">
          <div className="relative flex-1">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={value}
              onFocus={() => setIsFocused(true)}
              onChange={(e) => {
                const nextVal = e.target.value;
                suppressFetchValueRef.current = null;
                setLookupStatus("");
                onChange({
                  address: nextVal,
                  latitude,
                  longitude,
                  verified: false,
                });
              }}
              placeholder={placeholder}
              className={`w-full rounded-lg border border-stone-200 bg-white pl-8 pr-3 focus:border-emerald-500 focus:outline-none ${
                compact ? "py-1.5 text-xs" : "rounded-xl py-2 text-sm"
              }`}
            />
          </div>

          {placesLib && (
            <button
              type="button"
              disabled={isLocating || trimmed.length < 3}
              onClick={handleManualLocate}
              title="Find map coordinates for this address"
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 border border-stone-200 bg-white font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-50 ${
                compact ? "rounded-lg px-2.5 py-1.5 text-xs" : "rounded-xl px-3 py-2 text-xs"
              }`}
            >
              {isLocating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
              ) : (
                <Crosshair className="h-3.5 w-3.5 text-emerald-600" />
              )}
              Locate
            </button>
          )}
        </div>

        {isFocused && (suggestions.length > 0 || isLoadingSuggestions) && (
          <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-52 overflow-y-auto rounded-xl border border-stone-200 bg-white py-1 shadow-lg">
            {isLoadingSuggestions && suggestions.length === 0 ? (
              <div className="flex items-center gap-2 px-3 py-2 text-xs text-stone-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                Searching addresses...
              </div>
            ) : (
              suggestions.map((suggestion) => {
                const pred = suggestion.placePrediction;
                if (!pred) return null;
                return (
                  <button
                    key={pred.placeId || pred.text?.text}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelectSuggestion(suggestion)}
                    className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs text-stone-700 transition hover:bg-emerald-50 hover:text-stone-900"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{pred.text?.text}</span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
        <div className="flex flex-wrap items-center gap-2">
          {isVerified ? (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              {lookupStatus || "Pin verified"}
            </span>
          ) : lookupStatus ? (
            <span className="text-amber-700">{lookupStatus}</span>
          ) : helperText ? (
            <span>{helperText}</span>
          ) : null}
          {hasValidCoords && (
            <span className="font-mono tabular-nums text-stone-500">
              GPS {latNum.toFixed(3)}, {lngNum.toFixed(3)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowCoords((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 hover:text-stone-900"
        >
          <SlidersHorizontal className="h-3 w-3" />
          {showCoords ? "Hide GPS" : "Edit GPS"}
        </button>
      </div>

      {showCoords && (
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div>
            <label className="block text-[10px] font-medium text-stone-500">Latitude</label>
            <input
              type="number"
              step="0.0001"
              value={latitude ?? ""}
              onChange={(e) =>
                onChange({
                  address: value,
                  latitude: e.target.value,
                  longitude,
                })
              }
              className="mt-0.5 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-xs tabular-nums focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-stone-500">Longitude</label>
            <input
              type="number"
              step="0.0001"
              value={longitude ?? ""}
              onChange={(e) =>
                onChange({
                  address: value,
                  latitude,
                  longitude: e.target.value,
                })
              }
              className="mt-0.5 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-xs tabular-nums focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
