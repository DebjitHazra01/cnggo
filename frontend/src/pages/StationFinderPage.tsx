import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Compass,
  ExternalLink,
  Globe,
  Heart,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  WifiOff,
} from 'lucide-react';
import { StationMap } from '../components/StationMap';
import {
  DataSourceBadge,
  DemoNoticeBanner,
  FreshnessBadge,
  StatusBadge,
  VerificationBadge,
} from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { api, getOfflineCachedStations } from '../services/api';
import { Station } from '../types';

export const StationFinderPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const initialLat = Number(searchParams.get('lat')) || 22.6599;
  const initialLng = Number(searchParams.get('lng')) || 88.3475;
  const initialRadius = Number(searchParams.get('radius')) || 35;
  const initialLabel = searchParams.get('label');
  const initialQ = searchParams.get('q') || '';

  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  });
  const [gpsStatus, setGpsStatus] = useState<string>(
    initialLabel
      ? `Viewing: ${initialLabel}`
      : 'Global Mode Active — Search any city worldwide or detect GPS'
  );
  const [stations, setStations] = useState<Station[]>([]);
  const [recommended, setRecommended] = useState<Station | null>(null);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);

  // Global city/place search
  const [cityQuery, setCityQuery] = useState(initialLabel || '');
  const [cityResults, setCityResults] = useState<
    Array<{ display_name: string; city: string; country: string; lat: number; lng: number }>
  >([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [discoveryMsg, setDiscoveryMsg] = useState('');

  // Filters
  const [search, setSearch] = useState(initialQ);
  const [statusFilter, setStatusFilter] = useState('all');
  const [radiusKm, setRadiusKm] = useState(initialRadius);
  const [recMode, setRecMode] = useState<'balanced' | 'fastest' | 'closest'>('balanced');

  useEffect(() => {
    const pLat = searchParams.get('lat');
    const pLng = searchParams.get('lng');
    const pLabel = searchParams.get('label');
    const pRadius = searchParams.get('radius');
    const pQ = searchParams.get('q');
    if (pLat && pLng) {
      setCoords({ lat: Number(pLat), lng: Number(pLng) });
      if (pLabel) {
        setGpsStatus(`Viewing: ${pLabel}`);
        setCityQuery(pLabel);
      }
      if (pRadius) setRadiusKm(Number(pRadius));
    }
    if (pQ !== null) setSearch(pQ);
  }, [searchParams]);

  const [loading, setLoading] = useState(true);
  const [usingCache, setUsingCache] = useState(false);
  const [apiError, setApiError] = useState('');
  const [lastSync, setLastSync] = useState<string | null>(null);

  const fetchStations = useCallback(
    async (forceDiscover: 'auto' | 'true' | 'false' = 'auto') => {
      setLoading(true);
      setApiError('');
      try {
        const data = await api.getNearbyStations({
          lat: coords.lat,
          lng: coords.lng,
          radius_km: radiusKm,
          status: statusFilter,
          search,
          mode: recMode,
          discover: forceDiscover,
        });
        setStations(data.stations);
        setRecommended(data.recommended_station);
        if (data.discovered_count && data.discovered_count > 0) {
          setDiscoveryMsg(
            `Discovered ${data.discovered_count} real CNG station(s) from OpenStreetMap in this area.`
          );
        }
        if (data.stations.length > 0) {
          setSelectedStation((prev) =>
            prev && data.stations.some((s) => s.id === prev.id) ? prev : data.stations[0]
          );
        } else {
          setSelectedStation(null);
        }
        setUsingCache(false);
        setLastSync(new Date().toISOString());
      } catch (err) {
        const cached = getOfflineCachedStations();
        setStations(cached.stations);
        setRecommended(cached.stations[0] || null);
        setUsingCache(true);
        setApiError(
          err instanceof Error ? err.message : 'Unable to reach backend API at http://127.0.0.1:5000'
        );
        setLastSync(cached.lastSync);
      } finally {
        setLoading(false);
      }
    },
    [coords, radiusKm, statusFilter, search, recMode]
  );

  useEffect(() => {
    fetchStations('auto');
  }, [fetchStations]);

  const detectGPS = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported by browser; use global city search.');
      return;
    }
    setGpsStatus('Detecting GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDiscoveryMsg('');
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGpsStatus(
          `GPS Active (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
        );
      },
      () => {
        setGpsStatus('Location permission denied; search any city worldwide below.');
      },
      { timeout: 8000 }
    );
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setSearchingCity(true);
    setCityResults([]);
    try {
      const res = await api.geocodeLocation(cityQuery.trim());
      if (res.results.length === 1) {
        selectCity(res.results[0]);
      } else {
        setCityResults(res.results);
        if (res.results.length === 0) {
          setDiscoveryMsg(`No place found for "${cityQuery}". Try a broader city or country name.`);
        }
      }
    } catch {
      setDiscoveryMsg('Global geocoding lookup failed. Check internet connection.');
    } finally {
      setSearchingCity(false);
    }
  };

  const selectCity = (place: {
    display_name: string;
    city: string;
    country: string;
    lat: number;
    lng: number;
  }) => {
    setDiscoveryMsg('');
    setCityResults([]);
    setCityQuery(place.display_name);
    if (radiusKm >= 5000) setRadiusKm(35);
    setCoords({ lat: Number(place.lat.toFixed(5)), lng: Number(place.lng.toFixed(5)) });
    setGpsStatus(`Viewing: ${place.display_name}`);
  };

  const handleMapSearchArea = (lat: number, lng: number) => {
    setDiscoveryMsg('');
    if (radiusKm >= 5000) setRadiusKm(35);
    setCoords({ lat, lng });
    setGpsStatus(`Map area (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
  };

  const handleToggleFav = async (station: Station) => {
    if (!user) return;
    try {
      await api.toggleFavourite(station.id, !station.is_favourite);
      setStations((prev) =>
        prev.map((s) => (s.id === station.id ? { ...s, is_favourite: !s.is_favourite } : s))
      );
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            <Globe className="h-3.5 w-3.5" /> Worldwide CNG Discovery
          </div>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-slate-900">
            CNG Station Finder
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">{gpsStatus}</p>
        </div>

        {/* Global City Search + GPS */}
        <div className="relative flex flex-wrap items-center gap-2">
          <form onSubmit={handleCitySearch} className="flex items-center gap-2">
            <div className="relative">
              <Globe className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Any city worldwide (Delhi, London, Rome, Dhaka...)"
                className="w-64 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-emerald-600 sm:w-80"
              />
            </div>
            <button
              type="submit"
              disabled={searchingCity}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {searchingCity ? 'Finding...' : 'Go'}
            </button>
          </form>

          <button
            type="button"
            onClick={detectGPS}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            Use my GPS
          </button>

          <button
            type="button"
            onClick={() => fetchStations('true')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/30 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Scan Live OSM
          </button>

          {cityResults.length > 1 && (
            <div className="absolute left-0 top-10 z-50 w-full max-w-md rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              {cityResults.map((place, idx) => (
                <button
                  key={`${place.lat}-${place.lng}-${idx}`}
                  type="button"
                  onClick={() => selectCity(place)}
                  className="block w-full rounded-lg px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                >
                  {place.display_name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {discoveryMsg && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span>{discoveryMsg}</span>
          <button onClick={() => setDiscoveryMsg('')} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="surface-card mb-5 grid gap-3 rounded-xl p-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter stations by name, street, or city..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-600 focus:bg-white"
        >
          <option value="all">All statuses</option>
          <option value="open">Open only</option>
          <option value="low_pressure">Low pressure</option>
          <option value="maintenance">Maintenance</option>
          <option value="closed">Closed</option>
          <option value="unknown">Status unreported (OSM)</option>
        </select>

        <select
          value={radiusKm}
          onChange={(e) => setRadiusKm(Number(e.target.value))}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-600 focus:bg-white"
        >
          <option value={10}>Within 10 km</option>
          <option value={25}>Within 25 km</option>
          <option value={35}>Within 35 km</option>
          <option value={50}>Within 50 km</option>
          <option value={20000}>All indexed globally</option>
        </select>

        <select
          value={recMode}
          onChange={(e) => setRecMode(e.target.value as 'balanced' | 'fastest' | 'closest')}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-600 focus:bg-white"
        >
          <option value="balanced">Sort: Best match</option>
          <option value="fastest">Sort: Shortest wait</option>
          <option value="closest">Sort: Nearest</option>
        </select>
      </div>

      {usingCache && (
        <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>
              Offline fallback ({apiError}). Last sync:{' '}
              {lastSync ? new Date(lastSync).toLocaleString() : 'No cached sync yet'}.
            </span>
          </div>
          <button
            type="button"
            onClick={() => fetchStations('auto')}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-amber-300 bg-white px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Recommended Top Match Strip */}
      {recommended && (
        <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3.5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
              <span>Top Match Nearby</span>
              <span className="rounded border border-emerald-200 bg-white px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 tabular-nums">
                Score {recommended.recommendation_score}/100
              </span>
            </div>
            <p className="mt-0.5 font-display text-base font-bold text-slate-900">
              {recommended.name}
            </p>
            <p className="text-xs text-slate-600">{recommended.recommendation_reason}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link
              to={`/stations/${recommended.id}`}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              View details
            </Link>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${recommended.latitude},${recommended.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Navigation className="h-3.5 w-3.5" /> Directions
            </a>
          </div>
        </div>
      )}

      {/* Split Map + Directory List */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5 lg:max-h-[560px] lg:overflow-y-auto lg:pr-1">
          {loading ? (
            <div className="surface-card flex h-48 items-center justify-center rounded-xl">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
            </div>
          ) : stations.length === 0 ? (
            <div className="surface-card rounded-xl p-8 text-center text-sm text-slate-600">
              <p>No CNG stations found within {radiusKm} km of this location yet.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchStations('true')}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Scan OpenStreetMap here
                </button>
                <button
                  type="button"
                  onClick={() => setRadiusKm(20000)}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Show all global stations
                </button>
              </div>
            </div>
          ) : (
            stations.map((station) => {
              const isSelected = selectedStation?.id === station.id;
              return (
                <div
                  key={station.id}
                  onClick={() => setSelectedStation(station)}
                  className={`surface-card cursor-pointer rounded-xl p-4 transition ${
                    isSelected
                      ? 'border-emerald-600 ring-1 ring-emerald-600/30'
                      : 'hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        {station.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                        {station.address}
                      </p>
                    </div>
                    {user && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFav(station);
                        }}
                        className={`rounded-md p-1 transition ${
                          station.is_favourite
                            ? 'text-rose-600'
                            : 'text-slate-400 hover:text-rose-500'
                        }`}
                        aria-label="Toggle Favourite"
                      >
                        <Heart
                          className="h-4 w-4"
                          fill={station.is_favourite ? 'currentColor' : 'none'}
                        />
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={station.operational_status} />
                    <VerificationBadge isVerified={station.is_verified} isDemo={station.is_demo} />
                    <DataSourceBadge source={station.data_source} />
                    <FreshnessBadge freshness={station.freshness} />
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs tabular-nums">
                    <div>
                      <span className="text-[11px] text-slate-500">Distance</span>
                      <p className="font-semibold text-slate-900">
                        {station.distance_km !== null && station.distance_km !== undefined
                          ? `${station.distance_km} km`
                          : '—'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">CNG Rate</span>
                      <p className="font-semibold text-slate-900">
                        {station.cng_price_per_kg !== null && station.cng_price_per_kg !== undefined
                          ? `₹${station.cng_price_per_kg.toFixed(2)}`
                          : '—'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">Queue</span>
                      <p className="font-semibold text-slate-900">
                        {station.queue_length !== null ? `${station.queue_length} veh` : '—'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">Est. Wait</span>
                      <p className="font-semibold text-emerald-700">
                        {station.estimated_wait_minutes !== null
                          ? `~${station.estimated_wait_minutes} min`
                          : 'Unreported'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <Link
                      to={`/stations/${station.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1 rounded-lg border border-slate-200 bg-white py-1.5 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Details & report
                    </Link>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${station.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Navigate
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7">
          <StationMap
            stations={stations}
            userLocation={coords}
            selectedStationId={selectedStation?.id}
            onSelectStation={setSelectedStation}
            onSearchArea={handleMapSearchArea}
            heightClass="h-[560px]"
          />
        </div>
      </div>

      <div className="mt-5">
        <DemoNoticeBanner message="Search any city worldwide or pan the map and click 'Search this map area' to discover real CNG fuel pumps via OpenStreetMap Overpass. Newly imported OpenStreetMap pumps start with unreported queue/status until drivers or operators submit live updates." />
      </div>
    </div>
  );
};
