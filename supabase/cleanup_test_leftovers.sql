-- Sisa data uji dari audit (3 akun yatim + restoran "Kedai Tes"). Jalankan sekali di SQL Editor Supabase.
delete from auth.users where email in (
  select email from auth.users where email ~ '^(fa|fb|fc)_[0-9a-f]{6}@users\.bitebox\.app$'
);
delete from public.restaurants where source = 'user' and name ~ '^Kedai Tes( [0-9])?$';
