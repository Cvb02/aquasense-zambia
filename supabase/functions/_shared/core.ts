// Pure logic shared by the React app and the Edge Functions. No imports.

export type Level = 'good' | 'caution' | 'danger';
export type ParamKey = 'temperature_c' | 'dissolved_oxygen' | 'ph' | 'ammonia_tan' | 'secchi_cm';
export const RANK: Record<Level, number> = { good: 0, caution: 1, danger: 2 };
export const PROVINCES = ['Central', 'Copperbelt', 'Eastern', 'Luapula', 'Lusaka', 'Muchinga', 'Northern', 'North-Western', 'Southern', 'Western'];
const DAY = 86400000;

// ---------- math helpers ----------
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const mean = (a: number[]) => (a.length ? sum(a) / a.length : 0);
export const median = (a: number[]) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const stdev = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
function regressionSlope(p: [number, number][]) {
  const n = p.length; const mx = mean(p.map((x) => x[0])); const my = mean(p.map((x) => x[1]));
  const den = sum(p.map((x) => (x[0] - mx) ** 2));
  return den === 0 ? 0 : sum(p.map((x) => (x[0] - mx) * (x[1] - my))) / den;
}
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = Math.PI / 180; const dLat = (lat2 - lat1) * r; const dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

// ---------- water quality rules (tilapia, Boyd and Tucker 1998 ranges) ----------
export const PARAMS: Record<ParamKey, { label: string; unit: string; safe: string; band: [number, number | null]; step: number }> = {
  temperature_c: { label: 'Temperature', unit: '°C', safe: '25 to 32', band: [25, 32], step: 0.1 },
  dissolved_oxygen: { label: 'Dissolved oxygen', unit: 'mg/L', safe: '5 or more', band: [5, null], step: 0.1 },
  ph: { label: 'pH', unit: '', safe: '6.5 to 9.0', band: [6.5, 9], step: 0.1 },
  ammonia_tan: { label: 'Ammonia (TAN)', unit: 'mg/L', safe: 'under 1.0', band: [0, 1], step: 0.05 },
  secchi_cm: { label: 'Water clarity', unit: 'cm', safe: '25 to 60', band: [25, 60], step: 1 },
};

export interface WaterInput {
  temperature_c?: number | null; dissolved_oxygen?: number | null; ph?: number | null;
  ammonia_tan?: number | null; secchi_cm?: number | null; fish_surfacing?: boolean | null;
}
export interface Finding { key: ParamKey; label: string; unit: string; value: number | null; level: Level; safe: string; message: string; action: string }

function levelOf(key: ParamKey, v: number): Level {
  switch (key) {
    case 'temperature_c': return v < 20 || v > 35 ? 'danger' : v < 25 || v > 32 ? 'caution' : 'good';
    case 'dissolved_oxygen': return v < 3 ? 'danger' : v < 5 ? 'caution' : 'good';
    case 'ph': return v < 6 || v > 9.5 ? 'danger' : v < 6.5 || v > 9 ? 'caution' : 'good';
    case 'ammonia_tan': return v >= 2 ? 'danger' : v >= 1 ? 'caution' : 'good';
    case 'secchi_cm': return v < 12 ? 'danger' : v < 25 || v > 60 ? 'caution' : 'good';
  }
}

const LOW_O2 = 'Oxygen is low. Stop feeding now, run the splash pipe or aerator, and add fresh borehole water. Check the fish again at dawn.';
function adviceFor(key: ParamKey, level: Level, high: boolean): string {
  if (level === 'good') return '';
  switch (key) {
    case 'temperature_c': return high
      ? 'Water is too hot. Feed only in the cool morning, add fresh cool borehole water, and keep the splash pipe running.'
      : 'Water is too cold. Fish eat less and grow slowly. Halve the feed, do not add cold water, and keep depth at 1 m or more.';
    case 'dissolved_oxygen': return LOW_O2;
    case 'ph': return high
      ? 'Water is too alkaline, often from heavy algae. Cut feed, replace part of the water with fresh borehole water, and retest at sunrise.'
      : 'Water is too acidic. Replace part of the water with fresh borehole water and ask your extension officer about liming.';
    case 'ammonia_tan': return level === 'danger'
      ? 'Ammonia is dangerous. Stop feeding, remove uneaten feed, and replace 30 to 50 percent of the water with fresh borehole water.'
      : 'Ammonia from waste and uneaten feed is building up. Halve the feed, remove leftovers, and replace 20 to 30 percent of the water.';
    case 'secchi_cm': return high
      ? 'Water is very clear, so there is little natural food. Normal in a new pond, but watch growth.'
      : 'Water is dirty or full of algae. Open the drain or overflow and add clean water until the white part of the disk shows clearly.';
  }
}

