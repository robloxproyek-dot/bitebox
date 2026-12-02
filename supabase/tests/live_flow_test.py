# Uji alur penuh via REST ke project Supabase sungguhan (membuat 3 akun uji lalu menghapusnya).
import json, os, secrets, sys, urllib.request, urllib.error, base64
URL=sys.argv[1].rstrip("/"); KEY=sys.argv[2]  # python3 -I live_flow_test.py <URL> <ANON_KEY>
res=[]
def call(method, path, body=None, tok=None, extra=None, raw=None, ctype="application/json"):
    h={"apikey":KEY}
    if ctype: h["Content-Type"]=ctype
    if tok: h["Authorization"]="Bearer "+tok
    if extra: h.update(extra)
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req=urllib.request.Request(URL+path, method=method, headers=h, data=data)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            t=r.read().decode("utf-8","replace"); return r.status, (json.loads(t) if t and t.strip()[:1] in "[{" else t)
    except urllib.error.HTTPError as e:
        t=e.read().decode()
        try: return e.code, json.loads(t)
        except Exception: return e.code, t
def chk(name, cond, detail=""):
    res.append((name, bool(cond), detail)); print(("PASS " if cond else "FAIL ")+name+(("  -> "+str(detail)[:140]) if not cond else ""))
REP={"Prefer":"return=representation"}
def mk(prefix):
    u=prefix+secrets.token_hex(3); pw="Flow-"+secrets.token_urlsafe(12)
    st,b=call("POST","/functions/v1/register",{"username":u,"password":pw}); 
    st2,t=call("POST","/auth/v1/token?grant_type=password",{"email":f"{u}@users.bitebox.app","password":pw})
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"flow-creds.json"),"a").write(json.dumps({"u":u,"pw":pw})+"\n")
    return dict(u=u,pw=pw,tok=t["access_token"],id=t["user"]["id"],reg=st)
