"""Hapus semua akun dummy (dm_*) lewat Edge Function delete-account. Pakai: python3 -I cleanup_dummy.py <SUPABASE_URL> <ANON_KEY>"""
import json, os, sys, urllib.request, urllib.error
URL, KEY = sys.argv[1].rstrip("/"), sys.argv[2]
acc = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "dummy-accounts.local.json")))
def call(path, body, tok=None):
    h = {"apikey": KEY, "Content-Type": "application/json"}
    if tok: h["Authorization"] = "Bearer " + tok
    try:
        with urllib.request.urlopen(urllib.request.Request(URL + path, method="POST", headers=h, data=json.dumps(body).encode()), timeout=60) as r:
            return r.status, json.loads(r.read().decode() or "null")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()
for u, pw in acc.items():
    st, b = call("/auth/v1/token?grant_type=password", {"email": f"{u}@users.bitebox.app", "password": pw})
    if st != 200: print(u, "login gagal", st); continue
    print(u, call("/functions/v1/delete-account", {}, b["access_token"]))