export const nh3Fraction = (ph: number, tempC: number) => 1 / (Math.pow(10, 0.09018 + 2729.92 / (tempC + 273.15) - ph) + 1);
export const unionizedAmmonia = (tan: number, ph: number, tempC: number) => tan * nh3Fraction(ph, tempC);

export function evaluateReading(r: WaterInput): Finding[] {
  const out: Finding[] = [];
  (Object.keys(PARAMS) as ParamKey[]).forEach((key) => {
    const raw = r[key];
    if (raw == null) return;
    const v = Number(raw);
    const spec = PARAMS[key];
    let level = levelOf(key, v);
    let extra = '';
    if (key === 'ammonia_tan' && r.ph != null && r.temperature_c != null) {
      const nh3 = unionizedAmmonia(v, Number(r.ph), Number(r.temperature_c));
      level = nh3 >= 0.05 ? 'danger' : nh3 >= 0.02 ? 'caution' : 'good';
      extra = ` Toxic NH3 is ${nh3.toFixed(3)} mg/L (safe is under 0.02).`;
    }
    const high = key === 'temperature_c' ? v > 28 : key === 'ph' ? v > 7.5 : key === 'secchi_cm' ? v > 40 : false;
    out.push({
      key, label: spec.label, unit: spec.unit, value: v, level, safe: spec.safe,
      message: `${spec.label} is ${v} ${spec.unit}`.trim() + ` (safe: ${spec.safe}).${extra}`,
      action: adviceFor(key, level, high),
    });
  });
  if (r.fish_surfacing) {
    out.push({ key: 'dissolved_oxygen', label: 'Fish at surface', unit: '', value: null, level: 'danger', safe: 'none',
      message: 'Fish are gulping air at the surface, a sign of very low oxygen.', action: LOW_O2 });
  }
  return out;
}
export const worstLevel = (f: Finding[]): Level => f.reduce<Level>((w, x) => (RANK[x.level] > RANK[w] ? x.level : w), 'good');

// ---------- feeding ----------
export type FeedType = 'starter' | 'grower' | 'finisher';
export interface FeedStage { type: FeedType; form: string; protein: string; ratePct: number; perDay: number }
const STAGES: (FeedStage & { max: number })[] = [
  { max: 5, type: 'starter', form: 'Powder starter', protein: '40 to 45%', ratePct: 10, perDay: 4 },
  { max: 20, type: 'starter', form: 'Fine crumble starter', protein: '38 to 42%', ratePct: 6, perDay: 4 },
  { max: 50, type: 'grower', form: '1.5 to 2 mm grower pellet', protein: '32 to 35%', ratePct: 4.5, perDay: 3 },
  { max: 150, type: 'grower', form: '3 mm grower pellet', protein: '30 to 32%', ratePct: 3, perDay: 3 },
  { max: 300, type: 'finisher', form: '4 to 5 mm finisher pellet', protein: '28 to 30%', ratePct: 2, perDay: 2 },
  { max: Infinity, type: 'finisher', form: '5 mm finisher pellet', protein: '25 to 28%', ratePct: 1.5, perDay: 2 },
];
export function feedStage(avgG: number): FeedStage {
  const { max: _m, ...s } = STAGES.find((x) => avgG < x.max)!;
  return s;
}
export function feedPlan(avgG: number, biomassKg: number, latest: WaterInput | null) {
  const stage = feedStage(avgG);
  let mult = 1; const notes: string[] = [];
  const cut = (m: number, n: string) => { mult = Math.min(mult, m); notes.push(n); };
  if (latest) {
    const f = evaluateReading(latest);
    const t = latest.temperature_c, d = latest.dissolved_oxygen;
    if (t != null) { if (t < 20) cut(0, 'Water is below 20 °C. Do not feed.'); else if (t < 25) cut(0.5, 'Cool water: feed half.'); else if (t > 32) cut(0.7, 'Hot water: cut feed by 30 percent and feed in the cool morning.'); }
    if (d != null) { if (d < 3) cut(0, 'Oxygen is below 3 mg/L. Do not feed until it recovers.'); else if (d < 5) cut(0.5, 'Low oxygen: feed half.'); }
    if (f.some((x) => x.label === 'Fish at surface')) cut(0, 'Fish are at the surface. No feed until oxygen is restored.');
    const nh = f.find((x) => x.key === 'ammonia_tan');
    if (nh?.level === 'danger') cut(0, 'Ammonia is dangerous. No feed today.'); else if (nh?.level === 'caution') cut(0.5, 'Ammonia is high: feed half.');
    if (f.find((x) => x.key === 'secchi_cm')?.level === 'danger') cut(0.5, 'Water is very dirty: feed half until it is changed.');
  } else notes.push('No water reading in the last 36 hours. Test the water before feeding.');
  const dailyKg = (biomassKg * stage.ratePct) / 100 * mult;
  return { stage, multiplier: mult, dailyKg, perMealKg: dailyKg / stage.perDay, notes };
}

