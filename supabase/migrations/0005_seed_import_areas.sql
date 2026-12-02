-- BiteBox Fase 1 — 0005: area import OSM
-- Bandung memakai relation; Jatinangor memakai radius di sekitar node
-- karena yang tersedia hanya node (bukan batas wilayah). Radius bisa diubah kapan saja.
insert into public.import_areas (slug, name, kind, osm_id, radius_m) values
  ('bandung',    'Kota Bandung',      'relation',    13290062,    null),
  ('jatinangor', 'Jatinangor',        'around_node',  11980423068, 6000)
on conflict (slug) do nothing;
