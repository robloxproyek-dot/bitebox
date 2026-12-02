-- BiteBox Fase 1 — 0001: tabel inti
-- Jalankan berurutan 0001 → 0005 di Supabase SQL Editor.

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Area import OSM (Bandung, Jatinangor)
-- kind = 'relation'    -> batas administratif (osm_id = relation ID)
-- kind = 'around_node' -> radius (meter) di sekitar sebuah node (osm_id = node ID)
-- ---------------------------------------------------------------------------
create table public.import_areas (
  id          serial primary key,
  slug        text not null unique,
  name        text not null,
  kind        text not null check (kind in ('relation', 'around_node')),
  osm_id      bigint not null,
  radius_m    integer check (radius_m is null or radius_m between 500 and 20000),
  is_active   boolean not null default true,
  constraint around_needs_radius check (kind <> 'around_node' or radius_m is not null)
);

-- ---------------------------------------------------------------------------
-- Profil (dibuat otomatis lewat trigger di Fase 2)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  username      text not null,
  display_name  text not null,
  avatar        text,
  bio           text not null default '',
  location      text not null default 'Bandung',
  created_at    timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,20}$'),
  constraint display_name_len check (char_length(display_name) between 1 and 40),
  constraint bio_len check (char_length(bio) <= 300)
);
create unique index profiles_username_key on public.profiles (lower(username));

