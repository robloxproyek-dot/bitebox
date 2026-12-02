// Foto makanan yang dibundel di /public/images/food. Tidak ada request ke situs lain,
// jadi gambar selalu tampil. Sumber dan lisensi tiap foto ada di foodCredits.json.
import credits from "./foodCredits.json";

const BASE = "/images/food/";
export const FOOD_CREDITS = credits;
const HAVE = new Set(Object.keys(credits));

export const foodSrc = (slug) => (HAVE.has(slug) ? `${BASE}${slug}.jpg` : "");

// Nama hidangan -> foto. Aturan paling spesifik ditaruh paling atas.
const DISH_RULES = [
  [/matcha|green tea/, "matcha-latte"],
  [/affogato|gelato|ice cream|es krim/, "affogato"],
  [/kopi susu|gula aren|es kopi|cold brew|americano|espresso/, "es-kopi-susu"],
  [/latte|caramel|cappuccino|flat white|mocha|kopi|coffee/, "caramel-latte"],
  [/croissant|pastry|bakery|donat|donut|roti/, "croissant-almond"],
  [/ramen|udon|soba/, "tonkotsu-ramen"],
  [/katsu|donburi|\bdon\b|teriyaki/, "chicken-katsu-don"],
  [/gyoza|dumpling|pangsit|siomay/, "gyoza"],
  [/aburi|salmon|sashimi/, "salmon-aburi"],
  [/sushi|nigiri|maki/, "sushi"],
  [/carbonara|spaghetti|aglio|bolognese/, "carbonara"],
  [/tagliatelle|truffle|fettuccine|lasagna|pasta/, "truffle-tagliatelle"],
  [/pizza|margherita/, "pizza-margherita"],
  [/rendang|dendeng/, "rendang"],
  [/ayam pop/, "ayam-pop"],
  [/gulai|tunjang|kikil/, "gulai-tunjang"],
  [/padang|nasi rames/, "nasi-padang"],
  [/liwet|timbel/, "nasi-liwet"],
  [/gurame|gurami|ikan bakar|ikan/, "gurame-bakar"],
  [/lalap|penyet/, "ayam-goreng-lalapan"],
  [/nasi goreng|nasgor|fried rice|mie goreng|kwetiau/, "nasi-goreng"],
  [/ayam bakar|bakar|panggang/, "ayam-bakar"],
  [/mie ayam|mi ayam|bakmi/, "mie-ayam-bakso"],
  [/bakso|meatball/, "bakso"],
  [/sate|satay/, "sate-ayam"],
  [/soto|rawon|coto/, "soto-ayam"],
  [/burger|smash|sandwich/, "burger"],
  [/seblak|cuanki|baso aci|batagor|cireng/, "seblak"],
  [/martabak|terang bulan|pancake|waffle/, "martabak-manis"],
  [/rujak|asinan/, "rujak"],
  [/korean|bbq|samgyeop|tteok|kimchi/, "korean-bbq"],
  [/steak|wagyu|sirloin|ribeye/, "steak"],
  [/dimsum|dim sum|bakpao|hakau/, "dimsum"],
  [/tom yum|pad thai/, "tom-yum"],
  [/dessert|cake|brownie|pudding|cookie|tiramisu|kue/, "dessert"],
  [/fried chicken|crispy|ayam goreng|chicken/, "fried-chicken"],
  [/seafood|udang|cumi|kepiting|kerang/, "seafood"],
  [/lemak/, "nasi-lemak"],
  [/bebek|duck/, "bebek-goreng"],
  [/campur|warteg|nasi/, "nasi-campur"],
];

export function dishSlug(name) {
  const n = String(name || "").toLowerCase();
  for (const [re, slug] of DISH_RULES) if (re.test(n) && HAVE.has(slug)) return slug;
  return "";
}

// Jenis tempat -> beberapa foto (dipilih berdasarkan id supaya kartu tidak seragam).
const PLACE_RULES = [
  [/padang|minang|ampera/, ["rendang", "ayam-pop", "gulai-tunjang", "nasi-padang"]],
  [/sunda|liwet|gurame|timbel|lalap|sambal/, ["nasi-liwet", "gurame-bakar", "ayam-goreng-lalapan", "ayam-bakar"]],
  [/ramen|japan|sushi|udon|izakaya|katsu|yakiniku|hokben|teppan|marugame/, ["tonkotsu-ramen", "chicken-katsu-don", "gyoza", "salmon-aburi", "sushi"]],
  [/pizza|pasta|ital/, ["carbonara", "truffle-tagliatelle", "pizza-margherita"]],
  [/bebek|duck/, ["bebek-goreng"]],
  [/lemak/, ["nasi-lemak"]],
  [/seafood|sagara|udang|kepiting|kerang/, ["seafood", "gurame-bakar"]],
  [/chicken|kfc|geprek|popeyes|mcd|ayam/, ["fried-chicken", "ayam-goreng-lalapan", "ayam-bakar"]],
  [/burger|steak|western|grill|american|sandwich/, ["burger", "steak"]],
  [/thai|tom ?yum|bangkok/, ["tom-yum"]],
  [/korea|bbq|samgyup|seoul/, ["korean-bbq"]],
  [/chinese|tahu|bakmi|bakso|dimsum|kwetiau|mie|noodle/, ["bakmi", "dimsum", "bakso", "mie-ayam-bakso"]],
  [/dessert|ice|gelato|cake|donut|waffle|pancake|martabak/, ["dessert", "martabak-manis", "croissant-almond"]],
  [/kopi|cafe|café|coffee|roastery|latte|espresso|bakery|tea|teh/, ["es-kopi-susu", "caramel-latte", "croissant-almond", "matcha-latte", "affogato", "coffee-shop"]],
];
const DEFAULT_POOL = ["nasi-campur", "nasi-goreng", "soto-ayam", "sate-ayam", "mie-ayam-bakso", "ayam-bakar", "bakso"];

const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function placeSlug(text, seed) {
  const t = String(text || "").toLowerCase();
  let pool = DEFAULT_POOL;
  for (const [re, p] of PLACE_RULES) {
    if (re.test(t)) {
      pool = p;
      break;
    }
  }
  const have = pool.filter((s) => HAVE.has(s));
  const list = have.length ? have : DEFAULT_POOL.filter((s) => HAVE.has(s));
  return list.length ? list[hash(seed) % list.length] : "";
}

export const placeImage = (text, seed) => foodSrc(placeSlug(text, seed));
export const dishImage = (name) => foodSrc(dishSlug(name));

// Foto contoh untuk diary: dari kata kunci tulisan, lalu dari jenis tempat yang di-tag.
export function diaryStockImages(title, text, placeNames, seed, count = 2) {
  const out = [];
  const add = (s) => {
    if (s && !out.includes(s)) out.push(s);
  };
  const words = `${title || ""} ${text || ""}`.toLowerCase();
  DISH_RULES.forEach(([re, slug]) => {
    if (out.length < count && re.test(words) && HAVE.has(slug)) add(slug);
  });
  (placeNames || []).forEach((n, i) => add(placeSlug(n, `${seed}${i}`)));
  for (let i = 0; out.length < count && i < 6; i += 1) add(placeSlug("", `${seed}-${i}`));
  return out.slice(0, count).map(foodSrc);
}

export const isStockUrl = (u) => /images\.unsplash\.com|placehold\.co/.test(u || "");
