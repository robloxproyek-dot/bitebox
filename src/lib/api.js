// Lapisan data BiteBox: semua panggilan Supabase dan pemetaan baris database -> bentuk data yang dipakai UI.
import { placeImage, dishImage, diaryStockImages, isStockUrl } from "./foodImages";
import { supabase } from "./supabase";

const TECH_DOMAIN = "users.bitebox.app";
export const emailFromUsername = (u) => `${String(u).trim().toLowerCase()}@${TECH_DOMAIN}`;

// ---------------------------------------------------------------------------
// Pesan error yang ramah
// ---------------------------------------------------------------------------
export function friendlyError(err, fallback = "Terjadi kesalahan. Coba lagi.") {
  if (!err) return fallback;
  const code = err.code || err.error || "";
  const msg = (err.message || "").toLowerCase();
  if (code === "23505") return "Data ini sudah ada (misalnya kamu sudah mereview tempat ini).";
  if (code === "42501" || msg.includes("row-level security")) return "Kamu tidak punya izin untuk aksi ini.";
  if (msg.includes("invalid login credentials")) return "Username atau password salah.";
  if (msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("network request failed"))
    return "Tidak ada koneksi. Periksa internetmu lalu coba lagi.";
  if (msg.includes("invalid_password")) return "Password harus 8–72 karakter.";
  if (msg === "wrong_current_password") return "Password saat ini salah.";
  if (msg === "image_type") return "Format foto harus JPG, PNG, atau WebP.";
  if (msg === "image_too_large") return "Foto terlalu besar. Pilih foto lain.";
  if (code === "invalid_username") return "Username 3–20 karakter: huruf kecil, angka, atau garis bawah.";
  if (code === "invalid_password") return "Password harus 8–72 karakter.";
  if (code === "username_taken" || code === "username_exists" || msg.includes("already")) return "Username sudah dipakai.";
  if (code === "rate_limited" || code === "429") return "Terlalu banyak percobaan. Tunggu sebentar.";
  return fallback;
}

async function must(promise) {
  const { data, error } = await promise;
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------------
// AUTH
// ---------------------------------------------------------------------------
export async function signIn(username, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: emailFromUsername(username),
    password,
  });
  if (error) throw error;
  return data.session;
}

export async function registerAccount(username, password) {
  const { error } = await supabase.functions.invoke("register", {
    body: { username: String(username).trim().toLowerCase(), password },
  });
  if (error) {
    let body = null;
    try {
      body = await error.context?.json?.();
    } catch {
      /* abaikan */
    }
    const e = new Error(body?.error || error.message);
    e.code = body?.error;
    throw e;
  }
  return signIn(username, password);
}

export async function deleteAccount() {
  const { error } = await supabase.functions.invoke("delete-account", { body: {} });
  if (error) throw error;
}

export const signOut = () => supabase.auth.signOut();
export const getSession = async () => (await supabase.auth.getSession()).data.session;

// ---------------------------------------------------------------------------
// STORAGE
// ---------------------------------------------------------------------------
const isHttp = (s) => /^https?:\/\//i.test(s || "");

