const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
const rnd=()=>crypto.randomUUID().replace(/-/g,'');
async function hash(p,s){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']);
const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(s),iterations:100000},k,256);
return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function onRequest({request:r,env}){
 const D=env.DB,u=new URL(r.url),p=u.pathname.slice(5),q=(s,...a)=>D.prepare(s).bind(...a);
 await D.batch([q('CREATE TABLE IF NOT EXISTS t(slug TEXT PRIMARY KEY,name TEXT,salt TEXT,hash TEXT,active INTEGER DEFAULT 1,until TEXT DEFAULT "",token TEXT)'),
  q('CREATE TABLE IF NOT EXISTS d(slug TEXT PRIMARY KEY,data TEXT,pub TEXT,ver INTEGER)')]);
 const b=r.method==='POST'?await r.json().catch(()=>({})):{};
 const tok=(r.headers.get('authorization')||'').slice(7);
 const live=t=>t&&t.active&&(!t.until||t.until>=new Date().toISOString().slice(0,10));
 if(p==='public'){const s=u.searchParams.get('s');const t=await q('SELECT * FROM t WHERE slug=?',s).first();
  if(!live(t))return J({error:'Not found'},404);
  const d=await q('SELECT pub FROM d WHERE slug=?',s).first();return J({name:t.name,pub:JSON.parse(d?.pub||'null')});}
 if(p==='super'){
  if(!env.SUPER_PASSWORD||tok!==env.SUPER_PASSWORD)return J({error:'Wrong password'},401);
  if(b.action==='save'){
   if(!/^[a-z0-9-]{3,30}$/.test(b.slug))return J({error:'ID: a-z 0-9 - (3-30)'},400);
   const t=await q('SELECT * FROM t WHERE slug=?',b.slug).first();
   if(!t&&!(b.password?.length>=8))return J({error:'Password 8+ characters'},400);
   const salt=b.password?rnd():t.salt,h=b.password?await hash(b.password,salt):t.hash;
   await q('INSERT OR REPLACE INTO t VALUES(?,?,?,?,?,?,?)',b.slug,b.name||t?.name||b.slug,salt,h,b.active?1:0,b.until||'',b.password?null:t.token).run();}
  return J({list:(await q('SELECT slug,name,active,until FROM t ORDER BY name').all()).results});}
 if(p==='login'){const t=await q('SELECT * FROM t WHERE slug=?',b.slug||'').first();
  if(!live(t)||await hash(b.password||'',t.salt)!==t.hash)return J({error:'Wrong ID/password or account disabled'},401);
  const token=t.token||rnd();await q('UPDATE t SET token=? WHERE slug=?',token,t.slug).run();return J({token});}
 const t=tok&&await q('SELECT * FROM t WHERE token=?',tok).first();
 if(!live(t))return J({error:'Login again'},401);
 const d=await q('SELECT data,ver FROM d WHERE slug=?',t.slug).first(),ver=d?.ver||0;
 if(p==='ver')return J({ver});
 if(p==='pull')return J({ver,data:JSON.parse(d?.data||'null')});
 if(p==='push'){const data=JSON.stringify(b.data),pub=JSON.stringify(b.pub);
  if(data.length+pub.length>900000)return J({error:'Data too large'},413);
  if(b.ver!==ver)return J({error:'conflict',ver},409);
  const x=await q('INSERT INTO d VALUES(?,?,?,1) ON CONFLICT(slug) DO UPDATE SET data=excluded.data,pub=excluded.pub,ver=ver+1 WHERE ver=?',t.slug,data,pub,ver).run();
  return x.meta.changes?J({ver:ver+1}):J({error:'conflict'},409);}
 return J({error:'Not found'},404);
}
