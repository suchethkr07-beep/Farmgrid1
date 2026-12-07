import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sprout, Tractor, ShieldAlert, CloudRain, Calculator } from "lucide-react";

export function LandingHero({ stats }) {
  const [acres, setAcres] = useState(10);
  const [daysPerSeason, setDaysPerSeason] = useState(6);

  const estimatedRentalCost = acres * daysPerSeason * 950;
  const ownerMonthlyRevenue = daysPerSeason * 3 * 3200;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-stone-900 p-8 text-white shadow-lg sm:p-12">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-700/60 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-100">
            Weather-Aware Agricultural Dispatch
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Right machine, right plot, before the rain hits.
          </h1>
          <p className="text-base text-emerald-100/90 sm:text-lg">
            FarmGrid connects smallholder farmers, machinery owners, and regional dispatchers with
            priority-scored bookings, live breakdown reallocation, and 2D plot tracking.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-emerald-900 shadow hover:bg-emerald-50"
            >
              Sign In / Create Account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/farmer"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-800/60 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700/70"
            >
              Open Farmer Hub
            </Link>
            <Link
              to="/coordinator"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-800/60 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700/70"
            >
              Coordinator Dispatch
            </Link>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-emerald-700/60 pt-6 sm:grid-cols-4">
          <div>
            <div className="text-2xl font-bold">{stats.farms}</div>
            <div className="text-xs text-emerald-200">Registered Farms</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{stats.equipment}</div>
            <div className="text-xs text-emerald-200">Tracked Machines</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{stats.requests}</div>
            <div className="text-xs text-emerald-200">Active Requests</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-amber-300">{stats.openConflicts}</div>
            <div className="text-xs text-emerald-200">Open Conflicts</div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <Link
          to="/farmer"
          className="block rounded-2xl border border-stone-200 bg-white p-6 shadow-xs transition hover:border-emerald-400 hover:shadow-md"
        >
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Sprout className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold">Farmer Hub</h3>
          <p className="mt-1.5 text-sm text-stone-600">
            Manage your 2D farm plot grid, update crop stages, and submit priority-scored machinery requests.
          </p>
        </Link>

        <Link
          to="/owner"
          className="block rounded-2xl border border-stone-200 bg-white p-6 shadow-xs transition hover:border-emerald-400 hover:shadow-md"
        >
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Tractor className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold">Owner Fleet</h3>
          <p className="mt-1.5 text-sm text-stone-600">
            Toggle tractor and harvester availability, flag maintenance or breakdowns, and confirm bookings.
          </p>
        </Link>

        <Link
          to="/coordinator"
          className="block rounded-2xl border border-stone-200 bg-white p-6 shadow-xs transition hover:border-emerald-400 hover:shadow-md"
        >
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold">Coordinator Dispatch</h3>
          <p className="mt-1.5 text-sm text-stone-600">
            Resolve time overlaps and broken-tractor alerts with one-click fleet reallocation and weather tracking.
          </p>
        </Link>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 text-stone-900">
          <Calculator className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-semibold">Seasonal Equipment Sharing Estimator</h2>
        </div>
        <p className="mt-1 text-sm text-stone-500">
          Adjust farm size and seasonal usage days to estimate farmer rental spend vs. owner utilization revenue.
        </p>

        <div className="mt-5 grid gap-6 md:grid-cols-3">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm font-medium">
                <span>Farm Area</span>
                <span className="text-emerald-700">{acres} acres</span>
              </div>
              <input
                type="range"
                min="2"
                max="50"
                value={acres}
                onChange={(e) => setAcres(Number(e.target.value))}
                className="mt-2 w-full accent-emerald-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm font-medium">
                <span>Active Field Days / Season</span>
                <span className="text-emerald-700">{daysPerSeason} days</span>
              </div>
              <input
                type="range"
                min="2"
                max="25"
                value={daysPerSeason}
                onChange={(e) => setDaysPerSeason(Number(e.target.value))}
                className="mt-2 w-full accent-emerald-600"
              />
            </div>
          </div>

          <div className="rounded-xl bg-emerald-50 p-4">
            <div className="text-xs font-medium uppercase tracking-wide text-emerald-700">
              Est. Farmer Rental Cost
            </div>
            <div className="mt-1 text-2xl font-bold text-emerald-950">
              ₹{estimatedRentalCost.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-emerald-800">
              Avoids upfront tractor purchase while securing peak-window access.
            </p>
          </div>

          <div className="rounded-xl bg-stone-100 p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-stone-600">
              <CloudRain className="h-3.5 w-3.5" /> Est. Owner Fleet Revenue
            </div>
            <div className="mt-1 text-2xl font-bold text-stone-900">
              ₹{ownerMonthlyRevenue.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-stone-600">
              Assumes 3 neighboring farms served per machine cycle.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
