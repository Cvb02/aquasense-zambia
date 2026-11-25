import { analyseSeries, batchMetrics, densityCheck, evaluateReading, linerStatus } from './core.ts';

export async function farmContext(db: any, pondId?: string | null) {
  let q = db.from('ponds').select('*').eq('archived', false);
  if (pondId) q = q.eq('id', pondId);
  const [{ data: ponds }, { data: profile }] = await Promise.all([
    q,
    db.from('profiles').select('full_name,province,district,farmer_type,years_experience,primary_market,preferred_feed_brand,nearest_market_town').maybeSingle(),
  ]);
  const out: any[] = [];
  for (const p of ponds ?? []) {
    const since = new Date(Date.now() - 14 * 864e5).toISOString();
    const [{ data: logs }, { data: batch }, { data: alerts }] = await Promise.all([
      db.from('water_logs').select('*').eq('pond_id', p.id).gte('recorded_at', since).order('recorded_at'),
      db.from('batches').select('*').eq('pond_id', p.id).eq('status', 'active').maybeSingle(),
      db.from('alerts').select('parameter,severity,message,created_at').eq('pond_id', p.id).eq('resolved', false).limit(10),
    ]);
    let metrics: any = null, density: any = null;
    if (batch) {
      const by = (t: string) => db.from(t).select('*').eq('batch_id', batch.id);
      const [s, m, f, e, sl] = await Promise.all([by('samplings'), by('mortalities'), by('feed_logs'), by('expenses'), by('sales')]);
      metrics = batchMetrics({ batch, samplings: s.data ?? [], mortalities: m.data ?? [], feeds: f.data ?? [], expenses: e.data ?? [], sales: sl.data ?? [] });
      density = densityCheck(p.area_m2, p.depth_m, p.aeration, metrics.alive, metrics.biomassKg);
    }
    const list = logs ?? [];
    const latest = list.length ? list[list.length - 1] : null;
    out.push({ pond: p, latest, stats: analyseSeries(list), findings: latest ? evaluateReading(latest) : [], alerts: alerts ?? [], batch, metrics, density, liner: linerStatus(p.lining, p.liner_installed_on, p.liner_guarantee_months) });
  }
  return { ponds: out, profile };
}

const r = (n: number | null | undefined, d = 1) => (n == null ? null : Math.round(n * 10 ** d) / 10 ** d);
export const compact = (cs: any[], profile?: any) => cs.map((c) => ({
  farmer: profile ? {
    name: profile.full_name || 'farmer',
    province: profile.province,
    district: profile.district,
    farmer_type: profile.farmer_type ?? 'smallholder',
    years_experience: profile.years_experience ?? 0,
    primary_market: profile.primary_market ?? 'local_market',
    preferred_feed_brand: profile.preferred_feed_brand ?? null,
    nearest_market_town: profile.nearest_market_town ?? null,
  } : null,
  pond: { name: c.pond.name, area_m2: c.pond.area_m2, depth_m: c.pond.depth_m, lining: c.pond.lining, water_source: c.pond.water_source, aeration: c.pond.aeration, single_feeding_point: c.pond.single_feeding_point },
  latest_reading: c.latest ? {
    hours_ago: Math.round((Date.now() - Date.parse(c.latest.recorded_at)) / 36e5),
    temperature_c: c.latest.temperature_c, dissolved_oxygen: c.latest.dissolved_oxygen, ph: c.latest.ph,
    ammonia_tan: c.latest.ammonia_tan, secchi_cm: c.latest.secchi_cm, fish_surfacing: c.latest.fish_surfacing,
  } : null,
  findings: c.findings.map((f: any) => `${f.label}: ${f.level}`),
  trend_14d: c.stats.map((s: any) => ({ parameter: s.label, mean: r(s.mean, 2), slope_per_day: r(s.slopePerDay, 3), out_of_range_pct: Math.round(s.outOfRangePct), readings: s.n })),
  open_alerts: c.alerts.map((a: any) => `${a.parameter} ${a.severity}`),
  batch: c.metrics ? {
    age_days: c.metrics.ageDays, fish_alive: c.metrics.alive, survival_pct: r(c.metrics.survivalPct), avg_weight_g: r(c.metrics.weight), weight_source: c.metrics.weightSource,
    expected_weight_g: r(c.metrics.expectedWeight), growth_index_pct: r(c.metrics.growthIndex), biomass_kg: r(c.metrics.biomassKg), fcr: r(c.metrics.fcr, 2),
    target_g: c.batch.target_weight_g, days_to_target: c.metrics.daysToTarget, total_cost_zmw: Math.round(c.metrics.totalCost), revenue_zmw: Math.round(c.metrics.revenue),
    break_even_price_per_kg: r(c.metrics.breakEvenPerKg),
  } : null,
  density: c.density ? { fish_per_m2: r(c.density.fishPerM2), load_pct: Math.round(c.density.loadPct) } : null,
  liner: c.liner?.text ?? null,
}));
