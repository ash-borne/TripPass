// Ranking of places to stay for an event (the advanced feature).
// Pure functions with no database access, so they are easy to unit test.

export type SortMode = 'best' | 'distance' | 'price';

// Places further than this from the venue are not suggested
export const MAX_DISTANCE_KM = 40;
// Weights for the "best" score; lower scores rank higher
export const DISTANCE_WEIGHT = 0.6;
export const PRICE_WEIGHT = 0.4;

export interface Point {
  latitude: number;
  longitude: number;
}

// Straight-line distance in km between two points (haversine formula)
export function distanceKm(a: Point, b: Point): number {
  const R = 6371; // Earth radius in km
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// A latitude/longitude box around a point, so the database can skip places
// that are obviously too far before the exact distance is worked out
export function boundingBox(center: Point, km: number) {
  const latDelta = km / 111; // 1 degree of latitude is about 111 km
  const lonDelta = km / (111 * Math.cos((center.latitude * Math.PI) / 180));
  return {
    latitude: {
      gte: center.latitude - latDelta,
      lte: center.latitude + latDelta,
    },
    longitude: {
      gte: center.longitude - lonDelta,
      lte: center.longitude + lonDelta,
    },
  };
}

export interface Candidate {
  distanceKm: number;
  total: number;
}

export type Badge = 'Top pick' | 'Closest' | 'Best value';

export type Ranked<T> = T & { score: number; badges: Badge[] };

// Scale a value to 0..1 between the smallest and largest in the list.
// When every value is the same, they all count as 0 (equally good).
function scale(value: number, min: number, max: number): number {
  return max === min ? 0 : (value - min) / (max - min);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// Score and sort the candidates. Each result keeps its own fields and gets
// a score (0 = best possible) and badges for the closest and cheapest.
export function rankStays<T extends Candidate>(
  candidates: T[],
  sort: SortMode = 'best',
): Ranked<T>[] {
  if (candidates.length === 0) return [];

  const distances = candidates.map((c) => c.distanceKm);
  const totals = candidates.map((c) => c.total);
  const [minD, maxD] = [Math.min(...distances), Math.max(...distances)];
  const [minT, maxT] = [Math.min(...totals), Math.max(...totals)];

  const scored = candidates.map((c) => ({
    ...c,
    score: round2(
      DISTANCE_WEIGHT * scale(c.distanceKm, minD, maxD) +
        PRICE_WEIGHT * scale(c.total, minT, maxT),
    ),
    badges: [] as Badge[],
  }));

  const byScore = (a: Ranked<T>, b: Ranked<T>) =>
    a.score - b.score || a.distanceKm - b.distanceKm;
  const byDistance = (a: Ranked<T>, b: Ranked<T>) =>
    a.distanceKm - b.distanceKm || a.total - b.total;
  const byPrice = (a: Ranked<T>, b: Ranked<T>) =>
    a.total - b.total || a.distanceKm - b.distanceKm;

  // Badges go on the single best result for each measure
  [...scored].sort(byScore)[0].badges.push('Top pick');
  [...scored].sort(byDistance)[0].badges.push('Closest');
  [...scored].sort(byPrice)[0].badges.push('Best value');

  const order = { best: byScore, distance: byDistance, price: byPrice }[sort];
  return scored.sort(order);
}
