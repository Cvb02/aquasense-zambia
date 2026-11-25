import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { batchMetrics, median } from '@core';
import { supabase } from '../lib/supabase';
import { getWeather, LUSAKA } from '../lib/geo';
import type { Alert, Batch, Expense, FeedLog, Listing, Mortality, Pond, Sale, Sampling, Task, WaterLog } from '../types';

export function useRows<T>(table: string, key: unknown[], build?: (q: any) => any, enabled = true) {
  return useQuery({
    queryKey: [table, ...key], enabled,
    queryFn: async () => {
      let q: any = supabase.from(table).select('*');
      if (build) q = build(q);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as T[];
    },
  });
}

export function useSave(table: string) {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries();
  return {
    insert: useMutation({ mutationFn: async (row: any) => { const { data, error } = await supabase.from(table).insert(row).select().single(); if (error) throw error; return data; }, onSuccess: done }),
    insertMany: useMutation({ mutationFn: async (rows: any[]) => { const { error } = await supabase.from(table).insert(rows); if (error) throw error; }, onSuccess: done }),
    update: useMutation({ mutationFn: async ({ id, ...patch }: any) => { const { error } = await supabase.from(table).update(patch).eq('id', id); if (error) throw error; }, onSuccess: done }),
    remove: useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from(table).delete().eq('id', id); if (error) throw error; }, onSuccess: done }),
  };
}

// One call that loads the whole farm and derives everything per pond.
export function useFarm() {
  const since = () => new Date(Date.now() - 30 * 864e5).toISOString();
  const ponds = useRows<Pond>('ponds', ['active'], (q) => q.eq('archived', false).order('created_at'));
  const batches = useRows<Batch>('batches', ['all'], (q) => q.order('stocked_on', { ascending: false }));
  const samplings = useRows<Sampling>('samplings', ['all'], (q) => q.order('sampled_on', { ascending: false }));
  const mortalities = useRows<Mortality>('mortalities', ['all'], (q) => q.order('recorded_on', { ascending: false }));
  const feeds = useRows<FeedLog>('feed_logs', ['all'], (q) => q.order('fed_at', { ascending: false }));
  const expenses = useRows<Expense>('expenses', ['all'], (q) => q.order('spent_on', { ascending: false }));
  const sales = useRows<Sale>('sales', ['all'], (q) => q.order('sold_on', { ascending: false }));
  const logs = useRows<WaterLog>('water_logs', ['30d'], (q) => q.gte('recorded_at', since()).order('recorded_at', { ascending: false }).limit(3000));
  const alerts = useRows<Alert>('alerts', ['open'], (q) => q.eq('resolved', false).order('created_at', { ascending: false }));
  const tasks = useRows<Task>('tasks', ['open'], (q) => q.eq('done', false).order('due_on'));

  const all = [ponds, batches, samplings, mortalities, feeds, expenses, sales, logs, alerts, tasks];
  const loading = all.some((q) => q.isLoading);
  const d = {
    ponds: ponds.data ?? [], batches: batches.data ?? [], samplings: samplings.data ?? [], mortalities: mortalities.data ?? [],
    feeds: feeds.data ?? [], expenses: expenses.data ?? [], sales: sales.data ?? [], logs: logs.data ?? [], alerts: alerts.data ?? [], tasks: tasks.data ?? [],
  };
  return useMemo(() => {
    const metricsOf = (b: Batch) => batchMetrics({
      batch: b,
      samplings: d.samplings.filter((x) => x.batch_id === b.id),
      mortalities: d.mortalities.filter((x) => x.batch_id === b.id),
      feeds: d.feeds.filter((x) => x.batch_id === b.id),
      expenses: d.expenses.filter((x) => x.batch_id === b.id),
      sales: d.sales.filter((x) => x.batch_id === b.id),
    });
    const activeBatch = (pondId: string) => d.batches.find((b) => b.pond_id === pondId && b.status === 'active') ?? null;
    return {
      ...d, loading, metricsOf, activeBatch,
      metricsFor: (pondId: string) => { const b = activeBatch(pondId); return b ? { batch: b, m: metricsOf(b) } : null; },
      latestLog: (pondId: string) => d.logs.find((l) => l.pond_id === pondId) ?? null,
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ponds.data, batches.data, samplings.data, mortalities.data, feeds.data, expenses.data, sales.data, logs.data, alerts.data, tasks.data, loading]);
}

export function usePondWeather(pond?: Pond | null) {
  const lat = pond?.latitude ?? LUSAKA.lat, lng = pond?.longitude ?? LUSAKA.lng;
  return useQuery({ queryKey: ['wx', lat.toFixed(2), lng.toFixed(2)], queryFn: () => getWeather(lat, lng), staleTime: 30 * 60e3 });
}

export function useMarketIndex() {
  const q = useRows<Listing>('listings', ['fish-index'], (x) => x.eq('category', 'fish').eq('kind', 'offer').eq('status', 'active').eq('unit', 'kg').not('price', 'is', null));
  const prices = (q.data ?? []).map((l) => Number(l.price));
  return { median: median(prices), count: prices.length };
}
