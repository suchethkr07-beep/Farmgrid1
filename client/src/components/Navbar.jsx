import { Link, useLocation } from "react-router-dom";
import {
  Tractor,
  Sprout,
  ShieldAlert,
  LayoutGrid,
  Wifi,
  WifiOff,
  LogIn,
  LogOut,
  Download,
  Truck,
  Sun,
} from "lucide-react";

const BASE_TABS = [
  { to: "/overview", path: "/overview", label: "Overview", icon: LayoutGrid },
  { to: "/farmer", path: "/farmer", label: "Farmer Hub", icon: Sprout },
  { to: "/owner", path: "/owner", label: "Owner Fleet", icon: Tractor },
  { to: "/coordinator", path: "/coordinator", label: "Coordinator Dispatch", icon: ShieldAlert },
];

export function Navbar({
  activeUser,
  users,
  onSelectUser,
  isLive,
  isRealDb = false,
  sunlightMode = false,
  onToggleSunlight,
  isAuthenticated,
  onSignOut,
  canInstall,
  onInstallApp,
}) {
  const location = useLocation();
  const demoSwitchUsers = (users || []).filter((u) => u.role !== "COORDINATOR");
  const tabs =
    activeUser?.role === "OWNER"
      ? [
          BASE_TABS[0],
          BASE_TABS[1],
          BASE_TABS[2],
          {
            to: "/owner?fleet=mine#my-vehicles",
            path: "/owner",
            hash: "#my-vehicles",
            label: "My Vehicles",
            icon: Truck,
          },
          BASE_TABS[3],
        ]
      : BASE_TABS;

  const connectionLabel = !isLive
    ? "Demo Mode"
    : isRealDb
      ? "PostgreSQL"
      : "In-Memory API";

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            to="/overview"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
          >
            <Tractor className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Link
                to="/overview"
                className="text-lg font-bold tracking-tight text-stone-900 hover:text-emerald-700"
              >
                FarmGrid
              </Link>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                  isLive ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                }`}
              >
                {isLive ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                {connectionLabel}
              </span>
            </div>
            <p className="text-xs text-stone-500">Smart Equipment & Plot Dispatch</p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-stone-100 p-1">
          {tabs.map(({ to, path, hash, label, icon: Icon }) => {
            const isVehiclesTab = hash === "#my-vehicles";
            const isActive = isVehiclesTab
              ? location.pathname === "/owner" && location.hash === "#my-vehicles"
              : path === "/owner"
                ? location.pathname === "/owner" && location.hash !== "#my-vehicles"
                : location.pathname === path;

            return (
              <Link
                key={to}
                to={to}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition whitespace-nowrap shrink-0 ${
                  isActive
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          {onToggleSunlight && (
            <button
              type="button"
              onClick={onToggleSunlight}
              aria-pressed={sunlightMode}
              title="Toggle high-contrast Sunlight Mode for outdoor viewing"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <Download className="h-3.5 w-3.5" />
              Install App
            </button>
          )}

          {!isLive && demoSwitchUsers.length > 0 && (
            <>
              <label className="text-xs font-medium text-stone-500" htmlFor="demo-user-select">
                Active Account:
              </label>
              <select
                id="demo-user-select"
                value={activeUser?.id || ""}
                onChange={(e) => {
                  const found = demoSwitchUsers.find((u) => u.id === e.target.value);
                  if (found) onSelectUser(found);
                }}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm font-medium text-stone-800 focus:border-emerald-500 focus:outline-none"
              >
                <option value="">Select Demo Account...</option>
                {demoSwitchUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </>
          )}

          {isAuthenticated && activeUser && (
            <span className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700">
              {activeUser.name} ({activeUser.role})
            </span>
          )}

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <LogIn className="h-3.5 w-3.5" />
            {isAuthenticated ? "Login / New Account" : "Sign In"}
          </Link>

          {isAuthenticated && (
            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
