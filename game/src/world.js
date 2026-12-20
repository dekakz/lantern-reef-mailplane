// world.js — the dusk archipelago: islands, lighthouses, reef strips, weather.
// One job: describe the place the mailplane flies through. No drawing, no physics.

// Deterministic hash noise so every pilot gets the same reef chain.
export function hashNoise(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export const WORLD = {
  name: 'The Lantern Reef',
  seaLevel: 0,
  ceilingFt: 4200,
  routeMiles: 38,
};

// Twelve named islands in a loose crescent. x/y are world miles, peak in feet.
export const ISLANDS = [
  { name: 'Ember Cay', x: 0, y: 0, radius: 2.6, peak: 420, zone: 'harbour', strip: true, lighthouse: true, palms: 46, houses: 22 },
  { name: 'Gullspire', x: 4.2, y: 3.1, radius: 1.7, peak: 780, zone: 'spires', strip: false, lighthouse: true, palms: 12, houses: 4 },
  { name: 'Tidepool Flats', x: 7.8, y: 1.4, radius: 3.1, peak: 180, zone: 'flats', strip: true, lighthouse: false, palms: 64, houses: 31 },
  { name: 'Widow Rock', x: 10.6, y: 5.2, radius: 1.4, peak: 960, zone: 'spires', strip: false, lighthouse: true, palms: 3, houses: 1 },
  { name: 'Lantern Town', x: 13.9, y: 3.4, radius: 3.4, peak: 520, zone: 'harbour', strip: true, lighthouse: true, palms: 58, houses: 74 },
  { name: 'Saltmarsh', x: 16.8, y: 6.9, radius: 2.9, peak: 240, zone: 'marsh', strip: true, lighthouse: false, palms: 20, houses: 18 },
  { name: 'Cinder Peak', x: 20.1, y: 4.6, radius: 2.2, peak: 1480, zone: 'volcano', strip: false, lighthouse: false, palms: 6, houses: 0 },
  { name: 'Pearl Shoals', x: 23.0, y: 8.4, radius: 3.6, peak: 150, zone: 'flats', strip: true, lighthouse: true, palms: 81, houses: 27 },
  { name: 'Stormwatch', x: 26.4, y: 6.1, radius: 1.9, peak: 890, zone: 'spires', strip: false, lighthouse: true, palms: 9, houses: 6 },
  { name: 'Fig Harbour', x: 29.5, y: 9.8, radius: 3.0, peak: 460, zone: 'harbour', strip: true, lighthouse: true, palms: 52, houses: 63 },
  { name: 'Eelgrass Bank', x: 32.6, y: 7.2, radius: 2.4, peak: 120, zone: 'marsh', strip: true, lighthouse: false, palms: 15, houses: 9 },
  { name: 'Last Light', x: 36.0, y: 11.0, radius: 2.0, peak: 640, zone: 'spires', strip: true, lighthouse: true, palms: 18, houses: 12 },
];

export const AIRFIELDS = ISLANDS.filter((isle) => isle.strip).map((isle, i) => ({
  id: `strip-${i}`,
  name: `${isle.name} Reef Strip`,
  island: isle.name,
  x: isle.x,
  y: isle.y,
  heading: 40 + i * 23,
  lengthFt: 1900 + (i % 4) * 350,
  surface: i % 3 === 0 ? 'crushed coral' : i % 3 === 1 ? 'sand over reef' : 'planked causeway',
  lit: true,
}));

export const LIGHTHOUSES = ISLANDS.filter((isle) => isle.lighthouse).map((isle, i) => ({
  name: `${isle.name} Light`,
  x: isle.x + 0.5,
  y: isle.y - 0.4,
  heightFt: 120 + i * 14,
  beamSeconds: 6 + (i % 3),
  stripe: i % 2 === 0 ? '#e4572e' : '#f2c14e',
}));

// Burning hoops strung between the lights: the mail route itself.
export const RING_ROUTE = [
  { x: 2.1, y: 1.6, alt: 650, radiusFt: 210, label: 'Ember Gate' },
  { x: 4.2, y: 3.1, alt: 980, radiusFt: 190, label: 'Gullspire Hoop' },
  { x: 6.0, y: 2.2, alt: 540, radiusFt: 230, label: 'Tidepool Arch' },
  { x: 9.1, y: 4.4, alt: 1120, radiusFt: 175, label: 'Widow Ring' },
  { x: 12.2, y: 3.9, alt: 760, radiusFt: 205, label: 'Lantern Gate' },
  { x: 15.3, y: 5.6, alt: 620, radiusFt: 220, label: 'Marsh Hoop' },
  { x: 18.4, y: 5.4, alt: 1560, radiusFt: 185, label: 'Cinder Crown' },
  { x: 21.6, y: 7.0, alt: 580, radiusFt: 240, label: 'Pearl Arch' },
  { x: 24.8, y: 7.1, alt: 1040, radiusFt: 180, label: 'Stormwatch Ring' },
  { x: 27.9, y: 8.6, alt: 700, radiusFt: 210, label: 'Fig Gate' },
  { x: 31.0, y: 8.4, alt: 480, radiusFt: 235, label: 'Eelgrass Hoop' },
  { x: 34.3, y: 10.1, alt: 820, radiusFt: 195, label: 'Last Light Ring' },
];

// Day phases tint the sky and change what the pilot can see.
export const DAY_PHASES = [
  { id: 'dusk', label: 'DUSK', skyTop: '#2b1b4d', skyMid: '#7a2e5e', skyLow: '#f08a3c', sea: '#173f5f', seaGlint: '#ffb35c', fog: 0.16 },
  { id: 'lantern', label: 'LANTERN HOUR', skyTop: '#141233', skyMid: '#3d2566', skyLow: '#c85a3a', sea: '#102c47', seaGlint: '#ff9d4d', fog: 0.22 },
  { id: 'storm', label: 'SQUALL', skyTop: '#1c2438', skyMid: '#3a4a63', skyLow: '#7d8aa0', sea: '#14344d', seaGlint: '#cfe3f2', fog: 0.42 },
  { id: 'dawn', label: 'FIRST DAWN', skyTop: '#2e4470', skyMid: '#c96f4a', skyLow: '#ffd27a', sea: '#1b5670', seaGlint: '#ffe29a', fog: 0.10 },
];

export const WEATHER = [
  { id: 'calm', label: 'CALM', windKt: 4, gust: 0.02, rain: 0 },
  { id: 'breeze', label: 'TRADE BREEZE', windKt: 12, gust: 0.08, rain: 0 },
  { id: 'squall', label: 'SQUALL LINE', windKt: 24, gust: 0.22, rain: 0.7 },
  { id: 'still', label: 'GLASS STILL', windKt: 1, gust: 0.0, rain: 0 },
];

export function islandAt(x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const isle of ISLANDS) {
    const d = Math.hypot(x - isle.x, y - isle.y);
    if (d < isle.radius && d < bestDist) { best = isle; bestDist = d; }
  }
  return best;
}

export function terrainHeightFt(x, y) {
  const isle = islandAt(x, y);
  if (!isle) return 0;
  const d = Math.hypot(x - isle.x, y - isle.y) / isle.radius;
  const dome = Math.max(0, 1 - d * d);
  const ridge = 0.72 + 0.28 * Math.sin(Math.atan2(y - isle.y, x - isle.x) * 3 + isle.x);
  return Math.round(isle.peak * dome * ridge);
}

export function nearestAirfield(x, y) {
  let best = AIRFIELDS[0];
  let bestDist = Infinity;
  for (const field of AIRFIELDS) {
    const d = Math.hypot(x - field.x, y - field.y);
    if (d < bestDist) { best = field; bestDist = d; }
  }
  return { field: best, distanceMiles: bestDist };
}

export function bearingTo(fromX, fromY, toX, toY) {
  const deg = Math.atan2(toX - fromX, toY - fromY) * 180 / Math.PI;
  return (deg + 360) % 360;
}

export function phaseForProgress(progress) {
  if (progress < 0.35) return DAY_PHASES[0];
  if (progress < 0.62) return DAY_PHASES[1];
  if (progress < 0.82) return DAY_PHASES[2];
  return DAY_PHASES[3];
}
