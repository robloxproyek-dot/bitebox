-- BiteBox Fase 1 — 0003: Row Level Security
-- Aturan akses ditegakkan di sini, bukan hanya di frontend.

-- anon tidak punya akses apa pun ke data aplikasi
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;

alter table public.import_areas   enable row level security;
alter table public.profiles       enable row level security;
alter table public.taste_profiles enable row level security;
alter table public.follows        enable row level security;
alter table public.restaurants    enable row level security;
alter table public.reviews        enable row level security;
alter table public.review_likes   enable row level security;
alter table public.diary_entries  enable row level security;
alter table public.diary_likes    enable row level security;
alter table public.replies        enable row level security;
alter table public.lists          enable row level security;
alter table public.list_items     enable row level security;
alter table public.group_plans    enable row level security;
alter table public.plan_members   enable row level security;
alter table public.plan_options   enable row level security;
alter table public.plan_votes     enable row level security;

-- import_areas: hanya baca
create policy import_areas_read on public.import_areas for select to authenticated using (true);

-- profiles: semua user login bisa baca (username, nama, avatar, bio); ubah hanya milik sendiri.
-- insert lewat trigger (Fase 2), delete lewat Edge Function.
create policy profiles_read   on public.profiles for select to authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- taste_profiles: pemilik, teman (saling follow), atau anggota rencana dengan share_taste aktif
create policy taste_read on public.taste_profiles for select to authenticated
  using (user_id = auth.uid() or public.is_mutual(user_id, auth.uid()) or public.shares_plan_taste(user_id, auth.uid()));
create policy taste_insert on public.taste_profiles for insert to authenticated with check (user_id = auth.uid());
create policy taste_update on public.taste_profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy taste_delete on public.taste_profiles for delete to authenticated using (user_id = auth.uid());

-- follows
create policy follows_read   on public.follows for select to authenticated using (true);
create policy follows_insert on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy follows_delete on public.follows for delete to authenticated using (follower_id = auth.uid());

-- restaurants: semua bisa baca. User hanya menambah/mengubah baris source='user' miliknya.
-- Tidak ada policy delete (tidak pernah dihapus keras). Baris OSM tidak bisa diubah user.
create policy restaurants_read on public.restaurants for select to authenticated using (true);
create policy restaurants_insert on public.restaurants for insert to authenticated
  with check (source = 'user' and created_by = auth.uid()
              and osm_type is null and osm_id is null and import_area_id is null and is_active);
create policy restaurants_update on public.restaurants for update to authenticated
  using (source = 'user' and created_by = auth.uid())
  with check (source = 'user' and created_by = auth.uid());

-- reviews: publik
create policy reviews_read   on public.reviews for select to authenticated using (true);
create policy reviews_insert on public.reviews for insert to authenticated with check (user_id = auth.uid());
create policy reviews_update on public.reviews for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy reviews_delete on public.reviews for delete to authenticated using (user_id = auth.uid());

create policy review_likes_read   on public.review_likes for select to authenticated using (true);
create policy review_likes_insert on public.review_likes for insert to authenticated with check (user_id = auth.uid());
create policy review_likes_delete on public.review_likes for delete to authenticated using (user_id = auth.uid());

-- diary_entries: private = pemilik; friends_only = pemilik + teman (saling follow); public = semua
create policy diary_read on public.diary_entries for select to authenticated
  using (
    user_id = auth.uid()
    or visibility = 'public'
    or (visibility = 'friends_only' and public.is_mutual(user_id, auth.uid()))
  );
create policy diary_insert on public.diary_entries for insert to authenticated with check (user_id = auth.uid());
create policy diary_update on public.diary_entries for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy diary_delete on public.diary_entries for delete to authenticated using (user_id = auth.uid());

-- like/balasan diary hanya untuk diary yang terlihat oleh user (subquery ikut RLS diary_entries)
create policy diary_likes_read on public.diary_likes for select to authenticated
  using (exists (select 1 from public.diary_entries d where d.id = diary_id));
create policy diary_likes_insert on public.diary_likes for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.diary_entries d where d.id = diary_id));
create policy diary_likes_delete on public.diary_likes for delete to authenticated using (user_id = auth.uid());

create policy replies_read on public.replies for select to authenticated
  using (review_id is not null or exists (select 1 from public.diary_entries d where d.id = diary_id));
create policy replies_insert on public.replies for insert to authenticated
  with check (user_id = auth.uid()
              and (review_id is not null or exists (select 1 from public.diary_entries d where d.id = diary_id)));
create policy replies_update on public.replies for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy replies_delete on public.replies for delete to authenticated using (user_id = auth.uid());

-- lists
create policy lists_read   on public.lists for select to authenticated using (user_id = auth.uid() or is_public);
create policy lists_insert on public.lists for insert to authenticated with check (user_id = auth.uid());
create policy lists_update on public.lists for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy lists_delete on public.lists for delete to authenticated using (user_id = auth.uid());

create policy list_items_read on public.list_items for select to authenticated
  using (exists (select 1 from public.lists l where l.id = list_id));
create policy list_items_insert on public.list_items for insert to authenticated
  with check (exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid()));
create policy list_items_delete on public.list_items for delete to authenticated
  using (exists (select 1 from public.lists l where l.id = list_id and l.user_id = auth.uid()));

-- rencana grup: hanya pembuat dan anggota
create policy plans_read on public.group_plans for select to authenticated
  using (creator_id = auth.uid() or public.is_plan_member(id, auth.uid()));
create policy plans_insert on public.group_plans for insert to authenticated with check (creator_id = auth.uid());
create policy plans_update on public.group_plans for update to authenticated
  using (creator_id = auth.uid()) with check (creator_id = auth.uid());
create policy plans_delete on public.group_plans for delete to authenticated using (creator_id = auth.uid());

create policy plan_members_read on public.plan_members for select to authenticated
  using (public.is_plan_member(plan_id, auth.uid()));
-- pembuat hanya bisa mengundang teman (saling follow) atau dirinya sendiri
create policy plan_members_insert on public.plan_members for insert to authenticated
  with check (
    exists (select 1 from public.group_plans p where p.id = plan_id and p.creator_id = auth.uid())
    and (user_id = auth.uid() or public.is_mutual(auth.uid(), user_id))
  );
create policy plan_members_delete on public.plan_members for delete to authenticated
  using (user_id = auth.uid()
         or exists (select 1 from public.group_plans p where p.id = plan_id and p.creator_id = auth.uid()));

create policy plan_options_read on public.plan_options for select to authenticated
  using (public.is_plan_member(plan_id, auth.uid()));
create policy plan_options_insert on public.plan_options for insert to authenticated
  with check (exists (select 1 from public.group_plans p where p.id = plan_id and p.creator_id = auth.uid()));
create policy plan_options_delete on public.plan_options for delete to authenticated
  using (exists (select 1 from public.group_plans p where p.id = plan_id and p.creator_id = auth.uid()));

create policy plan_votes_read on public.plan_votes for select to authenticated
  using (public.is_plan_member(plan_id, auth.uid()));
create policy plan_votes_insert on public.plan_votes for insert to authenticated
  with check (user_id = auth.uid() and public.is_plan_member(plan_id, auth.uid()));
create policy plan_votes_update on public.plan_votes for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_plan_member(plan_id, auth.uid()));
create policy plan_votes_delete on public.plan_votes for delete to authenticated using (user_id = auth.uid());
