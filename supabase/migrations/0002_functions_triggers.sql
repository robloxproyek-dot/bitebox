-- BiteBox Fase 1 — 0002: fungsi bantu dan trigger

-- "Teman" = saling mengikuti
create or replace function public.is_mutual(a uuid, b uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select a is not null and b is not null and exists (
    select 1 from public.follows f1
    join public.follows f2
      on f2.follower_id = f1.following_id and f2.following_id = f1.follower_id
    where f1.follower_id = a and f1.following_id = b
  );
$$;

-- Anggota rencana grup (security definer supaya RLS plan_members tidak rekursif)
create or replace function public.is_plan_member(p_plan uuid, p_user uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.plan_members m where m.plan_id = p_plan and m.user_id = p_user);
$$;

-- Dua user satu rencana yang share_taste-nya aktif (dipakai di Fase 4)
create or replace function public.shares_plan_taste(a uuid, b uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select a is not null and b is not null and exists (
    select 1 from public.group_plans p
    join public.plan_members ma on ma.plan_id = p.id and ma.user_id = a
    join public.plan_members mb on mb.plan_id = p.id and mb.user_id = b
    where p.share_taste
  );
$$;

-- Pembuat rencana otomatis jadi anggota
create or replace function public.add_plan_creator_as_member()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.plan_members (plan_id, user_id) values (new.id, new.creator_id)
  on conflict do nothing;
  return new;
end;
$$;
create trigger group_plans_add_creator
  after insert on public.group_plans
  for each row execute function public.add_plan_creator_as_member();

-- Batas tambah restoran oleh user: 5 per 24 jam
create or replace function public.limit_user_restaurant_inserts()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare recent integer;
begin
  if new.source = 'user' then
    select count(*) into recent from public.restaurants
      where created_by = new.created_by and source = 'user'
        and created_at > now() - interval '24 hours';
    if recent >= 5 then
      raise exception 'Batas tambah restoran per hari tercapai (maks 5)'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
create trigger restaurants_daily_limit
  before insert on public.restaurants
  for each row execute function public.limit_user_restaurant_inserts();

-- User biasa tidak boleh mengubah kolom identitas sumber data
-- (service role / import memakai auth.uid() = null, jadi tidak terkena)
create or replace function public.guard_restaurant_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    if new.source is distinct from old.source
       or new.created_by is distinct from old.created_by
       or new.osm_type is distinct from old.osm_type
       or new.osm_id is distinct from old.osm_id
       or new.import_area_id is distinct from old.import_area_id
       or new.last_synced_at is distinct from old.last_synced_at
       or new.created_at is distinct from old.created_at then
      raise exception 'Kolom ini tidak boleh diubah' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger restaurants_guard_update
  before update on public.restaurants
  for each row execute function public.guard_restaurant_update();

-- Cek duplikat sebelum menyimpan restoran baru (kemiripan nama + area, jarak bila ada koordinat)
create or replace function public.find_similar_restaurants(
  p_name text, p_area text default null, p_lat double precision default null, p_lng double precision default null
)
returns table (id uuid, name text, area text, similarity real, distance_m double precision)
language sql stable
set search_path = public, extensions
as $$
  with c as (
    select r.id, r.name, r.area,
           similarity(lower(r.name), lower(p_name)) as sim,
           case when p_lat is not null and p_lng is not null and r.lat is not null and r.lng is not null
                then 6371000 * 2 * asin(sqrt(
                  power(sin(radians(r.lat - p_lat) / 2), 2) +
                  cos(radians(p_lat)) * cos(radians(r.lat)) * power(sin(radians(r.lng - p_lng) / 2), 2)))
           end as dist
    from public.restaurants r
    where r.is_active and r.name % p_name
  )
  select c.id, c.name, c.area, c.sim::real, c.dist
  from c
  where (c.dist is not null and c.dist < 300 and c.sim >= 0.3)
     or (c.sim >= 0.5 and (p_area is null or c.area is null or c.area ilike '%' || p_area || '%' or p_area ilike '%' || c.area || '%'))
  order by c.sim desc
  limit 5;
$$;
