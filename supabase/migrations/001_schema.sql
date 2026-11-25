-- PROFILES -------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  province text,
  district text,
  notify_email boolean not null default true,
  notify_digest boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email, new.raw_user_meta_data->>'phone');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- PONDS ----------------------------------------------------------------
create table public.ponds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  latitude double precision,
  longitude double precision,
  address text,
  area_m2 numeric not null check (area_m2 > 0),
  depth_m numeric not null default 1.2 check (depth_m > 0),
  lining text not null default 'earthen' check (lining in ('earthen','liner','concrete')),
  liner_installed_on date,
  liner_guarantee_months int,
  water_source text not null default 'borehole' check (water_source in ('borehole','stream','river','tap','rain','dam')),
  aeration text not null default 'none' check (aeration in ('none','splash','mechanical')),
  single_feeding_point boolean not null default true,
  device_key text not null unique default replace(gen_random_uuid()::text, '-', ''),
  species text not null default 'tilapia',
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- STOCKING BATCHES (one active per pond) -------------------------------
create table public.batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid not null references public.ponds(id) on delete cascade,
  name text not null,
  stocked_on date not null,
  fingerlings int not null check (fingerlings > 0),
  start_weight_g numeric not null default 5 check (start_weight_g > 0),
  cost_per_fingerling numeric not null default 0,
  source text,
  target_weight_g numeric not null default 350,
  status text not null default 'active' check (status in ('active','harvested')),
  harvested_on date,
  created_at timestamptz not null default now()
);
create unique index one_active_batch_per_pond on public.batches(pond_id) where status = 'active';

-- WATER LOGS -----------------------------------------------------------
create table public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid not null references public.ponds(id) on delete cascade,
  recorded_at timestamptz not null default now(),
  temperature_c numeric check (temperature_c between 0 and 50),
  dissolved_oxygen numeric check (dissolved_oxygen between 0 and 25),
  ph numeric check (ph between 0 and 14),
  ammonia_tan numeric check (ammonia_tan >= 0),
  secchi_cm numeric check (secchi_cm >= 0),
  water_colour text check (water_colour in ('clear','light_green','green','brown','dark','milky')),
  fish_surfacing boolean not null default false,
  source text not null default 'manual' check (source in ('manual','device')),
  notes text,
  created_at timestamptz not null default now(),
  constraint has_measurement check (coalesce(temperature_c, dissolved_oxygen, ph, ammonia_tan, secchi_cm) is not null or fish_surfacing)
);
create index water_logs_pond_time on public.water_logs(pond_id, recorded_at desc);

-- FEED, SAMPLING, MORTALITY, MONEY ---------------------------------------
create table public.feed_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid not null references public.ponds(id) on delete cascade,
  batch_id uuid references public.batches(id) on delete set null,
  fed_at timestamptz not null default now(),
  feed_type text not null check (feed_type in ('starter','grower','finisher')),
  amount_kg numeric not null check (amount_kg > 0),
  cost numeric not null default 0,
  notes text,
  created_at timestamptz not null default now()
);
create index feed_logs_batch on public.feed_logs(batch_id, fed_at desc);

create table public.samplings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid not null references public.ponds(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete cascade,
  sampled_on date not null default current_date,
  weights_g numeric[] not null,
  avg_weight_g numeric not null,
  notes text,
  created_at timestamptz not null default now()
);

create table public.mortalities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid not null references public.ponds(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete cascade,
  recorded_on date not null default current_date,
  count int not null check (count > 0),
  cause text not null default 'unknown',
  notes text,
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid references public.ponds(id) on delete cascade,
  batch_id uuid references public.batches(id) on delete set null,
  spent_on date not null default current_date,
  category text not null check (category in ('liner','labour','transport','electricity','medication','equipment','water','other')),
  amount numeric not null check (amount >= 0),
  description text,
  created_at timestamptz not null default now()
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid not null references public.ponds(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete cascade,
  sold_on date not null default current_date,
  weight_kg numeric not null check (weight_kg > 0),
  fish_count int,
  price_per_kg numeric not null check (price_per_kg >= 0),
  buyer text,
  notes text,
  created_at timestamptz not null default now()
);

-- TASKS, ALERTS, AI ------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid references public.ponds(id) on delete cascade,
  title text not null,
  detail text,
  due_on date not null default current_date,
  done boolean not null default false,
  done_at timestamptz,
  source text not null default 'manual' check (source in ('system','ai','manual')),
  priority text not null default 'normal' check (priority in ('low','normal','high')),
  created_at timestamptz not null default now()
);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid not null references public.ponds(id) on delete cascade,
  parameter text not null,
  value numeric,
  severity text not null check (severity in ('caution','danger')),
  message text not null,
  action text,
  resolved boolean not null default false,
  resolved_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);
create index alerts_open on public.alerts(pond_id, resolved);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid references public.ponds(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create table public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid references public.ponds(id) on delete cascade,
  summary text,
  content jsonb not null,
  stats jsonb,
  created_at timestamptz not null default now()
);

create table public.image_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pond_id uuid references public.ponds(id) on delete set null,
  analysis_type text not null check (analysis_type in ('fish_health','water','fish_size','site')),
  storage_path text not null,
  note text,
  result jsonb not null,
  created_at timestamptz not null default now()
);

-- Owner-only RLS for every user table
do $$ declare t text; begin
  foreach t in array array['ponds','batches','water_logs','feed_logs','samplings','mortalities','expenses','sales','tasks','alerts','ai_messages','ai_insights','image_analyses'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner full access" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- EDUCATION --------------------------------------------------------------
create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null,
  summary text not null,
  body text not null,
  read_minutes int not null default 3,
  sort_order int not null default 0
);
alter table public.articles enable row level security;
create policy "articles readable" on public.articles for select to anon, authenticated using (true);

-- MARKETPLACE ------------------------------------------------------------
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('offer','wanted','business')),
  category text not null check (category in ('fish','fingerlings','feed','liners','equipment','services','other')),
  title text not null,
  description text,
  price numeric,
  unit text not null default 'kg',
  quantity text,
  province text,
  district text,
  latitude double precision,
  longitude double precision,
  contact_name text not null,
  phone text,
  whatsapp text,
  status text not null default 'active' check (status in ('active','closed')),
  created_at timestamptz not null default now()
);
create index listings_browse on public.listings(status, category, created_at desc);
alter table public.listings enable row level security;
create policy "browse active or own" on public.listings for select to authenticated using (status = 'active' or user_id = auth.uid());
create policy "insert own" on public.listings for insert to authenticated with check (user_id = auth.uid());
create policy "update own" on public.listings for update to authenticated using (user_id = auth.uid());
create policy "delete own" on public.listings for delete to authenticated using (user_id = auth.uid());

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  from_user_id uuid not null references auth.users(id) on delete cascade,
  message text not null,
  contact_phone text,
  created_at timestamptz not null default now()
);
alter table public.inquiries enable row level security;
create policy "sender reads own" on public.inquiries for select to authenticated using (from_user_id = auth.uid());

-- STORAGE (private photo bucket, folder per user) -------------------------
insert into storage.buckets (id, name, public) values ('pond-images', 'pond-images', false) on conflict do nothing;
create policy "own images read" on storage.objects for select to authenticated
  using (bucket_id = 'pond-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own images insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'pond-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own images delete" on storage.objects for delete to authenticated
  using (bucket_id = 'pond-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- REALTIME ----------------------------------------------------------------
alter publication supabase_realtime add table public.alerts;
