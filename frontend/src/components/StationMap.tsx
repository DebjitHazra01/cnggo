import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Search } from 'lucide-react';
import { Station } from '../types';

interface StationMapProps {
  stations: Station[];
  userLocation: { lat: number; lng: number } | null;
  selectedStationId?: number | null;
  onSelectStation?: (station: Station) => void;
  onSearchArea?: (lat: number, lng: number) => void;
  heightClass?: string;
}

const statusColorMap: Record<string, string> = {
  open: '#059669',
  low_pressure: '#d97706',
  maintenance: '#0284c7',
  closed: '#e11d48',
  unknown: '#64748b',
};

export const StationMap: React.FC<StationMapProps> = ({
  stations,
  userLocation,
  selectedStationId,
  onSelectStation,
  onSearchArea,
  heightClass = 'h-[460px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : [22.6599, 88.3475];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 12,
      zoomControl: true,
    });

    const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
    if (mapboxToken) {
      L.tileLayer(
        `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=${mapboxToken}`,
        {
          attribution: '© Mapbox © OpenStreetMap',
          tileSize: 512,
          zoomOffset: -1,
        }
      ).addTo(map);
    } else {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);
    }

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => map.invalidateSize(), 200);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userLocation) return;
    map.setView([userLocation.lat, userLocation.lng], 12, { animate: true });
  }, [userLocation?.lat, userLocation?.lng]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (userLocation) {
      const userMarker = L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        color: '#ffffff',
        weight: 3,
        fillColor: '#2563eb',
        fillOpacity: 1,
      }).bindPopup(
        `<div style="font-size:12px;color:#0f172a;"><strong>Search Center / GPS</strong><br/>${userLocation.lat.toFixed(
          4
        )}, ${userLocation.lng.toFixed(4)}</div>`
      );
      userMarker.addTo(layer);
    }

    stations.forEach((station) => {
      const color = statusColorMap[station.operational_status] || '#64748b';
      const isSelected = station.id === selectedStationId;

      const marker = L.circleMarker([station.latitude, station.longitude], {
        radius: isSelected ? 11 : 8,
        color: '#ffffff',
        weight: isSelected ? 3 : 2,
        fillColor: color,
        fillOpacity: 1,
      });

      const waitLabel =
        station.estimated_wait_minutes !== null
          ? `~${station.estimated_wait_minutes} min (est.)`
          : 'Unreported';
      const rateLabel =
        station.cng_price_per_kg !== null && station.cng_price_per_kg !== undefined
          ? `₹${station.cng_price_per_kg.toFixed(2)}/kg`
          : 'Rate N/A';

      const popupHtml = `
        <div style="min-width:210px;font-family:Inter,sans-serif;color:#0f172a;">
          <div style="font-weight:700;font-size:13px;margin-bottom:4px;">${station.name}</div>
          <div style="font-size:11px;color:#475569;margin-bottom:6px;">${station.address}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:11px;margin-bottom:6px;">
            <span style="color:${color};font-weight:600;text-transform:uppercase;">${station.operational_status.replace(
              '_',
              ' '
            )}</span>
            <span style="color:#cbd5e1;">•</span>
            <span style="color:#0f172a;font-weight:600;">${rateLabel}</span>
            <span style="color:#cbd5e1;">•</span>
            <span style="color:#334155;">Wait: ${waitLabel}</span>
          </div>
          <div style="font-size:11px;color:#64748b;">
            ${station.is_verified ? 'Verified Location' : 'Community / OSM Pin'}
          </div>
          <div style="margin-top:8px;">
            <a href="https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${
        station.longitude
      }" target="_blank" rel="noreferrer" style="color:#059669;font-size:11px;font-weight:600;text-decoration:none;">
              Open in Google Maps →
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        if (onSelectStation) onSelectStation(station);
      });
      marker.addTo(layer);

      if (isSelected) {
        map.panTo([station.latitude, station.longitude], { animate: true });
      }
    });
  }, [stations, userLocation, selectedStationId, onSelectStation]);

  const handleSearchHere = () => {
    if (!mapRef.current || !onSearchArea) return;
    const center = mapRef.current.getCenter();
    onSearchArea(Number(center.lat.toFixed(5)), Number(center.lng.toFixed(5)));
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {onSearchArea && (
        <button
          type="button"
          onClick={handleSearchHere}
          className="absolute right-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur hover:bg-white"
        >
          <Search className="h-3.5 w-3.5 text-emerald-600" />
          Search this map area
        </button>
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-3 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-white bg-blue-600 shadow-2xs" /> Center
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Open
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Low Pressure
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Maintenance
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Closed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-500" /> Unreported
        </span>
      </div>
    </div>
  );
};
