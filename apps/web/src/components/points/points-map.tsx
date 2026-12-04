"use client";

import { useEffect, useRef } from "react";
import { Map as MapLibreMap, Marker, NavigationControl, Popup } from "maplibre-gl";
import type { NearbyPoint } from "@lightsync/contracts";
import "maplibre-gl/dist/maplibre-gl.css";

const OSM_STYLE = {
  version: 8 as const,
  sources: {
    osm: {
      type: "raster" as const,
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
      maxzoom: 19,
    },
  },
  layers: [{ id: "osm", type: "raster" as const, source: "osm" }],
};

const TYPE_COLOR: Record<NearbyPoint["type"], string> = {
  coworking: "#3d6fd6",
  cafe: "#c8473f",
  invincibility: "#1f9d6b",
  library: "#8a5cd1",
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] ?? ch);
}

/** MapLibre GL + OpenStreetMap tiles (the stack from the business plan). */
export default function PointsMap({
  home,
  points,
  focusId,
  onSelect,
}: {
  home: { lat: number; lng: number };
  points: NearbyPoint[];
  focusId: string | null;
  onSelect: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef(new Map<string, Marker>());

  useEffect(() => {
    if (!container.current) return;
    const instance = new MapLibreMap({ container: container.current, style: OSM_STYLE, center: [home.lng, home.lat], zoom: 13.5 });
    instance.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.current = instance;

    const homeEl = document.createElement("div");
    homeEl.className = "size-4 rounded-full border-2 border-white bg-[#14213d] shadow";
    homeEl.setAttribute("aria-label", "Ваша адреса");
    new Marker({ element: homeEl }).setLngLat([home.lng, home.lat]).setPopup(new Popup({ offset: 12 }).setText("Ваша адреса")).addTo(instance);

    const created = markers.current;
    for (const p of points) {
      const marker = new Marker({ color: TYPE_COLOR[p.type] })
        .setLngLat([p.lng, p.lat])
        .setPopup(
          new Popup({ offset: 24 }).setHTML(
            `<strong>${escapeHtml(p.name)}</strong><br/>${escapeHtml(p.address)}<br/>${escapeHtml(p.opens)}-${escapeHtml(p.closes)} · ${p.distanceKm} км`,
          ),
        )
        .addTo(instance);
      marker.getElement().addEventListener("click", () => onSelect(p.id));
      created.set(p.id, marker);
    }
    return () => {
      created.clear();
      instance.remove();
      map.current = null;
    };
  }, [home.lat, home.lng, points, onSelect]);

  useEffect(() => {
    if (!focusId || !map.current) return;
    const marker = markers.current.get(focusId);
    if (!marker) return;
    map.current.flyTo({ center: marker.getLngLat(), zoom: 15 });
    if (!marker.getPopup()?.isOpen()) marker.togglePopup();
  }, [focusId]);

  return <div ref={container} className="h-[45vh] min-h-64 w-full overflow-hidden rounded-xl border" role="region" aria-label="Мапа точок з живленням" />;
}