export function publicUrl(bucket, path) {
  if (!path) return "";
  if (isHttp(path)) return path;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

// Foto diary privat -> signed URL (1 jam). Path yang berupa URL penuh dipakai apa adanya.
export async function resolveDiaryImages(diaries) {
  const paths = [...new Set(diaries.flatMap((d) => d.images || []).filter((p) => p && !isHttp(p)))];
  const map = {};
  if (paths.length) {
    const { data } = await supabase.storage.from("diary-photos").createSignedUrls(paths, 3600);
    (data || []).forEach((row) => {
      if (row.signedUrl) map[row.path] = row.signedUrl;
    });
  }
  return (p) => (isHttp(p) ? p : map[p] || "");
}

// ---------------------------------------------------------------------------
// PEMETAAN
// ---------------------------------------------------------------------------
const AVATAR_BGS = [
  "bg-[#E8B849] text-[#1E1B18]",
  "bg-[#627550] text-white",
  "bg-[#8C6D46] text-white",
  "bg-[#3B82A6] text-white",
  "bg-[#4A5568] text-white",
];
const AVATAR_HEX = ["E8B849/1E1B18", "627550/FFFFFF", "8C6D46/FFFFFF", "3B82A6/FFFFFF", "4A5568/FFFFFF"];
const hashIdx = (s, n) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % n;

export const initialsOf = (name) => (name || "U").trim().slice(0, 2).toUpperCase();
export const DEFAULT_COVER = "/images/food/cover-default.jpg";
// Placeholder lokal (data URI): tanpa request jaringan, aman untuk 1.700+ kartu restoran.
const placeholder = (w, h, text) => {
  const letter = (String(text || "B").trim()[0] || "B").toUpperCase().replace(/[<>&"']/g, "B");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#EFE7D8"/><text x="50%" y="50%" fill="#D9462F" font-family="sans-serif" font-weight="800" font-size="${Math.round(Math.min(w, h) / 2.5)}" text-anchor="middle" dominant-baseline="central">${letter}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const fmtDate = (iso) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
export const fmtDateTime = (iso) => {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())} · ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
export function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "Baru";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}j`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}h`;
  return fmtDate(iso);
}

const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
export const fmtPlanDate = (iso) => {
  if (!iso) return "Jadwal belum ditentukan";
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} · ${p(d.getHours())}.${p(d.getMinutes())}`;
};

// "Sab, 28 Nov · 19.00" -> ISO. Gagal dibaca -> null (jadwal belum ditentukan).
export function parsePlanDate(text) {
  const m = String(text || "").match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*[^0-9]*(\d{1,2})[.:](\d{2})/);
  if (!m) return null;
  const mi = MONTHS.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
  if (mi < 0) return null;
  const now = new Date();
  let d = new Date(now.getFullYear(), mi, Number(m[1]), Number(m[3]), Number(m[4]));
  if (d.getTime() < now.getTime() - 86400000) d = new Date(now.getFullYear() + 1, mi, Number(m[1]), Number(m[3]), Number(m[4]));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const PRICE_TEXT = {
  $: "Di bawah Rp25 rb/orang",
  $$: "Rp25–75 rb/orang",
  $$$: "Rp75–150 rb/orang",
  $$$$: "Di atas Rp150 rb/orang",
};

function cuisineOf(r) {
  const c = `${r.osm_cuisine || ""} ${r.category || ""}`.toLowerCase();
  if (/japan|ramen|sushi|udon|izakaya/.test(c)) return "Japanese";
  if (/ital|pizza|pasta/.test(c)) return "Italian";
  if (/coffee|kopi|cafe/.test(c) || r.osm_amenity === "cafe") return "Coffee";
  if (/padang|sunda|jawa|indones|regional|warteg|warkop|nasi/.test(c)) return "Indonesian";
  return "";
}

export function mapRestaurant(r, dishesByResto = {}) {
  const tags = r.top_tags || [];
  const category =
    r.category ||
    (r.osm_cuisine ? r.osm_cuisine.split(";")[0].replace(/_/g, " ") : r.place_type === "Cafe" ? "Cafe" : "Restoran");
  const area = r.area || "Bandung";
  return {
    id: r.id,
    name: r.name,
    category: category.charAt(0).toUpperCase() + category.slice(1),
    placeType: r.place_type,
    cuisine: cuisineOf(r),
    area,
    lat: r.lat,
    lng: r.lng,
    distanceKm: null, // diisi dari geolocation bila diizinkan
    rating: r.avg_rating != null ? Number(r.avg_rating) : null,
    reviewCount: r.review_count || 0,
    priceTier: r.price_tier || "",
    priceRange: r.price_tier ? PRICE_TEXT[r.price_tier] : "Harga belum ada",
    spiceLevel: r.spice_level || null,
    vibes: r.top_vibes || [],
    hours: r.opening_hours || "Jam buka belum ada",
    tags,
    matchReason: r.review_count ? `${r.review_count} review dari pengguna BiteBox.` : "Belum ada review. Jadilah yang pertama.",
    description: [category, area].filter(Boolean).join(" di "),
    phone: r.phone,
    website: r.website,
    source: r.source,
    image: r.image_path
      ? publicUrl("restaurant-photos", r.image_path)
      : placeImage(`${r.category || ""} ${r.name || ""} ${r.osm_cuisine || ""}`, r.id) || placeholder(800, 500, r.name),
    signatureDishes: (dishesByResto[r.id] || []).sort((a, b) => b.votes - a.votes || b.rating - a.rating).slice(0, 5),
  };
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)) * 10) / 10;
}

// ---- taste ----
export const DEFAULT_TASTE = { spicy: 3, sweet: 3, savory: 3 };
const DIM_LABEL = { spicy: "Spicy", sweet: "Sweet", savory: "Savory" };
export function tasteBadgeOf(levels) {
  if (!levels) return "Food Explorer";
  const top = Object.entries(levels).sort((a, b) => b[1] - a[1])[0][0];
  return { spicy: "Spicy Lover", sweet: "Sweet Tooth", savory: "Savory Fan" }[top];
}
export function archetypeOf(levels) {
  const [a, b] = Object.entries(levels || DEFAULT_TASTE).sort((x, y) => y[1] - x[1]);
  return `The ${DIM_LABEL[a[0]]} ${DIM_LABEL[b[0]]} Explorer`;
}
const tasteVal = (v) => (v != null && !Number.isNaN(Number(v)) ? Number(v) : 3);

export function tasteSimilarity(a, b) {
  if (!a || !b) return null;
  const diffs = ["spicy", "sweet", "savory"].map((k) => Math.abs(tasteVal(a[k]) - tasteVal(b[k])));
  return Math.round((1 - diffs.reduce((s, x) => s + x, 0) / diffs.length / 4) * 100);
}

export function buildTwinData(user, meLevels, myReviews, theirReviews, restaurantsById) {
  const t = user.tasteLevels;
  const pct = tasteSimilarity(meLevels, t);
  const base = { matchScore: pct, summaryLine: "", matchReasons: [], sharedPlaces: [], differenceNote: "" };
  if (pct == null) return base;
  const dims = ["spicy", "sweet", "savory"];
  const reasons = dims.map((k) => {
    const mineVal = tasteVal(meLevels[k]);
    const theirVal = tasteVal(t[k]);
    return {
      icon: { spicy: "🌶️", sweet: "🍰", savory: "🍜" }[k],
      title: `Level ${DIM_LABEL[k].toLowerCase()}`,
      desc: `Kamu ${mineVal}/5 · ${user.displayName} ${theirVal}/5`,
      stat: `${Math.round((1 - Math.abs(mineVal - theirVal) / 4) * 100)}%`,
    };
  });
  const mine = new Map(myReviews.map((r) => [r.restaurant_id, r.rating]));
  const shared = theirReviews.filter((r) => mine.has(r.restaurant_id));
  const sharedPlaces = shared.slice(0, 3).map((r) => ({
    name: restaurantsById[r.restaurant_id]?.name || "Tempat",
    emoji: "🍽️",
    score: `Kamu ${mine.get(r.restaurant_id)} · ${user.displayName} ${r.rating}`,
  }));
  if (shared.length) {
    const avgDiff = shared.reduce((s, r) => s + Math.abs(mine.get(r.restaurant_id) - r.rating), 0) / shared.length;
    reasons.push({
      icon: "=",
      title: "Resto yang sama-sama direview",
      desc: `Rating kalian rata-rata beda ${avgDiff.toFixed(1).replace(".", ",")}`,
      stat: String(shared.length),
    });
  }
  const worst = dims.map((k) => [k, Math.abs(tasteVal(meLevels[k]) - tasteVal(t[k]))]).sort((a, b) => b[1] - a[1])[0];
  return {
    matchScore: pct,
    summaryLine: `Kamu dan ${user.displayName} punya selera ${pct}% mirip.`,
    matchReasons: reasons,
    sharedPlaces,
    differenceNote:
      worst[1] === 0
        ? "Selera kalian sama persis di semua level."
        : `Bedanya: ${user.displayName} ${DIM_LABEL[worst[0]].toLowerCase()} ${tasteVal(t[worst[0]])}, kamu ${tasteVal(meLevels[worst[0]])}.`,
  };
}

export function mapProfileBase(p, stats, selfId) {
  const i = hashIdx(p.id, AVATAR_BGS.length);
  const isMe = p.id === selfId;
  return {
    id: isMe ? "me" : p.id,
    uid: p.id,
    displayName: p.display_name,
    username: p.username,
    initials: initialsOf(p.display_name),
    avatar: p.avatar ? publicUrl("avatars", p.avatar) : "",
    avatarFallback: `https://placehold.co/160x160/${isMe ? "D9462F/FFFFFF" : AVATAR_HEX[i]}?text=${encodeURIComponent(initialsOf(p.display_name))}`,
    avatarBg: isMe ? "bg-[#D9462F] text-white" : AVATAR_BGS[i],
    coverImage: p.cover ? publicUrl("avatars", p.cover) : DEFAULT_COVER,
    bio: p.bio || "",
    location: p.location || "",
    followersCount: stats?.followers_count || 0,
    followingCount: stats?.following_count || 0,
  };
}

