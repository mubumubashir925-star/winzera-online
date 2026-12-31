(function(){
var K='wz-cloud',C=JSON.parse(localStorage.getItem(K)||'null'),busy=false,stop=false;
var S=['config','teams','sections','items','participants','marks','groups','bonuses'];
function cap(s){return s[0].toUpperCase()+s.slice(1)}
function snap(){var o={};S.forEach(function(k){o[k]=DB[k]()});
 o.participants=o.participants.map(function(p){return Object.assign({},p,{photo:null})});
 o.league=localStorage.getItem('wz-league')||'[]';return o}
function sig(){var s=JSON.stringify(snap()),h=5381;for(var i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))|0;return h+':'+s.length}
function pub(){var it=DB.items().filter(function(i){return i.declared}),P=DB.participants(),G=DB.groups(),tp=calcTeamPoints();
 return {teams:Object.keys(tp).map(function(n){return [n,tp[n].total]}),items:it.map(function(i){
  return {name:i.name,section:i.section,rows:DB.marks().filter(function(m){return m.itemId===i.id&&m.total>0}).sort(function(a,b){return b.total-a.total}).map(function(m){
   var w=i.type==='group'?G.find(function(g){return g.groupChestNo==m.chestNo}):P.find(function(p){return p.chestNo===m.chestNo});
   return [m.total,w?(w.name||w.team):m.chestNo,w?w.team:'',m.grade||'']})}})}}
function api(p,b){return fetch('/api/'+p,{method:b?'POST':'GET',headers:{authorization:'Bearer '+(C&&C.token)},body:b&&JSON.stringify(b)}).then(function(r){return r.json().then(function(j){j.status=r.status;return j})})}
function keep(){localStorage.setItem(K,JSON.stringify(C))}
var btn=document.createElement('button');btn.style.cssText='position:fixed;left:10px;bottom:90px;z-index:9999;padding:8px 12px;border-radius:20px;border:1px solid #888;background:#123;color:#fff';
function say(t){btn.textContent='☁ '+t}say(C?'Sync':'Login');document.body.appendChild(btn);
async function pull(){var j=await api('pull');if(!j.data)return;
 var photos={};DB.participants().forEach(function(p){photos[p.chestNo]=p.photo});
 j.data.participants.forEach(function(p){p.photo=photos[p.chestNo]||null});
 S.forEach(function(k){DB['save'+cap(k)](j.data[k])});localStorage.setItem('wz-league',j.data.league);
 C.ver=j.ver;C.sig=sig();keep();stop=true;setTimeout(function(){location.reload()},1000)}
async function sync(){if(!C||busy||stop||!navigator.onLine)return;busy=true;try{
 var v=await api('ver');if(v.status!==200){say(v.error);return}
 var dirty=sig()!==C.sig;
 if(v.ver!==C.ver){
  if(!dirty||confirm('Online-ൽ പുതിയ data ഉണ്ട്. അത് എടുക്കണോ? (ഈ phone-ലെ മാറ്റങ്ങൾ പോകും)\nCancel = ഈ phone-ലെ data upload ചെയ്യും'))return await pull();
  C.ver=v.ver}
 if(dirty){var s=sig(),r=await api('push',{ver:C.ver,data:snap(),pub:pub()});if(r.status!==200){say(r.error);return}C.ver=r.ver;C.sig=s;keep()}
 say('Synced')}catch(e){say('Offline')}finally{busy=false}}
async function judgeLink(){var cfg=DB.config(),M=DB.marks(),L=DB.items().filter(function(i){return !i.declared&&M.some(function(m){return m.itemId===i.id&&m.codeLetter})});
 if(!L.length)return alert('ആദ്യം item-ന് code letters save ചെയ്യുക');
 var i=L[prompt('Item number:\n'+L.map(function(x,n){return (n+1)+'. '+x.name+' ('+x.section+')'}).join('\n'))-1];if(!i)return;
 var max=Math.min(3,parseInt(cfg.maxJudges)||3),n=Number(prompt('Judge number (1-'+max+')','1'));if(!(n>=1&&n<=max))return;
 var r=await api('jnew',{item:i.id,n:n,info:{item:i.name+' ('+i.section+')',max:parseInt(cfg.maxMarks)||100,codes:M.filter(function(m){return m.itemId===i.id&&m.codeLetter}).map(function(m){return m.codeLetter}).sort()}});
 if(r.k)prompt('Judge-ന് ഈ link അയക്കൂ',location.origin+'/judge.html?k='+r.k);else alert(r.error)}
async function judgeApply(){var r=await api('jlist');if(!r.list||!r.list.length)return alert(r.error||'പുതിയ marks ഇല്ല');
 var cfg=DB.config(),M=DB.marks(),I=DB.items(),done=[],nj=parseInt(cfg.maxJudges)||3,mx=nj*(parseInt(cfg.maxMarks)||100);
 r.list.forEach(function(x){var it=I.find(function(i){return i.id===x.item}),s=JSON.parse(x.scores);
  if(!it||!confirm(it.name+' - Judge '+x.n+'\n'+Object.keys(s).map(function(c){return c+': '+s[c]}).join('\n')+'\n\nApply ചെയ്യണോ?'))return;
  M.forEach(function(m){if(m.itemId!==it.id||!(m.codeLetter in s))return;m['mark'+x.n]=s[m.codeLetter];
   m.total=(m.mark1||0)+(m.mark2||0)+(m.mark3||0);m.maximum=mx;var p=Math.min(100,m.total/mx*100);m.pct=Math.round(p*10)/10;m.grade=calcGrade(p);
   m.point=cfg.gradePointsEnabled===false?0:(it.type==='group'?calcGrpGradePoints:calcIndvGradePoints)(m.grade,cfg)});
  it.declared=false;done.push(x.k)});
 if(!done.length)return;DB.saveMarks(M);DB.saveItems(I);
 for(var k of done)await api('jdone',{k:k});stop=true;setTimeout(function(){location.reload()},1000)}
btn.onclick=async function(){
 if(C){var a=prompt('1 = Sync now\n2 = Result link\n3 = Logout\n4 = Judge link\n5 = Judge marks apply','1');
  if(a==='1')sync();if(a==='2')prompt('ഈ link share ചെയ്യൂ',location.origin+'/view.html?s='+C.slug);
  if(a==='4')judgeLink();if(a==='5')judgeApply();if(a==='3'){localStorage.removeItem(K);C=null;say('Login')}return}
 var slug=prompt('Institution ID'),pw=slug&&prompt('Password');if(!pw)return;
 var j=await api('login',{slug:slug,password:pw});if(!j.token)return alert(j.error);
 C={slug:slug,token:j.token,ver:0};var v=await api('ver');
 if(v.ver){if(!confirm('Online data ഈ phone-ലേക്ക് download ചെയ്യണോ? ഇവിടത്തെ data മാറും.')){C=null;return}keep();return pull()}
 keep();sync()};
setTimeout(sync,4000);setInterval(sync,15000);
})();
