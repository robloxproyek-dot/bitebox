"""Isi data dummy BiteBox (akun, review, diary, follow). Jalankan: python3 -I seed_dummy.py <SUPABASE_URL> <ANON_KEY> <imgs.txt>
Akun dummy memakai username berawalan 'dm_' dan password acak yang disimpan di dummy-accounts.local.json (jangan di-commit).
Hapus semuanya dengan: python3 -I cleanup_dummy.py <SUPABASE_URL> <ANON_KEY>"""
import json, os, random, secrets, sys, urllib.request, urllib.error

URL, KEY, IMGS = sys.argv[1].rstrip("/"), sys.argv[2], sys.argv[3]
HERE = os.path.dirname(os.path.abspath(__file__))
ACC_FILE = os.path.join(HERE, "dummy-accounts.local.json")
random.seed(42)
IMAGES = [l.strip() + "?auto=format&fit=crop&w=900&q=80" for l in open(IMGS) if l.strip()]

def call(method, path, body=None, token=None, extra=None):
    h = {"apikey": KEY, "Content-Type": "application/json"}
    if token: h["Authorization"] = "Bearer " + token
    if extra: h.update(extra)
    req = urllib.request.Request(URL + path, method=method, headers=h, data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read().decode()
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try: return e.code, json.loads(raw)
        except Exception: return e.code, raw

USERS = [
 ("dm_nadia", "Nadia S.", "certified foodie addict ✨", "Bandung", dict(spicy=5, sweet=3, savory=4)),
 ("dm_clara", "Clara Belle", "Kue, kopi, dan hal-hal manis.", "Bandung", dict(spicy=2, sweet=5, savory=3)),
 ("dm_fajar", "Fajar Maulana", "Berburu gurih di tiap sudut kota.", "Bandung", dict(spicy=3, sweet=2, savory=5)),
 ("dm_brenda", "Brenda T.", "Pedas itu gaya hidup.", "Bandung", dict(spicy=5, sweet=2, savory=4)),
 ("dm_kevin", "Kevin Sanjaya", "Coffee geek. Filter > espresso.", "Bandung", dict(spicy=2, sweet=3, savory=3)),
 ("dm_tara", "Tara Anindita", "Clean bowl, tapi tetap gorengan.", "Jatinangor", dict(spicy=3, sweet=3, savory=4)),
 ("dm_aris", "Aris Setiawan", "Carnivore sejati.", "Bandung", dict(spicy=4, sweet=1, savory=5)),
 ("dm_shafa", "Shafa Marwah", "Anak kos pencari menu murah enak.", "Jatinangor", dict(spicy=4, sweet=3, savory=4)),
 ("dm_dimas", "Dimas Nugroho", "Ramen hunter akhir pekan.", "Bandung", dict(spicy=4, sweet=2, savory=5)),
 ("dm_sarah", "Sarah Jenkins", "Dessert first, always.", "Bandung", dict(spicy=1, sweet=5, savory=2)),
]
DISHES = {
 "Kopi & Cafe": ["Es Kopi Susu", "Caramel Latte", "Croissant Almond", "Matcha Latte", "Affogato"],
 "Ramen & Japanese": ["Tonkotsu Ramen", "Chicken Katsu Don", "Gyoza", "Salmon Aburi"],
 "Pasta & Italian": ["Carbonara", "Truffle Tagliatelle", "Pizza Margherita"],
 "Rumah Makan Padang": ["Rendang Daging", "Ayam Pop Sambal Merah", "Gulai Tunjang"],
 "Rumah Makan Sunda": ["Nasi Liwet", "Gurame Bakar", "Ayam Goreng Lalapan"],
 None: ["Nasi Goreng Spesial", "Ayam Bakar Madu", "Mie Ayam Bakso", "Sate Ayam", "Soto Ayam", "Burger Smash", "Seblak Level 3"],
}
TEXTS = [
 "Porsinya pas dan rasanya konsisten. Bakal balik lagi kalau lewat daerah sini.",
 "Tempatnya nyaman, pelayanan cepat. Menu andalannya memang layak dicoba.",
 "Rasanya gurih dan bumbunya terasa. Harga masuk akal untuk kualitasnya.",
 "Cocok buat nongkrong lama. Makanannya enak, suasananya santai.",
 "Sambalnya mantap, pedasnya pas. Recommended buat yang suka pedas.",
 "Antrean lumayan saat jam makan siang, tapi sepadan dengan rasanya.",
 "Biasa aja sih, tapi masih layak coba. Pelayanannya ramah.",
 "Wajib coba menu signature-nya. Teksturnya pas dan tidak berlebihan.",
]
TAGS = ["Spicy", "Savory", "Umami", "Sweet", "Comfort Food", "Date Spot", "Local Gem", "Rempah"]
VIBES = ["Chill & Casual", "Date Spot", "Tenang / WFC", "Aesthetic", "Ramean", "Keluarga"]
DIARY = [
 ("Makan siang dadakan yang ternyata berkesan", "Nemu tempat makan siang santai. Nunggu sekitar 10 menit tapi suasananya adem dan makanannya enak banget.", "public"),
 ("Top 3 kuah gurih & pedas favoritku", "Kalau lagi hujan deras, tiga tempat ini nggak pernah gagal. Kuahnya kental, pedasnya pas.", "public"),
 ("Hunting kopi akhir pekan", "Keliling tiga kafe dalam sehari. Yang paling menang soal suasana dan kopi susunya.", "friends_only"),
 ("Catatan makan malam bareng teman", "Pesan banyak menu buat dishare. Semuanya habis, tidak ada yang sisa.", "friends_only"),
]

accounts = json.load(open(ACC_FILE)) if os.path.exists(ACC_FILE) else {}
sessions = {}
for uname, name, bio, loc, taste in USERS:
    pw = accounts.get(uname) or secrets.token_urlsafe(18)
    accounts[uname] = pw
    json.dump(accounts, open(ACC_FILE, "w"), indent=1)
    st, body = call("POST", "/functions/v1/register", {"username": uname, "password": pw})
    print("register", uname, st, body if st >= 300 else "")
    st, body = call("POST", "/auth/v1/token?grant_type=password", {"email": f"{uname}@users.bitebox.app", "password": pw})
    if st != 200:
        print("  login gagal", uname, st, body); continue
    tok, uid = body["access_token"], body["user"]["id"]
    sessions[uname] = (tok, uid)
    call("PATCH", f"/rest/v1/profiles?id=eq.{uid}", {"display_name": name, "bio": bio, "location": loc}, tok)
    tags = [k.capitalize() for k, v in taste.items() if v >= 4]
    call("POST", "/rest/v1/taste_profiles", {"user_id": uid, "scores": taste, "tags": tags}, tok, {"Prefer": "resolution=merge-duplicates"})

first = next(iter(sessions.values()))[0]
rows = []
for off in range(0, 2000, 1000):
    st, page = call("GET", f"/rest/v1/restaurants?select=id,name,category,area,lat,lng&source=eq.osm&is_active=eq.true&lat=not.is.null&order=id&offset={off}&limit=1000", None, first)
    rows += page if st == 200 else []
print("restoran bertitik:", len(rows))
bycat = {}
for r in rows: bycat.setdefault(r["category"], []).append(r)
chosen = []
for cat, n in [("Kopi & Cafe", 22), ("Ramen & Japanese", 10), ("Pasta & Italian", 8), ("Rumah Makan Padang", 6), ("Rumah Makan Sunda", 5), (None, 24)]:
    pool = bycat.get(cat, [])
    chosen += random.sample(pool, min(n, len(pool)))

ok = dup = 0
for r in chosen:
    for uname in random.sample(list(sessions), random.choice([1, 1, 2, 3])):
        tok, uid = sessions[uname]
        dish = random.choice(DISHES.get(r["category"], DISHES[None]))
        body = {
            "restaurant_id": r["id"], "user_id": uid, "rating": random.choice([3.5, 4, 4, 4.5, 4.5, 5]),
            "dish_name": dish, "ordered_dishes": [dish], "text": random.choice(TEXTS),
            "tags": random.sample(TAGS, 2), "price_tier": random.choice(["$", "$$", "$$", "$$$"]),
            "spice_level": random.choice(["Tidak Pedas", "Sedang", "Pedas"]), "vibes": random.sample(VIBES, 2),
            "image_path": random.choice(IMAGES),
        }
        st, resp = call("POST", "/rest/v1/reviews", body, tok)
        if st < 300: ok += 1
        else: dup += 1
print("review dibuat:", ok, "dilewati:", dup)

# diary
for i, (title, text, vis) in enumerate(DIARY * 2):
    uname = list(sessions)[i % len(sessions)]
    tok, uid = sessions[uname]
    tagged = [r["id"] for r in random.sample(rows, 2)]
    call("POST", "/rest/v1/diary_entries", {"user_id": uid, "title": title, "text": text, "tagged_restaurant_ids": tagged,
         "images": random.sample(IMAGES, 2), "visibility": vis}, tok)

# follow antar dummy (sebagian mutual)
names = list(sessions)
for i, a in enumerate(names):
    for b in names[i + 1:]:
        if random.random() < 0.45:
            call("POST", "/rest/v1/follows", {"follower_id": sessions[a][1], "following_id": sessions[b][1]}, sessions[a][0])
            if random.random() < 0.6:
                call("POST", "/rest/v1/follows", {"follower_id": sessions[b][1], "following_id": sessions[a][1]}, sessions[b][0])
print("selesai")