const reviewPaths = (rv) =>
  rv.image_paths && rv.image_paths.length ? rv.image_paths : rv.image_path ? [rv.image_path] : [];

export function mapReview(rv, ctx) {
  const author = ctx.profilesByUid[rv.user_id];
  const resto = ctx.restaurantsById[rv.restaurant_id];
  const likes = ctx.reviewLikes[rv.id] || [];
  const paths = reviewPaths(rv);
  const dishName = rv.dish_name || rv.ordered_dishes?.[0] || "Menu Pilihan";
  // Foto contoh (URL stok dari data dummy) diganti foto yang sesuai nama hidangannya.
  const stockOnly = paths.length > 0 && paths.every(isStockUrl);
  const stockImg = stockOnly ? dishImage(dishName) || resto?.image || "" : "";
  const images = stockOnly ? (stockImg ? [stockImg] : []) : paths.map((pth) => publicUrl("review-photos", pth));
  return {
    id: rv.id,
    authorId: rv.user_id === ctx.selfId ? "me" : rv.user_id,
    authorName: author?.displayName || "Pengguna",
    authorUsername: author?.username || "",
    authorInitials: author?.initials || "U",
    authorAvatarBg: author?.avatarBg || "bg-[#D9462F] text-white",
    restaurantId: rv.restaurant_id,
    restaurantName: resto?.name || "Tempat",
    area: (resto?.area || "").split(",")[0],
    dishName,
    orderedDishes: rv.ordered_dishes || [],
    rating: Number(rv.rating),
    date: fmtDate(rv.created_at),
    timeAgo: timeAgo(rv.created_at),
    text: rv.text,
    tags: rv.tags || [],
    imagePaths: reviewPaths(rv),
    images,
    photoless: paths.length === 0,
    image: images[0] || resto?.image || "",
    imagePath: reviewPaths(rv)[0] || null,
    likes: likes.length,
    liked: likes.includes(ctx.selfId),
    createdAt: rv.created_at,
    userUid: rv.user_id,
  };
}