// ---------- growth model (logistic, tuned to roughly 300 g at 150 days from 5 g) ----------
export const W_INF = 700; const K = 0.031;
export const modelWeight = (age: number, w0: number) => W_INF / (1 + (W_INF / w0 - 1) * Math.exp(-K * age));
export const modelAge = (w: number, w0: number) => (w >= W_INF ? Infinity : w <= 0 ? 0 : Math.log((W_INF / w0 - 1) / (W_INF / w - 1)) / K);

export interface BatchMetricsIn {
  batch: { stocked_on: string; fingerlings: number; start_weight_g: number; cost_per_fingerling: number; target_weight_g: number; status: string; harvested_on?: string | null };
  samplings: { sampled_on: string; avg_weight_g: number }[];
  mortalities: { count: number }[];
  feeds: { amount_kg: number; cost: number | null }[];
  expenses: { amount: number }[];
  sales: { weight_kg: number; fish_count: number | null; price_per_kg: number }[];
  now?: number;
}
export function batchMetrics(i: BatchMetricsIn) {
  const b = i.batch; const now = i.now ?? Date.now();
  const end = b.status === 'harvested' && b.harvested_on ? Date.parse(b.harvested_on) : now;
  const w0 = Number(b.start_weight_g);
  const ageDays = Math.max(0, Math.floor((end - Date.parse(b.stocked_on)) / DAY));
  const dead = sum(i.mortalities.map((m) => Number(m.count)));
  const soldFish = sum(i.sales.map((s) => Number(s.fish_count ?? 0)));
  const soldKg = sum(i.sales.map((s) => Number(s.weight_kg)));
  const alive = Math.max(0, b.fingerlings - dead - soldFish);
  const sorted = [...i.samplings].sort((a, c) => a.sampled_on.localeCompare(c.sampled_on));
  const last = sorted[sorted.length - 1];
  let weight: number; let weightSource: 'sampled' | 'estimated';
  if (last) {
    const since = Math.max(0, (end - Date.parse(last.sampled_on)) / DAY);
    weight = Math.max(Number(last.avg_weight_g), modelWeight(modelAge(Number(last.avg_weight_g), w0) + since, w0));
    weightSource = 'sampled';
  } else { weight = modelWeight(ageDays, w0); weightSource = 'estimated'; }
  let adg: number | null = null;
  if (sorted.length >= 2) {
    const a = sorted[sorted.length - 2], c = sorted[sorted.length - 1];
    const d = (Date.parse(c.sampled_on) - Date.parse(a.sampled_on)) / DAY;
    if (d > 0) adg = (Number(c.avg_weight_g) - Number(a.avg_weight_g)) / d;
  }
  const target = Number(b.target_weight_g);
  let daysToTarget: number | null;
  if (weight >= target) daysToTarget = 0;
  else if (adg && adg > 0.05) daysToTarget = Math.ceil((target - weight) / adg);
  else { const a = modelAge(target, w0) - modelAge(weight, w0); daysToTarget = isFinite(a) ? Math.ceil(a) : null; }
  const biomassKg = (alive * weight) / 1000;
  const feedKg = sum(i.feeds.map((f) => Number(f.amount_kg)));
  const feedCost = sum(i.feeds.map((f) => Number(f.cost ?? 0)));
  const fingerlingCost = b.fingerlings * Number(b.cost_per_fingerling);
  const otherCost = sum(i.expenses.map((e) => Number(e.amount)));
  const totalCost = fingerlingCost + feedCost + otherCost;
  const revenue = sum(i.sales.map((s) => Number(s.weight_kg) * Number(s.price_per_kg)));
  const gainKg = biomassKg + soldKg - (b.fingerlings * w0) / 1000;
  const expectedHarvestKg = (alive * target) / 1000 + soldKg;
  return {
    ageDays, alive, dead, soldKg, weight, weightSource, adg, biomassKg, daysToTarget,
    survivalPct: b.fingerlings ? ((b.fingerlings - dead) / b.fingerlings) * 100 : 0,
    expectedWeight: modelWeight(ageDays, w0),
    growthIndex: (weight / modelWeight(ageDays, w0)) * 100,
    harvestDate: daysToTarget == null ? null : new Date(now + daysToTarget * DAY).toISOString().slice(0, 10),
    feedKg, feedCost, fingerlingCost, otherCost, totalCost, revenue, profit: revenue - totalCost,
    roiPct: totalCost > 0 ? ((revenue - totalCost) / totalCost) * 100 : null,
    fcr: gainKg > 0.5 ? feedKg / gainKg : null,
    costPerKg: biomassKg + soldKg > 0 ? totalCost / (biomassKg + soldKg) : null,
    breakEvenPerKg: expectedHarvestKg > 0 ? totalCost / expectedHarvestKg : null,
    expectedHarvestKg,
  };
}