-- Taste profile dipisah dari profiles supaya aturan bacanya bisa lebih ketat
create table public.taste_profiles (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  tags        text[] not null default '{}',
  scores      jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Follow ("teman" = saling mengikuti)
-- ---------------------------------------------------------------------------
create table public.follows (
  follower_id   uuid not null references public.profiles (id) on delete cascade,
  following_id  uuid not null references public.profiles (id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint no_self_follow check (follower_id <> following_id)
);
create index follows_following_idx on public.follows (following_id);

-- ---------------------------------------------------------------------------
-- Restoran (sumber: OSM atau user). Tidak pernah dihapus keras.
-- ---------------------------------------------------------------------------
create table public.restaurants (
  id              uuid primary key default gen_random_uuid(),
  osm_type        text check (osm_type in ('node', 'way', 'relation')),
  osm_id          bigint,
  name            text not null,
  osm_cuisine     text,
  osm_amenity     text,
  category        text,       -- salah satu dari 7 kategori aplikasi, atau null
  place_type      text not null default 'Resto' check (place_type in ('Resto', 'Cafe', 'Warkop', 'Warteg')),
  area            text,
  lat             double precision check (lat is null or lat between -90 and 90),
  lng             double precision check (lng is null or lng between -180 and 180),
  opening_hours   text,       -- teks mentah OSM
  phone           text,
  website         text,
  image_path      text,       -- foto upload user (Storage), bila ada
  source          text not null check (source in ('osm', 'user')),
  created_by      uuid references public.profiles (id) on delete set null,
  import_area_id  integer references public.import_areas (id),
  is_active       boolean not null default true,
  last_synced_at  timestamptz,
  created_at      timestamptz not null default now(),
  constraint name_len check (char_length(name) between 1 and 120),
  constraint osm_rows_have_key check (source <> 'osm' or (osm_type is not null and osm_id is not null)),
  constraint user_rows_have_owner check (source <> 'user' or created_by is not null),
  constraint restaurants_osm_key unique (osm_type, osm_id)   -- NULL tidak bentrok, jadi baris user aman
);
create index restaurants_name_trgm  on public.restaurants using gin (name gin_trgm_ops);
create index restaurants_area_idx   on public.restaurants (area);
create index restaurants_active_idx on public.restaurants (is_active) where is_active;
create index restaurants_creator_idx on public.restaurants (created_by, created_at);

-- ---------------------------------------------------------------------------
-- Review (selalu publik). Satu review per user per restoran.
-- ---------------------------------------------------------------------------
create table public.reviews (
  id              uuid primary key default gen_random_uuid(),
  restaurant_id   uuid not null references public.restaurants (id),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  rating          numeric(2,1) not null check (rating between 1 and 5),
  dish_name       text,
  ordered_dishes  text[] not null default '{}',
  text            text not null default '' check (char_length(text) <= 2000),
  tags            text[] not null default '{}',
  price_tier      text check (price_tier in ('$', '$$', '$$$', '$$$$')),
  spice_level     text check (spice_level in ('Tidak Pedas', 'Sedang', 'Pedas', 'Extra Pedas')),
  vibes           text[] not null default '{}',
  image_path      text,
  created_at      timestamptz not null default now(),
  unique (user_id, restaurant_id)
);
create index reviews_restaurant_idx on public.reviews (restaurant_id);
create index reviews_user_idx on public.reviews (user_id, created_at desc);

create table public.review_likes (
  review_id  uuid not null references public.reviews (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  primary key (review_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Diary (visibilitas: public | friends_only | private, default friends_only)
-- ---------------------------------------------------------------------------
create table public.diary_entries (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references public.profiles (id) on delete cascade,
  title                   text not null default '' check (char_length(title) <= 150),
  text                    text not null default '' check (char_length(text) <= 5000),
  tagged_restaurant_ids   uuid[] not null default '{}',
  images                  text[] not null default '{}',   -- path di Storage
  curated_cards           jsonb,
  visibility              text not null default 'friends_only'
                          check (visibility in ('public', 'friends_only', 'private')),
  created_at              timestamptz not null default now()
);
create index diary_user_idx on public.diary_entries (user_id, created_at desc);

create table public.diary_likes (
  diary_id  uuid not null references public.diary_entries (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  primary key (diary_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Balasan (pada review atau diary, tepat salah satu)
-- ---------------------------------------------------------------------------
create table public.replies (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  review_id   uuid references public.reviews (id) on delete cascade,
  diary_id    uuid references public.diary_entries (id) on delete cascade,
  text        text not null check (char_length(text) between 1 and 1000),
  created_at  timestamptz not null default now(),
  constraint reply_has_one_parent check ((review_id is not null)::int + (diary_id is not null)::int = 1)
);
create index replies_review_idx on public.replies (review_id, created_at);
create index replies_diary_idx  on public.replies (diary_id, created_at);

-- ---------------------------------------------------------------------------
-- List restoran
-- ---------------------------------------------------------------------------
create table public.lists (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  is_public   boolean not null default false,
  created_at  timestamptz not null default now()
);
create table public.list_items (
  list_id        uuid not null references public.lists (id) on delete cascade,
  restaurant_id  uuid not null references public.restaurants (id),
  added_at       timestamptz not null default now(),
  primary key (list_id, restaurant_id)
);

-- ---------------------------------------------------------------------------
-- Rencana makan grup
-- ---------------------------------------------------------------------------
create table public.group_plans (
  id              uuid primary key default gen_random_uuid(),
  creator_id      uuid not null references public.profiles (id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 100),
  scheduled_at    timestamptz,
  area            text not null default 'Bandung',
  share_taste     boolean not null default true,
  common_ground   text,
  created_at      timestamptz not null default now()
);
create table public.plan_members (
  plan_id   uuid not null references public.group_plans (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  primary key (plan_id, user_id)
);
create index plan_members_user_idx on public.plan_members (user_id);
create table public.plan_options (
  plan_id        uuid not null references public.group_plans (id) on delete cascade,
  restaurant_id  uuid not null references public.restaurants (id),
  primary key (plan_id, restaurant_id)
);
create table public.plan_votes (
  plan_id        uuid not null,
  restaurant_id  uuid not null,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  created_at     timestamptz not null default now(),
  primary key (plan_id, user_id),                       -- satu suara per anggota per rencana
  foreign key (plan_id, restaurant_id) references public.plan_options (plan_id, restaurant_id) on delete cascade,
  foreign key (plan_id, user_id)       references public.plan_members (plan_id, user_id) on delete cascade
);
