const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
const rnd=()=>crypto.randomUUID().replace(/-/g,'');
async function hash(p,s){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']);
const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(s),iterations:100000},k,256);
return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function onRequest({request:r,env}){
 const D=env.DB,u=new URL(r.url),p=u.pathname.slice(5),q=(s,...a)=>D.prepare(s).bind(...a);
 await D.batch([q('CREATE TABLE IF NOT EXISTS r(slug TEXT,team TEXT,entries TEXT,PRIMARY KEY(slug,team))'),q('CREATE TABLE IF NOT EXISTS m(k TEXT PRIMARY KEY,v TEXT)'),q('CREATE TABLE IF NOT EXISTS t(slug TEXT PRIMARY KEY,name TEXT,salt TEXT,hash TEXT,active INTEGER DEFAULT 1,until TEXT DEFAULT "",token TEXT)'),
  q('CREATE TABLE IF NOT EXISTS d(slug TEXT PRIMARY KEY,data TEXT,pub TEXT,ver INTEGER)'),
  q('CREATE TABLE IF NOT EXISTS j(k TEXT PRIMARY KEY,slug TEXT,item INTEGER,n INTEGER,info TEXT,scores TEXT)')]);
 const b=r.method==='POST'?await r.json().catch(()=>({})):{};
 const tok=(r.headers.get('authorization')||'').slice(7);
 const live=t=>t&&t.active&&(!t.until||t.until>=new Date().toISOString().slice(0,10));
 if(p==='public'){const s=u.searchParams.get('s');const t=await q('SELECT * FROM t WHERE slug=?',s).first();
  if(!live(t))return J({error:'Not found'},404);
  const get=async k=>JSON.parse((await q('SELECT pub FROM d WHERE slug=?',k).first())?.pub||'null');
  let h=(await q('SELECT v FROM m WHERE k=?','show:'+s).first())?.v;h=JSON.parse(h||(await q("SELECT json_extract(data,'$.show') v FROM d WHERE slug=?",s).first())?.v||'{}');
  const on=(k,def=1)=>(h[k]??def)!=0,hide=h.hideL||[],team=await get(s),ind=await get(s+'~i');
  const fest=(x,p,base)=>x&&{teams:on(p+'teams')?x.teams:[],items:on(p+'results')?(x.items||[]).map(i=>({...i,rows:i.rows.map(r=>[...r.slice(0,base),...(on(p+'grades')?[r[base]??'']:[]),...(on(p+'marks',0)?[r[base+1]??'']:[])])})):[],
   schedule:on(p+'schedule',0)?x.schedule:[],opt:{stars:on(p+'stars'),total:on(p+'progress')?(x.total||0):0},cols:[...(on(p+'grades')?['Grade']:[]),...(on(p+'marks',0)?['Marks']:[])]};
  const league=on('secLeague')?(team?.league||[]).filter(l=>!hide.includes(l.name)).map(l=>({...l,table:on('table'),matches:on('matches'),stats:on('stats'),champ:on('champ')})):[];
  return J({name:t.name,ind:on('secInd')?fest(ind,'i',2):null,pub:{...(on('secTeam')?fest(team,'',3):{}),league,style:{title:h.title||'',tagline:h.tagline||'',color:h.color||'#f0a500',anim:h.anim!==0,share:on('share')}}});}
 if(p==='judge'){const x=await q('SELECT * FROM j WHERE k=?',u.searchParams.get('k')).first();
  if(!x||!live(await q('SELECT * FROM t WHERE slug=?',x.slug).first()))return J({error:'Link invalid or closed'},404);
  if(x.scores)return J({error:'Marks already submitted'},409);
  const i=JSON.parse(x.info);if(i.off)return J({error:'This link is disabled by the organiser'},403);
  if(r.method==='POST'){const s={};for(const c of i.codes){const v=Number(b.scores?.[c]);if(b.scores?.[c]!==''&&v>=0&&v<=i.max)s[c]=v;}
   await q('UPDATE j SET scores=? WHERE k=? AND scores IS NULL',JSON.stringify(s),x.k).run();return J({ok:1});}
  return J({...i,judge:x.n});}
 if(p==='tsync'){const t=await q('SELECT * FROM t WHERE slug=?',b.slug||'').first();
  if(!live(t))return J({error:'Not found'},404);
  const key='tf:'+t.slug+':'+b.user,f=JSON.parse((await q('SELECT v FROM m WHERE k=?',key).first())?.v||'{}');
  if(f.until>Date.now())return J({error:'Too many attempts. Try again in 15 minutes.'},429);
  const row=await q('SELECT data,ver FROM d WHERE slug=?',t.slug).first(),d=JSON.parse(row?.data||'{}');
  const tm=(d.teams||[]).find(x=>x.username&&x.username===b.user&&x.password===b.password);
  if(!tm){f.n=(f.n||0)+1;if(f.n>=8){f.until=Date.now()+9e5;f.n=0}await q('INSERT OR REPLACE INTO m VALUES(?,?)',key,JSON.stringify(f)).run();return J({error:'Wrong username or password'},401)}
  const mine=x=>x.team===tm.name,prev=row.ver;let ver=prev,rejected=[];
  if(b.push){if(tm.locked)return J({error:'This team is locked by the organiser'},403);
   for(const k of ['participants','groups']){const no=k==='groups'?'groupChestNo':'chestNo',others=(d[k]||[]).filter(x=>!mine(x)),used=new Set(others.map(x=>x[no]));
    const add=(b.push[k]||[]).slice(0,500).filter(x=>{if(used.has(x[no])){rejected.push(x[no]);return false}return true}).map(x=>({...x,team:tm.name,photo:null}));d[k]=others.concat(add);}
   const s=JSON.stringify(d);if(s.length>800000)return J({error:'Data too large'},413);
   const u2=await q('UPDATE d SET data=?,ver=ver+1 WHERE slug=? AND ver=?',s,t.slug,prev).run();if(!u2.meta.changes)return J({error:'busy'},409);ver=prev+1;}
  const stub=x=>mine(x)?x:{id:x.id,team:x.team,chestNo:x.chestNo,groupChestNo:x.groupChestNo,name:'',section:'',items:[],itemIds:[]};
  const own=new Set([...(d.participants||[]).filter(mine).map(x=>x.chestNo),...(d.groups||[]).filter(mine).map(x=>x.groupChestNo)]),done=new Set((d.items||[]).filter(i=>i.declared).map(i=>i.id)),{auth,...config}=d.config||{};
  return J({name:t.name,team:{id:tm.id,name:tm.name},prev,ver,rejected,data:{config,sections:d.sections||[],items:d.items||[],teams:[tm],participants:(d.participants||[]).map(stub),groups:(d.groups||[]).map(stub),marks:(d.marks||[]).filter(m=>done.has(m.itemId)&&own.has(m.chestNo)),bonuses:[]}});}
 if(p==='super'){
  const row=await q("SELECT v FROM m WHERE k='super'").first(),S=row?JSON.parse(row.v):{},put=()=>q("INSERT OR REPLACE INTO m VALUES('super',?)",JSON.stringify(S)).run();
  const check=async(user,pw)=>S.h?user===S.u&&await hash(pw||'',S.salt)===S.h:!!env.SUPER_PASSWORD&&user===(env.SUPER_USER||'admin')&&pw===env.SUPER_PASSWORD;
  if(b.action==='login'){
   if(S.lock>Date.now())return J({error:'Try again after 15 minutes'},429);
   if(!await check(b.user,b.password)){S.fail=(S.fail||0)+1;if(S.fail>=5){S.lock=Date.now()+9e5;S.fail=0}await put();return J({error:'Wrong username or password'},401)}
   S.fail=0;S.token=rnd();S.exp=Date.now()+432e5;await put();return J({token:S.token})}
  if(!S.token||tok!==S.token||S.exp<Date.now())return J({error:'Login again'},401);
  if(b.action==='creds'){
   const user=S.u||env.SUPER_USER||'admin';
   if(!await check(user,b.old))return J({error:'Current password is wrong'},400);
   if(!(b.user?.length>=3&&b.password?.length>=8))return J({error:'Username 3+, password 8+ characters'},400);
   S.u=b.user;S.salt=rnd();S.h=await hash(b.password,S.salt);S.token=null;await put();return J({ok:1})}
  if(b.action==='save'){
   if(!/^[a-z0-9-]{3,30}$/.test(b.slug)||['super','judge','view','admin','index','icons','api','team'].includes(b.slug))return J({error:'ID: a-z 0-9 - (3-30)'},400);
   const t=await q('SELECT * FROM t WHERE slug=?',b.slug).first();
   if(!t&&!(b.password?.length>=8))return J({error:'Password 8+ characters'},400);
   const salt=b.password?rnd():t.salt,h=b.password?await hash(b.password,salt):t.hash;
   await q('INSERT OR REPLACE INTO t VALUES(?,?,?,?,?,?,?)',b.slug,b.name||t?.name||b.slug,salt,h,b.active?1:0,b.until||'',b.password?null:t.token).run();}
  if(b.action==='delete')await q('DELETE FROM d WHERE slug=?',b.slug+'~i').run();
  if(b.action==='delete')await D.batch(['t','d','j','r'].map(n=>q('DELETE FROM '+n+' WHERE slug=?',b.slug)));
  return J({list:(await q("SELECT t.slug,name,active,until,COALESCE(json_array_length(d.data,'$.participants'),0) n FROM t LEFT JOIN d ON d.slug=t.slug ORDER BY name").all()).results});}
 if(p==='login'){const t=await q('SELECT * FROM t WHERE slug=?',b.slug||'').first();
  if(!live(t)||await hash(b.password||'',t.salt)!==t.hash)return J({error:'Wrong ID/password or account disabled'},401);
  const token=t.token||rnd();await q('UPDATE t SET token=? WHERE slug=?',token,t.slug).run();return J({token,name:t.name});}
 const t=tok&&await q('SELECT * FROM t WHERE token=?',tok).first();
 if(!live(t))return J({error:'Login again'},401);
 const sk=t.slug+(r.headers.get('x-space')==='ind'?'~i':''),d=await q('SELECT data,ver FROM d WHERE slug=?',sk).first(),ver=d?.ver||0;
 if(p==='jlink'){const x=await q('SELECT k,info FROM j WHERE slug=? AND item=? AND n=?',t.slug,b.item,b.n).first(),k=x?.k||rnd(),info=JSON.stringify({...b.info,off:x?JSON.parse(x.info).off:false});
  await q('INSERT OR REPLACE INTO j VALUES(?,?,?,?,?,(SELECT scores FROM j WHERE k=?))',k,t.slug,b.item,b.n,info,k).run();return J({k});}
 if(p==='jtoggle'){await q("UPDATE j SET info=json_set(info,'$.off',json(CASE WHEN json_extract(info,'$.off') THEN 'false' ELSE 'true' END)) WHERE k=? AND slug=?",b.k,t.slug).run();return J({ok:1});}
 if(p==='jlist')return J({list:(await q('SELECT k,item,n,scores,info FROM j WHERE slug=?',t.slug).all()).results});
 if(p==='jdone'){await q('DELETE FROM j WHERE k=? AND slug=?',b.k,t.slug).run();return J({ok:1});}
 if(p==='show'){const k='show:'+t.slug;if(b.show)await q('INSERT OR REPLACE INTO m VALUES(?,?)',k,JSON.stringify(b.show).slice(0,5000)).run();return J({show:JSON.parse((await q('SELECT v FROM m WHERE k=?',k).first())?.v||'null')});}
 if(p==='ver')return J({ver,name:t.name});
 if(p==='rlist')return J({list:(await q('SELECT team,entries FROM r WHERE slug=?',t.slug).all()).results});
 if(p==='rdone'){await q('DELETE FROM r WHERE slug=? AND team=?',t.slug,b.team).run();return J({ok:1});}
 if(p==='pull')return J({ver,data:JSON.parse(d?.data||'null')});
 if(p==='push'){const data=JSON.stringify(b.data),pub=JSON.stringify(b.pub);
  if(data.length+pub.length>900000)return J({error:'Data too large'},413);
  if(b.ver!==ver)return J({error:'conflict',ver},409);
  const x=await q('INSERT INTO d VALUES(?,?,?,1) ON CONFLICT(slug) DO UPDATE SET data=excluded.data,pub=excluded.pub,ver=ver+1 WHERE ver=?',sk,data,pub,ver).run();
  return x.meta.changes?J({ver:ver+1}):J({error:'conflict'},409);}
 return J({error:'Not found'},404);
}
