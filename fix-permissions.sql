-- Run this AFTER 001_schema.sql if you get permission denied errors.
-- Grants the minimum required privileges to authenticated role on all tables.
-- (001_schema.sql already does this via RLS policies — this is a fallback.)

grant usage on schema public to authenticated;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.ponds to authenticated;
grant select, insert, update, delete on public.batches to authenticated;
grant select, insert, update, delete on public.water_logs to authenticated;
grant select, insert, update, delete on public.feed_logs to authenticated;
grant select, insert, update, delete on public.samplings to authenticated;
grant select, insert, update, delete on public.mortalities to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
grant select, insert, update, delete on public.sales to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.alerts to authenticated;
grant select, insert, update, delete on public.ai_messages to authenticated;
grant select, insert, update, delete on public.ai_insights to authenticated;
grant select, insert, update, delete on public.image_analyses to authenticated;
grant select on public.articles to anon, authenticated;
grant select, insert, update, delete on public.listings to authenticated;
grant select, insert on public.inquiries to authenticated;
