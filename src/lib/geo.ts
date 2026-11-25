import { haversineKm, mean, summariseForecast, type Level, type WeatherIn } from '@core';

export const LUSAKA = { lat: -15.3875, lng: 28.3228 };
export interface Place { name: string; lat: number; lng: number }

// OpenStreetMap Nominatim (search)
export async function geocode(q: string): Promise<Place[]> {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=zm&q=${encodeURIComponent(q)}`);
  if (!r.ok) throw new Error('Place search failed');
  return (await r.json()).map((x: any) => ({ name: x.display_name, lat: +x.lat, lng: +x.lon }));
}
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&lat=${lat}&lon=${lng}`);
    return r.ok ? (await r.json()).display_name ?? null : null;
  } catch { return null; }
}

// Open-Meteo forecast (no key needed)
export async function getWeather(lat: number, lng: number) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,cloud_cover,wind_speed_10m,precipitation&hourly=temperature_2m,cloud_cover,wind_speed_10m,precipitation&forecast_days=2&timezone=Africa%2FLusaka`);
  if (!r.ok) throw new Error('Weather unavailable');
  const d = await r.json();
  return { current: d.current as { temperature_2m: number; cloud_cover: number; wind_speed_10m: number; precipitation: number }, next24: summariseForecast(d.hourly) as WeatherIn };
}

// Site analysis: OSM Overpass (trees, water, roads) + Open-Meteo elevation
export interface SiteCheck { id: string; label: string; level: Level; detail: string; points: number; max: number }
export async function analyseSite(lat: number, lng: number) {
  const ring = [0, 45, 90, 135, 180, 225, 270, 315].map((b) => {
    const d = 150 / 111320, rad = (b * Math.PI) / 180;
    return { lat: lat + d * Math.cos(rad), lng: lng + (d * Math.sin(rad)) / Math.cos((lat * Math.PI) / 180) };
  });
  const pts = [{ lat, lng }, ...ring];
  const elevReq = fetch(`https://api.open-meteo.com/v1/elevation?latitude=${pts.map((p) => p.lat.toFixed(5)).join(',')}&longitude=${pts.map((p) => p.lng.toFixed(5)).join(',')}`)
    .then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const q = `[out:json][timeout:25];(way["natural"="wood"](around:40,${lat},${lng});way["landuse"="forest"](around:40,${lat},${lng});node["natural"="tree"](around:30,${lat},${lng});way["waterway"](around:1500,${lat},${lng});way["natural"="water"](around:1500,${lat},${lng});way["highway"](around:1500,${lat},${lng}););out center tags 300;`;
  const osmReq = fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) })
    .then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [elev, osm] = await Promise.all([elevReq, osmReq]);

  const els: any[] = osm?.elements ?? [];
  const dist = (e: any) => { const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon; return la == null ? Infinity : haversineKm(lat, lng, la, lo) * 1000; };
  const nearest = (f: (e: any) => boolean) => { const d = els.filter(f).map(dist); return d.length ? Math.min(...d) : Infinity; };
  const checks: SiteCheck[] = [];

  // 1. shade and predators
  if (!osm) checks.push({ id: 'shade', label: 'Shade from trees', level: 'caution', detail: 'Map data service did not answer. Check the site by eye: no trees within 30 m.', points: 12, max: 25 });
  else {
    const trees = els.filter((e) => e.tags?.natural === 'tree').length;
    const wood = els.some((e) => e.tags?.natural === 'wood' || e.tags?.landuse === 'forest');
    const level: Level = wood || trees >= 3 ? 'danger' : trees > 0 ? 'caution' : 'good';
    checks.push({ id: 'shade', label: 'Shade from trees', level, points: level === 'good' ? 25 : level === 'caution' ? 12 : 0, max: 25,
      detail: level === 'good' ? 'No mapped trees or forest within 30 to 40 m. Open sky and few bird perches.' : wood ? 'Forest or woodland within 40 m: shade, falling leaves and bird perches.' : `${trees} mapped tree(s) within 30 m. Shade and leaf fall will reduce oxygen.` });
  }
  // 2. elevation
  let elevation: { site: number; ringMean: number; diff: number } | null = null;
  if (elev?.elevation?.length === 9) {
    const site = elev.elevation[0] as number, ringMean = mean(elev.elevation.slice(1) as number[]);
    elevation = { site, ringMean, diff: site - ringMean };
    const level: Level = elevation.diff >= 1 ? 'good' : elevation.diff > -1 ? 'caution' : 'danger';
    checks.push({ id: 'elev', label: 'Elevated ground', level, points: level === 'good' ? 30 : level === 'caution' ? 15 : 0, max: 30,
      detail: level === 'good' ? `Site is ${elevation.diff.toFixed(1)} m above the land around it. Runoff drains away and the pond can drain by gravity.` : level === 'caution' ? 'Site is roughly level with its surroundings. Dig a diversion ditch on the uphill side and plan a pump for draining.' : `Site is ${(-elevation.diff).toFixed(1)} m below its surroundings. Rain runoff will collect here.` });
  } else checks.push({ id: 'elev', label: 'Elevated ground', level: 'caution', detail: 'Elevation data was unavailable. Choose higher ground than the land around the pond.', points: 12, max: 30 });
  // 3. flood path
  const ww = nearest((e) => !!e.tags?.waterway);
  const flood: Level = ww < 50 ? 'danger' : ww < 150 ? 'caution' : 'good';
  checks.push({ id: 'flood', label: 'Flood path', level: osm ? flood : 'caution', points: !osm ? 10 : flood === 'good' ? 20 : flood === 'caution' ? 10 : 0, max: 20,
    detail: !osm ? 'Could not check streams. Make sure no stream or drain passes close to the pond.' : ww === Infinity ? 'No mapped stream or drain within 1.5 km.' : `Nearest mapped stream or drain is about ${Math.round(ww)} m away${flood === 'danger' ? ': likely flood path.' : '.'}` });
  // 4. water source
  const water = nearest((e) => !!e.tags?.waterway || e.tags?.natural === 'water');
  const wl: Level = water < 500 ? 'good' : 'caution';
  checks.push({ id: 'water', label: 'Water availability', level: wl, points: wl === 'good' ? 15 : 8, max: 15,
    detail: water < 500 ? `Surface water mapped about ${Math.round(water)} m away. Still prefer clean borehole water for filling the pond.` : 'No surface water mapped nearby. Plan a borehole or reliable clean tap supply.' });
  // 5. road access
  const road = nearest((e) => !!e.tags?.highway);
  const rl: Level = road < 300 ? 'good' : road < 1500 ? 'caution' : 'danger';
  checks.push({ id: 'road', label: 'Road access', level: !osm ? 'caution' : rl, points: !osm ? 5 : rl === 'good' ? 10 : rl === 'caution' ? 5 : 0, max: 10,
    detail: !osm ? 'Road data unavailable.' : road === Infinity ? 'No mapped road within 1.5 km. Feed delivery and harvest transport may be hard.' : `Nearest mapped road is about ${Math.round(road)} m away.` });

  return { score: checks.reduce((s, c) => s + c.points, 0), checks, elevation };
}
