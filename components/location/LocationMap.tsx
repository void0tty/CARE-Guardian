"use client";

import { MapPin, ExternalLink } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";

// Lightweight embedded map using OpenStreetMap - no API key required.
// Swap the iframe src for Google Maps / Mapbox once credentials exist;
// the rest of the component is agnostic to the map provider.
export function LocationMap({ lat, lng }: { lat: number | null; lng: number | null }) {
  if (lat === null || lng === null) {
    return (
      <EmptyState
        title="Location unavailable"
        description="No GPS fix has been received from the wheelchair yet."
        icon={<MapPin className="h-6 w-6" />}
      />
    );
  }

  const delta = 0.004;
  const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`;
  const embedSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  const openSrc = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;

  return (
    <div className="overflow-hidden rounded-xl2 border border-slate-200 bg-white shadow-card">
      <iframe
        title="Wheelchair location"
        className="h-64 w-full sm:h-80"
        src={embedSrc}
        loading="lazy"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <div className="text-sm text-slate-600">
          <p>
            <span className="font-medium text-slate-800">Lat:</span> {lat.toFixed(6)}
          </p>
          <p>
            <span className="font-medium text-slate-800">Lng:</span> {lng.toFixed(6)}
          </p>
        </div>
        <a
          href={openSrc}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Open in Maps <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
