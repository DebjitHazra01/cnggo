import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Navigation, Route } from 'lucide-react';
import { HIGHWAY_CORRIDORS } from '../data/locations';

export const HighwaysPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
          <Route className="h-4 w-4" /> Intercity & Expressway Planning
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          Highway CNG Route Corridors
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Explore major intercity highway corridors and scan live OpenStreetMap CNG refuelling
          points along each route before starting long trips.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {HIGHWAY_CORRIDORS.map((corridor) => (
          <div
            key={corridor.id}
            className="surface-card surface-card-hover flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {corridor.highway}
                </span>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {corridor.distanceLabel}
                </span>
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                {corridor.name}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {corridor.description}
              </p>
            </div>

            <Link
              to={`/finder?lat=${corridor.midpointLat}&lng=${corridor.midpointLng}&radius=50&label=${encodeURIComponent(
                `${corridor.name} (${corridor.highway})`
              )}`}
              className="mt-5 inline-flex items-center justify-between rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <span className="inline-flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5" /> Explore corridor pumps
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
};
