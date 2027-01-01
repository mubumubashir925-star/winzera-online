(function(){
var L=localStorage,i=new URLSearchParams(location.search).get('i'),C=JSON.parse(L.getItem('wz-cloud')||'null');
if(L.getItem('wz-wipe')){indexedDB.deleteDatabase('WinzeraDB');indexedDB.deleteDatabase('WinzeraDB_ind');L.removeItem('wz-mode');Object.keys(L).forEach(function(k){if(/^sav_|^wz-(league|show)$/.test(k))L.removeItem(k)});L.removeItem('wz-wipe')}
// Individual Fest is the same app with its own database
if(L.getItem('wz-mode')==='ind'&&!L.getItem('wz-team')){var op=indexedDB.open.bind(indexedDB);indexedDB.open=function(n,v){return op(n==='WinzeraDB'?'WinzeraDB_ind':n,v)}}
if(/[?&]team=/.test(location.search)||L.getItem('wz-team'))return;
if(C&&C.token&&(!i||i===C.slug)){
// The institution login is the only admin login: the app always starts as Admin
L.setItem('wz_session',JSON.stringify({role:'admin',since:Date.now()}));
var css=document.createElement('style');css.textContent='#loginScreen{display:none!important}';document.head.appendChild(css);fetch('/api/ver',{headers:{authorization:'Bearer '+C.token}}).then(function(r){if(r.status===401){L.removeItem('wz-cloud');location.reload()}}).catch(function(){});return}
var d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#0d1526;display:flex;align-items:center;justify-content:center;padding:20px;font:15px system-ui';
var s='style="display:block;width:100%;box-sizing:border-box;margin-top:12px;padding:13px;border-radius:10px;border:1px solid #cbd3df;font:inherit"';
d.innerHTML='<form style="background:#fff;color:#14213d;padding:28px;border-radius:16px;width:100%;max-width:340px"><h2 style="margin:0">Winzera</h2><p style="color:#687386">Institution login</p><input id="gu" placeholder="Institution username" autocomplete="username" autocapitalize="none" required '+s+'><input id="gp" type="password" placeholder="Password" autocomplete="current-password" required '+s+'><button '+s.replace('border:1px solid #cbd3df','border:0;background:#14213d;color:#fff')+'>Sign in</button><p id="ge" style="color:#b3261e"></p></form>';
document.body.appendChild(d);function eye(i){var w=document.createElement('span'),b=document.createElement('button');w.style.cssText='position:relative;display:block';i.parentNode.insertBefore(w,i);w.appendChild(i);i.style.width='100%';i.style.boxSizing='border-box';i.style.paddingRight='48px';
b.type='button';b.setAttribute('aria-label','Show password');b.style.cssText='position:absolute;right:4px;top:50%;transform:translateY(-50%);border:0;background:none;padding:8px;cursor:pointer;color:#687386';
function paint(){b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'+(i.type==='text'?'<path d="M4 4l16 16"/>':'')+'</svg>'}
b.onclick=function(){i.type=i.type==='password'?'text':'password';paint()};w.appendChild(b);paint()}
var gp=d.querySelector('#gp');gp.style.marginTop='0';eye(gp);gp.parentNode.style.marginTop='12px';
if(i)fetch('/api/public?s='+encodeURIComponent(i)).then(function(r){return r.json()}).then(function(j){if(j.name){d.querySelector('h2').textContent=j.name;document.title=j.name}});
var u=d.querySelector('#gu'),e=d.querySelector('#ge');u.value=i||'';
d.querySelector('form').onsubmit=function(v){v.preventDefault();var slug=u.value.trim().toLowerCase();e.textContent='';
fetch('/api/login',{method:'POST',body:JSON.stringify({slug:slug,password:d.querySelector('#gp').value})}).then(function(r){return r.json()}).then(function(j){
if(!j.token){e.textContent=j.error;return}
var last=L.getItem('wz-last')||(C&&C.slug);
if(last&&last!==slug){if(!confirm('This device has data from "'+last+'". It will be removed. Unsynced changes will be lost. Continue?'))return;L.setItem('wz-wipe','1')}
L.setItem('wz-last',slug);L.setItem('wz_session',JSON.stringify({role:'admin',since:Date.now()}));L.setItem('wz-cloud',JSON.stringify({slug:slug,token:j.token,name:j.name,ver:0,fresh:1}));location.replace('/')}).catch(function(){e.textContent='No internet connection'})};
})();
