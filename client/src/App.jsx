import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { APIProvider } from "@vis.gl/react-google-maps";
import { api, getAuthToken, setAuthToken } from "./services/api";
import { DEMO_DATA } from "./data/demoFallback";
import { Navbar } from "./components/Navbar";
import { LandingHero } from "./components/LandingHero";
import { FarmerDashboard } from "./components/FarmerDashboard";
import { OwnerDashboard } from "./components/OwnerDashboard";
import { CoordinatorDashboard } from "./components/CoordinatorDashboard";
import { AuthPage } from "./components/AuthPage";

function getRoleRoute(role) {
  if (role === "FARMER") return "/farmer";
  if (role === "OWNER") return "/owner";
  if (role === "COORDINATOR") return "/coordinator";
  return "/overview";
}

export default function App() {
  const navigate = useNavigate();
  const [isLive, setIsLive] = useState(false);
  const [isRealDb, setIsRealDb] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [users, setUsers] = useState(DEMO_DATA.users);
  const [activeUser, setActiveUser] = useState(null);
  const [farms, setFarms] = useState(DEMO_DATA.farms);
  const [equipment, setEquipment] = useState(DEMO_DATA.equipment);
  const [requests, setRequests] = useState(DEMO_DATA.requests);
  const [bookings, setBookings] = useState([]);
  const [conflicts, setConflicts] = useState(DEMO_DATA.conflicts);
  const [weatherRisks, setWeatherRisks] = useState(DEMO_DATA.weatherRisks);
  const [sunlightMode, setSunlightMode] = useState(
    () => typeof window !== "undefined" && localStorage.getItem("farmgrid_sunlight_mode") === "true"
  );
  const [toast, setToast] = useState("");
  const [installPrompt, setInstallPrompt] = useState(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", handleQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", handleQuotaExceeded);
  }, []);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const handleAppInstalled = () => {
      setInstallPrompt(null);
      notify("FarmGrid installed as an app!");
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("sunlight-mode", sunlightMode);
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("farmgrid_sunlight_mode", String(sunlightMode));
    }
  }, [sunlightMode]);

  const handleToggleSunlight = () => {
    setSunlightMode((prev) => !prev);
  };

  useEffect(() => {
    const handleAuthExpired = () => {
      setAuthToken(null);
      setActiveUser(null);
      setIsAuthenticated(false);
      setBookings([]);
      navigate("/login", { replace: true });
      notify("Session expired. Please sign in again.");
    };
    window.addEventListener("farmgrid:auth-expired", handleAuthExpired);
    return () => window.removeEventListener("farmgrid:auth-expired", handleAuthExpired);
  }, [navigate]);

  const loadLive = async (explicitUser = null) => {
    try {
      const [health, u, f, eq, req, cf, wr] = await Promise.all([
        api.health().catch(() => null),
        api.demoUsers(),
        api.getFarms(),
        api.getEquipment(),
        api.getRequests(),
        api.getConflicts(),
        api.getWeatherRisks(),
      ]);

      setUsers((u || []).filter((item) => item.role !== "COORDINATOR"));
      setIsRealDb(Boolean(health?.realDatabase));
      setFarms(f);
      setEquipment(eq);
      setRequests(req);
      setConflicts(cf);
      setWeatherRisks(
        wr && typeof wr === "object" && !Array.isArray(wr)
          ? wr
          : { available: false, message: "Forecast unavailable", forecasts: [] }
      );
      setIsLive(true);

      if (explicitUser) {
        setActiveUser(explicitUser);
        setIsAuthenticated(true);
        if (getAuthToken()) {
          try {
            setBookings(await api.getBookings());
          } catch {
            setBookings([]);
          }
        } else {
          setBookings([]);
        }
      } else if (getAuthToken()) {
        try {
          const meUser = await api.me();
          if (!meUser?.id) {
            throw new Error("Invalid session");
          }
          setActiveUser(meUser);
          setIsAuthenticated(true);
          try {
            setBookings(await api.getBookings());
          } catch {
            setBookings([]);
          }
        } catch {
          setAuthToken(null);
          setActiveUser(null);
          setIsAuthenticated(false);
          setBookings([]);
          navigate("/login", { replace: true });
        }
      } else {
        setActiveUser(null);
        setIsAuthenticated(false);
        setBookings([]);
      }
    } catch {
      setIsLive(false);
      setIsRealDb(false);
      if (!explicitUser) {
        setActiveUser(null);
        setIsAuthenticated(false);
        setBookings([]);
      }
    } finally {
      setAuthReady(true);
    }
  };

  useEffect(() => {
    loadLive();
  }, []);

  const completeSignIn = (user) => {
    setActiveUser(user);
    setIsAuthenticated(true);
    navigate(getRoleRoute(user.role));
  };

  const handleSelectUser = async (user) => {
    if (!user || user.role === "COORDINATOR") {
      notify("Demo sign-in is not allowed for the Coordinator role.");
      return;
    }
    if (isLive) {
      try {
        const session = await api.demoLogin(user.id);
        setAuthToken(session.token);
        await loadLive(session);
        completeSignIn(session);
        notify(`Switched account to ${session.name}`);
      } catch (err) {
        notify(err.message || "Could not switch account");
      }
      return;
    }
    setBookings(DEMO_DATA.bookings);
    completeSignIn(user);
    notify(`Switched account to ${user.name}`);
  };

  const handleLogin = async ({ email, password }) => {
    if (isLive) {
      const user = await api.login({ email, password });
      setAuthToken(user.token);
      await loadLive(user);
      completeSignIn(user);
      notify(`Signed in as ${user.name}`);
      return;
    }

    const found = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    const expectedPassword = found?.demoPassword || "FarmGridDemo2026!";
    if (!found || found.role === "COORDINATOR" || password !== expectedPassword) {
      throw new Error("Invalid email or password");
    }
    setBookings(DEMO_DATA.bookings);
    completeSignIn(found);
    notify(`Signed in as ${found.name}`);
  };

  const handleRegister = async (payload) => {
    if (isLive) {
      const user = await api.register(payload);
      setAuthToken(user.token);
      await loadLive(user);
      completeSignIn(user);
      notify(`Welcome to FarmGrid, ${user.name}!`);
      return;
    }

    const exists = users.some((u) => u.email?.toLowerCase() === payload.email.toLowerCase());
    if (exists) {
      throw new Error("An account with this email already exists");
    }

    const userId = `demo-user-${Date.now()}`;
    const ownerHubAddress =
      payload.headquartersAddress || payload.companyLocation || payload.region || null;
    const ownerHubLat = Number(payload.hqLatitude ?? payload.latitude);
    const ownerHubLng = Number(payload.hqLongitude ?? payload.longitude);
    const machineAddr = payload.machineAddress || ownerHubAddress;
    const machineLat = Number(payload.machineLatitude ?? payload.latitude ?? ownerHubLat);
    const machineLng = Number(payload.machineLongitude ?? payload.longitude ?? ownerHubLng);

    const newUser = {
      id: userId,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      role: payload.role,
      demoPassword: payload.password,
      companyLocation: payload.role === "OWNER" ? ownerHubAddress : null,
      latitude: payload.role === "OWNER" ? ownerHubLat : null,
      longitude: payload.role === "OWNER" ? ownerHubLng : null,
      farmerProfile:
        payload.role === "FARMER"
          ? {
              farmSize: payload.farmSize,
              crop: payload.crop,
              cropStage: payload.cropStage,
              latitude: payload.latitude,
              longitude: payload.longitude,
            }
          : null,
    };

    if (payload.role === "FARMER") {
      const farmId = `demo-farm-${Date.now()}`;
      const plots = [];
      for (let r = 0; r < (payload.gridRows || 2); r += 1) {
        for (let c = 0; c < (payload.gridCols || 2); c += 1) {
          plots.push({
            id: `demo-plot-${Date.now()}-${r}-${c}`,
            farmId,
            rowIndex: r,
            colIndex: c,
            cropName: r === 0 && c === 0 ? payload.crop : null,
            status: r === 0 && c === 0 ? payload.cropStage.toLowerCase() : "idle",
          });
        }
      }
      setFarms((prev) => [
        {
          id: farmId,
          name: payload.farmName,
          location: payload.location,
          latitude: payload.latitude,
          longitude: payload.longitude,
          areaHectares: payload.farmSize,
          ownerId: userId,
          plots,
        },
        ...prev,
      ]);
    } else if (payload.role === "OWNER") {
      setEquipment((prev) => [
        {
          id: `demo-eq-${Date.now()}`,
          ownerId: userId,
          owner: { name: payload.name },
          name: payload.equipmentName,
          type: payload.equipmentType,
          status: payload.equipmentStatus || "AVAILABLE",
          address: machineAddr,
          latitude: machineLat,
          longitude: machineLng,
        },
        ...prev,
      ]);
    }

    setUsers((prev) => [newUser, ...prev]);
    completeSignIn(newUser);
    notify(`Account created for ${newUser.name}`);
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setBookings([]);
    setActiveUser(null);
    setIsAuthenticated(false);
    navigate("/login");
    notify("Signed out");
  };

  const handleUpdatePlot = async (plotId, data) => {
    if (isLive) {
      await api.updatePlot(plotId, data);
      setFarms(await api.getFarms());
    } else {
      setFarms((prev) =>
        prev.map((farm) => ({
          ...farm,
          plots: farm.plots.map((p) => (p.id === plotId ? { ...p, ...data } : p)),
        }))
      );
    }
    notify("Plot updated");
  };

  const handleAddPlot = async (farmId, data) => {
    if (isLive) {
      await api.createPlot(farmId, data);
      setFarms(await api.getFarms());
    } else {
      setFarms((prev) =>
        prev.map((farm) =>
          farm.id === farmId
            ? { ...farm, plots: [...farm.plots, { id: `demo-${Date.now()}`, ...data }] }
            : farm
        )
      );
    }
    notify("New plot added");
  };

  const handleCreateFarm = async (data) => {
    if (isLive) {
      const created = await api.createFarm(data);
      setFarms(await api.getFarms());
      notify(`Added farm "${created.name}"`);
      return created;
    }

    const farmId = `demo-farm-${Date.now()}`;
    const rows = Number(data.gridRows) || 2;
    const cols = Number(data.gridCols) || 2;
    const plots = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        plots.push({
          id: `demo-plot-${Date.now()}-${r}-${c}`,
          farmId,
          rowIndex: r,
          colIndex: c,
          cropName: r === 0 && c === 0 ? data.primaryCrop || null : null,
          status: r === 0 && c === 0 && data.primaryCrop ? "land_preparation" : "idle",
        });
      }
    }
    const created = {
      id: farmId,
      name: data.name,
      location: data.location,
      areaHectares: Number(data.areaHectares) || 2.5,
      latitude: Number(data.latitude),
      longitude: Number(data.longitude),
      ownerId: data.ownerId || activeUser.id,
      plots,
    };
    setFarms((prev) => [created, ...prev]);
    notify(`Added farm "${created.name}"`);
    return created;
  };

  const handleUpdateFarm = async (farmId, data) => {
    if (isLive) {
      await api.updateFarm(farmId, data);
      setFarms(await api.getFarms());
    } else {
      setFarms((prev) =>
        prev.map((farm) => (farm.id === farmId ? { ...farm, ...data } : farm))
      );
    }
    notify("Farm address updated");
  };

  const computeDemoPriority = ({ urgency = "MEDIUM", cropStage = "GROWING" }) => {
    const urg = { LOW: 15, MEDIUM: 35, HIGH: 60, CRITICAL: 80 };
    const stg = { LAND_PREPARATION: 5, SOWING: 10, GROWING: 8, HARVESTING: 15 };
    return Math.min(100, (urg[urgency] || 30) + (stg[cropStage] || 8));
  };

  const handleCreateRequest = async (data) => {
    if (isLive) {
      await api.createRequest(data);
      setRequests(await api.getRequests());
    } else {
      setRequests((prev) => [
        {
          id: `req-${Date.now()}`,
          ...data,
          farmerId: activeUser.id,
          farmer: { name: activeUser.name, farmerProfile: activeUser.farmerProfile },
          priorityScore: computeDemoPriority(data),
          status: "PENDING",
        },
        ...prev,
      ]);
    }
    notify("Equipment request submitted");
  };

  const handleUpdateRequest = async (id, data) => {
    if (isLive) {
      await api.updateRequest(id, data);
      const [reqList, bkList] = await Promise.all([api.getRequests(), api.getBookings()]);
      setRequests(reqList);
      setBookings(bkList);
    } else {
      setRequests((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          const merged = { ...r, ...data };
          if (data.urgency !== undefined || data.cropStage !== undefined) {
            merged.priorityScore = computeDemoPriority(merged);
          }
          return merged;
        })
      );
    }
    notify(data.status === "CANCELLED" ? "Request cancelled" : "Request updated");
  };

  const handleUpdateEquipment = async (id, data) => {
    try {
      if (isLive) {
        await api.updateEquipment(id, data);
        setEquipment(await api.getEquipment());
      } else {
        setEquipment((prev) => prev.map((item) => (item.id === id ? { ...item, ...data } : item)));
      }
      notify("Equipment status updated");
    } catch (err) {
      notify(err.message || "Could not update equipment");
    }
  };

  const handleCreateEquipment = async (data) => {
    if (isLive) {
      await api.createEquipment(data);
      setEquipment(await api.getEquipment());
    } else {
      setEquipment((prev) => [
        {
          id: `eq-${Date.now()}`,
          status: "AVAILABLE",
          hourlyRate: 650,
          ownerId: activeUser.id,
          owner: { id: activeUser.id, name: activeUser.name },
          ...data,
        },
        ...prev,
      ]);
    }
    notify("Machine registered");
  };

  const handleUpdateBooking = async (id, data) => {
    try {
      if (isLive) {
        await api.updateBooking(id, data);
        const [bkList, eqList, reqList] = await Promise.all([
          api.getBookings(),
          api.getEquipment(),
          api.getRequests(),
        ]);
        setBookings(bkList);
        setEquipment(eqList);
        setRequests(reqList);
      } else {
        setBookings((prev) =>
          prev.map((b) => {
            if (b.id !== id) return b;
            const nextStatus = data.status || b.status;
            const keepPhones = nextStatus === "CONFIRMED";
            return {
              ...b,
              ...data,
              paidAt: data.isPaid ? new Date().toISOString() : b.paidAt,
              request: b.request
                ? {
                    ...b.request,
                    farmer: b.request.farmer
                      ? {
                          id: b.request.farmer.id,
                          name: b.request.farmer.name,
                          ...(keepPhones && b.request.farmer.phone
                            ? { phone: b.request.farmer.phone }
                            : {}),
                        }
                      : b.request.farmer,
                  }
                : b.request,
              equipment: b.equipment
                ? {
                    ...b.equipment,
                    owner: b.equipment.owner
                      ? {
                          id: b.equipment.owner.id,
                          name: b.equipment.owner.name,
                          ...(keepPhones && b.equipment.owner.phone
                            ? { phone: b.equipment.owner.phone }
                            : {}),
                        }
                      : b.equipment.owner,
                  }
                : b.equipment,
            };
          })
        );
        if (data.status === "CANCELLED" || data.status === "COMPLETED") {
          const target = bookings.find((b) => b.id === id);
          if (target?.equipmentId) {
            setEquipment((prev) =>
              prev.map((m) =>
                m.id === target.equipmentId && m.status === "BOOKED"
                  ? { ...m, status: "AVAILABLE" }
                  : m
              )
            );
          }
        }
      }
      notify("Booking updated");
    } catch (err) {
      notify(err.message || "Could not update booking");
      throw err;
    }
  };

  const handleAcceptRequest = async (reqItem, equipmentId) => {
    const chosen = equipment.find((m) => m.id === equipmentId);
    if (!chosen) return;
    try {
      if (isLive) {
        await api.createBooking({
          requestId: reqItem.id,
          equipmentId,
          startTime: reqItem.startTime,
          endTime: reqItem.endTime,
          status: "CONFIRMED",
        });
        const [bkList, reqList, eqList] = await Promise.all([
          api.getBookings(),
          api.getRequests(),
          api.getEquipment(),
        ]);
        setBookings(bkList);
        setRequests(reqList);
        setEquipment(eqList);
      } else {
        const reqAlreadyConfirmed = bookings.some(
          (b) =>
            b.requestId === reqItem.id &&
            (b.status === "CONFIRMED" || b.status === "ACTIVE")
        );
        if (reqAlreadyConfirmed) {
          throw new Error("This request already has a confirmed booking");
        }
        const sMs = new Date(reqItem.startTime).getTime();
        const eMs = new Date(reqItem.endTime).getTime();
        const overlap = bookings.some(
          (b) =>
            b.equipmentId === chosen.id &&
            (b.status === "CONFIRMED" || b.status === "ACTIVE") &&
            new Date(b.startTime).getTime() < eMs &&
            new Date(b.endTime).getTime() > sMs
        );
        if (overlap) {
          throw new Error(
            `Double booking blocked: ${chosen.name} is already booked during this time window`
          );
        }

        const hours = Math.max(1, (eMs - sMs) / 3600000);
        const rate = Number(chosen.hourlyRate) || 650;
        const farmerObj = users.find((u) => u.id === reqItem.farmerId);
        const ownerObj = users.find((u) => u.id === chosen.ownerId);
        setBookings((prev) => [
          {
            id: `bk-${Date.now()}`,
            requestId: reqItem.id,
            equipmentId: chosen.id,
            request: {
              ...reqItem,
              farmer: {
                id: reqItem.farmerId,
                name: reqItem.farmer?.name || farmerObj?.name || "Farmer",
                ...(farmerObj?.phone ? { phone: farmerObj.phone } : {}),
              },
            },
            equipment: {
              ...chosen,
              owner: {
                id: chosen.ownerId,
                name: chosen.owner?.name || ownerObj?.name || "Equipment Owner",
                ...(ownerObj?.phone ? { phone: ownerObj.phone } : {}),
              },
            },
            startTime: reqItem.startTime,
            endTime: reqItem.endTime,
            travelTime: 25,
            bufferTime: 30,
            totalCost: Math.round(hours * rate),
            isPaid: false,
            paidAt: null,
            status: "CONFIRMED",
          },
          ...prev,
        ]);
        setRequests((prev) =>
          prev.map((r) => (r.id === reqItem.id ? { ...r, status: "SCHEDULED" } : r))
        );
        setEquipment((prev) =>
          prev.map((m) => (m.id === chosen.id ? { ...m, status: "BOOKED" } : m))
        );
      }
      notify(`Confirmed ${chosen.name} for ${reqItem.farmer?.name || "farmer"}`);
    } catch (err) {
      notify(err.message || "Could not assign machine");
      throw err;
    }
  };

  const handleDeclineRequest = async (reqItem, reason = "") => {
    const declineNote = reason.trim()
      ? `${reqItem.notes ? `${reqItem.notes} — ` : ""}[Declined by owner: ${reason.trim()}]`
      : reqItem.notes
        ? `${reqItem.notes} — [Declined by owner]`
        : "[Declined by owner]";
    try {
      if (isLive) {
        await api.updateRequest(reqItem.id, { status: "CANCELLED", notes: declineNote });
        setRequests(await api.getRequests());
      } else {
        setRequests((prev) =>
          prev.map((r) =>
            r.id === reqItem.id ? { ...r, status: "CANCELLED", notes: declineNote } : r
          )
        );
      }
      notify(`Rejected request from ${reqItem.farmer?.name || "farmer"}`);
    } catch (err) {
      notify(err.message || "Could not reject request");
      throw err;
    }
  };

  const handleResolveConflict = async (id, data) => {
    if (isLive) {
      await api.resolveConflict(id, data);
      const [cf, req, bk] = await Promise.all([api.getConflicts(), api.getRequests(), api.getBookings()]);
      setConflicts(cf);
      setRequests(req);
      setBookings(bk);
    } else {
      setConflicts((prev) =>
        prev.map((c) => (c.id === id ? { ...c, resolved: true, resolution: data.resolution } : c))
      );
    }
    notify("Conflict resolved & machine reallocated");
  };

  const toastBanner = toast && (
    <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
      {toast}
    </div>
  );

  const renderShell = (content) => (
    <div className="min-h-screen bg-stone-50">
      <Navbar
        activeUser={activeUser}
        users={users}
        onSelectUser={handleSelectUser}
        isLive={isLive}
        isRealDb={isRealDb}
        sunlightMode={sunlightMode}
        onToggleSunlight={handleToggleSunlight}
        isAuthenticated={isAuthenticated}
        onSignOut={handleSignOut}
        canInstall={Boolean(installPrompt)}
        onInstallApp={handleInstallApp}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{content}</main>
    </div>
  );

  const requireAuthElement = (element) => {
    if (!authReady) {
      return renderShell(
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600">
          Restoring session...
        </div>
      );
    }
    if (!isAuthenticated || !activeUser) {
      return <Navigate to="/login" replace />;
    }
    return renderShell(element);
  };

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const appTree = (
    <>
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{" "}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{" "}
            for instructions to update your account.
          </span>
        </div>
      )}
      {toastBanner}
      <Routes>
        <Route
          path="/"
          element={
            !authReady ? (
              renderShell(
                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600">
                  Restoring session...
                </div>
              )
            ) : (
              <Navigate
                to={isAuthenticated && activeUser ? getRoleRoute(activeUser.role) : "/login"}
                replace
              />
            )
          }
        />
        <Route
          path="/login"
          element={
            <AuthPage
              initialMode="login"
              users={users}
              isLive={isLive}
              isRealDb={isRealDb}
              sunlightMode={sunlightMode}
              onToggleSunlight={handleToggleSunlight}
              onLogin={handleLogin}
              onRegister={handleRegister}
              onQuickSignIn={handleSelectUser}
              onModeChange={(nextMode) => navigate(nextMode === "register" ? "/register" : "/login")}
              canInstall={Boolean(installPrompt)}
              onInstallApp={handleInstallApp}
            />
          }
        />
        <Route
          path="/register"
          element={
            <AuthPage
              initialMode="register"
              users={users}
              isLive={isLive}
              isRealDb={isRealDb}
              sunlightMode={sunlightMode}
              onToggleSunlight={handleToggleSunlight}
              onLogin={handleLogin}
              onRegister={handleRegister}
              onQuickSignIn={handleSelectUser}
              onModeChange={(nextMode) => navigate(nextMode === "register" ? "/register" : "/login")}
              canInstall={Boolean(installPrompt)}
              onInstallApp={handleInstallApp}
            />
          }
        />
        <Route
          path="/overview"
          element={renderShell(
            <LandingHero
              stats={{
                farms: farms.length,
                equipment: equipment.length,
                requests: requests.length,
                openConflicts: conflicts.filter((c) => !c.resolved).length,
              }}
            />
          )}
        />
        <Route
          path="/farmer"
          element={requireAuthElement(
            <FarmerDashboard
              key={activeUser?.id}
              activeUser={activeUser}
              farms={farms}
              equipment={equipment}
              requests={requests}
              bookings={bookings}
              weatherRisks={weatherRisks}
              isLive={isLive}
              onNotify={notify}
              onUpdatePlot={handleUpdatePlot}
              onAddPlot={handleAddPlot}
              onCreateFarm={handleCreateFarm}
              onUpdateFarm={handleUpdateFarm}
              onCreateRequest={handleCreateRequest}
              onUpdateRequest={handleUpdateRequest}
              onUpdateBooking={handleUpdateBooking}
            />
          )}
        />
        <Route
          path="/owner"
          element={requireAuthElement(
            <OwnerDashboard
              key={activeUser?.id}
              activeUser={activeUser}
              equipment={equipment}
              bookings={bookings}
              requests={requests}
              farms={farms}
              onNotify={notify}
              onUpdateEquipment={handleUpdateEquipment}
              onCreateEquipment={handleCreateEquipment}
              onUpdateBooking={handleUpdateBooking}
              onAcceptRequest={handleAcceptRequest}
              onDeclineRequest={handleDeclineRequest}
            />
          )}
        />
        <Route
          path="/coordinator"
          element={requireAuthElement(
            <CoordinatorDashboard
              requests={requests}
              conflicts={conflicts}
              equipment={equipment}
              farms={farms}
              weatherRisks={weatherRisks}
              onResolveConflict={handleResolveConflict}
            />
          )}
        />
        <Route
          path="*"
          element={renderShell(
            <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center shadow-xs">
              <h1 className="text-2xl font-bold text-stone-900">Page not found</h1>
              <p className="mt-2 text-sm text-stone-600">
                The page you requested does not exist on FarmGrid.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <Link
                  to="/overview"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Go to Overview
                </Link>
                <Link
                  to="/login"
                  className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                >
                  Sign In
                </Link>
              </div>
            </div>
          )}
        />
      </Routes>
    </>
  );

  if (mapsApiKey) {
    return (
      <APIProvider apiKey={mapsApiKey} libraries={["marker", "places"]} language="en" region="IN">
        {appTree}
      </APIProvider>
    );
  }

  return appTree;
}
