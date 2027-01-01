// Team link: the original app in Team Manager role, synced with this team's data only
(function(){
var L=localStorage,q=new URLSearchParams(location.search).get('team'),T=JSON.parse(L.getItem('wz-team')||'null');
if(!q&&!T)return;
var busy=false,stop=false,box;
function screen(html){if(!box){box=document.createElement('div');box.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#0d0618;color:#f0eaff;display:flex;align-items:center;justify-content:center;padding:24px;font:16px system-ui;text-align:center';document.body.appendChild(box)}box.innerHTML='<div style="width:100%;max-width:340px">'+html+'</div>'}
if(L.getItem('wz-cloud'))return screen('<p>This device is signed in as organiser.</p><p>Open the team link on the team manager\'s own phone, or sign out first.</p><a style="color:#f0a500" href="/">Back</a>');
function call(x){return fetch('/api/tsync',{method:'POST',body:JSON.stringify(Object.assign({slug:T.slug,user:T.user,password:T.password},x))}).then(function(r){return r.json().then(function(j){j.status=r.status;return j})})}
function login(msg){var s='style="width:100%;box-sizing:border-box;margin-top:12px;padding:13px;border-radius:10px;border:1px solid #33205c;background:#1a0d30;color:#f0eaff;font:inherit"';
 screen('<h2>Team Manager</h2><input id="tu" placeholder="Team username" autocapitalize="none" '+s+'><input id="tp" type="password" placeholder="Password" '+s+'><label style="display:block;margin-top:10px"><input type="checkbox" id="te"> 👁 Show password</label><button id="tg" '+s+'>Sign in</button><p id="tm" style="color:#ff6b6b">'+(msg||'')+'</p>');
 var $=function(i){return document.getElementById(i)};$('te').onchange=function(){$('tp').type=this.checked?'text':'password'};
 $('tg').onclick=function(){T={slug:q,user:$('tu').value.trim(),password:$('tp').value};call().then(function(j){if(j.status!==200){$('tm').textContent=j.error;T=null;return}
  L.setItem('wz-team',JSON.stringify(T));L.setItem('wz-wipe','1');L.removeItem('wz_session');location.replace('/')}).catch(function(){$('tm').textContent='No internet connection'})}}
if(!T)return login();
function keep(){L.setItem('wz-team',JSON.stringify(T))}
function mine(){var n=T.name,f=function(x){return x.team===n};return {participants:DB.participants().filter(f).map(function(p){return Object.assign({},p,{photo:null})}),groups:DB.groups().filter(f)}}
function apply(j){var photos={};DB.participants().forEach(function(p){photos[p.chestNo]=p.photo});var d=j.data;d.participants.forEach(function(p){if(p.team===j.team.name)p.photo=photos[p.chestNo]||null});
 ['config','sections','items','teams','participants','groups','marks','bonuses'].forEach(function(k){DB['save'+k[0].toUpperCase()+k.slice(1)](d[k])});
 L.setItem('wz_session',JSON.stringify({role:'team',teamId:j.team.id,teamName:j.team.name,since:Date.now()}));T.name=j.team.name;T.ver=j.ver;T.sig=JSON.stringify(mine());keep();stop=true;setTimeout(function(){location.reload()},900)}
function typing(){var m=document.getElementById('modalOverlay'),e=document.activeElement;return (m&&!m.classList.contains('hidden'))||(e&&/INPUT|TEXTAREA|SELECT/.test(e.tagName))}
async function tick(){if(busy||stop||document.hidden||!navigator.onLine)return;busy=true;try{
 var dirty=T.sig&&JSON.stringify(mine())!==T.sig,j=await call(dirty?{push:mine()}:{});
 if(j.status===401){stop=true;return out()}
 if(j.status===403){alert(j.error);T.ver=0;T.sig='';j=await call()}
 if(j.status!==200)return;
 if(!T.sig)return apply(j);
 if(dirty){if(j.rejected.length){alert('Chest number already used by another team: '+j.rejected.join(', '));return apply(j)}T.sig=JSON.stringify(mine());if(j.prev===T.ver)T.ver=j.ver;keep()}
 else if(j.ver!==T.ver&&!typing())apply(j)}catch(e){}finally{busy=false}}
function out(){L.removeItem('wz-team');L.removeItem('wz_session');L.setItem('wz-wipe','1');location.replace('/?team='+T.slug)}
window._confirmSignOut=out;
if(!T.sig)screen('Loading your team...');
setTimeout(function(){var f=document.querySelector('#lg [data-a="fest"]');if(f)f.click();tick();setInterval(tick,6000)},1800);
})();