// ---------- pond design checks ----------
export function densityCheck(areaM2: number, depthM: number, aeration: string, alive: number, biomassKg: number) {
  const volumeM3 = Number(areaM2) * Number(depthM);
  const maxFish = ({ none: 2.5, splash: 4, mechanical: 8 } as Record<string, number>)[aeration] ?? 2.5;
  const maxKg = ({ none: 1, splash: 1.5, mechanical: 3 } as Record<string, number>)[aeration] ?? 1;
  const loadPct = (biomassKg / volumeM3 / maxKg) * 100;
  const level: Level = loadPct >= 85 ? 'danger' : loadPct >= 60 ? 'caution' : 'good';
  return {
    volumeM3, fishPerM2: alive / Number(areaM2), kgPerM3: biomassKg / volumeM3, recommended: Math.floor(volumeM3 * maxFish), loadPct, level,
    text: level === 'danger' ? 'The pond is carrying close to its safe limit of fish. Oxygen crashes are likely. Harvest part of the stock or add aeration.'
      : level === 'caution' ? 'Fish load is getting high for this aeration level. Watch oxygen closely and avoid overfeeding.' : 'Fish load is comfortable for this pond.',
  };
}
export function depthAdvice(d: number): { level: Level; text: string } {
  if (!d) return { level: 'caution', text: 'Enter the water depth.' };
  if (d < 0.8) return { level: 'danger', text: 'Too shallow. The whole pond heats up or cools down quickly and fish have nowhere to escape. Aim for 1.0 to 1.5 m.' };
  if (d < 1) return { level: 'caution', text: 'A little shallow. Aim for 1.0 to 1.5 m so fish can find cooler or warmer water.' };
  if (d <= 1.5) return { level: 'good', text: 'Good depth. Fish can move to cooler or warmer water as the weather changes.' };
  if (d <= 1.8) return { level: 'caution', text: 'Slightly deep. Bottom water may run low on oxygen. Make sure aeration reaches the bottom.' };
  return { level: 'danger', text: 'Too deep. The bottom holds little oxygen and harvesting is hard. Aim for 1.0 to 1.5 m.' };
}
export function linerStatus(lining: string, installedOn?: string | null, months?: number | null, now = Date.now()) {
  if (lining !== 'liner' || !installedOn || !months) return null;
  const expires = Date.parse(installedOn) + months * 30.4375 * DAY;
  const daysLeft = Math.round((expires - now) / DAY);
  const level: Level = daysLeft < 0 ? 'danger' : daysLeft <= 60 ? 'caution' : 'good';
  return { expiresOn: new Date(expires).toISOString().slice(0, 10), daysLeft, level,
    text: daysLeft < 0 ? `Liner guarantee ended ${-daysLeft} days ago. Inspect for leaks.` : `Liner guarantee ends in ${daysLeft} days.` };
}

// ---------- analytics ----------
export function analyseSeries(logs: (WaterInput & { recorded_at: string })[]) {
  return (Object.keys(PARAMS) as ParamKey[]).flatMap((key) => {
    const pts = logs.filter((l) => l[key] != null).map((l) => ({ t: Date.parse(l.recorded_at), v: Number(l[key]) })).sort((a, b) => a.t - b.t);
    if (!pts.length) return [];
    const vs = pts.map((p) => p.v); const m = mean(vs); const sd = stdev(vs); const latest = vs[vs.length - 1];
    return [{
      key, label: PARAMS[key].label, unit: PARAMS[key].unit, n: pts.length, mean: m, min: Math.min(...vs), max: Math.max(...vs), latest,
      slopePerDay: pts.length >= 3 ? regressionSlope(pts.map((p) => [(p.t - pts[0].t) / DAY, p.v] as [number, number])) : 0,
      outOfRangePct: (vs.filter((v) => levelOf(key, v) !== 'good').length / vs.length) * 100,
      z: sd > 0 ? (latest - m) / sd : 0,
    }];
  });
}

