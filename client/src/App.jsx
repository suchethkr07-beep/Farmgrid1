import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { api } from "./services/api";
import { DEMO_DATA } from "./data/demoFallback";
import { Navbar } from "./components/Navbar";
import { LandingHero } from "./components/LandingHero";
import { FarmerDashboard } from "./components/FarmerDashboard";
import { OwnerDashboard } from "./components/OwnerDashboard";
import { CoordinatorDashboard } from "./components/CoordinatorDashboard";
import { AuthPage } from "./components/AuthPage";

const STORAGE_KEY = "farmgrid_active_user_id";

function getRoleRoute(role) {
  if (role === "FARMER") return "/farmer";
  if (role === "OWNER") return "/owner";
  if (role === "COORDINATOR") return "/coordinator";
  return "/overview";
}

export default function App() {
  const navigate = useNavigate();
  const savedUserId = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
  const [isLive, setIsLive] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(savedUserId));
  const [users, setUsers] = useState(DEMO_DATA.users);
  const [activeUser, setActiveUser] = useState(() => {
    if (savedUserId) {
      return DEMO_DATA.users.find((u) => u.id === savedUserId) || DEMO_DATA.users[0];
    }
    return DEMO_DATA.users[0];
  });
  const [farms, setFarms] = useState(DEMO_DATA.farms);
  const [equipment, setEquipment] = useState(DEMO_DATA.equipment);
  const [requests, setRequests] = useState(DEMO_DATA.requests);
  const [bookings, setBookings] = useState(DEMO_DATA.bookings);
  const [conflicts, setConflicts] = useState(DEMO_DATA.conflicts);
  const [weatherRisks, setWeatherRisks] = useState(DEMO_DATA.weatherRisks);
  const [toast, setToast] = useState("");
  const [installPrompt, setInstallPrompt] = useState(null);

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

  const loadLive = async (preferredUserId) => {
    try {
      const [u, f, eq, req, bk, cf, wr] = await Promise.all([
        api.demoUsers(),
        api.getFarms(),
        api.getEquipment(),
        api.getRequests(),
        api.getBookings(),
        api.getConflicts(),
        api.getWeatherRisks(),
      ]);
      if (u?.length) {
        setUsers(u);
        const targetId = preferredUserId || localStorage.getItem(STORAGE_KEY);
        const matched = targetId ? u.find((item) => item.id === targetId) : null;
        if (matched) {
          setActiveUser(matched);
          setIsAuthenticated(true);
        } else {
          setActiveUser(u[0]);
        }
      }
      setFarms(f);
      setEquipment(eq);
      setRequests(req);
      setBookings(bk);
      setConflicts(cf);
      setWeatherRisks(wr);
      setIsLive(true);
    } catch {
      setIsLive(false);
    }
  };

  useEffect(() => {
    loadLive(savedUserId);
  }, []);

  const completeSignIn = (user) => {
    setActiveUser(user);
    setIsAuthenticated(true);
    localStorage.setItem(STORAGE_KEY, user.id);
    navigate(getRoleRoute(user.role));
  };

  const handleSelectUser = (user) => {
    completeSignIn(user);
    notify(`Switched account to ${user.name}`);
  };

  const handleLogin = async ({ email, password }) => {
    if (isLive) {
      const user = await api.login({ email, password });
      await loadLive(user.id);
      completeSignIn(user);
      notify(`Signed in as ${user.name}`);
      return;
    }

    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    const expectedPassword = found?.demoPassword || "FarmGridDemo2026!";
    if (!found || password !== expectedPassword) {
      throw new Error("Invalid email or password");
    }
    completeSignIn(found);
    notify(`Signed in as ${found.name}`);
  };

  const handleRegister = async (payload) => {
    if (isLive) {
      const user = await api.register(payload);
      await loadLive(user.id);
      completeSignIn(user);
      notify(`Welcome to FarmGrid, ${user.name}!`);
      return;
    }

    const exists = users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase());
    if (exists) {
      throw new Error("An account with this email already exists");
    }

    const userId = `demo-user-${Date.now()}`;
    const newUser = {
      id: userId,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      demoPassword: payload.password,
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
          latitude: payload.latitude,
          longitude: payload.longitude,
        },
        ...prev,
      ]);
    }

    setUsers((prev) => [newUser, ...prev]);
    completeSignIn(newUser);
    notify(`Account created for ${newUser.name}`);
  };

  const handleSignOut = () => {
    localStorage.removeItem(STORAGE_KEY);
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

  const handleCreateRequest = async (data) => {
    if (isLive) {
      await api.createRequest(data);
      setRequests(await api.getRequests());
    } else {
      setRequests((prev) => [
        {
          id: `req-${Date.now()}`,
          ...data,
          farmer: { name: activeUser.name },
          priorityScore: data.urgency === "CRITICAL" ? 95 : 70,
          status: "PENDING",
        },
        ...prev,
      ]);
    }
    notify("Equipment request submitted");
  };

  const handleUpdateEquipment = async (id, data) => {
    if (isLive) {
      await api.updateEquipment(id, data);
      setEquipment(await api.getEquipment());
    } else {
      setEquipment((prev) => prev.map((item) => (item.id === id ? { ...item, ...data } : item)));
    }
    notify("Equipment status updated");
  };

  const handleCreateEquipment = async (data) => {
    if (isLive) {
      await api.createEquipment(data);
      setEquipment(await api.getEquipment());
    } else {
      setEquipment((prev) => [
        { id: `eq-${Date.now()}`, status: "AVAILABLE", owner: { name: activeUser.name }, ...data },
        ...prev,
      ]);
    }
    notify("Machine registered");
  };

  const handleUpdateBooking = async (id, data) => {
    if (isLive) {
      await api.updateBooking(id, data);
      setBookings(await api.getBookings());
    } else {
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...data } : b)));
    }
    notify("Booking updated");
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
        isAuthenticated={isAuthenticated}
        onSignOut={handleSignOut}
        canInstall={Boolean(installPrompt)}
        onInstallApp={handleInstallApp}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{content}</main>
    </div>
  );

  return (
    <>
      {toastBanner}
      <Routes>
        <Route
          path="/"
          element={
            <Navigate
              to={isAuthenticated ? getRoleRoute(activeUser?.role) : "/login"}
              replace
            />
          }
        />
        <Route
          path="/login"
          element={
            <AuthPage
              initialMode="login"
              users={users}
              isLive={isLive}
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
          element={renderShell(
            <FarmerDashboard
              key={activeUser?.id}
              activeUser={activeUser}
              farms={farms}
              requests={requests}
              onUpdatePlot={handleUpdatePlot}
              onAddPlot={handleAddPlot}
              onCreateRequest={handleCreateRequest}
            />
          )}
        />
        <Route
          path="/owner"
          element={renderShell(
            <OwnerDashboard
              key={activeUser?.id}
              activeUser={activeUser}
              equipment={equipment}
              bookings={bookings}
              onUpdateEquipment={handleUpdateEquipment}
              onCreateEquipment={handleCreateEquipment}
              onUpdateBooking={handleUpdateBooking}
            />
          )}
        />
        <Route
          path="/coordinator"
          element={renderShell(
            <CoordinatorDashboard
              requests={requests}
              conflicts={conflicts}
              equipment={equipment}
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
}
