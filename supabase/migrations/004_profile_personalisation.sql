-- Add personalisation columns to profiles
alter table public.profiles
  add column if not exists farmer_type text not null default 'smallholder'
    check (farmer_type in ('smallholder','commercial','cooperative','hobbyist')),
  add column if not exists years_experience int not null default 0
    check (years_experience >= 0),
  add column if not exists primary_market text not null default 'local_market'
    check (primary_market in ('local_market','restaurant','contract','self_consumption','export')),
  add column if not exists preferred_feed_brand text,
  add column if not exists farm_latitude double precision,
  add column if not exists farm_longitude double precision,
  add column if not exists nearest_market_town text,
  add column if not exists digest_hour int not null default 7
    check (digest_hour between 5 and 10),
  add column if not exists language text not null default 'en'
    check (language in ('en','bem','nya')),
  add column if not exists avatar_url text,
  add column if not exists bio text;
