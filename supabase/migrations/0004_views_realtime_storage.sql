-- BiteBox Fase 1 — 0004: view statistik, realtime, storage

-- Statistik dibaca dari view (security_invoker = RLS pemanggil tetap berlaku)
create view public.restaurant_stats with (security_invoker = true) as
with agg as (
  select restaurant_id,
         count(*)::int                            as review_count,
         round(avg(rating)::numeric, 1)           as avg_rating,
         mode() within group (order by price_tier)  as price_tier,
         mode() within group (order by spice_level) as spice_level
  from public.reviews
  group by restaurant_id
),
tag_rank as (
  select restaurant_id, tag, count(*) n,
         row_number() over (partition by restaurant_id order by count(*) desc, tag) rn
  from public.reviews, unnest(tags) tag
  group by restaurant_id, tag
),
vibe_rank as (
  select restaurant_id, vibe, count(*) n,
         row_number() over (partition by restaurant_id order by count(*) desc, vibe) rn
  from public.reviews, unnest(vibes) vibe
  group by restaurant_id, vibe
)
select a.restaurant_id, a.review_count, a.avg_rating, a.price_tier, a.spice_level,
       coalesce((select array_agg(t.tag order by t.rn) from tag_rank t  where t.restaurant_id = a.restaurant_id and t.rn <= 5), '{}') as top_tags,
       coalesce((select array_agg(v.vibe order by v.rn) from vibe_rank v where v.restaurant_id = a.restaurant_id and v.rn <= 5), '{}') as top_vibes
from agg a;

-- Restoran + statistik dalam satu view (nilai kosong = NULL / larik kosong; UI menampilkan "–")
create view public.restaurants_with_stats with (security_invoker = true) as
select r.*,
       coalesce(s.review_count, 0)      as review_count,
       s.avg_rating,
       s.price_tier,
       s.spice_level,
       coalesce(s.top_tags, '{}')       as top_tags,
       coalesce(s.top_vibes, '{}')      as top_vibes
from public.restaurants r
left join public.restaurant_stats s on s.restaurant_id = r.id;

-- Signature dishes diagregasi dari review
create view public.restaurant_dishes with (security_invoker = true) as
select rv.restaurant_id, dish as dish_name,
       round(avg(rv.rating)::numeric, 1) as rating,
       count(*)::int as votes
from public.reviews rv, unnest(rv.ordered_dishes) dish
group by rv.restaurant_id, dish;

-- Jumlah pengikut / yang diikuti dihitung dari follows
create view public.profile_stats with (security_invoker = true) as
select p.id as user_id,
       (select count(*) from public.follows f where f.following_id = p.id)::int as followers_count,
       (select count(*) from public.follows f where f.follower_id  = p.id)::int as following_count
from public.profiles p;

grant select on public.restaurant_stats, public.restaurants_with_stats,
                public.restaurant_dishes, public.profile_stats to authenticated;

-- Realtime (tetap mematuhi RLS)
alter table public.plan_votes replica identity full;
alter table public.replies    replica identity full;
alter publication supabase_realtime add table public.plan_votes, public.replies;

-- Storage: path file = {user_id}/{nama-file}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars',            'avatars',            true,  2097152, array['image/jpeg','image/png','image/webp']),
  ('restaurant-photos',  'restaurant-photos',  true,  5242880, array['image/jpeg','image/png','image/webp']),
  ('review-photos',      'review-photos',      true,  5242880, array['image/jpeg','image/png','image/webp']),
  ('diary-photos',       'diary-photos',       false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- tulis/ubah/hapus: hanya di folder milik sendiri
create policy storage_write_own on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars','restaurant-photos','review-photos','diary-photos')
              and (storage.foldername(name))[1] = auth.uid()::text);
create policy storage_update_own on storage.objects for update to authenticated
  using (bucket_id in ('avatars','restaurant-photos','review-photos','diary-photos')
         and (storage.foldername(name))[1] = auth.uid()::text);
create policy storage_delete_own on storage.objects for delete to authenticated
  using (bucket_id in ('avatars','restaurant-photos','review-photos','diary-photos')
         and (storage.foldername(name))[1] = auth.uid()::text);

-- baca: bucket publik bebas; diary-photos hanya pemilik atau yang boleh melihat diary-nya
create policy storage_read_public on storage.objects for select to authenticated
  using (bucket_id in ('avatars','restaurant-photos','review-photos'));
create policy storage_read_diary on storage.objects for select to authenticated
  using (bucket_id = 'diary-photos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.diary_entries d where objects.name = any (d.images))
  ));