export function mapDiary(d, ctx, imgResolver) {
  const author = ctx.profilesByUid[d.user_id];
  const likes = ctx.diaryLikes[d.id] || [];
  const rawImgs = d.images || [];
  const placeNames = (d.tagged_restaurant_ids || []).map((id) => ctx.restaurantsById[id]).filter(Boolean).map((r) => `${r.category} ${r.name}`);
  const stockOnly = rawImgs.length > 0 && rawImgs.every(isStockUrl);
  const stockImgs = stockOnly ? diaryStockImages(d.title, d.text, placeNames, d.id, rawImgs.length) : [];
  return {
    id: d.id,
    authorId: d.user_id === ctx.selfId ? "me" : d.user_id,
    authorName: author?.displayName || "Pengguna",
    authorUsername: author?.username || "",
    authorInitials: author?.initials || "U",
    authorAvatarBg: author?.avatarBg || "bg-[#D9462F] text-white",
    timeAgo: timeAgo(d.created_at),
    timestamp: fmtDateTime(d.created_at),
    title: d.title,
    text: d.text,
    taggedPlaces: (d.tagged_restaurant_ids || []).map((id) => ctx.restaurantsById[id]?.name).filter(Boolean),
    images: stockOnly ? stockImgs : rawImgs.map(imgResolver).filter(Boolean),
    imageItems: rawImgs.map((path, i) => ({ path, url: stockOnly ? stockImgs[i] || imgResolver(path) : imgResolver(path) })),
    curatedCards: d.curated_cards || undefined,
    visibility: d.visibility,
    likes: likes.length,
    liked: likes.includes(ctx.selfId),
    createdAt: d.created_at,
    userUid: d.user_id,
  };
}

