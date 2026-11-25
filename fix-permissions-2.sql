-- Fix service_role grants so edge functions (which run as service_role) can write all tables.

grant usage on schema public to service_role;

grant all on public.water_logs to service_role;
grant all on public.alerts to service_role;
grant all on public.tasks to service_role;
grant all on public.ponds to service_role;
grant all on public.profiles to service_role;
grant all on public.batches to service_role;
grant all on public.feed_logs to service_role;
grant all on public.samplings to service_role;
grant all on public.mortalities to service_role;
grant all on public.expenses to service_role;
grant all on public.sales to service_role;
grant all on public.ai_messages to service_role;
grant all on public.ai_insights to service_role;
grant all on public.image_analyses to service_role;
grant all on public.listings to service_role;
grant all on public.inquiries to service_role;
grant all on public.articles to service_role;

-- Also grant sequences so inserts with gen_random_uuid() work
grant usage on all sequences in schema public to authenticated;
grant usage on all sequences in schema public to service_role;
