import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Compass,
  Heart,
  History,
  MapPin,
  MessageSquare,
  Navigation,
} from 'lucide-react';
import { StationMap } from '../components/StationMap';
import { FreshnessBadge, StatusBadge, VerificationBadge } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { api, getRecentlyViewedStations } from '../services/api';
import { DriverReport, Station } from '../types';

export const DriverDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 22.6599,
    lng: 88.3475,
  });
  const [nearby, setNearby] = useState<Station[]>([]);
  const [favourites, setFavourites] = useState<Station[]>([]);
  const [reports, setReports] = useState<DriverReport[]>([]);
  const [recentStations, setRecentStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setRecentStations(getRecentlyViewedStations());
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          setCoords({
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          }),
        () => {}
      );
    }
  }, []);

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      try {
        const [nearRes, favRes, repRes] = await Promise.all([
          api.getNearbyStations({ lat: coords.lat, lng: coords.lng, radius_km: 5000 }),
          api.getFavourites(),
          api.getReports(),
        ]);
        setNearby(nearRes.stations);
        setFavourites(favRes.stations);
        setReports(repRes.reports.slice(0, 6));
      } catch {
        // handled via empty states
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, [coords]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="surface-card mb-6 flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Driver Workspace · {user?.vehicle_type || 'CNG Vehicle'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            Active coordinates: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
            {user?.vehicle_number ? ` · Vehicle ${user.vehicle_number}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/finder"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Compass className="h-4 w-4" /> Station finder
          </Link>
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <BarChart3 className="h-4 w-4 text-slate-500" /> Fuel analytics
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card rounded-xl p-4">
          <span className="text-xs text-slate-500">Available Station Listings</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {nearby.length}
          </p>
          <span className="text-[11px] text-emerald-700">Indexed in directory</span>
        </div>
        <div className="surface-card rounded-xl p-4">
          <span className="text-xs text-slate-500">Favourite Stations</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {favourites.length}
          </p>
          <span className="text-[11px] text-slate-500">Saved for quick access</span>
        </div>
        <div className="surface-card rounded-xl p-4">
          <span className="text-xs text-slate-500">Recently Viewed</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {recentStations.length}
          </p>
          <span className="text-[11px] text-slate-500">Cached offline locally</span>
        </div>
        <div className="surface-card rounded-xl p-4">
          <span className="text-xs text-slate-500">Current Plan</span>
          <p className="mt-1 font-display text-2xl font-bold uppercase text-emerald-700">
            {user?.subscription_tier || 'free'}
          </p>
          <Link to="/pricing" className="text-[11px] font-medium text-slate-600 hover:underline">
            Manage subscription →
          </Link>
        </div>
      </div>

      {/* Map + Nearby List */}
      <div className="mb-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <StationMap stations={nearby} userLocation={coords} heightClass="h-[380px]" />
        </div>

        <div className="surface-card rounded-2xl p-5 lg:col-span-5">
          <h2 className="mb-3 font-display text-base font-bold text-slate-900">
            Nearest Recommended Pumps
          </h2>
          {loading ? (
            <p className="text-xs text-slate-500">Loading nearby stations...</p>
          ) : (
            <div className="max-h-[320px] space-y-2.5 overflow-y-auto pr-1">
              {nearby.slice(0, 5).map((st) => (
                <div
                  key={st.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/stations/${st.id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-emerald-700"
                    >
                      {st.name}
                    </Link>
                    <StatusBadge status={st.operational_status} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                    <span>
                      {st.distance_km ?? '—'} km ·{' '}
                      {st.cng_price_per_kg !== null && st.cng_price_per_kg !== undefined
                        ? `₹${st.cng_price_per_kg.toFixed(2)}/kg · `
                        : ''}
                      <strong className="text-slate-900">
                        {st.estimated_wait_minutes !== null
                          ? `~${st.estimated_wait_minutes}m wait`
                          : 'Unavailable'}
                      </strong>
                    </span>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${st.latitude},${st.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700"
                    >
                      <Navigation className="h-3 w-3" /> Navigate
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3 Columns */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Heart className="h-4 w-4 text-rose-600" />
            <h2 className="font-display text-base font-bold text-slate-900">Favourite Stations</h2>
          </div>
          {favourites.length === 0 ? (
            <p className="text-xs text-slate-500">
              No saved stations yet. Tap the heart icon in Station Finder.
            </p>
          ) : (
            <div className="space-y-2.5">
              {favourites.map((st) => (
                <Link
                  key={st.id}
                  to={`/stations/${st.id}`}
                  className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-slate-300"
                >
                  <p className="text-xs font-semibold text-slate-900">{st.name}</p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <StatusBadge status={st.operational_status} />
                    <FreshnessBadge freshness={st.freshness} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <History className="h-4 w-4 text-slate-500" />
            <h2 className="font-display text-base font-bold text-slate-900">Recently Viewed</h2>
          </div>
          {recentStations.length === 0 ? (
            <p className="text-xs text-slate-500">
              Stations you inspect will appear here for quick offline access.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentStations.map((st) => (
                <Link
                  key={st.id}
                  to={`/stations/${st.id}`}
                  className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-slate-300"
                >
                  <p className="text-xs font-semibold text-slate-900">{st.name}</p>
                  <div className="mt-1.5">
                    <VerificationBadge isVerified={st.is_verified} isDemo={st.is_demo} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-600" />
            <h2 className="font-display text-base font-bold text-slate-900">Recent Reports</h2>
          </div>
          <div className="space-y-2.5">
            {reports.map((r) => (
              <Link
                key={r.id}
                to={`/stations/${r.station_id}`}
                className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-slate-300"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{r.station_name}</span>
                  <span className="font-medium text-emerald-700 tabular-nums">
                    {r.estimated_wait_minutes}m wait
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {r.reporter_name} · Queue {r.queue_length}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