export function mapReply(rp, ctx) {
  const author = ctx.profilesByUid[rp.user_id];
  return {
    id: rp.id,
    authorId: rp.user_id === ctx.selfId ? "me" : rp.user_id,
    authorName: author?.displayName || "Pengguna",
    authorUsername: author?.username || "",
    authorInitials: author?.initials || "U",
    authorAvatarBg: author?.avatarBg || "bg-[#D9462F] text-white",
    timeAgo: timeAgo(rp.created_at),
    text: rp.text,
    postId: rp.review_id || rp.diary_id,
  };
}

// ---------------------------------------------------------------------------
// LOAD DATA
// ---------------------------------------------------------------------------
async function selectAll(table, build = (q) => q, pageSize = 1000) {
  const out = [];
  for (let from = 0; ; from += pageSize) {
    const rows = await must(build(supabase.from(table).select("*")).range(from, from + pageSize - 1));
    out.push(...rows);
    if (rows.length < pageSize) break;
  }
  return out;
}

export async function loadRestaurants() {
  const [rows, dishes] = await Promise.all([
    selectAll("restaurants_with_stats", (q) => q.eq("is_active", true).order("id")),
    selectAll("restaurant_dishes", (q) => q.order("restaurant_id")),
  ]);
  const byResto = {};
  dishes.forEach((d) => {
    (byResto[d.restaurant_id] ||= []).push({ name: d.dish_name, rating: Number(d.rating), votes: d.votes });
  });
  return rows.map((r) => mapRestaurant(r, byResto));
}

export async function loadSocial(selfId) {
  const [profiles, stats, follows, tastes] = await Promise.all([
    selectAll("profiles"),
    selectAll("profile_stats"),
    selectAll("follows", (q) => q.or(`follower_id.eq.${selfId},following_id.eq.${selfId}`)),
    selectAll("taste_profiles"),
  ]);
  const statsByUid = Object.fromEntries(stats.map((s) => [s.user_id, s]));
  const tasteByUid = Object.fromEntries(tastes.map((t) => [t.user_id, t]));
  const following = follows.filter((f) => f.follower_id === selfId).map((f) => f.following_id);
  const followers = follows.filter((f) => f.following_id === selfId).map((f) => f.follower_id);
  return { profiles, statsByUid, tasteByUid, following, followers };
}

export async function loadContent() {
  const [reviews, diaries] = await Promise.all([
    must(supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(300)),
    must(supabase.from("diary_entries").select("*").order("created_at", { ascending: false }).limit(200)),
  ]);
  const rIds = reviews.map((r) => r.id);
  const dIds = diaries.map((d) => d.id);
  const chunk = async (table, col, ids) => (ids.length ? must(supabase.from(table).select("*").in(col, ids)) : []);
  const [rLikes, dLikes, rReplies, dReplies] = await Promise.all([
    chunk("review_likes", "review_id", rIds),
    chunk("diary_likes", "diary_id", dIds),
    chunk("replies", "review_id", rIds),
    chunk("replies", "diary_id", dIds),
  ]);
  const reviewLikes = {};
  rLikes.forEach((l) => (reviewLikes[l.review_id] ||= []).push(l.user_id));
  const diaryLikes = {};
  dLikes.forEach((l) => (diaryLikes[l.diary_id] ||= []).push(l.user_id));
  const imgResolver = await resolveDiaryImages(diaries);
  return { reviews, diaries, replies: [...rReplies, ...dReplies], reviewLikes, diaryLikes, imgResolver };
}

