-- Daily digest at 05:00 UTC (07:00 Zambia time). Replace the two placeholders.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'aquasense-daily-digest',
  '0 5 * * *',
  $$
  select net.http_post(
    url := 'https://cseueqebbfughnfcouic.supabase.co/functions/v1/daily-digest',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'aquasense-cron-2026'),
    body := '{}'::jsonb
  );
  $$
);
