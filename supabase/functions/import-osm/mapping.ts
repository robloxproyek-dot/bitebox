// Adapter OSM -> baris tabel restaurants (sesuai bagian 3 rencana).
// Tidak ada tampilan yang berubah: nilai kosong dibiarkan null, UI menampilkan "–".
const CUISINE_TO_CATEGORY: Record<string, string> = {
  padang: "Rumah Makan Padang",
  sundanese: "Rumah Makan Sunda",
  javanese: "Rumah Makan Jawa",
  japanese: "Ramen & Japanese",
  ramen: "Ramen & Japanese",
  sushi: "Ramen & Japanese",
  coffee_shop: "Kopi & Cafe",
  cafe: "Kopi & Cafe",
  pasta: "Pasta & Italian",
  italian: "Pasta & Italian",
  pizza: "Pasta & Italian",
};
const AMENITY_TO_PLACE_TYPE: Record<string, string> = {
  restaurant: "Resto",
  fast_food: "Resto",
  cafe: "Cafe",
};

export function mapOsmToRow(e: any, importAreaId: number) {
  const t = e.tags ?? {};
  if (!t.name) return null; // tanpa nama tidak berguna di Explore
  const lat = e.lat ?? e.center?.lat ?? null;
  const lng = e.lon ?? e.center?.lon ?? null;
  const cuisines = String(t.cuisine ?? "").split(";").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const category = cuisines.map((c) => CUISINE_TO_CATEGORY[c]).find(Boolean) ?? null;
  return {
    osm_type: e.type,
    osm_id: e.id,
    name: String(t.name).slice(0, 120),
    osm_cuisine: t.cuisine ?? null,
    osm_amenity: t.amenity ?? null,
    category,
    place_type: AMENITY_TO_PLACE_TYPE[t.amenity] ?? "Resto",
    area: t["addr:suburb"] ?? t["addr:city"] ?? null,
    lat,
    lng,
    opening_hours: t.opening_hours ?? null,
    phone: t.phone ?? t["contact:phone"] ?? null,
    website: t.website ?? null,
    source: "osm",
    import_area_id: importAreaId,
    is_active: true,
    last_synced_at: new Date().toISOString(),
  };
}