export async function loadReplies(postIds) {
  const [a, b] = await Promise.all([
    postIds.length ? must(supabase.from("replies").select("*").in("review_id", postIds)) : [],
    postIds.length ? must(supabase.from("replies").select("*").in("diary_id", postIds)) : [],
  ]);
  return [...a, ...b];
}

export async function loadPlans() {
  const plans = await must(supabase.from("group_plans").select("*").order("created_at", { ascending: false }));
  if (!plans.length) return [];
  const ids = plans.map((p) => p.id);
  const [members, options, votes] = await Promise.all([
    must(supabase.from("plan_members").select("*").in("plan_id", ids)),
    must(supabase.from("plan_options").select("*").in("plan_id", ids)),
    must(supabase.from("plan_votes").select("*").in("plan_id", ids)),
  ]);
  return plans.map((p) => ({ plan: p, members: members.filter((m) => m.plan_id === p.id), options: options.filter((o) => o.plan_id === p.id), votes: votes.filter((v) => v.plan_id === p.id) }));
}

export function mapPlan(entry, selfId) {
  const { plan: p, members, options, votes } = entry;
  const uidToUi = (uid) => (uid === selfId ? "me" : uid);
  return {
    id: p.id,
    title: p.title,
    dateTime: fmtPlanDate(p.scheduled_at),
    area: p.area,
    memberIds: members.filter((m) => m.user_id !== selfId).map((m) => m.user_id),
    shareTaste: p.share_taste,
    commonGround: p.common_ground || "Selera grup belum dihitung",
    options: options.map((o) => ({
      restaurantId: o.restaurant_id,
      votes: votes.filter((v) => v.restaurant_id === o.restaurant_id).map((v) => uidToUi(v.user_id)),
    })),
    myVote: votes.find((v) => v.user_id === selfId)?.restaurant_id || null,
    creatorUid: p.creator_id,
  };
}

export async function loadWishlist(selfId) {
  const lists = await must(supabase.from("lists").select("*").eq("user_id", selfId).order("created_at"));
  const list = lists.find((l) => l.name === WISH_LIST) || null;
  if (!list) return { list: null, items: [] };
  const items = await must(supabase.from("list_items").select("*").eq("list_id", list.id).order("added_at", { ascending: false }));
  return { list, items };
}

// ---------------------------------------------------------------------------
// WRITE
// ---------------------------------------------------------------------------
const WISH_LIST = "Want to eat";

export async function updateProfile(uid, { displayName, username, bio, location, avatar, cover }) {
  const patch = { display_name: displayName, username, bio, location };
  if (avatar !== undefined) patch.avatar = avatar;
  if (cover !== undefined) patch.cover = cover;
  return must(
    supabase
      .from("profiles")
      .update(patch)
      .eq("id", uid)
      .select()
      .single()
  );
}

export async function saveTaste(uid, levels, extra = {}) {
  const tags = [
    ...Object.entries(levels)
      .filter(([, v]) => v >= 4)
      .map(([k]) => DIM_LABEL[k]),
    ...(Array.isArray(extra.cuisines) ? extra.cuisines.slice(0, 8) : []),
  ];
  return must(
    supabase
      .from("taste_profiles")
      .upsert({ user_id: uid, tags, scores: { ...extra, ...levels }, updated_at: new Date().toISOString() })
      .select()
      .single()
  );
}

export const follow = (selfId, targetUid) =>
  must(supabase.from("follows").insert({ follower_id: selfId, following_id: targetUid }));
export const unfollow = (selfId, targetUid) =>
  must(supabase.from("follows").delete().eq("follower_id", selfId).eq("following_id", targetUid));

