import { toMinutes } from '@lightsync/contracts';
import type { HHMM, NearbyPoint, PowerPoint } from '@lightsync/contracts';

export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_KM = 6371;
/** Streets are not straight lines. */
const ROUTE_FACTOR = 1.3;
const WALK_SPEED_KMH = 4.8;

export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function walkMinutes(km: number): number {
  return Math.max(1, Math.round(((km * ROUTE_FACTOR) / WALK_SPEED_KMH) * 60));
}

export function isOpenDuring(point: PowerPoint, start: HHMM, end: HHMM): boolean {
  return toMinutes(point.opens) <= toMinutes(start) && toMinutes(point.closes) >= toMinutes(end);
}

export function byDistance(points: PowerPoint[], from: LatLng): NearbyPoint[] {
  return points
    .map((point) => {
      const km = distanceKm(from, point);
      return { ...point, distanceKm: Math.round(km * 10) / 10, walkMinutes: walkMinutes(km), _km: km };
    })
    .sort((a, b) => a._km - b._km)
    .map(({ _km, ...point }) => point);
}
