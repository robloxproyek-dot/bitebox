# Uji 0012 di Supabase sungguhan: review multi-foto, cover, kode pemulihan + reset password.
# Pakai: python3 -I live_0012_test.py <URL> <ANON_KEY>   (membuat 2 akun uji lalu menghapusnya)
import json, secrets, sys, urllib.request, urllib.error
URL, KEY = sys.argv[1].rstrip("/"), sys.argv[2]
res = []
def call(m, p, b=None, t=None, extra=None):
    h = {"apikey": KEY, "Content-Type": "application/json"}
    if t: h["Authorization"] = "Bearer " + t
    if extra: h.update(extra)
    try:
        with urllib.request.urlopen(urllib.request.Request(URL + p, method=m, headers=h, data=json.dumps(b).encode() if b is not None else None), timeout=60) as r:
            x = r.read().decode("utf-8", "replace"); return r.status, (json.loads(x) if x[:1] in ("[", "{") or x in ("true", "false") else x.strip().strip('"'))
    except urllib.error.HTTPError as e:
        x = e.read().decode("utf-8", "replace")
        try: return e.code, json.loads(x)
        except Exception: return e.code, x
def chk(n, c, d=""):
    res.append(bool(c)); print(("PASS " if c else "FAIL ") + n + ("" if c else "  -> " + str(d)[:160]))
def mk(prefix):
    u = prefix + secrets.token_hex(3); pw = "T12-" + secrets.token_urlsafe(10)
    call("POST", "/functions/v1/register", {"username": u, "password": pw})
    st, t = call("POST", "/auth/v1/token?grant_type=password", {"email": u + "@users.bitebox.app", "password": pw})
    return dict(u=u, pw=pw, tok=t["access_token"], id=t["user"]["id"])
def login(a, pw): return call("POST", "/auth/v1/token?grant_type=password", {"email": a["u"] + "@users.bitebox.app", "password": pw})
A, B = mk("t12a_"), mk("t12b_")
REP = {"Prefer": "return=representation"}
try:
    st, code = call("POST", "/rest/v1/rpc/generate_recovery_code", {}, A["tok"])
    if st >= 400:
        print("MIGRASI 0012 BELUM DIJALANKAN di project ini. Jalankan supabase/migrations/0012_multi_photo_cover_recovery.sql lalu ulangi."); sys.exit(2)
    import re
    chk("Kode pemulihan berformat XXXXX-...-XXXXX (35 karakter)", re.fullmatch(r"([0-9A-F]{5}-){5}[0-9A-F]{5}", code or ""), code)
    st, _ = call("POST", "/rest/v1/rpc/generate_recovery_code", {})
    chk("Anon tidak bisa membuat kode", st >= 400, st)
    st, x = call("GET", "/rest/v1/account_recovery?select=*", t=A["tok"]); chk("Klien tidak bisa membaca account_recovery", st >= 400 or x == [], (st, x))
    st, h = call("POST", "/rest/v1/rpc/has_recovery_code", {}, A["tok"]); chk("has_recovery_code = true untuk A", h is True, h)
    st, h = call("POST", "/rest/v1/rpc/has_recovery_code", {}, B["tok"]); chk("has_recovery_code = false untuk B", h is False, h)
    # reset
    reset = lambda u, c, p: call("POST", "/rest/v1/rpc/reset_password_with_code", {"p_username": u, "p_code": c, "p_new_password": p})
    st, x = reset(A["u"], "SALAH", "PasswordBaru-1"); chk("Reset: kode salah -> false", x is False, (st, x))
    st, x = reset("tidak_ada_xyz", code, "PasswordBaru-1"); chk("Reset: username tak dikenal -> false", x is False, (st, x))
    st, x = reset(A["u"], code, "pendek"); chk("Reset: password pendek ditolak", st >= 400, (st, x))
    chk("Password lama masih berlaku setelah percobaan gagal", login(A, A["pw"])[0] == 200)
    st, x = reset(A["u"].upper(), code.lower(), "PasswordBaru-1"); chk("Reset: kode benar (huruf kecil) berhasil", x is True, (st, x))
    chk("Login dengan password baru berhasil", login(A, "PasswordBaru-1")[0] == 200)
    chk("Password lama tidak berlaku lagi", login(A, A["pw"])[0] == 400)
    st, x = reset(A["u"], code, "PasswordBaru-2"); chk("Kode sekali pakai", x is False, (st, x))
    # kunci setelah 5 salah
    call("POST", "/rest/v1/rpc/generate_recovery_code", {}, login(A, "PasswordBaru-1")[1]["access_token"])
    st, tB = call("POST", "/rest/v1/rpc/generate_recovery_code", {}, B["tok"]); 
    for i in range(5): reset(B["u"], "SALAH%d" % i, "PasswordBaru-3")
    st, x = reset(B["u"], tB, "PasswordBaru-3"); chk("Terkunci 15 menit setelah 5 kali salah (kode benar pun ditolak)", x is False, (st, x))
    # foto & cover
    st, rs = call("GET", "/rest/v1/restaurants?select=id&is_active=eq.true&limit=1", t=B["tok"]); R = rs[0]["id"]
    five = ["https://images.unsplash.com/p%d.jpg" % i for i in range(5)]
    base = {"restaurant_id": R, "user_id": B["id"], "rating": 4, "text": "t"}
    st, x = call("POST", "/rest/v1/reviews", {**base, "image_paths": five + ["https://x/6.jpg"]}, B["tok"]); chk("Review 6 foto ditolak", st >= 400, st)
    st, x = call("POST", "/rest/v1/reviews", {**base, "image_paths": [A["id"] + "/x.jpg"]}, B["tok"]); chk("Foto di folder orang lain ditolak", st >= 400, st)
    st, x = call("POST", "/rest/v1/reviews", {**base, "image_paths": ["javascript:alert(1)"]}, B["tok"]); chk("Skema javascript: ditolak", st >= 400, st)
    st, x = call("POST", "/rest/v1/reviews", {**base, "image_path": five[0], "image_paths": five}, B["tok"], REP); chk("Review 5 foto diterima", st == 201 and len(x[0]["image_paths"]) == 5, (st, x))
    st, x = call("PATCH", f"/rest/v1/profiles?id=eq.{B['id']}", {"cover": B["id"] + "/cover.jpg"}, B["tok"], REP); chk("Cover folder sendiri diterima", st == 200 and x and x[0]["cover"], (st, x))
    st, x = call("PATCH", f"/rest/v1/profiles?id=eq.{B['id']}", {"cover": A["id"] + "/cover.jpg"}, B["tok"], REP); chk("Cover folder orang lain ditolak", st >= 400, (st, x))
    st, x = call("PATCH", f"/rest/v1/profiles?id=eq.{A['id']}", {"cover": "https://x/y.jpg"}, B["tok"], REP); chk("B tidak bisa mengubah cover A", x == [], (st, x))
finally:
    for a, pws in ((A, ["PasswordBaru-1", A["pw"]]), (B, [B["pw"]])):
        for pw in pws:
            st, t = login(a, pw)
            if st == 200:
                call("POST", "/functions/v1/delete-account", {}, t["access_token"]); break
f = res.count(False); print(f"\nTOTAL {len(res)}  LOLOS {len(res)-f}  GAGAL {f}")