// Backend pertemanan (UI pencarian/daftar teman menunggu persetujuan)
export async function searchUsers(query) {
  const q = String(query).trim().toLowerCase().replace(/[%,()*]/g, "");
  if (q.length < 2) return [];
  return must(
    supabase
      .from("profiles")
      .select("*")
      .or(`username.ilike.${q}%,display_name.ilike.%${q}%`)
      .limit(30)
  );
}

const isMissingColumn = (e) => e && (e.code === "PGRST204" || e.code === "42703");

export async function createReview(selfId, f) {
  const paths = f.imagePaths || [];
  const base = {
    restaurant_id: f.restaurantId,
    user_id: selfId,
    rating: f.rating,
    dish_name: f.dishName,
    ordered_dishes: f.orderedDishes,
    text: f.text,
    tags: f.tags,
    image_path: paths[0] || null,
  };
  let res = await supabase.from("reviews").insert({ ...base, image_paths: paths }).select().single();
  if (isMissingColumn(res.error)) res = await supabase.from("reviews").insert(base).select().single(); // belum menjalankan 0012
  if (res.error) throw res.error;
  return res.data;
}

export async function createDiary(selfId, f) {
  return must(
    supabase
      .from("diary_entries")
      .insert({
        user_id: selfId,
        title: f.title,
        text: f.text,
        tagged_restaurant_ids: f.taggedIds,
        images: f.images,
        visibility: f.visibility,
      })
      .select()
      .single()
  );
}

export async function setLike(kind, postId, selfId, on) {
  const table = kind === "review" ? "review_likes" : "diary_likes";
  const col = kind === "review" ? "review_id" : "diary_id";
  if (on) return must(supabase.from(table).insert({ [col]: postId, user_id: selfId }));
  return must(supabase.from(table).delete().eq(col, postId).eq("user_id", selfId));
}

export async function createReply(selfId, kind, postId, text) {
  return must(
    supabase
      .from("replies")
      .insert({ user_id: selfId, text, [kind === "review" ? "review_id" : "diary_id"]: postId })
      .select()
      .single()
  );
}

export async function createRestaurant(selfId, { name, area, category, placeType = "Resto" }) {
  const row = await must(
    supabase
      .from("restaurants")
      .insert({ name, area, category, place_type: placeType, source: "user", created_by: selfId, is_active: true })
      .select("*")
      .single()
  );
  return mapRestaurant({ ...row, review_count: 0, top_tags: [], top_vibes: [] });
}

export async function addToWishlist(selfId, restaurantId, dish, note) {
  let { list } = await loadWishlist(selfId);
  if (!list) {
    list = await must(supabase.from("lists").insert({ user_id: selfId, name: WISH_LIST, is_public: false }).select().single());
  }
  const base = { list_id: list.id, restaurant_id: restaurantId };
  let res = await supabase.from("list_items").insert({ ...base, dish, note }).select().single();
  // Kolom dish/note ada di migrasi 0010 (opsional). Tanpa itu, simpan per restoran saja.
  if (res.error && res.error.code === "PGRST204") res = await supabase.from("list_items").insert(base).select().single();
  if (res.error) throw res.error;
  return res.data;
}

export async function removeFromWishlist(selfId, restaurantId) {
  const { list } = await loadWishlist(selfId);
  if (!list) return;
  return must(supabase.from("list_items").delete().eq("list_id", list.id).eq("restaurant_id", restaurantId));
}

export async function createPlan(selfId, f) {
  const plan = await must(
    supabase
      .from("group_plans")
      .insert({
        creator_id: selfId,
        title: f.title,
        scheduled_at: f.scheduledAt,
        area: f.area,
        share_taste: f.shareTaste,
        common_ground: f.commonGround,
      })
      .select()
      .single()
  );
  // pembuat otomatis jadi anggota lewat trigger add_plan_creator_as_member
  const others = f.memberUids.filter((u) => u !== selfId);
  if (others.length) await must(supabase.from("plan_members").insert(others.map((u) => ({ plan_id: plan.id, user_id: u }))));
  if (f.restaurantIds.length)
    await must(supabase.from("plan_options").insert(f.restaurantIds.map((r) => ({ plan_id: plan.id, restaurant_id: r }))));
  return plan.id;
}

