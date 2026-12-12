import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Globe, MapPin, Search } from 'lucide-react';
import { CITY_HUB_GROUPS } from '../data/locations';
import { api } from '../services/api';

export const CityHubsPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searchingGlobal, setSearchingGlobal] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const navigate = useNavigate();

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CITY_HUB_GROUPS;
    return CITY_HUB_GROUPS.map((g) => ({
      ...g,
      cities: g.cities.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.region.toLowerCase().includes(q) ||
          g.group.toLowerCase().includes(q)
      ),
    })).filter((g) => g.cities.length > 0);
  }, [query]);

  const handleGlobalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchingGlobal(true);
    setGlobalError('');
    try {
      const res = await api.geocodeLocation(query.trim());
      if (res.results.length > 0) {
        const first = res.results[0];
        navigate(
          `/finder?lat=${first.lat}&lng=${first.lng}&label=${encodeURIComponent(
            first.display_name
          )}`
        );
      } else {
        setGlobalError(`No location found for "${query}". Try a city or country name.`);
      }
    } catch {
      setGlobalError('Could not reach global geocoder right now.');
    } finally {
      setSearchingGlobal(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-slate-900">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium text-slate-900">City Hubs</span>
      </div>

      {/* Centered Header */}
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
          <Globe className="h-3.5 w-3.5 text-emerald-600" />
          India & Global CNG Hubs Covered
        </span>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Find CNG Stations by City
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Select a city to view CNG stations, community queue reports, operating hours, retail
          rates, and navigation directions — or search any city worldwide.
        </p>

        <form onSubmit={handleGlobalSearch} className="mt-6 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by city, state, or country (e.g. Pune, Gujarat, Rome)..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-2xs outline-none focus:border-emerald-600"
            />
          </div>
          <button
            type="submit"
            disabled={searchingGlobal || !query.trim()}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {searchingGlobal ? 'Searching...' : 'Search World'}
          </button>
        </form>

        {globalError && <p className="mt-2 text-xs text-rose-600">{globalError}</p>}
      </div>

      {/* Grouped Cities */}
      <div className="mt-12 space-y-10">
        {filteredGroups.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center">
            <p className="text-sm text-slate-600">
              "{query}" is not in the quick hub list above. Search it live worldwide via
              OpenStreetMap:
            </p>
            <button
              type="button"
              onClick={handleGlobalSearch}
              disabled={searchingGlobal}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Globe className="h-4 w-4" />
              {searchingGlobal ? 'Looking up...' : `Find CNG pumps in "${query}"`}
            </button>
          </div>
        ) : (
          filteredGroups.map((group) => (
            <section key={group.group}>
              <div className="mb-3 flex items-center gap-2 border-b border-slate-200 pb-2">
                <MapPin className="h-4 w-4 text-emerald-600" />
                <h2 className="font-display text-sm font-bold text-slate-900">{group.group}</h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {group.cities.map((city) => (
                  <Link
                    key={`${group.group}-${city.name}`}
                    to={`/finder?lat=${city.lat}&lng=${city.lng}&label=${encodeURIComponent(
                      `${city.name}, ${city.region}`
                    )}`}
                    className="surface-card surface-card-hover flex items-center justify-between rounded-xl px-4 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{city.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {city.avgRate ? `Avg ₹${city.avgRate.toFixed(0)}/kg · ` : ''}Live OSM map
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </Link>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
};