export interface WeatherIn { cloudPct: number; windKmh: number; maxTemp: number; minTemp: number; rainMm: number }
export function summariseForecast(h: { time: string[]; temperature_2m: number[]; cloud_cover: number[]; wind_speed_10m: number[]; precipitation: number[] }, nowMs = Date.now()): WeatherIn {
  const nowLocal = new Date(nowMs + 2 * 3600e3).toISOString().slice(0, 13) + ':00';
  let i = h.time.findIndex((t) => t >= nowLocal); if (i < 0) i = 0;
  const r = (a: number[]) => a.slice(i, i + 24).filter((x) => x != null);
  const t = r(h.temperature_2m);
  return { cloudPct: mean(r(h.cloud_cover)), windKmh: mean(r(h.wind_speed_10m)), maxTemp: Math.max(...t), minTemp: Math.min(...t), rainMm: sum(r(h.precipitation)) };
}

export function oxygenRisk(i: { weather?: WeatherIn | null; latest?: WaterInput | null; loadPct: number; aeration: string }) {
  let s = 10; const reasons: string[] = [];
  const add = (p: number, why: string) => { s += p; reasons.push(why); };
  if (i.loadPct > 0) { s += Math.min(30, i.loadPct * 0.3); if (i.loadPct >= 60) reasons.push(`Fish load is ${Math.round(i.loadPct)}% of what this pond can carry.`); }
  if (i.aeration === 'none') add(10, 'No aeration installed.');
  const l = i.latest;
  if (l) {
    if (l.fish_surfacing) add(35, 'Fish are gulping at the surface.');
    if (l.dissolved_oxygen != null) { if (l.dissolved_oxygen < 3) add(35, 'Measured oxygen is critically low.'); else if (l.dissolved_oxygen < 5) add(18, 'Measured oxygen is below 5 mg/L.'); }
    if (l.temperature_c != null && l.temperature_c > 30) add(8, 'Warm water holds less oxygen.');
    if (l.secchi_cm != null && l.secchi_cm < 20) add(12, 'Dense algae can crash oxygen overnight.');
  }
  const w = i.weather;
  if (w) {
    if (w.cloudPct >= 80) add(12, 'Overcast: less daytime oxygen production.');
    if (w.windKmh < 8) add(6, 'Calm wind: little natural mixing.');
    if (w.maxTemp >= 33) add(8, 'Very hot day forecast.');
    if (w.minTemp >= 22) add(6, 'Warm night forecast: oxygen is lowest before dawn.');
    if (w.rainMm >= 15) add(8, 'Heavy rain can stir the pond and stress fish.');
  }
  const score = Math.min(100, Math.round(s));
  const level = score >= 75 ? 'critical' : score >= 55 ? 'high' : score >= 35 ? 'moderate' : 'low';
  const actions = level === 'low' ? ['Keep your normal routine and log water daily.']
    : level === 'moderate' ? ['Check fish at dawn.', 'Avoid feeding late in the evening.']
    : ['Run the splash pipe or aerator through the night.', 'Skip the evening feed.', 'Inspect fish at first light and have fresh borehole water ready.'];
  return { score, level, reasons, actions };
}

export function farmScore(i: { findings: Finding[]; risk: number; fcr: number | null; survivalPct: number | null; hoursSinceLog: number | null }) {
  let s = 100; const parts: { label: string; points: number }[] = [];
  const add = (label: string, p: number) => { if (p > 0) { s -= p; parts.push({ label, points: p }); } };
  add('Water quality problems', Math.min(40, sum(i.findings.map((f) => (f.level === 'danger' ? 20 : f.level === 'caution' ? 8 : 0)))));
  add('Oxygen risk forecast', Math.round(i.risk * 0.2));
  add('Feed conversion', i.fcr != null && i.fcr > 2 ? Math.min(10, Math.round((i.fcr - 2) * 5)) : 0);
  add('Survival', i.survivalPct != null && i.survivalPct < 85 ? Math.min(15, Math.round((85 - i.survivalPct) / 2)) : 0);
  add('Monitoring gaps', i.hoursSinceLog == null || i.hoursSinceLog > 48 ? 10 : i.hoursSinceLog > 24 ? 4 : 0);
  return { score: Math.max(0, Math.round(s)), parts };
}