export const addPlanOption = (planId, restaurantId) =>
  must(supabase.from("plan_options").insert({ plan_id: planId, restaurant_id: restaurantId }));

export const castVote = (planId, restaurantId, selfId) =>
  must(supabase.from("plan_votes").upsert({ plan_id: planId, restaurant_id: restaurantId, user_id: selfId }, { onConflict: "plan_id,user_id" }));

export function subscribeRealtime({ onVote, onReply }) {
  const ch = supabase
    .channel("bitebox-realtime")
    .on("postgres_changes", { event: "*", schema: "public", table: "plan_votes" }, onVote)
    .on("postgres_changes", { event: "*", schema: "public", table: "replies" }, onReply)
    .subscribe();
  return () => supabase.removeChannel(ch);
}

// ---------------------------------------------------------------------------
// FOTO: kompres di perangkat lalu unggah ke Storage (folder = id pengguna)
// ---------------------------------------------------------------------------
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

async function compressImage(file, maxDim, maxBytes) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  for (const q of [0.85, 0.72, 0.6, 0.45]) {
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", q));
    if (blob && blob.size <= maxBytes) return blob;
  }
  throw new Error("image_too_large");
}

export async function uploadImage(bucket, uid, file, opts = {}) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("image_type");
  const isAvatar = bucket === "avatars";
  const blob = await compressImage(file, opts.maxDim || (isAvatar ? 512 : 1600), isAvatar ? 1.9 * 1024 * 1024 : 4.8 * 1024 * 1024);
  const rnd = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).replace(/-/g, "");
  const path = `${uid}/${rnd}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

export async function removeFiles(bucket, paths) {
  const own = (paths || []).filter((p) => p && !isHttp(p));
  if (!own.length) return;
  try {
    await supabase.storage.from(bucket).remove(own);
  } catch {
    /* pembersihan file bersifat best-effort */
  }
}

// ---------------------------------------------------------------------------
// EDIT / HAPUS review & diary milik sendiri
// ---------------------------------------------------------------------------
export async function updateReview(id, f) {
  const paths = f.imagePaths || [];
  const base = {
    rating: f.rating,
    dish_name: f.dishName,
    ordered_dishes: f.orderedDishes,
    text: f.text,
    tags: f.tags,
    image_path: paths[0] || null,
  };
  let res = await supabase.from("reviews").update({ ...base, image_paths: paths }).eq("id", id).select().single();
  if (isMissingColumn(res.error)) res = await supabase.from("reviews").update(base).eq("id", id).select().single();
  if (res.error) throw res.error;
  return res.data;
}
export const deleteReview = (id) => must(supabase.from("reviews").delete().eq("id", id));
export const updateDiary = (id, f) =>
  must(
    supabase
      .from("diary_entries")
      .update({
        title: f.title,
        text: f.text,
        tagged_restaurant_ids: f.taggedIds,
        images: f.images,
        visibility: f.visibility,
      })
      .eq("id", id)
      .select()
      .single()
  );
export const deleteDiary = (id) => must(supabase.from("diary_entries").delete().eq("id", id));

// ---------------------------------------------------------------------------
// KODE PEMULIHAN & PASSWORD (migrasi 0012)
// ---------------------------------------------------------------------------
export async function generateRecoveryCode() {
  return must(supabase.rpc("generate_recovery_code"));
}
export async function hasRecoveryCode() {
  const { data, error } = await supabase.rpc("has_recovery_code");
  return error ? null : !!data;
}
export async function resetPasswordWithCode(username, code, newPassword) {
  return must(
    supabase.rpc("reset_password_with_code", { p_username: username, p_code: code, p_new_password: newPassword })
  );
}
export async function changePassword(username, currentPassword, newPassword) {
  const { error: e1 } = await supabase.auth.signInWithPassword({ email: emailFromUsername(username), password: currentPassword });
  if (e1) throw new Error("wrong_current_password");
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}
