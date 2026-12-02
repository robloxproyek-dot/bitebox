// BiteBox — Edge Function import OSM (dipanggil terjadwal mingguan, service role).
// Browser TIDAK pernah memanggil Overpass langsung.
// Query dibagi per jenis (restaurant, cafe, fast_food) agar tidak melewati batas waktu.
import { createClient } from "npm:@supabase/supabase-js@2";
import { mapOsmToRow } from "./mapping.ts";

const OVERPASS = "https://overpass-api.de/api/interpreter";
const USER_AGENT = "BiteBox/1.0 (kontak: GANTI_EMAIL_KAMU)"; // kebijakan Overpass: wajib jelas
const AMENITIES = ["restaurant", "cafe", "fast_food"] as const;

function buildQuery(a: { kind: string; osm_id: number; radius_m: number | null }, amenity: string) {
  const head = "[out:json][timeout:90];";
  const body =
    a.kind === "relation"
      ? `area(${3600000000 + Number(a.osm_id)})->.s;\nnwr["amenity"="${amenity}"](area.s);`
      : `node(${a.osm_id})->.c;\nnwr["amenity"="${amenity}"](around.c:${a.radius_m});`;
  return `${head}\n${body}\nout center tags;`;
}

async function fetchOverpass(query: string): Promise<any[]> {
  const res = await fetch(OVERPASS, {
    method: "POST",
    headers: { "User-Agent": USER_AGENT, "Content-Type": "application/x-www-form-urlencoded" },
    body: "data=" + encodeURIComponent(query),
  });
  if (!res.ok) throw new Error(`Overpass ${res.status}`);
  return (await res.json()).elements ?? [];
}

Deno.serve(async (req) => {
  // Hanya bisa dipanggil dengan service key (cron Supabase / pemanggil terpercaya)
  const auth = req.headers.get("Authorization") ?? "";
  if (auth !== `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`) {
    return new Response("forbidden", { status: 403 });
  }
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const { data: areas, error } = await supabase
    .from("import_areas").select("*").eq("is_active", true);
  if (error) return new Response(error.message, { status: 500 });

  const report: Record<string, unknown>[] = [];
  for (const area of areas ?? []) {
    for (const amenity of AMENITIES) {
      const started = new Date().toISOString();
      try {
        const elements = await fetchOverpass(buildQuery(area, amenity));
        const rows = elements.map((e) => mapOsmToRow(e, area.id)).filter(Boolean) as any[];
        // Upsert berdasarkan (osm_type, osm_id). Kolom 'source' dan 'created_by' tidak
        // disentuh; baris source='user' tidak pernah cocok karena osm_id-nya null.
        for (let i = 0; i < rows.length; i += 500) {
          const { error: upErr } = await supabase
            .from("restaurants")
            .upsert(rows.slice(i, i + 500), { onConflict: "osm_type,osm_id" });
          if (upErr) throw upErr;
        }
        // Yang tidak muncul lagi di OSM dinonaktifkan, bukan dihapus
        const seen = rows.map((r) => r.osm_id);
        if (seen.length) {
          await supabase.from("restaurants").update({ is_active: false })
            .eq("import_area_id", area.id).eq("osm_amenity", amenity)
            .eq("is_active", true).not("osm_id", "in", `(${seen.join(",")})`);
        }
        report.push({ area: area.slug, amenity, fetched: elements.length, upserted: rows.length, started });
      } catch (e) {
        report.push({ area: area.slug, amenity, error: String(e), started });
      }
      await new Promise((r) => setTimeout(r, 2000)); // jeda sopan antar request
    }
  }
  return Response.json({ report });
});
