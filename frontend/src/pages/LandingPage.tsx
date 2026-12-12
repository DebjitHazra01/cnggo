import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Globe,
  HelpCircle,
  MapPin,
  Navigation,
  Route,
  Search,
} from 'lucide-react';
import { CITY_HUB_GROUPS, HIGHWAY_CORRIDORS } from '../data/locations';
import { api, getOfflineCachedStations } from '../services/api';
import { Station } from '../types';

const FEATURED_CITIES = [
  ...CITY_HUB_GROUPS[1].cities.slice(0, 3), // Delhi, Noida, Gurugram
  ...CITY_HUB_GROUPS[0].cities.slice(0, 2), // Kolkata, Howrah
  ...CITY_HUB_GROUPS[2].cities.slice(0, 3), // Mumbai, Pune, Navi Mumbai
  ...CITY_HUB_GROUPS[3].cities.slice(0, 2), // Ahmedabad, Surat
  CITY_HUB_GROUPS[5].cities[0], // Bengaluru
  CITY_HUB_GROUPS[7].cities[1], // Rome
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 22.6599,
    lng: 88.3475,
  });
  const [nearbyStations, setNearbyStations] = useState<Station[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);

  useEffect(() => {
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
    api
      .getNearbyStations({ lat: coords.lat, lng: coords.lng, radius_km: 35, discover: 'auto' })
      .then((res) => setNearbyStations(res.stations.slice(0, 6)))
      .catch(() => {
        const cached = getOfflineCachedStations().stations;
        if (cached.length > 0) setNearbyStations(cached.slice(0, 6));
      });
  }, [coords]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      navigate('/finder');
      return;
    }
    setSearching(true);
    try {
      const geo = await api.geocodeLocation(q);
      if (geo.results.length > 0) {
        const first = geo.results[0];
        navigate(
          `/finder?lat=${first.lat}&lng=${first.lng}&label=${encodeURIComponent(
            first.display_name
          )}`
        );
        return;
      }
    } catch {
      // fallback to text filter in finder
    } finally {
      setSearching(false);
    }
    navigate(`/finder?q=${encodeURIComponent(q)}`);
  };

  const handleUseMyGps = () => {
    if (!navigator.geolocation) {
      navigate('/finder');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        navigate(
          `/finder?lat=${pos.coords.latitude.toFixed(5)}&lng=${pos.coords.longitude.toFixed(
            5
          )}&label=${encodeURIComponent('My GPS Location')}`
        );
      },
      () => navigate('/finder'),
      { timeout: 6000 }
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Centered Hero Utility */}
      <section className="border-b border-slate-200 bg-white pb-12 pt-10 sm:pt-14">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
            <Globe className="h-3.5 w-3.5 text-emerald-600" />
            Worldwide OpenStreetMap + Community CNG Network
          </span>

          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            CNG Pump Near Me —{' '}
            <span className="text-emerald-600">Live Queue & Availability Finder</span>
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Find active CNG pumps near you anywhere in the world. Check community queue times,
            retail rates, highway corridors, and instant directions.
          </p>

          {/* Centered Search Box */}
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto mt-7 flex max-w-2xl items-center gap-2 rounded-xl border border-slate-300 bg-white p-1.5 shadow-sm"
          >
            <div className="relative flex-1">
              <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any city, area, or station worldwide (e.g. Delhi, Pune, Rome)..."
                className="w-full bg-transparent py-2 pl-9 pr-3 text-sm text-slate-900 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              {searching ? 'Finding...' : 'Search'}
            </button>
          </form>

          {/* Action Pills */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleUseMyGps}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Navigation className="h-3.5 w-3.5" />
              Find CNG Pumps Near Me (GPS)
            </button>
            <Link
              to="/highways"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Route className="h-3.5 w-3.5 text-slate-500" />
              Highway Route Corridors
            </Link>
            <Link
              to="/cities"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <Compass className="h-3.5 w-3.5" />
              Explore City Hubs
            </Link>
          </div>

          {/* Nearest CNG Pumps 2x3 Grid */}
          <div className="mt-10 text-left">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Nearest CNG Pumps to You
              </h2>
              <Link
                to="/finder"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                View all nearby <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {nearbyStations.length === 0 ? (
              <div className="surface-card rounded-xl p-6 text-center text-xs text-slate-500">
                Loading nearby CNG pumps...
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {nearbyStations.map((st) => {
                  const statusColor =
                    st.operational_status === 'open'
                      ? 'text-emerald-700'
                      : st.operational_status === 'low_pressure'
                      ? 'text-amber-700'
                      : st.operational_status === 'closed'
                      ? 'text-rose-700'
                      : 'text-slate-600';
                  const statusText =
                    st.operational_status === 'open'
                      ? 'CNG Available'
                      : st.operational_status === 'low_pressure'
                      ? 'Low Pressure'
                      : st.operational_status === 'closed'
                      ? 'Closed'
                      : 'Status Unreported';

                  return (
                    <div
                      key={st.id}
                      onClick={() => navigate(`/stations/${st.id}`)}
                      className="surface-card surface-card-hover cursor-pointer rounded-xl p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="truncate text-sm font-bold text-slate-900">{st.name}</p>
                        <span className="shrink-0 text-xs font-bold text-slate-700 tabular-nums">
                          {st.distance_km !== null && st.distance_km !== undefined
                            ? `${st.distance_km} km`
                            : '—'}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{st.address}</p>

                      <div className="mt-3 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3 tabular-nums">
                          <span className={`font-semibold ${statusColor}`}>{statusText}</span>
                          {st.cng_price_per_kg && (
                            <span className="font-semibold text-slate-700">
                              ₹{st.cng_price_per_kg.toFixed(0)}/kg
                            </span>
                          )}
                          {st.estimated_wait_minutes !== null && (
                            <span className="text-slate-500">~{st.estimated_wait_minutes}m wait</span>
                          )}
                        </div>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${st.latitude},${st.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                        >
                          Directions <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Hub Links */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
              <span>Popular Hubs:</span>
              {CITY_HUB_GROUPS.slice(0, 6).map((g) => {
                const c = g.cities[0];
                return (
                  <Link
                    key={c.name}
                    to={`/finder?lat=${c.lat}&lng=${c.lng}&label=${encodeURIComponent(c.name)}`}
                    className="font-medium text-slate-700 underline decoration-slate-300 hover:text-emerald-700"
                  >
                    {c.name}
                  </Link>
                );
              })}
              <Link to="/cities" className="font-semibold text-blue-600 hover:underline">
                All Cities →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Card Feature Value Strip */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Link to="/finder" className="surface-card surface-card-hover rounded-2xl p-5">
            <Clock className="h-5 w-5 text-blue-600" />
            <h3 className="mt-3 font-display text-sm font-bold text-slate-900">
              Live Queue & Availability
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Check driver-reported queue lengths, waiting times, and station availability before
              driving to the pump.
            </p>
          </Link>

          <Link to="/highways" className="surface-card surface-card-hover rounded-2xl p-5">
            <Route className="h-5 w-5 text-emerald-600" />
            <h3 className="mt-3 font-display text-sm font-bold text-slate-900">
              Highway Route Corridors
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Plan intercity CNG refuelling stops along major expressways and national highways.
            </p>
          </Link>

          <Link to="/calculator" className="surface-card surface-card-hover rounded-2xl p-5">
            <Calculator className="h-5 w-5 text-indigo-600" />
            <h3 className="mt-3 font-display text-sm font-bold text-slate-900">
              Smart Fuel Savings Calculator
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Calculate monthly and annual fuel cost savings with CNG versus petrol or diesel.
            </p>
          </Link>
        </div>
      </section>

      {/* Major City CNG Hubs */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Major City & Global CNG Hubs
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Browse CNG pumps with addresses, operating hours, retail rates, and OpenStreetMap
              discovery.
            </p>
          </div>
          <Link
            to="/cities"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
          >
            View All Cities <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {FEATURED_CITIES.map((city) => (
            <Link
              key={city.name}
              to={`/finder?lat=${city.lat}&lng=${city.lng}&label=${encodeURIComponent(
                `${city.name}, ${city.region}`
              )}`}
              className="surface-card surface-card-hover flex items-center justify-between rounded-xl px-4 py-3.5"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{city.name}</p>
                <p className="text-[11px] text-slate-500">
                  {city.region}
                  {city.avgRate ? ` · ₹${city.avgRate.toFixed(0)}/kg` : ''}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Highway CNG Corridors */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Popular Highway CNG Corridors
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Scan CNG stops along expressways and intercity routes.
            </p>
          </div>
          <Link
            to="/highways"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
          >
            All Corridors <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {HIGHWAY_CORRIDORS.map((c) => (
            <Link
              key={c.id}
              to={`/finder?lat=${c.midpointLat}&lng=${c.midpointLng}&radius=50&label=${encodeURIComponent(
                `${c.name} (${c.highway})`
              )}`}
              className="surface-card surface-card-hover flex items-center justify-between rounded-xl px-4 py-3.5"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{c.name}</p>
                <p className="text-[11px] text-slate-500">
                  {c.highway} · {c.distanceLabel}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          ))}
        </div>
      </section>

      {/* Fuel Savings CTA Banner */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-7 text-white shadow-sm sm:flex-row sm:items-center">
          <div>
            <span className="inline-block rounded bg-white/20 px-2 py-0.5 text-[11px] font-semibold">
              Free Online Tool
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold">
              How much can you save with CNG?
            </h2>
            <p className="mt-1 max-w-xl text-xs text-blue-100">
              Calculate your exact fuel cost savings per kilometre compared to petrol or diesel using
              current city CNG rates.
            </p>
          </div>
          <Link
            to="/calculator"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-white px-5 py-3 text-xs font-bold text-blue-700 hover:bg-blue-50 sm:self-center"
          >
            Open Savings Calculator <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="surface-card rounded-2xl p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <HelpCircle className="h-4 w-4 text-blue-600" /> Frequently Asked Questions
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                How do I find a CNG pump near me anywhere in the world?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Tap "Find CNG Pumps Near Me (GPS)" or search any city in the world. CNGGo queries
                live OpenStreetMap fuel records and ranks nearby pumps by distance, status, and
                reported queue.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                Can I check queue wait times and gas pressure before driving?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Yes. Drivers and station operators share queue lengths, estimated wait times, and
                pressure updates. Baseline/predicted metrics are clearly distinguished from
                live operator confirmations.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                How are newly discovered OpenStreetMap stations verified?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                OSM-imported stations appear immediately with unreported queue/status until drivers
                report availability or station operators and platform administrators verify them.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                Is CNGGo free to use?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Station search, GPS discovery, navigation, and community reporting are completely
                free. Advanced historical analytics and comparisons are available in the Premium
                demonstration tier.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