try:
    A=mk("fa_"); B=mk("fb_"); C=mk("fc_")
    chk("Daftar 3 akun lewat register", A["reg"]==201 and B["reg"]==201 and C["reg"]==201, [A["reg"],B["reg"],C["reg"]])
    print("akun:",A["u"],B["u"],C["u"])
    # anon
    for t in ["profiles","restaurants","reviews","diary_entries","follows","group_plans","taste_profiles","lists"]:
        st,b=call("GET",f"/rest/v1/{t}?select=*&limit=1")
        chk(f"Anon ditolak membaca {t}", st in (401,403) or (isinstance(b,dict) and b.get("code")=="42501"), (st,b))
    # profil
    st,p=call("GET",f"/rest/v1/profiles?id=eq.{A['id']}&select=*",tok=C["tok"]); 
    chk("Profil A terbaca user login lain & tidak memuat email", st==200 and p and "email" not in p[0], p)
    chk("Profil otomatis dibuat saat daftar (display_name=username)", p and p[0]["display_name"]==A["u"], p)
    st,p=call("PATCH",f"/rest/v1/profiles?id=eq.{A['id']}",{"bio":"hacked"},C["tok"],REP); chk("C tidak bisa ubah profil A", st==200 and p==[], (st,p))
    st,p=call("PATCH",f"/rest/v1/profiles?id=eq.{A['id']}",{"bio":"Halo","display_name":"Alpha"},A["tok"],REP); chk("A ubah profil sendiri", st==200 and p and p[0]["display_name"]=="Alpha", (st,p))
    st,p=call("PATCH",f"/rest/v1/profiles?id=eq.{A['id']}",{"username":"X!"},A["tok"],REP); chk("Username invalid ditolak", st>=400, (st,p))
    # taste
    st,_=call("POST","/rest/v1/taste_profiles",{"user_id":A["id"],"scores":{"spicy":5,"sweet":2,"savory":4},"tags":["Spicy"]},A["tok"],{"Prefer":"resolution=merge-duplicates"}); chk("A simpan taste", st in (200,201), st)
    st,_=call("POST","/rest/v1/taste_profiles",{"user_id":A["id"],"scores":{}},C["tok"]); chk("C tidak bisa menulis taste atas nama A", st>=400, st)
    st,t=call("GET",f"/rest/v1/taste_profiles?user_id=eq.{A['id']}",tok=C["tok"]); chk("C (asing) tidak bisa baca taste A", st==200 and t==[], t)
    # follow
    call("POST","/rest/v1/follows",{"follower_id":A["id"],"following_id":B["id"]},A["tok"])
    call("POST","/rest/v1/follows",{"follower_id":B["id"],"following_id":A["id"]},B["tok"])
    call("POST","/rest/v1/follows",{"follower_id":C["id"],"following_id":A["id"]},C["tok"])
    st,_=call("POST","/rest/v1/follows",{"follower_id":B["id"],"following_id":C["id"]},C["tok"]); chk("Tidak bisa follow atas nama orang lain", st>=400, st)
    st,_=call("POST","/rest/v1/follows",{"follower_id":A["id"],"following_id":A["id"]},A["tok"]); chk("Tidak bisa follow diri sendiri", st>=400, st)
    st,t=call("GET",f"/rest/v1/taste_profiles?user_id=eq.{A['id']}",tok=B["tok"]); chk("B (mutual) bisa baca taste A", st==200 and len(t)==1, t)
    st,t=call("GET",f"/rest/v1/profile_stats?user_id=eq.{A['id']}",tok=C["tok"]); chk("profile_stats A: 2 followers", st==200 and t and t[0]["followers_count"]==2, t)
    # restoran
    st,rs=call("GET","/rest/v1/restaurants_with_stats?select=id,name&is_active=eq.true&limit=3&order=id",tok=A["tok"]); chk("Restoran terbaca (view)", st==200 and len(rs)==3, (st,rs))
    R1,R2=rs[0]["id"],rs[1]["id"]
    st,x=call("PATCH",f"/rest/v1/restaurants?id=eq.{R1}",{"name":"HACK"},A["tok"],REP); chk("Restoran OSM tidak bisa diubah user", st==200 and x==[], (st,x))
    st,x=call("DELETE",f"/rest/v1/restaurants?id=eq.{R1}",tok=A["tok"],extra=REP); chk("Restoran tidak bisa dihapus user", st in (200,204,401,403) and x in ([],""), (st,x))
    st,x=call("POST","/rest/v1/restaurants",{"name":"Kedai Tes A","source":"osm","osm_type":"node","osm_id":99999999,"created_by":A["id"]},A["tok"]); chk("User tidak bisa membuat baris source=osm", st>=400, (st,x))
    ids=[]
    for i in range(6):
        st,x=call("POST","/rest/v1/restaurants",{"name":f"Kedai Tes {i}","source":"user","created_by":A["id"],"area":"Bandung"},A["tok"],REP); ids.append((st,x))
    chk("Batas 5 restoran baru/24 jam (ke-6 ditolak)", [s for s,_ in ids].count(201)==5 and ids[5][0]>=400, [s for s,_ in ids])
    # review
    rev={"restaurant_id":R1,"user_id":A["id"],"rating":4.5,"dish_name":"Tes","ordered_dishes":["Tes"],"text":"enak","tags":["Spicy"],"image_path":"https://images.unsplash.com/photo-1.jpg"}
    st,r=call("POST","/rest/v1/reviews",rev,A["tok"],REP); chk("A buat review", st==201, (st,r)); RV=r[0]["id"] if st==201 else None
    st,_=call("POST","/rest/v1/reviews",rev,A["tok"]); chk("Review ganda untuk restoran sama ditolak", st==409, st)
    st,_=call("POST","/rest/v1/reviews",{**rev,"restaurant_id":R2,"rating":6},A["tok"]); chk("Rating 6 ditolak", st>=400, st)
    st,_=call("POST","/rest/v1/reviews",{**rev,"restaurant_id":R2,"user_id":B["id"]},A["tok"]); chk("Review atas nama orang lain ditolak", st>=400, st)
    st,_=call("POST","/rest/v1/reviews",{**rev,"restaurant_id":R2,"text":"x"*2001},A["tok"]); chk("Review >2000 karakter ditolak", st>=400, st)
    st,x=call("PATCH",f"/rest/v1/reviews?id=eq.{RV}",{"text":"hack"},C["tok"],REP); chk("C tidak bisa ubah review A", x==[], (st,x))
    st,x=call("DELETE",f"/rest/v1/reviews?id=eq.{RV}",tok=C["tok"],extra=REP); chk("C tidak bisa hapus review A", x==[], (st,x))
    st,x=call("PATCH",f"/rest/v1/reviews?id=eq.{RV}",{"rating":3.5},A["tok"],REP); chk("A edit review sendiri", st==200 and x and x[0]["rating"]==3.5, (st,x))
    st,_=call("POST","/rest/v1/review_likes",{"review_id":RV,"user_id":B["id"]},B["tok"]); chk("B like review A", st==201, st)
    st,_=call("POST","/rest/v1/review_likes",{"review_id":RV,"user_id":B["id"]},B["tok"]); chk("Like ganda ditolak", st==409, st)
    st,_=call("POST","/rest/v1/review_likes",{"review_id":RV,"user_id":A["id"]},C["tok"]); chk("Like atas nama orang lain ditolak", st>=400, st)
    st,x=call("GET",f"/rest/v1/restaurant_stats?restaurant_id=eq.{R1}",tok=C["tok"]); chk("Statistik restoran terhitung", st==200 and x and x[0]["review_count"]>=1, x)
    st,_=call("POST","/rest/v1/replies",{"user_id":C["id"],"review_id":RV,"text":"mantap"},C["tok"]); chk("C balas review publik", st==201, st)
    st,_=call("POST","/rest/v1/replies",{"user_id":C["id"],"review_id":RV,"diary_id":None,"text":""},C["tok"]); chk("Balasan kosong ditolak", st>=400, st)
    # diary
    def diary(tok,uid,vis,images=None): return call("POST","/rest/v1/diary_entries",{"user_id":uid,"title":vis,"text":"t","visibility":vis,"images":images or []},tok,REP)
    D={}
    for v in ["public","friends_only","private"]:
        st,x=diary(A["tok"],A["id"],v); D[v]=x[0]["id"] if st==201 else None
    chk("A buat 3 diary (public/friends_only/private)", all(D.values()), D)
    def vis(tok): st,x=call("GET","/rest/v1/diary_entries?select=visibility&user_id=eq."+A["id"],tok=tok); return sorted(r["visibility"] for r in x)
    chk("A melihat semua 3 diary", vis(A["tok"])==["friends_only","private","public"], vis(A["tok"]))
    chk("B (mutual) melihat public + friends_only", vis(B["tok"])==["friends_only","public"], vis(B["tok"]))
    chk("C (bukan mutual) hanya public", vis(C["tok"])==["public"], vis(C["tok"]))
    st,_=call("POST","/rest/v1/replies",{"user_id":B["id"],"diary_id":D["friends_only"],"text":"hi"},B["tok"]); chk("B balas diary friends_only", st==201, st)
    st,_=call("POST","/rest/v1/replies",{"user_id":C["id"],"diary_id":D["friends_only"],"text":"hi"},C["tok"]); chk("C tidak bisa balas diary friends_only", st>=400, st)
    st,_=call("POST","/rest/v1/diary_likes",{"diary_id":D["private"],"user_id":B["id"]},B["tok"]); chk("B tidak bisa like diary private", st>=400, st)
    st,x=call("PATCH",f"/rest/v1/diary_entries?id=eq.{D['public']}",{"title":"hack"},C["tok"],REP); chk("C tidak bisa ubah diary A", x==[], x)
    st,_=diary(A["tok"],A["id"],"hacker"); chk("Visibilitas invalid ditolak", st>=400, st)
    # storage
    PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
    path=f"{A['id']}/secret.png"
    st,x=call("POST",f"/storage/v1/object/diary-photos/{path}",tok=A["tok"],raw=PNG,ctype="image/png"); chk("A upload foto ke foldernya", st==200, (st,x))
    st,x=call("POST",f"/storage/v1/object/diary-photos/{A['id']}/x.png",tok=C["tok"],raw=PNG,ctype="image/png"); chk("C tidak bisa upload ke folder A", st>=400, (st,x))
    st,x=call("POST",f"/storage/v1/object/diary-photos/{C['id']}/x.txt",tok=C["tok"],raw=b"hello",ctype="text/plain"); chk("Upload non-gambar ditolak", st>=400, (st,x))
    st,x=diary(A["tok"],A["id"],"private",[path]); chk("A pasang foto di diary private", st==201, (st,x))
    st,_=call("GET",f"/storage/v1/object/authenticated/diary-photos/{path}",tok=C["tok"],ctype=None); chk("C tidak bisa buka foto private A (sebelum serangan)", st>=400, st)
    st,x=diary(C["tok"],C["id"],"private",[path])
    st2,_=call("GET",f"/storage/v1/object/authenticated/diary-photos/{path}",tok=C["tok"],ctype=None)
    chk("SERANGAN FOTO DIARY: C tidak bisa membuka foto A lewat diary sendiri", st2>=400, f"insert diary status={st}, baca foto status={st2} (200 = BOCOR, perlu migrasi 0011)")
    # rencana
    plan={"creator_id":A["id"],"title":"Makan bareng","area":"Bandung","share_taste":True,"common_ground":"gurih"}
    st,x=call("POST","/rest/v1/group_plans",plan,A["tok"],REP); P=x[0]["id"] if st==201 else None; chk("A buat rencana", st==201, (st,x))
    st,x=call("GET",f"/rest/v1/plan_members?plan_id=eq.{P}",tok=A["tok"]); chk("Pembuat otomatis jadi anggota", st==200 and [m["user_id"] for m in x]==[A["id"]], x)
    st,_=call("POST","/rest/v1/plan_members",{"plan_id":P,"user_id":B["id"]},A["tok"]); chk("A undang B (mutual)", st==201, st)
    st,_=call("POST","/rest/v1/plan_members",{"plan_id":P,"user_id":C["id"]},A["tok"]); chk("A tidak bisa undang C (bukan mutual)", st>=400, st)
    for r in (R1,R2): call("POST","/rest/v1/plan_options",{"plan_id":P,"restaurant_id":r},A["tok"])
    st,_=call("POST","/rest/v1/plan_options",{"plan_id":P,"restaurant_id":rs[2]["id"]},B["tok"]); chk("B (bukan pembuat) tidak bisa tambah pilihan", st>=400, st)
    st,x=call("GET","/rest/v1/group_plans",tok=C["tok"]); chk("C (non-anggota) tidak melihat rencana", x==[], x)
    st,_=call("POST","/rest/v1/plan_votes",{"plan_id":P,"restaurant_id":R1,"user_id":C["id"]},C["tok"]); chk("C tidak bisa vote", st>=400, st)
    st,_=call("POST","/rest/v1/plan_votes",{"plan_id":P,"restaurant_id":R1,"user_id":B["id"]},B["tok"]); chk("B vote", st==201, st)
    st,_=call("POST","/rest/v1/plan_votes",{"plan_id":P,"restaurant_id":R2,"user_id":B["id"]},B["tok"]); chk("Vote ganda B (insert) ditolak", st==409, st)
    st,x=call("POST","/rest/v1/plan_votes?on_conflict=plan_id,user_id",{"plan_id":P,"restaurant_id":R2,"user_id":B["id"]},B["tok"],{"Prefer":"resolution=merge-duplicates,return=representation"}); chk("B ganti vote (upsert)", st in (200,201) and x and x[0]["restaurant_id"]==R2, (st,x))
    st,x=call("POST","/rest/v1/plan_votes",{"plan_id":P,"restaurant_id":rs[2]["id"],"user_id":A["id"]},A["tok"]); chk("Vote untuk restoran di luar pilihan ditolak", st>=400, st)
    st,x=call("GET",f"/rest/v1/plan_votes?plan_id=eq.{P}",tok=A["tok"]); chk("A melihat vote B", st==200 and len(x)==1, x)
    st,x=call("DELETE",f"/rest/v1/group_plans?id=eq.{P}",tok=B["tok"],extra=REP); chk("B tidak bisa hapus rencana A", x==[], x)
    # list
    st,x=call("POST","/rest/v1/lists",{"user_id":A["id"],"name":"Want to eat"},A["tok"],REP); L=x[0]["id"] if st==201 else None; chk("A buat list", st==201, (st,x))
    st,_=call("POST","/rest/v1/list_items",{"list_id":L,"restaurant_id":R1},A["tok"]); chk("A tambah item list", st==201, st)
    st,_=call("POST","/rest/v1/list_items",{"list_id":L,"restaurant_id":R2},C["tok"]); chk("C tidak bisa tambah item ke list A", st>=400, st)
    st,x=call("GET",f"/rest/v1/lists?id=eq.{L}",tok=C["tok"]); chk("List privat tidak terlihat C", x==[], x)
    pass
finally:
    # hapus akun
    for n,acct in (("A",A),("B",B),("C",C)):
        st,x=call("POST","/functions/v1/delete-account",{},acct["tok"]); 
        chk(f"Hapus akun {n}", st==200 and isinstance(x,dict) and x.get("ok"), (st,x))
        if n=="A": chk("Hapus akun membersihkan file storage A", x["removed"]["diary-photos"]>=1, x)
    st,t=call("POST","/auth/v1/token?grant_type=password",{"email":f"{A['u']}@users.bitebox.app","password":A["pw"]}); chk("Akun terhapus tidak bisa login", st==400, st)
f=[r for r in res if not r[1]]
print(f"\nTOTAL {len(res)}  LOLOS {len(res)-len(f)}  GAGAL {len(f)}")
for n,_,d in f: print(" -",n,"|",str(d)[:200])
