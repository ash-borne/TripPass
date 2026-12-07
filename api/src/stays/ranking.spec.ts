import { boundingBox, distanceKm, rankStays } from './ranking';

const KICC = { latitude: -1.2884, longitude: 36.8233 };
const UHURU_GARDENS = { latitude: -1.3218, longitude: 36.8087 };

describe('distanceKm', () => {
  it('is 0 for the same point', () => {
    expect(distanceKm(KICC, KICC)).toBe(0);
  });

  it('matches the known distance between two Nairobi venues (about 4 km)', () => {
    expect(distanceKm(KICC, UHURU_GARDENS)).toBeCloseTo(4.05, 1);
  });

  it('is the same in both directions', () => {
    expect(distanceKm(KICC, UHURU_GARDENS)).toBeCloseTo(
      distanceKm(UHURU_GARDENS, KICC),
      10,
    );
  });
});

describe('boundingBox', () => {
  it('contains points inside the radius', () => {
    const box = boundingBox(KICC, 10);
    expect(UHURU_GARDENS.latitude).toBeGreaterThanOrEqual(box.latitude.gte);
    expect(UHURU_GARDENS.latitude).toBeLessThanOrEqual(box.latitude.lte);
    expect(UHURU_GARDENS.longitude).toBeGreaterThanOrEqual(box.longitude.gte);
    expect(UHURU_GARDENS.longitude).toBeLessThanOrEqual(box.longitude.lte);
  });
});

describe('rankStays', () => {
  // near and pricey / far and cheap / middle on both
  const places = [
    { name: 'Near', distanceKm: 1, total: 30000 },
    { name: 'Far', distanceKm: 11, total: 6000 },
    { name: 'Middle', distanceKm: 4, total: 12000 },
  ];

  it('scores with 60% distance and 40% price, lowest first', () => {
    const ranked = rankStays(places);
    // Middle: 0.6 * 0.3 + 0.4 * 0.25 = 0.28
    // Near:   0.6 * 0   + 0.4 * 1    = 0.40
    // Far:    0.6 * 1   + 0.4 * 0    = 0.60
    expect(ranked.map((r) => [r.name, r.score])).toEqual([
      ['Middle', 0.28],
      ['Near', 0.4],
      ['Far', 0.6],
    ]);
  });

  it('gives each badge to one place', () => {
    const ranked = rankStays(places);
    const badgesOf = (name: string) =>
      ranked.find((r) => r.name === name)?.badges;
    expect(badgesOf('Middle')).toEqual(['Top pick']);
    expect(badgesOf('Near')).toEqual(['Closest']);
    expect(badgesOf('Far')).toEqual(['Best value']);
  });

  it('can sort by distance or by price only', () => {
    expect(rankStays(places, 'distance').map((r) => r.name)).toEqual([
      'Near',
      'Middle',
      'Far',
    ]);
    expect(rankStays(places, 'price').map((r) => r.name)).toEqual([
      'Far',
      'Middle',
      'Near',
    ]);
  });

  it('handles one result, or results that are all equal', () => {
    const [only] = rankStays([{ distanceKm: 3, total: 5000 }]);
    expect(only.score).toBe(0);
    expect(only.badges).toEqual(['Top pick', 'Closest', 'Best value']);

    const same = rankStays([
      { distanceKm: 2, total: 100 },
      { distanceKm: 2, total: 100 },
    ]);
    expect(same.map((r) => r.score)).toEqual([0, 0]);
  });

  it('returns an empty list for no candidates', () => {
    expect(rankStays([])).toEqual([]);
  });

  it('does not change the input array', () => {
    const copy = structuredClone(places);
    rankStays(places, 'price');
    expect(places).toEqual(copy);
  });
});
