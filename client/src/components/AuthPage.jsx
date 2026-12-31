import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import {
  Tractor,
  Sprout,
  UserPlus,
  LogIn,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  MapPin,
  Building2,
  CheckCircle2,
  ShieldCheck,
  Wifi,
  WifiOff,
  Download,
  Sun,
} from "lucide-react";
import { AddressLocationInput, lookupAddressCoordinates } from "./AddressLocationInput";

const REGION_PRESETS = [
  { label: "Nashik, Maharashtra", lat: 20.011, lng: 73.79 },
  { label: "Karnal, Haryana", lat: 29.686, lng: 76.99 },
  { label: "Warangal, Telangana", lat: 17.978, lng: 79.601 },
  { label: "Ludhiana, Punjab", lat: 30.901, lng: 75.857 },
  { label: "Mandya, Karnataka", lat: 12.523, lng: 76.896 },
  { label: "Pune, Maharashtra", lat: 18.52, lng: 73.856 },
];

const CROP_SUGGESTIONS = ["Paddy", "Wheat", "Grapes", "Cotton", "Sugarcane", "Maize", "Soybean"];

export function AuthPage({
  initialMode = "login",
  users,
  isLive,
  isRealDb = false,
  sunlightMode = false,
  onToggleSunlight,
  onLogin,
  onRegister,
  onQuickSignIn,
  onModeChange,
  canInstall,
  onInstallApp,
}) {
  const [mode, setMode] = useState(initialMode); // "login" | "register"
  const [step, setStep] = useState(1); // 1: credentials & role, 2: role-specific params
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMode(initialMode);
    setStep(1);
    setError("");
  }, [initialMode]);

  const placesLib = useMapsLibrary("places");

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Registration Step 1 state
  const [regAccount, setRegAccount] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "FARMER",
  });

  // Registration Step 2 — Farmer parameters
  const [farmerParams, setFarmerParams] = useState({
    farmName: "",
    location: "",
    farmSize: "4.5",
    crop: "Paddy",
    cropStage: "GROWING",
    gridSize: "2x2",
    latitude: REGION_PRESETS[0].lat,
    longitude: REGION_PRESETS[0].lng,
  });

  // Registration Step 2 — Owner parameters
  const [ownerParams, setOwnerParams] = useState({
    headquartersAddress: "",
    hqLatitude: REGION_PRESETS[0].lat,
    hqLongitude: REGION_PRESETS[0].lng,
    equipmentName: "",
    equipmentType: "TRACTOR",
    equipmentStatus: "AVAILABLE",
    machineAddress: "",
    machineLatitude: REGION_PRESETS[0].lat,
    machineLongitude: REGION_PRESETS[0].lng,
  });

  const predefinedFarmers = users.filter((u) => u.role === "FARMER");
  const predefinedOwners = users.filter((u) => u.role === "OWNER");

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setStep(1);
    setError("");
    if (onModeChange) {
      onModeChange(nextMode);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!loginEmail.trim() || !loginPassword) {
      setError("Please enter both email and password.");
      return;
    }
    setLoading(true);
    try {
      await onLogin({ email: loginEmail.trim(), password: loginPassword });
    } catch (err) {
      setError(err.message || "Sign in failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleContinueToParams = (e) => {
    e.preventDefault();
    setError("");
    if (!regAccount.name.trim()) {
      setError("Please enter your full name or business name.");
      return;
    }
    if (!regAccount.email.trim() || !regAccount.email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    const phoneDigits = regAccount.phone.replace(/\D/g, "");
    if (!regAccount.phone.trim() || phoneDigits.length < 7 || phoneDigits.length > 15) {
      setError("Please enter a valid phone number (7–15 digits).");
      return;
    }
    if (regAccount.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setStep(2);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError("");

    let payload = {
      name: regAccount.name.trim(),
      email: regAccount.email.trim().toLowerCase(),
      phone: regAccount.phone.trim(),
      password: regAccount.password,
      role: regAccount.role,
    };

    if (regAccount.role === "FARMER") {
      const parsedSize = Number(farmerParams.farmSize);
      if (!farmerParams.farmName.trim() || !farmerParams.location.trim() || !farmerParams.crop.trim()) {
        setError("Please enter your farm name, farm address, and primary crop.");
        return;
      }
      if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
        setError("Please enter a valid positive farm size.");
        return;
      }

      setLoading(true);
      let farmLat = Number(farmerParams.latitude);
      let farmLng = Number(farmerParams.longitude);
      let farmAddress = farmerParams.location.trim();

      if (placesLib && farmAddress) {
        const resolved = await lookupAddressCoordinates(placesLib, farmAddress);
        if (resolved) {
          farmLat = resolved.latitude;
          farmLng = resolved.longitude;
        }
      }

      const [rows, cols] = farmerParams.gridSize.split("x").map(Number);
      payload = {
        ...payload,
        farmName: farmerParams.farmName.trim(),
        location: farmAddress,
        farmSize: parsedSize,
        crop: farmerParams.crop.trim(),
        cropStage: farmerParams.cropStage,
        latitude: farmLat,
        longitude: farmLng,
        gridRows: rows || 2,
        gridCols: cols || 2,
      };
    } else {
      if (!ownerParams.headquartersAddress.trim()) {
        setError("Please enter where your headquarters is located.");
        return;
      }
      if (!ownerParams.equipmentName.trim()) {
        setError("Please enter your first machine or equipment name.");
        return;
      }

      setLoading(true);
      let hqAddress = ownerParams.headquartersAddress.trim();
      let hqLat = Number(ownerParams.hqLatitude);
      let hqLng = Number(ownerParams.hqLongitude);

      if (placesLib && hqAddress) {
        const resolvedHq = await lookupAddressCoordinates(placesLib, hqAddress);
        if (resolvedHq) {
          hqLat = resolvedHq.latitude;
          hqLng = resolvedHq.longitude;
        }
      }

      let machineAddress = ownerParams.machineAddress.trim() || hqAddress;
      let machineLat = ownerParams.machineAddress.trim() ? Number(ownerParams.machineLatitude) : hqLat;
      let machineLng = ownerParams.machineAddress.trim() ? Number(ownerParams.machineLongitude) : hqLng;

      if (placesLib && ownerParams.machineAddress.trim() && machineAddress !== hqAddress) {
        const resolvedMachine = await lookupAddressCoordinates(placesLib, machineAddress);
        if (resolvedMachine) {
          machineLat = resolvedMachine.latitude;
          machineLng = resolvedMachine.longitude;
        }
      }

      payload = {
        ...payload,
        headquartersAddress: hqAddress,
        companyLocation: hqAddress,
        hqLatitude: hqLat,
        hqLongitude: hqLng,
        region: hqAddress,
        equipmentName: ownerParams.equipmentName.trim(),
        equipmentType: ownerParams.equipmentType,
        equipmentStatus: ownerParams.equipmentStatus,
        machineAddress,
        machineLatitude: machineLat,
        machineLongitude: machineLng,
        latitude: hqLat,
        longitude: hqLng,
      };
    }

    try {
      await onRegister(payload);
    } catch (err) {
      setError(err.message || "Could not create account.");
    } finally {
      setLoading(false);
    }
  };

  const applyFarmerRegion = (label) => {
    const found = REGION_PRESETS.find((r) => r.label === label);
    if (found) {
      setFarmerParams((prev) => ({
        ...prev,
        location: found.label,
        latitude: found.lat,
        longitude: found.lng,
      }));
    }
  };

  const applyOwnerRegion = (label) => {
    const found = REGION_PRESETS.find((r) => r.label === label);
    if (found) {
      setOwnerParams((prev) => ({
        ...prev,
        headquartersAddress: found.label,
        hqLatitude: found.lat,
        hqLongitude: found.lng,
        ...(prev.machineAddress
          ? {}
          : {
              machineAddress: found.label,
              machineLatitude: found.lat,
              machineLongitude: found.lng,
            }),
      }));
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Tractor className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-stone-900">FarmGrid</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    isLive ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {isLive ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  {isLive ? (isRealDb ? "PostgreSQL" : "In-Memory API") : "Demo Mode"}
                </span>
              </div>
              <p className="text-xs text-stone-500">Smart Equipment Sharing & Plot Dispatch</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onToggleSunlight && (
              <button
                type="button"
                onClick={onToggleSunlight}
                aria-pressed={sunlightMode}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                  sunlightMode
                    ? "border-stone-900 bg-amber-300 text-stone-950"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                {sunlightMode ? "Sunlight On" : "Sunlight Mode"}
              </button>
            )}
            {canInstall && (
              <button
                type="button"
                onClick={onInstallApp}
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
            )}
            <Link
              to="/overview"
              className="rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              Preview Overview Page →
            </Link>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Column: Auth Card */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
              {/* Mode Tabs */}
              <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1">
                <button
                  type="button"
                  onClick={() => handleModeSwitch("login")}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                    mode === "login"
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch("register")}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                    mode === "register"
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <UserPlus className="h-4 w-4" />
                  Create Account
                </button>
              </div>

              {error && (
                <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  {error}
                </div>
              )}

              {mode === "login" ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <h1 className="text-2xl font-bold text-stone-900">Welcome back</h1>
                    <p className="mt-1 text-sm text-stone-500">
                      Sign in with your FarmGrid credentials or pick a pre-defined account on the right.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="e.g. ramesh.patil@farmgrid.demo"
                      className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 pr-10 text-sm focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
                    Tip: Pre-defined demo accounts use password{" "}
                    <code className="rounded bg-stone-200 px-1.5 py-0.5 font-mono text-stone-800">
                      FarmGridDemo2026!
                    </code>{" "}
                    — or click any account card to sign in directly.
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {loading ? "Signing in..." : "Sign In to Dashboard"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <div className="space-y-5">
                  {/* Step indicator */}
                  <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                    <div>
                      <h1 className="text-xl font-bold text-stone-900">
                        {step === 1
                          ? "Create your FarmGrid account"
                          : regAccount.role === "FARMER"
                          ? "Farmer & Farm Details"
                          : "Equipment Owner & Fleet Details"}
                      </h1>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {step === 1
                          ? "Step 1 of 2 — Choose your role as a Farmer or Equipment Owner"
                          : `Step 2 of 2 — Complete your ${
                              regAccount.role === "FARMER" ? "farm & crop" : "initial machinery"
                            } parameters`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`h-2.5 w-7 rounded-full ${
                          step >= 1 ? "bg-emerald-600" : "bg-stone-200"
                        }`}
                      />
                      <span
                        className={`h-2.5 w-7 rounded-full ${
                          step === 2 ? "bg-emerald-600" : "bg-stone-200"
                        }`}
                      />
                    </div>
                  </div>

                  {step === 1 ? (
                    <form onSubmit={handleContinueToParams} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                            Full Name / Business Name
                          </label>
                          <input
                            type="text"
                            value={regAccount.name}
                            onChange={(e) => setRegAccount({ ...regAccount, name: e.target.value })}
                            placeholder={
                              regAccount.role === "FARMER"
                                ? "e.g. Suresh Naik"
                                : "e.g. GreenTech Agri Rentals"
                            }
                            className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                            Email Address
                          </label>
                          <input
                            type="email"
                            value={regAccount.email}
                            onChange={(e) => setRegAccount({ ...regAccount, email: e.target.value })}
                            placeholder="you@example.com"
                            className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            value={regAccount.phone}
                            onChange={(e) => setRegAccount({ ...regAccount, phone: e.target.value })}
                            placeholder="e.g. +91 98201 00001"
                            className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                            Password (min 6 chars)
                          </label>
                          <div className="relative mt-1.5">
                            <input
                              type={showPassword ? "text" : "password"}
                              value={regAccount.password}
                              onChange={(e) =>
                                setRegAccount({ ...regAccount, password: e.target.value })
                              }
                              placeholder="Create a strong password"
                              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 pr-10 text-sm focus:border-emerald-500 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                          Select Your Account Role
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() => setRegAccount({ ...regAccount, role: "FARMER" })}
                            className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                              regAccount.role === "FARMER"
                                ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                                : "border-stone-200 bg-white hover:border-stone-300"
                            }`}
                          >
                            <div className="flex w-full items-center justify-between">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                                <Sprout className="h-5 w-5" />
                              </div>
                              {regAccount.role === "FARMER" && (
                                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                              )}
                            </div>
                            <div className="mt-3 font-semibold text-stone-900">I am a Farmer</div>
                            <div className="mt-1 text-xs text-stone-600">
                              Register my farm & plots, track crops, and request shared machinery.
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setRegAccount({ ...regAccount, role: "OWNER" })}
                            className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                              regAccount.role === "OWNER"
                                ? "border-amber-600 bg-amber-50/70 ring-2 ring-amber-500/20"
                                : "border-stone-200 bg-white hover:border-stone-300"
                            }`}
                          >
                            <div className="flex w-full items-center justify-between">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                                <Tractor className="h-5 w-5" />
                              </div>
                              {regAccount.role === "OWNER" && (
                                <CheckCircle2 className="h-5 w-5 text-amber-600" />
                              )}
                            </div>
                            <div className="mt-3 font-semibold text-stone-900">
                              I am an Equipment Owner
                            </div>
                            <div className="mt-1 text-xs text-stone-600">
                              List tractors, harvesters, or rotavators and manage rental bookings.
                            </div>
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
                      >
                        Continue to {regAccount.role === "FARMER" ? "Farmer" : "Owner"} Details
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleRegisterSubmit} className="space-y-4">
                      {regAccount.role === "FARMER" ? (
                        <>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                                Farm Name <span className="text-rose-600">*</span>
                              </label>
                              <input
                                type="text"
                                value={farmerParams.farmName}
                                onChange={(e) =>
                                  setFarmerParams({ ...farmerParams, farmName: e.target.value })
                                }
                                placeholder="e.g. Green Valley Farm"
                                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                                Farm Size (Hectares)
                              </label>
                              <input
                                type="number"
                                step="0.1"
                                min="0.2"
                                value={farmerParams.farmSize}
                                onChange={(e) =>
                                  setFarmerParams({ ...farmerParams, farmSize: e.target.value })
                                }
                                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs font-semibold text-emerald-900">
                                Where is your Farm located?
                              </div>
                              <select
                                value={
                                  REGION_PRESETS.some((r) => r.label === farmerParams.location)
                                    ? farmerParams.location
                                    : ""
                                }
                                onChange={(e) => applyFarmerRegion(e.target.value)}
                                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-stone-700 focus:border-emerald-500 focus:outline-none"
                              >
                                <option value="">Quick region preset...</option>
                                {REGION_PRESETS.map((r) => (
                                  <option key={r.label} value={r.label}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <AddressLocationInput
                              required
                              label="Farm Address"
                              value={farmerParams.location}
                              latitude={farmerParams.latitude}
                              longitude={farmerParams.longitude}
                              onChange={({ address, latitude, longitude }) =>
                                setFarmerParams((prev) => ({
                                  ...prev,
                                  location: address,
                                  latitude,
                                  longitude,
                                }))
                              }
                              placeholder="Enter village, road, or district (e.g. Sinnar, Nashik, Maharashtra)"
                              helperText="Used to pin your farm on the map and measure distances to nearby machines."
                            />
                          </div>

                          <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                                Primary Crop
                              </label>
                              <input
                                type="text"
                                list="farmgrid-crop-list"
                                value={farmerParams.crop}
                                onChange={(e) =>
                                  setFarmerParams({ ...farmerParams, crop: e.target.value })
                                }
                                placeholder="e.g. Paddy"
                                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                              />
                              <datalist id="farmgrid-crop-list">
                                {CROP_SUGGESTIONS.map((c) => (
                                  <option key={c} value={c} />
                                ))}
                              </datalist>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                                Current Crop Stage
                              </label>
                              <select
                                value={farmerParams.cropStage}
                                onChange={(e) =>
                                  setFarmerParams({ ...farmerParams, cropStage: e.target.value })
                                }
                                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                              >
                                <option value="LAND_PREPARATION">Land Preparation</option>
                                <option value="SOWING">Sowing</option>
                                <option value="GROWING">Growing</option>
                                <option value="HARVESTING">Harvesting</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                                Starting Plot Grid
                              </label>
                              <select
                                value={farmerParams.gridSize}
                                onChange={(e) =>
                                  setFarmerParams({ ...farmerParams, gridSize: e.target.value })
                                }
                                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                              >
                                <option value="1x1">1×1 (1 Plot)</option>
                                <option value="2x2">2×2 (4 Plots)</option>
                                <option value="2x3">2×3 (6 Plots)</option>
                              </select>
                            </div>
                          </div>

                          <div className="rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-800">
                            You can add additional farms and farm addresses anytime from your Farmer Hub dashboard.
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-950">
                                <Building2 className="h-3.5 w-3.5 text-indigo-700" />
                                Where is your Headquarters located?
                              </div>
                              <select
                                value={
                                  REGION_PRESETS.some(
                                    (r) => r.label === ownerParams.headquartersAddress
                                  )
                                    ? ownerParams.headquartersAddress
                                    : ""
                                }
                                onChange={(e) => applyOwnerRegion(e.target.value)}
                                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-stone-700 focus:border-emerald-500 focus:outline-none"
                              >
                                <option value="">Quick region preset...</option>
                                {REGION_PRESETS.map((r) => (
                                  <option key={r.label} value={r.label}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <AddressLocationInput
                              required
                              label="Headquarters Address"
                              value={ownerParams.headquartersAddress}
                              latitude={ownerParams.hqLatitude}
                              longitude={ownerParams.hqLongitude}
                              onChange={({ address, latitude, longitude }) =>
                                setOwnerParams((prev) => ({
                                  ...prev,
                                  headquartersAddress: address,
                                  hqLatitude: latitude,
                                  hqLongitude: longitude,
                                }))
                              }
                              placeholder="Enter company depot or headquarters address (e.g. Adgaon Depot, Nashik)"
                              helperText="Shown as your HQ pin on the Owner Fleet map."
                            />
                          </div>

                          <div className="grid gap-4 sm:grid-cols-3">
                            <div className="sm:col-span-1">
                              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                                First Machine Name <span className="text-rose-600">*</span>
                              </label>
                              <input
                                type="text"
                                value={ownerParams.equipmentName}
                                onChange={(e) =>
                                  setOwnerParams({
                                    ...ownerParams,
                                    equipmentName: e.target.value,
                                  })
                                }
                                placeholder="e.g. Mahindra Arjun 555 DI"
                                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                                Equipment Type
                              </label>
                              <select
                                value={ownerParams.equipmentType}
                                onChange={(e) =>
                                  setOwnerParams({
                                    ...ownerParams,
                                    equipmentType: e.target.value,
                                  })
                                }
                                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                              >
                                <option value="TRACTOR">Tractor</option>
                                <option value="COMBINE_HARVESTER">Combine Harvester</option>
                                <option value="ROTAVATOR">Rotavator</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
                                Availability
                              </label>
                              <select
                                value={ownerParams.equipmentStatus}
                                onChange={(e) =>
                                  setOwnerParams({
                                    ...ownerParams,
                                    equipmentStatus: e.target.value,
                                  })
                                }
                                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                              >
                                <option value="AVAILABLE">Available Now</option>
                                <option value="MAINTENANCE">In Maintenance</option>
                              </select>
                            </div>
                          </div>

                          <AddressLocationInput
                            label="First Machine Address"
                            value={ownerParams.machineAddress}
                            latitude={ownerParams.machineLatitude}
                            longitude={ownerParams.machineLongitude}
                            onChange={({ address, latitude, longitude }) =>
                              setOwnerParams((prev) => ({
                                ...prev,
                                machineAddress: address,
                                machineLatitude: latitude,
                                machineLongitude: longitude,
                              }))
                            }
                            placeholder="Where is this first machine parked? (defaults to HQ if left blank)"
                            helperText="Leave blank to station this machine at your Headquarters."
                            quickAction={
                              ownerParams.headquartersAddress.trim()
                                ? {
                                    label: "Same as HQ Address",
                                    addressValue: ownerParams.headquartersAddress,
                                    onClick: () =>
                                      setOwnerParams((prev) => ({
                                        ...prev,
                                        machineAddress: prev.headquartersAddress,
                                        machineLatitude: prev.hqLatitude,
                                        machineLongitude: prev.hqLongitude,
                                      })),
                                  }
                                : null
                            }
                          />

                          <div className="rounded-xl bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800">
                            After signing in, you can add more machines one by one with each machine&apos;s address inside My Vehicles.
                          </div>
                        </>
                      )}

                      <div className="flex flex-wrap gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setError("");
                            setStep(1);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-4 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                        >
                          <ArrowLeft className="h-4 w-4" />
                          Back
                        </button>
                        <button
                          type="submit"
                          disabled={loading}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {loading
                            ? "Creating Account..."
                            : `Create ${
                                regAccount.role === "FARMER" ? "Farmer" : "Owner"
                              } Account & Continue`}
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Pre-defined Farmers & Owners */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-bold text-stone-900">
                  Pre-defined Accounts (Quick Sign In)
                </h2>
              </div>
              <p className="mt-1 text-xs text-stone-500">
                Click any existing Farmer or Equipment Owner{" "}
                {isLive && isRealDb
                  ? "stored in PostgreSQL"
                  : isLive
                    ? "in the active server session"
                    : "in offline Demo Mode"}{" "}
                to open their dashboard immediately.
              </p>

              {/* Pre-defined Farmers */}
              <div className="mt-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  <Sprout className="h-3.5 w-3.5" />
                  Pre-defined Farmers ({predefinedFarmers.length})
                </div>
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {predefinedFarmers.map((u) => {
                    const primaryFarm = u.farms?.[0];
                    const crop = u.farmerProfile?.crop || primaryFarm?.plots?.[0]?.cropName;
                    const size = u.farmerProfile?.farmSize || primaryFarm?.areaHectares;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => onQuickSignIn(u)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-left transition hover:border-emerald-400 hover:bg-emerald-50/50"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-stone-900">
                            {u.name}
                          </div>
                          <div className="truncate text-xs text-stone-500">
                            {primaryFarm?.name || "Registered Farmer"}
                          </div>
                          {(crop || primaryFarm?.location) && (
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-stone-600">
                              {primaryFarm?.location && (
                                <span className="inline-flex items-center gap-0.5">
                                  <MapPin className="h-3 w-3 text-emerald-600" />
                                  {primaryFarm.location}
                                </span>
                              )}
                              {crop && (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-medium text-emerald-800">
                                  {crop}
                                  {size ? ` · ${size} ha` : ""}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-xs">
                          Sign In
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pre-defined Owners */}
              <div className="mt-5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700">
                  <Tractor className="h-3.5 w-3.5" />
                  Pre-defined Equipment Owners ({predefinedOwners.length})
                </div>
                <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {predefinedOwners.map((u) => {
                    const fleetCount = u.ownedEquipment?.length;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => onQuickSignIn(u)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-left transition hover:border-amber-400 hover:bg-amber-50/50"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-stone-900">
                            {u.name}
                          </div>
                          <div className="truncate text-xs text-stone-500">
                            {u.companyLocation || "Equipment Rental Provider"}
                          </div>
                          {typeof fleetCount === "number" && (
                            <div className="mt-1 text-[11px] font-medium text-amber-800">
                              {fleetCount} {fleetCount === 1 ? "machine" : "machines"} in fleet
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-amber-700 shadow-xs">
                          Sign In
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
