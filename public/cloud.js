(function(){
var K='wz-cloud',C=JSON.parse(localStorage.getItem(K)||'null'),busy=false,stop=false;
var S=['config','teams','sections','items','participants','marks','groups','bonuses'];
function cap(s){return s[0].toUpperCase()+s.slice(1)}
function snap(){var o={};S.forEach(function(k){o[k]=DB[k]()});
 o.participants=o.participants.map(function(p){return Object.assign({},p,{photo:null})});
 o.league=localStorage.getItem('wz-league')||'[]';o.show=show();return o}
function show(){return Object.assign({teams:1,results:1,marks:0,grades:1,schedule:0,table:1,matches:1},JSON.parse(localStorage.getItem('wz-show')||'{}'))}
function sig(){var s=JSON.stringify(snap()),h=5381;for(var i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))|0;return 'v4:'+h+':'+s.length}
function pub(){var h=show(),I=DB.items(),P=DB.participants(),G=DB.groups(),o={};
 if(h.teams){var tp=calcTeamPoints();o.teams=Object.keys(tp).map(function(n){return [n,tp[n].total]})}
 if(h.results)o.items=I.filter(function(i){return i.declared}).map(function(i){var last,pos=0;
  return {name:i.name,section:i.section,rows:DB.marks().filter(function(m){return m.itemId===i.id&&m.total>0}).sort(function(a,b){return b.total-a.total}).map(function(m){
   if(m.total!==last){pos++;last=m.total}
   var w=i.type==='group'?G.find(function(g){return g.groupChestNo==m.chestNo}):P.find(function(p){return p.chestNo===m.chestNo});
   var r=[pos,w?(w.name||w.team):m.chestNo,w?w.team:''];if(h.grades)r.push(m.grade||'');if(h.marks)r.push(m.total);return r})}});
 if(h.schedule)o.schedule=I.map(function(i){return [i.name,i.section,i.stage||'',i.time||'']});
 if(h.table||h.matches)o.league=JSON.parse(localStorage.getItem('wz-league')||'[]').map(function(l){return {name:l.name,n:l.n,w:l.w,d:l.d,table:h.table,matches:h.matches,ms:(l.ms||[]).concat([].concat.apply([],l.ko||[])).map(function(m){return {a:m.a,b:m.b,s:m.s,t:m.t}})}});
 return o}
function api(p,b){return fetch('/api/'+p,{method:b?'POST':'GET',headers:{authorization:'Bearer '+(C&&C.token)},body:b&&JSON.stringify(b)}).then(function(r){return r.json().then(function(j){j.status=r.status;return j})})}
function keep(){localStorage.setItem(K,JSON.stringify(C))}
var btn=document.createElement('button');btn.style.cssText='position:fixed;left:10px;bottom:90px;z-index:9999;padding:8px 12px;border-radius:20px;border:1px solid #888;background:#123;color:#fff';
function say(t){btn.textContent='☁ '+t}say('Share & Settings');document.body.appendChild(btn);
async function pull(){var j=await api('pull');if(!j.data)return;
 var photos={};DB.participants().forEach(function(p){photos[p.chestNo]=p.photo});
 j.data.participants.forEach(function(p){p.photo=photos[p.chestNo]||null});
 S.forEach(function(k){DB['save'+cap(k)](j.data[k])});if(j.data.show)localStorage.setItem('wz-show',JSON.stringify(j.data.show));localStorage.setItem('wz-league',j.data.league);
 C.ver=j.ver;C.sig=sig();keep();stop=true;setTimeout(function(){location.reload()},1000)}
async function sync(){if(!C||busy||stop||!navigator.onLine)return;busy=true;try{
 var v=await api('ver');if(v.status!==200){say(v.error);return}
 if(v.name!==C.name){C.name=v.name;keep();brand(document.body)}
 var dirty=sig()!==C.sig;
 if(v.ver!==C.ver){
  if(!dirty||confirm('Newer data is available online. OK = download it (changes on this device are lost). Cancel = upload this device\'s data.'))return await pull();
  C.ver=v.ver}
 if(dirty){var s=sig(),r=await api('push',{ver:C.ver,data:snap(),pub:pub()});if(r.status!==200){say(r.error);return}C.ver=r.ver;C.sig=s;keep()}
 say('Share & Settings (synced)')}catch(e){say('Share & Settings (offline)')}finally{busy=false}}
async function judgeLink(){var cfg=DB.config(),M=DB.marks(),L=DB.items().filter(function(i){return !i.declared&&M.some(function(m){return m.itemId===i.id&&m.codeLetter})});
 if(!L.length)return alert('Save code letters for an item first');
 var i=L[prompt('Item number:\n'+L.map(function(x,n){return (n+1)+'. '+x.name+' ('+x.section+')'}).join('\n'))-1];if(!i)return;
 var max=Math.min(3,parseInt(cfg.maxJudges)||3),n=Number(prompt('Judge number (1-'+max+')','1'));if(!(n>=1&&n<=max))return;
 var r=await api('jnew',{item:i.id,n:n,info:{item:i.name+' ('+i.section+')',max:parseInt(cfg.maxMarks)||100,codes:M.filter(function(m){return m.itemId===i.id&&m.codeLetter}).map(function(m){return m.codeLetter}).sort()}});
 if(r.k)prompt('Send this link to the judge',location.origin+'/judge.html?k='+r.k);else alert(r.error)}
async function judgeApply(){var r=await api('jlist');if(!r.list||!r.list.length)return alert(r.error||'No new marks');
 var cfg=DB.config(),M=DB.marks(),I=DB.items(),done=[],nj=parseInt(cfg.maxJudges)||3,mx=nj*(parseInt(cfg.maxMarks)||100);
 r.list.forEach(function(x){var it=I.find(function(i){return i.id===x.item}),s=JSON.parse(x.scores);
  if(!it||!confirm(it.name+' - Judge '+x.n+'\n'+Object.keys(s).map(function(c){return c+': '+s[c]}).join('\n')+'\n\nApply these marks?'))return;
  M.forEach(function(m){if(m.itemId!==it.id||!(m.codeLetter in s))return;m['mark'+x.n]=s[m.codeLetter];
   m.total=(m.mark1||0)+(m.mark2||0)+(m.mark3||0);m.maximum=mx;var p=Math.min(100,m.total/mx*100);m.pct=Math.round(p*10)/10;m.grade=calcGrade(p);
   m.point=cfg.gradePointsEnabled===false?0:(it.type==='group'?calcGrpGradePoints:calcIndvGradePoints)(m.grade,cfg)});
  it.declared=false;done.push(x.k)});
 if(!done.length)return;DB.saveMarks(M);DB.saveItems(I);
 for(var k of done)await api('jdone',{k:k});stop=true;setTimeout(function(){location.reload()},1000)}
function teamShare(){var T=DB.teams().filter(function(t){return t.username&&t.password});if(!T.length)return alert('Add a username and password to your teams first');
 var t=T[prompt('Team number:\n'+T.map(function(x,n){return (n+1)+'. '+x.name}).join('\n'))-1];if(!t)return;
 window.open('https://wa.me/?text='+encodeURIComponent((C.name||C.slug)+' - '+t.name+' team login\n'+location.origin+'/'+C.slug+'/team\nUsername: '+t.username+'\nPassword: '+t.password+'\n\nPlease keep this private.'))}
async function teamApprove(){var r=await api('rlist');if(!r.list||!r.list.length)return alert(r.error||'No new team entries');
 var P=DB.participants().slice(),done=[],I=DB.items();
 for(var x of r.list){var E=JSON.parse(x.entries);if(!E.length||!confirm(x.team+' ('+E.length+' entries)\n'+E.map(function(e){return e.name+' - '+e.section}).join('\n')+'\n\nApprove?'))continue;
  var next=Number(prompt('First chest number for '+x.team,P.reduce(function(a,p){return Math.max(a,p.chestNo||0)},100)+1));if(!next)continue;var skip=[];
  E.forEach(function(e){var ids=e.items.filter(function(n){return I.some(function(i){return i.id===n})});
   if(P.some(function(p){return p.team===x.team&&p.section===e.section&&p.name.toLowerCase()===e.name.toLowerCase()}))return skip.push(e.name+': already added');
   var err=validateEventLimits(ids,-1,x.team,P);if(err)return skip.push(e.name+': '+err);
   while(P.some(function(p){return p.chestNo===next}))next++;
   P.push({id:Date.now()+P.length,chestNo:next,name:e.name,section:e.section,team:x.team,items:ids,photo:null})});
  if(skip.length)alert('Not added:\n'+skip.join('\n'));done.push(x.team)}
 if(!done.length)return;DB.saveParticipants(P);for(var t of done)await api('rdone',{team:t});stop=true;setTimeout(function(){location.reload()},1000)}
function brand(root){var n=C&&C.name;if(!n)return;document.title=n;var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),x;while((x=w.nextNode()))if(x.nodeValue.trim()==='Winzera')x.nodeValue=n}
brand(document.body);new MutationObserver(function(M){M.forEach(function(m){m.addedNodes.forEach(function(a){if(a.nodeType===1)brand(a)})})}).observe(document.body,{childList:true,subtree:true});
function options(){var h=show(),d=document.createElement('dialog');d.style.cssText='border:0;border-radius:14px;padding:20px;font:15px system-ui;width:min(90vw,340px);background:#fff;color:#14213d';
 var names={teams:'Fest: Team standings',results:'Fest: Declared results',grades:'Fest: Grades',marks:'Fest: Marks',schedule:'Fest: Programme schedule',table:'League: Points table',matches:'League: Fixtures and scores'};
 function row(a,t){return '<button data-a="'+a+'" style="display:block;width:100%;margin-top:8px;padding:11px;border-radius:9px;border:1px solid #cbd3df;background:#f4f6fa;color:#14213d;font:inherit">'+t+'</button>'}
 var url=location.origin+'/'+C.slug,msg='Live results: '+url;
 d.innerHTML='<b>Public link</b><p style="word-break:break-all;background:#f4f6fa;padding:10px;border-radius:9px;margin:8px 0">'+url+'</p>'+row('copy','Copy link')+row('wa','Share on WhatsApp')+row('open','View public page')+'<p><b>Show on public page</b></p>'+Object.keys(names).map(function(k){return '<label style="display:block;padding:6px 0"><input type="checkbox" data-k="'+k+'"'+(h[k]?' checked':'')+'> '+names[k]+'</label>'}).join('')+'<p><b>Teams</b></p>'+row('tlink','Share a team login')+row('tok','Approve team entries')+'<p><b>Judges</b></p>'+row('judge','Create judge link')+row('apply','Apply judge marks')+'<p></p>'+row('out','Sign out')+row('x','Close');
 d.onchange=function(ev){var o=show();o[ev.target.dataset.k]=ev.target.checked?1:0;localStorage.setItem('wz-show',JSON.stringify(o));sync()};
 d.onclick=function(ev){var a=ev.target.dataset.a;if(!a)return;d.remove();
  if(a==='copy')navigator.clipboard.writeText(url).then(function(){alert('Link copied')},function(){prompt('Copy this link',url)});if(a==='wa')window.open('https://wa.me/?text='+encodeURIComponent(msg));if(a==='open')window.open(url);if(a==='judge')judgeLink();if(a==='tlink')teamShare();if(a==='tok')teamApprove();if(a==='apply')judgeApply();
  if(a==='out'){localStorage.removeItem(K);location.reload()}};
 document.body.appendChild(d);d.showModal()}
async function start(){if(!C)return;if(C.fresh){try{var v=await api('ver');if(v.status!==200)return say(v.error);delete C.fresh;
  if(v.ver&&(!(DB.participants().length||DB.items().length)||confirm('Replace the data on this device with the online data?')))return await pull();
  C.ver=v.ver;keep()}catch(e){return say('Share & Settings (offline)')}}sync()}
btn.onclick=function(){if(C)options()};
var own=window.doAdminLogin;window.doAdminLogin=function(){var u=v('li-admin-user').trim();if(!C||u.toLowerCase()!==C.slug)return own();
 fetch('/api/login',{method:'POST',body:JSON.stringify({slug:C.slug,password:v('li-admin-pass')})}).then(function(r){return r.json()}).then(function(j){if(!j.token)return own();setSession({role:'admin',since:Date.now()});_enterApp()}).catch(own)};
setTimeout(start,3000);setInterval(function(){if(C&&!C.fresh)sync();else start()},15000);
})();
