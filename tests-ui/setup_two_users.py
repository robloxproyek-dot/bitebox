import json,secrets,base64,urllib.request,urllib.error,sys
S="/tmp/claude-0/-home-user/b292ab91-c76c-5f7f-be9f-1705ee8b9f4f/scratchpad"
URL="https://pxdlfffouzriipnziiuc.supabase.co";KEY="sb_publishable_Qeg1IpxlxPEnLYUVz3-IDw_s2ipOprJ"
def call(m,p,b=None,t=None,raw=None,ct="application/json",extra=None):
    h={"apikey":KEY}; 
    if ct:h["Content-Type"]=ct
    if t:h["Authorization"]="Bearer "+t
    if extra:h.update(extra)
    d=raw if raw is not None else (json.dumps(b).encode() if b is not None else None)
    try:
        with urllib.request.urlopen(urllib.request.Request(URL+p,method=m,headers=h,data=d),timeout=60) as r:
            x=r.read().decode("utf-8","replace"); return r.status,(json.loads(x) if x[:1] in ("[","{") else x)
    except urllib.error.HTTPError as e: return e.code,e.read().decode("utf-8","replace")
REP={"Prefer":"return=representation"}
def mk(p):
    u=p+secrets.token_hex(3);pw="Aud-"+secrets.token_urlsafe(10)
    open(S+"/flow-creds.json","a").write(json.dumps({"u":u,"pw":pw})+"\n")
    call("POST","/functions/v1/register",{"username":u,"password":pw})
    st,t=call("POST","/auth/v1/token?grant_type=password",{"email":u+"@users.bitebox.app","password":pw})
    return dict(u=u,pw=pw,tok=t["access_token"],id=t["user"]["id"])
X=mk("ax_");Y=mk("ay_")
for a,b in((X,Y),(Y,X)): call("POST","/rest/v1/follows",{"follower_id":a["id"],"following_id":b["id"]},a["tok"])
call("POST","/rest/v1/taste_profiles",{"user_id":X["id"],"scores":{"spicy":5,"sweet":2,"savory":4},"tags":["Spicy"]},X["tok"],extra={"Prefer":"resolution=merge-duplicates"})
call("POST","/rest/v1/taste_profiles",{"user_id":Y["id"],"scores":{"spicy":4,"sweet":2,"savory":5},"tags":["Spicy"]},Y["tok"],extra={"Prefer":"resolution=merge-duplicates"})
st,rs=call("GET","/rest/v1/restaurants?select=id,name&is_active=eq.true&limit=3&order=id.desc",t=X["tok"])
st,x=call("POST","/rest/v1/group_plans",{"creator_id":X["id"],"title":"Plan Audit","area":"Bandung","share_taste":True,"common_ground":"gurih"},X["tok"],extra=REP); P=x[0]["id"]
call("POST","/rest/v1/plan_members",{"plan_id":P,"user_id":Y["id"]},X["tok"])
for r in rs: call("POST","/rest/v1/plan_options",{"plan_id":P,"restaurant_id":r["id"]},X["tok"])
# diary teman dengan foto di storage
PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
path=X["id"]+"/audit.png"; up=call("POST","/storage/v1/object/diary-photos/"+path,t=X["tok"],raw=PNG,ct="image/png")[0]
st,d=call("POST","/rest/v1/diary_entries",{"user_id":X["id"],"title":"Diary Foto Audit","text":"uji foto storage","visibility":"friends_only","images":[path]},X["tok"],extra=REP)
st,pub=call("POST","/rest/v1/diary_entries",{"user_id":X["id"],"title":"Diary Publik Audit","text":"thread uji","visibility":"public"},X["tok"],extra=REP)
json.dump(dict(X=X,Y=Y,plan=P,diary=d[0]["id"],pubdiary=pub[0]["id"],upload=up,resto=[r["name"] for r in rs]),open(S+"/two.json","w"))
print("setup ok upload",up)
