import React from 'react';
import { CheckCircle2, Clock, MapPin, Navigation } from 'lucide-react';
import { Station } from '../types';

interface HeroPreviewProps {
  stations?: Station[];
}

export const HeroIllustration: React.FC<HeroPreviewProps> = ({ stations = [] }) => {
  const sampleList = stations.slice(0, 3);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
        <div>
          <p className="text-xs font-semibold text-slate-900">Nearby Pump Queue Snapshot</p>
          <p className="text-[11px] text-slate-500">Kolkata / Howrah & Mumbai Corridors</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          Live Directory
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        {(sampleList.length > 0
          ? sampleList
          : [
              {
                id: 1,
                name: 'IOCL Diesofill (I-438) CNG Station - Bally',
                address: 'NH 2, Bypass Delhi Rd, Bally, Howrah',
                distance_km: 1.3,
                estimated_wait_minutes: 10,
                queue_length: 4,
                cng_price_per_kg: 105.0,
                is_verified: true,
              },
              {
                id: 2,
                name: 'Amar Service Station (BPCL / BGCL) - Sinthee More',
                address: '277/2, B.T. Road, Baranagar, Kolkata',
                distance_km: 4.3,
                estimated_wait_minutes: 14,
                queue_length: 6,
                cng_price_per_kg: 103.0,
                is_verified: true,
              },
              {
                id: 5,
                name: 'Debi CNG Station (BGCL) - Salt Lake Sector 1',
                address: 'Plot 12, DD Block, Sector 1, Bidhannagar',
                distance_km: 10.2,
                estimated_wait_minutes: 8,
                queue_length: 3,
                cng_price_per_kg: 105.0,
                is_verified: true,
              },
            ]
        ).map((st, idx) => (
          <div
            key={st.id}
            className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
              idx === 0
                ? 'border-emerald-200 bg-emerald-50/40'
                : 'border-slate-200 bg-slate-50/60'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs font-semibold text-slate-900">{st.name}</p>
                {st.is_verified && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                )}
              </div>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
                <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                {st.address}
              </p>
            </div>

            <div className="shrink-0 text-right tabular-nums">
              <p className="text-xs font-bold text-slate-900">
                {st.cng_price_per_kg !== null && st.cng_price_per_kg !== undefined
                  ? `₹${st.cng_price_per_kg.toFixed(2)}/kg`
                  : st.estimated_wait_minutes !== null && st.estimated_wait_minutes !== undefined
                  ? `~${st.estimated_wait_minutes} min`
                  : 'N/A'}
              </p>
              <p className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-slate-500">
                <Clock className="h-3 w-3" />
                {st.estimated_wait_minutes !== null && st.estimated_wait_minutes !== undefined
                  ? `~${st.estimated_wait_minutes}m`
                  : `${st.queue_length ?? 0} veh`}
                {st.distance_km ? ` · ${st.distance_km} km` : ''}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
        <span>Scored by distance, queue & freshness</span>
        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
          <Navigation className="h-3.5 w-3.5" /> One-tap Maps routing
        </span>
      </div>
    </div>
  );
};
