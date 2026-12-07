import { Link, NavLink } from "react-router-dom";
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
} from "lucide-react";

const TABS = [
  { to: "/overview", label: "Overview", icon: LayoutGrid },
  { to: "/farmer", label: "Farmer Hub", icon: Sprout },
  { to: "/owner", label: "Owner Fleet", icon: Tractor },
  { to: "/coordinator", label: "Coordinator Dispatch", icon: ShieldAlert },
];

export function Navbar({
  activeUser,
  users,
  onSelectUser,
  isLive,
  isAuthenticated,
  onSignOut,
  canInstall,
  onInstallApp,
}) {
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
                {isLive ? "Live API" : "Demo Mode"}
              </span>
            </div>
            <p className="text-xs text-stone-500">Smart Equipment & Plot Dispatch</p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-stone-100 p-1">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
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

          <label className="text-xs font-medium text-stone-500" htmlFor="demo-user-select">
            Active Account:
          </label>
          <select
            id="demo-user-select"
            value={activeUser?.id || ""}
            onChange={(e) => {
              const found = users.find((u) => u.id === e.target.value);
              if (found) onSelectUser(found);
            }}
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm font-medium text-stone-800 focus:border-emerald-500 focus:outline-none"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>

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
