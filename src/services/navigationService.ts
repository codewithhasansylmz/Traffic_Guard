import { Coordinate, RiskZone } from '../types';

export function haversineDistance(a: Coordinate, b: Coordinate): number {
  const R = 6371;
  const dLat = (b.latitude - a.latitude) * (Math.PI / 180);
  const dLng = (b.longitude - a.longitude) * (Math.PI / 180);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * (Math.PI / 180)) *
    Math.cos(b.latitude * (Math.PI / 180)) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(h));
}

export function generateRoutePath(start: Coordinate, end: Coordinate, segments = 24): Coordinate[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const t = index / segments;
    return {
      latitude: start.latitude + (end.latitude - start.latitude) * t,
      longitude: start.longitude + (end.longitude - start.longitude) * t,
    };
  });
}

export function getRouteDistanceKm(path: Coordinate[]): number {
  if (path.length < 2) return 0;
  return path.reduce((sum, curr, index) => {
    if (index === 0) return 0;
    return sum + haversineDistance(path[index - 1], curr);
  }, 0);
}

export function distanceToZoneMeters(location: Coordinate, zone: RiskZone): number {
  const distKm = haversineDistance(location, zone.coordinate);
  const metersFromCenter = distKm * 1000;
  return Math.max(0, metersFromCenter - zone.radius);
}

export function routeIntersectsZone(route: Coordinate[], zone: RiskZone): boolean {
  return route.some(point => {
    const distanceKm = haversineDistance(point, zone.coordinate);
    return distanceKm * 1000 <= zone.radius + 30;
  });
}

export function findRiskZonesAlongRoute(route: Coordinate[], zones: RiskZone[]): RiskZone[] {
  return zones
    .filter(zone => zone.level !== 'low')
    .filter(zone => routeIntersectsZone(route, zone));
}

export function generateSafeRoutePath(start: Coordinate, end: Coordinate, zones: RiskZone[]): Coordinate[] {
  const directPath = generateRoutePath(start, end);
  const riskyZones = findRiskZonesAlongRoute(directPath, zones);
  if (riskyZones.length === 0) return directPath;

  const primaryRisk = riskyZones[0];
  const dx = end.longitude - start.longitude;
  const dy = end.latitude - start.latitude;
  const offsetDistance = (primaryRisk.radius + 250) / 111000;
  const perpDirection = dx * dy >= 0 ? 1 : -1;
  const detourPointA = {
    latitude: primaryRisk.coordinate.latitude + perpDirection * offsetDistance,
    longitude: primaryRisk.coordinate.longitude - perpDirection * offsetDistance,
  };
  const detourPointB = {
    latitude: primaryRisk.coordinate.latitude - perpDirection * offsetDistance,
    longitude: primaryRisk.coordinate.longitude + perpDirection * offsetDistance,
  };

  const candidateA = [start, detourPointA, end];
  const candidateB = [start, detourPointB, end];
  const aRoute = candidateA.flatMap((point, idx, arr) => {
    if (idx === arr.length - 1) return [point];
    return generateRoutePath(point, arr[idx + 1], 12).slice(0, -1);
  });
  const bRoute = candidateB.flatMap((point, idx, arr) => {
    if (idx === arr.length - 1) return [point];
    return generateRoutePath(point, arr[idx + 1], 12).slice(0, -1);
  });

  const aSafe = findRiskZonesAlongRoute(aRoute, zones).length === 0;
  const bSafe = findRiskZonesAlongRoute(bRoute, zones).length === 0;

  if (aSafe) return aRoute;
  if (bSafe) return bRoute;
  return directPath;
}

export function generateSafeRouteWaypoint(start: Coordinate, end: Coordinate, zones: RiskZone[]): Coordinate | null {
  const directPath = generateRoutePath(start, end);
  const riskyZones = findRiskZonesAlongRoute(directPath, zones);
  if (riskyZones.length === 0) return null;

  const primaryRisk = riskyZones[0];
  const dx = end.longitude - start.longitude;
  const dy = end.latitude - start.latitude;
  const offsetDistance = (primaryRisk.radius + 250) / 111000;
  const perpDirection = dx * dy >= 0 ? 1 : -1;
  const waypointA = {
    latitude: primaryRisk.coordinate.latitude + perpDirection * offsetDistance,
    longitude: primaryRisk.coordinate.longitude - perpDirection * offsetDistance,
  };
  const waypointB = {
    latitude: primaryRisk.coordinate.latitude - perpDirection * offsetDistance,
    longitude: primaryRisk.coordinate.longitude + perpDirection * offsetDistance,
  };

  const routeA = [start, waypointA, end].flatMap((point, idx, arr) => {
    if (idx === arr.length - 1) return [point];
    return generateRoutePath(point, arr[idx + 1], 12).slice(0, -1);
  });
  const routeB = [start, waypointB, end].flatMap((point, idx, arr) => {
    if (idx === arr.length - 1) return [point];
    return generateRoutePath(point, arr[idx + 1], 12).slice(0, -1);
  });

  if (findRiskZonesAlongRoute(routeA, zones).length === 0) return waypointA;
  if (findRiskZonesAlongRoute(routeB, zones).length === 0) return waypointB;
  return null;
}

export function buildGoogleMapsUrl(start: Coordinate, end: Coordinate, waypoint?: Coordinate): string {
  const origin = `${start.latitude},${start.longitude}`;
  const destination = `${end.latitude},${end.longitude}`;
  let url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=driving`;
  if (waypoint) {
    const waypointParam = `${waypoint.latitude},${waypoint.longitude}`;
    url += `&waypoints=${encodeURIComponent(waypointParam)}`;
  }
  return url;
}

export function findApproachingZone(location: Coordinate, zones: RiskZone[], thresholdMeters = 300): RiskZone | null {
  const approaching = zones
    .map(zone => ({ zone, distance: distanceToZoneMeters(location, zone) }))
    .filter(item => item.distance <= thresholdMeters)
    .sort((a, b) => a.distance - b.distance);

  return approaching.length > 0 ? approaching[0].zone : null;
}
