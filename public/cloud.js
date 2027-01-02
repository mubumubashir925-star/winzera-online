(function(){
if(localStorage.getItem('wz-team')||/[?&]team=/.test(location.search))return;
var IND=localStorage.getItem('wz-mode')==='ind',P_=IND?'i':'',K='wz-cloud',C=JSON.parse(localStorage.getItem(K)||'null'),busy=false,stop=false;
var S=['config','teams','sections','items','participants','marks','groups','bonuses'];
function cap(s){return s[0].toUpperCase()+s.slice(1)}
function snap(){var o={};S.forEach(function(k){o[k]=DB[k]()});
 o.participants=o.participants.map(function(p){return Object.assign({},p,{photo:null})});
 o.league=localStorage.getItem('wz-league')||'[]';o.show=show();return o}
function show(){return Object.assign({teams:1,results:1,marks:0,grades:1,schedule:0,table:1,matches:1},JSON.parse(localStorage.getItem('wz-show')||'{}'))}
function sig(){var s=JSON.stringify(snap()),h=5381;for(var i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))|0;return 'v10:'+h+':'+s.length}
function pub(){var I=DB.items(),P=DB.participants(),G=DB.groups(),o={total:DB.items().length};
 {var tp=calcTeamPoints();o.teams=Object.keys(tp).map(function(n){var q=IND&&P.find(function(p){return p.team===n});return q?[n,tp[n].total,q.section]:[n,tp[n].total]})}
 o.items=I.filter(function(i){return i.declared}).map(function(i){var last,pos=0;
  return {name:i.name,section:i.section,rows:DB.marks().filter(function(m){return m.itemId===i.id&&m.total>0}).sort(function(a,b){return b.total-a.total}).map(function(m){
   if(m.total!==last){pos++;last=m.total}
   var w=i.type==='group'?G.find(function(g){return g.groupChestNo==m.chestNo}):P.find(function(p){return p.chestNo===m.chestNo});
   var r=IND?[pos,w?w.name:m.chestNo]:[pos,w?(w.name||w.team):m.chestNo,w?w.team:''];r.push(m.grade||'',m.total);return r})}});
  o.schedule=I.map(function(i){return [i.name,i.section,i.stage||'',i.time||'']});
 if(!IND){var mm=function(m){return {a:m.a,b:m.b,s:m.s,t:m.t,g:m.g,r:m.r}};o.league=JSON.parse(localStorage.getItem('wz-league')||'[]').filter(function(l){return !l.hidden}).map(function(l){return {name:l.name,type:l.type,G:l.G,n:l.n,w:l.w,d:l.d,ms:(l.ms||[]).map(mm),ko:(l.ko||[]).map(function(x){return x.map(mm)})}})}
 return o}
function api(p,b){return fetch('/api/'+p,{method:b?'POST':'GET',headers:{authorization:'Bearer '+(C&&C.token),'x-space':IND?'ind':''},body:b&&JSON.stringify(b)}).then(function(r){return r.json().then(function(j){j.status=r.status;return j})})}
function keep(){localStorage.setItem(K,JSON.stringify(C))}
var status='Connecting...';function say(t){status=t;var x=document.getElementById('oc-st');if(x)x.textContent=t}
function baseSet(o){try{localStorage.setItem('wz-base'+P_,JSON.stringify(o))}catch(e){}}
// Three-way merge: what changed on this device since the last sync wins, everything else comes from the server
function merge(b,l,r){var J=JSON.stringify;if(J(l)===J(b))return r;if(J(r)===J(b))return l;
 if(Array.isArray(l)&&Array.isArray(r)){var key=function(x){return x&&typeof x==='object'?String(x.id!=null?x.id:x.name!=null?x.name:J(x)):J(x)},map=function(a){var m=new Map();(a||[]).forEach(function(x){m.set(key(x),x)});return m},B=map(b),L=map(l),R=map(r),out=[];
  new Set([...R.keys(),...L.keys()]).forEach(function(k){var v=J(L.get(k))===J(B.get(k))?R.get(k):L.get(k);if(v!==undefined)out.push(v)});return out}
 if(l&&r&&typeof l==='object'&&typeof r==='object'){var o={};new Set([...Object.keys(r),...Object.keys(l)]).forEach(function(k){var v=merge((b||{})[k],l[k],r[k]);if(v!==undefined)o[k]=v});return o}
 return l}
async function pull(dirty){var j=await api('pull');if(!j.data)return;
 var server=j.data,d=server,raw=localStorage.getItem('wz-base'+P_),mixed=false;
 if(dirty&&raw){var b=JSON.parse(raw),l=snap();d={};S.forEach(function(k){d[k]=merge(b[k],l[k],server[k])});
  d.league=JSON.stringify(merge(JSON.parse(b.league||'[]'),JSON.parse(l.league),JSON.parse(server.league||'[]')));mixed=true}
 var photos={};DB.participants().forEach(function(p){photos[p.chestNo]=p.photo});
 var people=d.participants.map(function(p){return Object.assign({},p,{photo:photos[p.chestNo]||null})});
 S.forEach(function(k){DB['save'+cap(k)](k==='participants'?people:d[k])});
 if(!IND&&d.league!==undefined)localStorage.setItem('wz-league',d.league);
 C[P_+'ver']=j.ver;C[P_+'sig']=mixed?'':sig();baseSet(server);keep();stop=true;setTimeout(function(){location.reload()},1000)}
async function sync(){if(!C||busy||stop||!navigator.onLine)return;busy=true;try{
 var v=await api('ver');if(v.status!==200){say(v.error);return}
 if(v.name!==C.name){C.name=v.name;keep();brand(document.body)}
 var dirty=sig()!==C[P_+'sig'];
 if(v.ver!==C[P_+'ver']){
  var m=document.getElementById('modalOverlay'),el=document.activeElement;if(!C[P_+'fresh']&&((m&&!m.classList.contains('hidden'))||(el&&/INPUT|TEXTAREA|SELECT/.test(el.tagName)&&el.type!=='checkbox')))return;
  return await pull(dirty)}
 if(dirty){var s=sig(),sent=snap(),r=await api('push',{ver:C[P_+'ver'],data:sent,pub:pub()});if(r.status!==200){say(r.error);return}C[P_+'ver']=r.ver;C[P_+'sig']=s;keep();baseSet(sent)}
 say('All changes synced')}catch(e){say('Offline. Will sync when online')}finally{busy=false}}
var box,ctx='',tab='Home',pend={t:[],j:[]},link='';
var NAMES={teams:'Fest: Team standings',results:'Fest: Declared results',grades:'Fest: Grades',marks:'Fest: Marks',schedule:'Fest: Programme schedule',table:'League: Points table',matches:'League: Fixtures and scores'};
function h(x){return String(x).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function B(a,t,v,p){return '<button data-oc="'+a+'" data-v="'+h(v==null?'':v)+'"'+(p?' class="p"':'')+'>'+t+'</button>'}
function card(t,b){return '<section><h3>'+t+'</h3>'+b+'</section>'}
function wa(t){window.open('https://wa.me/?text='+encodeURIComponent(t))}
function copy(t){navigator.clipboard.writeText(t).then(function(){alert('Copied')},function(){prompt('Copy this',t)})}
function pubUrl(){return location.origin+'/'+C.slug}
function open_(t,sec){var s=getSession();if(!C||!s||s.role!=='admin')return alert('Sign in as Admin to use this screen');
 if(!box){box=document.createElement('div');box.id='oc';document.body.appendChild(box);box.onclick=click;box.onchange=toggle;
  var c=document.createElement('style');c.textContent='#oc{position:fixed;inset:0;z-index:100000;overflow-y:auto;background:#0d1526;color:#eef2fa;font:15px system-ui}#oc header,#oc nav,#oc main{max-width:640px;margin:auto;padding:12px 14px}#oc header{display:flex;gap:10px;align-items:center}#oc header div{flex:1}#oc small{display:block;color:#9fb0cc}#oc nav{display:flex;gap:6px;overflow-x:auto;position:sticky;top:0;background:#0d1526}#oc button,#oc select{font:600 14px system-ui;padding:11px 14px;border-radius:10px;border:1px solid #2d3d5f;background:#17233d;color:#eef2fa;margin:4px 4px 0 0}#oc .p{background:#ffc857;border-color:#ffc857;color:#14213d}#oc section{background:#121c33;border:1px solid #243353;border-radius:14px;padding:14px;margin-bottom:12px}#oc h3{margin:0 0 8px;font-size:16px}#oc input:not([type=checkbox]):not([type=color]){width:100%;box-sizing:border-box;margin-top:8px;padding:11px;border-radius:10px;border:1px solid #2d3d5f;background:#0d1526;color:#eef2fa}#oc label{display:flex;gap:10px;padding:9px 0}#oc .u{word-break:break-all;background:#0d1526;padding:10px;border-radius:9px}#oc li{margin:8px 0;line-height:1.5}';document.head.appendChild(c)}
 ctx=sec||'';box.hidden=false;go(t||'Home')}
async function go(t){tab=t;draw();if(t==='Public'){try{var q=await api('show');if(q.show)localStorage.setItem('wz-show',JSON.stringify(q.show));else await api('show',{show:show()});if(tab===t)draw()}catch(e){}}if(t==='Judges'){try{var r=await api('jlist');pend.j=r.list||[];if(tab===t)draw()}catch(e){}}}
function draw(){var b='';
 if(tab==='Home')b=card('Sync','<p id="oc-st">'+h(status)+'</p>'+B('sync','Sync now'))+card('Public results page','<p class="u">'+pubUrl()+'</p>'+B('cp','Copy link',pubUrl(),1)+B('wa','Share on WhatsApp','Live results: '+pubUrl())+B('view','Open page'))+card('This device',B('out','Sign out'));
 if(tab==='Public'){var s=show(),hide=s.hideL||[],ck=function(k,t,def){var v=s[k]===undefined?def:s[k];return '<label><input type="checkbox" data-k="'+k+'"'+(v?' checked':'')+'>'+t+'</label>'},
  fest=function(p){return ck(p+'teams',p?'Leaderboard':'Team standings',1)+ck(p+'results','Item results',1)+ck(p+'stars','Star performers',1)+ck(p+'progress','Progress bar (items declared)',1)+ck(p+'grades','Grades',1)+ck(p+'marks','Marks',0)+ck(p+'schedule','Programme schedule',0)};
  if(!ctx)b=card('What to share on the public link',ck('secTeam','<b>Team Competition</b>',1)+ck('secLeague','<b>Individual League</b>',1)+ck('secInd','<b>Individual Fest</b>',1)+'<small>Details for each one are set inside that section, under Online sharing.</small>')
   +card('Public page design','<input data-s="title" placeholder="Heading (default: institution name)" value="'+h(s.title||'')+'"><input data-s="tagline" placeholder="Tagline, e.g. Arts Fest 2027" value="'+h(s.tagline||'')+'"><label>Theme colour <input type="color" data-s="color" value="'+h(s.color||'#f0a500')+'"></label>'+ck('anim','Animations',1)+ck('share','Share buttons',1)+B('view','Preview'));
  if(ctx==='team'||ctx==='ind')b=card(ctx==='ind'?'Individual Fest':'Team Competition',ck(ctx==='ind'?'secInd':'secTeam','<b>Share this section</b>',1)+fest(ctx==='ind'?'i':'')+B('view','Preview'));
  if(ctx==='league')b=card('Individual League',ck('secLeague','<b>Share this section</b>',1)+ck('table','Points table',1)+ck('matches','Fixtures and scores',1)+ck('stats','Statistics and top scorers',1)+ck('champ','Champion banner',1)+'<small>To show or hide a single tournament, use the switch under it in the Individual League list.</small>'+B('view','Preview'))}
 if(tab==='Teams'){var T=DB.teams();b=card('Team logins',T.map(function(t,i){return '<p><b>'+h(t.name)+'</b><br>'+(t.username&&t.password?B('ts','Share login',i):'<small>Add a username and password in the Teams section of the app</small>')+'</p>'}).join('')||'<p>Add teams in the app first</p>')}
 if(tab==='Judges'){var M=DB.marks(),nj=Math.min(3,parseInt(DB.config().maxJudges)||3),L=DB.items().filter(function(i){return !i.declared&&M.some(function(m){return m.itemId===i.id&&m.codeLetter})});
  b=L.map(function(i){var o='';for(var n=1;n<=nj;n++){var x=pend.j.find(function(y){return y.item===i.id&&y.n===n}),off=x&&JSON.parse(x.info).off;
   o+='<p>Judge '+n+(x&&x.scores?' (marks received) '+B('am','Review and apply',x.k,1):' '+B('mk','Copy link',i.id+':'+n,1)+(x?B('tg',off?'Disabled - Enable':'Enabled - Disable',x.k):''))+'</p>'}
   return card(h(i.name+' ('+i.section+')'),o)}).join('')||card('Judge links','<p>Save code letters for an item first (Codes tab)</p>')}
 if(tab==='Help')b=card('Before the event','<ol><li>Add sections, items and teams in the app.</li><li>Give each team a username and password.</li><li>Teams tab: share each login.</li><li>Public tab: choose what visitors see.</li></ol>')+card('Entries','<ol><li>Team managers add participants in their own team window.</li><li>Unlocked teams save directly. Lock a team in the app to stop changes.</li></ol>')+card('During the event','<ol><li>Codes tab: save code letters.</li><li>Judges tab: create one link per judge.</li><li>Judges tab: review and apply marks.</li><li>Results tab: declare. The public page updates by itself.</li></ol>')+card('Good to know','<ul><li>The app works offline and syncs when online.</li><li>Avoid two people editing at the same time.</li><li>Export a backup before and after the event. Photos are not synced.</li></ul>');
 box.innerHTML='<header><div><b>'+h(C.name||C.slug)+'</b><small>Online centre</small></div>'+B('close','Close')+'</header><nav>'+(IND?['Home','Public','Judges','Help']:['Home','Public','Teams','Judges','Help']).filter(function(x){return ctx!=='league'||x==='Home'||x==='Public'}).map(function(x){return B('tab',x,x,x===tab)}).join('')+'</nav><main>'+b+'</main>'}
function toggle(ev){var d=ev.target.dataset,o=show();if(d.s)o[d.s]=ev.target.value;else if(d.k)o[d.k]=ev.target.checked?1:0;else if(d.l!==undefined){o.hideL=(o.hideL||[]).filter(function(x){return x!==d.l});if(!ev.target.checked)o.hideL.push(d.l)}else return;
 localStorage.setItem('wz-show',JSON.stringify(o));api('show',{show:o}).then(function(r){if(!r.show)alert(r.error||'Not saved')}).catch(function(){alert('No internet. Setting not saved.')})}
function done(t){sessionStorage.setItem('wz-open',t);stop=true;setTimeout(function(){location.reload()},1000)}
async function click(ev){var el=ev.target.closest('[data-oc]');if(!el)return;var a=el.dataset.oc,v=el.dataset.v;
 if(a==='close')box.hidden=true;if(a==='tab')go(v);if(a==='sync'){await sync();say(status)}if(a==='cp')copy(v);if(a==='wa')wa(v);if(a==='view')window.open(pubUrl());
 if(a==='out')signOut()
 if(a==='ts'){var t=DB.teams()[v];wa((C.name||C.slug)+' - '+t.name+' team login\n'+pubUrl()+'/team\nUsername: '+t.username+'\nPassword: '+t.password+'\n\nPlease keep this private.')}
 if(a==='mk'){var id=Number(v.split(':')[0]),n=Number(v.split(':')[1]),it=DB.items().find(function(i){return i.id===id});
  var r=await api('jlink',{item:id,n:n,info:{item:it.name+' ('+it.section+')',max:parseInt(DB.config().maxMarks)||100,codes:DB.marks().filter(function(m){return m.itemId===id&&m.codeLetter}).map(function(m){return m.codeLetter}).sort()}});
  if(r.k){copy(location.origin+'/judge.html?k='+r.k);go('Judges')}else alert(r.error)}
 if(a==='tg'){await api('jtoggle',{k:v});go('Judges')}
 if(a==='am')applyMarks(pend.j.find(function(x){return x.k===v}));
 if(a==='ok')approve(pend.t.find(function(x){return x.team===v}))}
async function applyMarks(x){var cfg=DB.config(),M=DB.marks(),I=DB.items(),it=I.find(function(i){return i.id===x.item}),s=JSON.parse(x.scores),nj=parseInt(cfg.maxJudges)||3,mx=nj*(parseInt(cfg.maxMarks)||100);
 if(!confirm(it.name+' - Judge '+x.n+'\n'+Object.keys(s).map(function(c){return c+': '+s[c]}).join('\n')+'\n\nApply these marks?'))return;
 M.forEach(function(m){if(m.itemId!==it.id||!(m.codeLetter in s))return;m['mark'+x.n]=s[m.codeLetter];m.total=(m.mark1||0)+(m.mark2||0)+(m.mark3||0);m.maximum=mx;var p=Math.min(100,m.total/mx*100);m.pct=Math.round(p*10)/10;m.grade=calcGrade(p);
  m.point=cfg.gradePointsEnabled===false?0:(it.type==='group'?calcGrpGradePoints:calcIndvGradePoints)(m.grade,cfg)});
 it.declared=false;DB.saveMarks(M);DB.saveItems(I);await api('jdone',{k:x.k});done('Judges')}
async function approve(x){var P=DB.participants().slice(),I=DB.items(),E=JSON.parse(x.entries),skip=[];
 if(!confirm(x.team+'\n'+E.map(function(e){return e.name+' - '+e.section}).join('\n')+'\n\nApprove these entries?'))return;
 var next=Number(prompt('First chest number for '+x.team,P.reduce(function(m,p){return Math.max(m,p.chestNo||0)},100)+1));if(!next)return;
 E.forEach(function(e){var ids=e.items.filter(function(n){return I.some(function(i){return i.id===n})});
  if(e.chest){var at=P.findIndex(function(p){return p.chestNo===e.chest&&p.team===x.team});if(at<0)return skip.push(e.name+': not found');var bad=validateEventLimits(ids,at,x.team,P);if(bad)return skip.push(e.name+': '+bad);P[at]=Object.assign({},P[at],{items:ids});return}
  if(P.some(function(p){return p.team===x.team&&p.section===e.section&&p.name.toLowerCase()===e.name.toLowerCase()}))return skip.push(e.name+': already added');
  var err=validateEventLimits(ids,-1,x.team,P);if(err)return skip.push(e.name+': '+err);
  while(P.some(function(p){return p.chestNo===next}))next++;
  P.push({id:Date.now()+P.length,chestNo:next,name:e.name,section:e.section,team:x.team,items:ids,photo:null})});
 if(skip.length)alert('Not added:\n'+skip.join('\n'));DB.saveParticipants(P);await api('rdone',{team:x.team});done('Teams')}
// Sign Out inside Fest Manager only returns to the main menu
window._confirmSignOut=function(){closeModal();var sw=document.getElementById('lg-switch');if(sw)sw.click();entry()};
var LABEL={'Sign Out?':'Exit to main menu?','Sign Out':'Exit','Logout':'Exit'};
function relabel(root){var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),x;while((x=w.nextNode())){var k=x.nodeValue.trim();if(LABEL.hasOwnProperty(k))x.nodeValue=x.nodeValue.replace(k,LABEL[k])}}
function signOut(){if(!confirm('Sign out '+(C.name||C.slug)+' from this device?'))return;[K,'wz_session','wz-space'].forEach(function(k){localStorage.removeItem(k)});location.replace('/')}
var css=document.createElement('style');css.textContent='.bottom-nav{grid-template-columns:none!important;grid-auto-flow:column!important;grid-auto-columns:minmax(0,1fr)!important}.bottom-nav .nav-item{min-width:0!important}';document.head.appendChild(css);
if(C&&IND&&C.iver===undefined)C.ifresh=1;
function enter(m){if((m==='ind')===IND){var f=document.querySelector('#lg [data-a="fest"]');return f&&f.click()}localStorage.setItem('wz-mode',m);sessionStorage.setItem('wz-go','1');location.reload()}
function cardText(b,t,d,i,sub){b.innerHTML=(i?'<span class="wz-i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+ICON[i]+'</svg></span>':'')+'<span><b>'+t+'</b>'+(sub?'<em>'+sub+'</em>':'')+'<small>'+d+'</small></span>'}
var ICON={teams:'<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><path d="M2 20v-2a4 4 0 0 1 4-4h2a3 3 0 0 1 3 3v3M22 20v-2a4 4 0 0 0-4-4h-2a3 3 0 0 0-3 3v3"/>',
 league:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
 solo:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0M19 2l.9 1.9 2.1.3-1.5 1.4.4 2.1L19 6.7"/>'};
var pc=document.createElement('style');pc.textContent='#lg .wz-i{display:flex;flex:none;align-items:center;justify-content:center;width:52px;height:52px;border-radius:16px;background:rgba(255,255,255,.22)}#lg .wz-i svg{width:30px;height:30px}#lg .wz-c em{display:block;font-style:normal;font-size:14px;font-weight:600;margin-top:2px}#lg #lg-team{display:flex;align-items:center;gap:16px;width:100%;box-shadow:0 10px 26px rgba(72,230,150,.25)}#lg-pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}#lg #lg-pair button.wz-c{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:12px;width:100%;margin:0;padding:20px 10px!important;text-align:center!important}#lg #lg-pair b{font-size:16px}#lg #lg-pair small{font-size:12px}';document.head.appendChild(pc);
var lc=document.createElement('style');lc.textContent='#lg #lg-if{background:linear-gradient(135deg,#8b5cf6,#d946ef)!important}#lg button[data-a="league"]{background:linear-gradient(135deg,#0ea5e9,#2563eb)!important}#lg #lg-online{background:linear-gradient(135deg,#f59e0b,#f97316)!important}#lg #lg-out{background:linear-gradient(135deg,#ef4444,#b91c1c)!important}#lg #lg-if,#lg button[data-a="league"],#lg #lg-online,#lg #lg-out{color:#fff!important;border:0!important}#lg #lg-if small,#lg button[data-a="league"] small,#lg #lg-online small,#lg #lg-out small{opacity:.92!important;color:#fff!important}.wz-c{animation:wzup .5s both}.wz-c:active{transform:scale(.97)}@keyframes wzup{from{opacity:0;transform:translateY(16px)}}@media(prefers-reduced-motion:reduce){.wz-c{animation:none}}#lg .p.wz-c small{color:#14213d!important;opacity:.85}#lg button.f,#lg button[data-a]{text-align:left}#lg .wz-c b{display:block;font-size:21px;font-weight:700}#lg .wz-c small{display:block;margin-top:5px;font-size:13px;line-height:1.45;opacity:.75;font-weight:400}#lg .wz-c{padding:16px 18px!important;text-align:left!important;height:auto!important}';document.head.appendChild(lc);
function menu(){var nw=document.querySelector('#lg [data-a="new"]');if(nw&&C&&!document.getElementById('lg-share')){var sh=document.createElement('button');sh.id='lg-share';sh.setAttribute('aria-label','Online sharing');sh.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>';sh.onclick=function(){open_('Public','league')};var gr=document.querySelector('#lg header [data-a="gear"]');if(gr)gr.before(sh)}
var g=document.querySelector('#lg [data-a="league"]'),f=document.querySelector('#lg [data-a="fest"]');if(!g||!f||!C||document.getElementById('lg-team'))return;
 function mk(id,t,d,fn,i,sub){var b=document.createElement('button');b.id=id;b.className='f wz-c';cardText(b,t,d,i,sub);b.onclick=fn;return b}
 var team=mk('lg-team','Team Competition','Items, marks, results and team points',function(){enter('')},'teams','(Fest Management)'),a=mk('lg-if','Individual Fest','Every person competes by category',function(){enter('ind')},'solo');
 team.className='p f wz-c';g.classList.add('wz-c');cardText(g,'Individual League','Fixtures, points table and knockout','league');f.style.display='none';f.before(team);g.after(a);var pair=document.createElement('div');pair.id='lg-pair';g.before(pair);pair.append(g,a);
 if(sessionStorage.getItem('wz-go')){sessionStorage.removeItem('wz-go');setTimeout(function(){f.click()},300)}}
if(IND){
 var ic=document.createElement('style');ic.textContent='[onclick*="\'teams\'"]{display:none!important}';document.head.appendChild(ic);
 var sp=DB.saveParticipants;DB.saveParticipants=function(list){var used={};list.forEach(function(p){var n=p.name;if(used[n])n=p.name+' ('+p.chestNo+')';used[n]=1;p.team=n});sp.call(DB,list);DB.saveTeams(list.map(function(p){return {id:p.id,name:p.team}}))};
 // The app insists on a team: offer a hidden placeholder, and never show team fields
 var teams0=DB.teams;DB.teams=function(){var t=teams0.apply(DB,arguments);return t&&t.length?t:[{id:0,name:'Individual'}]};
 window._lastPartTeam='Individual';
 function noTeam(){window._lastPartTeam='Individual';document.querySelectorAll('[onclick*="team:\'"]').forEach(function(x){var p=x.parentElement;if(/render\('participants'/.test(x.getAttribute('onclick'))&&x.textContent.trim()==='All'&&p.style.display!=='none'&&p.children.length<=DB.teams().length+1)p.style.display='none'});['np-team','baPTeam_hid'].forEach(function(id){var t=document.getElementById(id);if(!t)return;if(id==='baPTeam_hid'||!t.value)t.value='Individual';
   var w=t.closest('.form-group')||t.parentNode;if(w.id!=='modalOverlay'&&w.style.display!=='none')w.style.display='none'});
  document.querySelectorAll('#app button,#app .chip,#app .tab').forEach(function(b){if(/^Groups$/.test(b.textContent.trim())&&b.style.display!=='none'){b.style.display='none'}})}
 new MutationObserver(noTeam).observe(document.body,{childList:true,subtree:true});
 Object.assign(LABEL,{'Team Standings':'Standings','Team Points':'Points','Teams':'Participants','Team':'Name','Winning Team':'Winner'})}
var rc=document.createElement('style');rc.textContent='#lg .w:has(#lg-row){display:flex;flex-direction:column;min-height:100%;box-sizing:border-box}#lg-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:auto;padding:18px 0 env(safe-area-inset-bottom,0px)}#lg #lg-row button.wz-c{width:100%;margin:0;padding:14px 8px!important;text-align:center!important}#lg #lg-row b{font-size:15px}#lg #lg-row small{display:none}';document.head.appendChild(rc);
// Online & Sharing and Sign out are options, not competitions: half-size, side by side at the bottom
function bottomRow(){var a=document.getElementById('lg-online'),b=document.getElementById('lg-out');if(!a||!b||a.parentNode.id==='lg-row')return;var d=document.createElement('div');d.id='lg-row';a.before(d);d.append(a,b)}
function entry(){menu();var nav=document.querySelector('.bottom-nav');
 if(nav&&!document.getElementById('nav-online')){var n=document.createElement('button');n.className='nav-item';n.id='nav-online';n.innerHTML='<span class="nav-icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg></span><span class="nav-label">Online</span>';n.onclick=function(){open_('Public',IND?'ind':'team')};nav.appendChild(n)}
 var f=document.querySelector('#lg [data-a="fest"]');
 if(f&&!document.getElementById('lg-online')){var b=document.createElement('button');b.id='lg-online';b.className='f wz-c';cardText(b,'Online & Sharing','Public link, public page settings, team and judge links');b.onclick=function(){open_()};f.parentNode.appendChild(b)}
 if(f&&C&&!document.getElementById('lg-out')){var q=document.createElement('button');q.id='lg-out';q.className='f wz-c';cardText(q,'Sign out','Leave this institution on this device');q.onclick=signOut;f.parentNode.appendChild(q)}
 bottomRow()}
function brand(root){var n=C&&C.name;if(!n)return;document.title=n;var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),x;while((x=w.nextNode()))if(/^(\uD83C\uDFC6 )?Winzera$/.test(x.nodeValue.trim()))x.nodeValue=x.nodeValue.replace('Winzera',n)}
brand(document.body);relabel(document.body);entry();new MutationObserver(function(M){M.forEach(function(m){m.addedNodes.forEach(function(a){if(a.nodeType===1){brand(a);if(a.closest('#modalOverlay,#app'))relabel(a)}})});entry()}).observe(document.body,{childList:true,subtree:true});
async function start(){if(!C)return;if(C[P_+'fresh']){try{var v=await api('ver');if(v.status!==200)return say(v.error);delete C[P_+'fresh'];
  if(v.ver)return await pull(false);
  C[P_+'ver']=v.ver;keep()}catch(e){return say('Offline. Will sync when online')}}sync()}
var own=window.doAdminLogin;window.doAdminLogin=function(){var u=v('li-admin-user').trim();if(!C||u.toLowerCase()!==C.slug)return own();
 fetch('/api/login',{method:'POST',body:JSON.stringify({slug:C.slug,password:v('li-admin-pass')})}).then(function(r){return r.json()}).then(function(j){if(!j.token)return own();setSession({role:'admin',since:Date.now()});_enterApp()}).catch(own)};
if(sessionStorage.getItem('wz-open'))setTimeout(function(){var t=sessionStorage.getItem('wz-open');sessionStorage.removeItem('wz-open');open_(t)},1500);window.wzApi=api;window.wzPoke=function(){poke()};var soon;function poke(){clearTimeout(soon);soon=setTimeout(tick,800)}
function tick(){if(C&&!document.hidden){if(C[P_+'fresh'])start();else sync()}}
S.forEach(function(k){var n='save'+cap(k),f=DB[n];DB[n]=function(x){f.apply(DB,arguments);poke()}});
var t0=Date.now(),boot=setInterval(function(){var app=document.getElementById('app');if((app&&app.style.display==='flex')||Date.now()-t0>6000){clearInterval(boot);setTimeout(tick,500);setInterval(tick,8000)}},200);
['focus','online'].forEach(function(e){addEventListener(e,poke)});document.addEventListener('visibilitychange',poke);
})();
