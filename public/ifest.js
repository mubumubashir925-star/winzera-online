// Individual Fest: people compete inside categories; most points in the period wins
(function(){
if(localStorage.getItem('wz-team'))return;
var K='wz-ifest',box,F,fid,iid,tab='People',pend=[];
function load(){F=JSON.parse(localStorage.getItem(K)||'[]')}
function save(){localStorage.setItem(K,JSON.stringify(F));if(window.wzPoke)wzPoke()}
function h(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function results(f,it){var rows=Object.keys(it.e).map(function(p){var x=it.e[p],t=x.m.reduce(function(a,b){return a+(+b||0)},0);return {p:+p,t:t}}).filter(function(r){return r.t>0}).sort(function(a,b){return b.t-a.t}),pos=0,last;
 rows.forEach(function(r){if(r.t!==last){pos++;last=r.t}r.pos=pos;r.g=calcGrade(Math.min(100,r.t/(f.judges*f.max)*100));var c=DB.config();r.pts=(f.pts[pos-1]||0)+(c.gradePointsEnabled===false?0:calcIndvGradePoints(r.g,c)||0)});return rows}
function board(f){var s={};f.people.forEach(function(p){s[p.id]={p:p,pts:0,first:0}});
 f.items.forEach(function(it){if(it.declared)results(f,it).forEach(function(r){if(s[r.p]){s[r.p].pts+=r.pts;if(r.pos===1)s[r.p].first++}})});
 return Object.values(s).sort(function(a,b){return b.pts-a.pts||b.first-a.first})}
window.wzFestPub=function(show){load();return F.map(function(f){var name=function(id){var p=f.people.find(function(p){return p.id===id});return p?p.name:'?'};
 return {name:f.name,from:f.from,to:f.to,board:board(f).map(function(r){return [r.p.name,r.p.cat,r.pts]}),
 items:show.results?f.items.filter(function(i){return i.declared}).map(function(i){return {name:i.name,cat:i.cat,rows:results(f,i).map(function(r){var a=[r.pos,name(r.p)];if(show.grades)a.push(r.g);if(show.marks)a.push(r.t);return a})}}):[],
 schedule:show.schedule?f.items.map(function(i){return [i.name,i.cat,i.date||'']}):[]}})};
function B(a,t,v,p){return '<button data-a="'+a+'" data-v="'+h(v)+'"'+(p?' class="p"':'')+'>'+t+'</button>'}
function S(t){return '<section>'+t+'</section>'}
function inp(id,ph,type,val){return '<input id="'+id+'" type="'+(type||'text')+'" placeholder="'+ph+'" value="'+h(val)+'">'}
function cats(f){return '<select id="cat">'+f.cats.map(function(c){return '<option>'+h(c)+'</option>'}).join('')+'</select>'}
function draw(){var f=F.find(function(x){return x.id===fid}),it=f&&f.items.find(function(x){return x.id===iid}),b='';
 sessionStorage.setItem('wz-if',JSON.stringify([fid||0,iid||0]));
 if(!f)b=S('<b>New fest</b>'+inp('n','Fest name, e.g. January Week 1')+'<label>Starts'+inp('a','','date')+'</label><label>Ends'+inp('z','','date')+'</label>'+inp('c','Categories, comma separated','text','Sub Junior, Junior, Senior')+'<label>Judges (1-3)'+inp('j','','number',3)+'</label><label>Maximum mark per judge'+inp('x','','number',100)+'</label><label>Place points: 1st, 2nd, 3rd'+inp('pp','','text','5,3,1')+'</label>'+B('newfest','Create','',1))+F.map(function(x){return S('<b>'+h(x.name)+'</b><small>'+h(x.from)+' to '+h(x.to)+'</small>'+B('open','Open',x.id,1)+B('delfest','Delete',x.id))}).join('');
 else if(it){var ids=Object.keys(it.e),res={};results(f,it).forEach(function(r){res[r.p]=r});
  b=S('<b>'+h(it.name)+' ('+h(it.cat)+')</b><small>1. Tick participants  2. Code letters  3. Marks  4. Declare</small>'+f.people.filter(function(p){return p.cat===it.cat}).map(function(p){var x=it.e[p.id],r=res[p.id];return '<label><input type="checkbox" data-join="'+p.id+'"'+(x?' checked':'')+'> '+h(p.no+'. '+p.name)+(x&&x.code?' ['+x.code+']':'')+(r?' - #'+r.pos+' '+r.g+', '+r.pts+' pts':'')+'</label>'+(x?x.m.map(function(m,n){return '<input class="m" type="number" min="0" max="'+f.max+'" data-m="'+p.id+':'+n+'" placeholder="J'+(n+1)+'" value="'+h(m)+'">'}).join(''):'')}).join('')+B('codes','Assign code letters')+B('declare',it.declared?'Undeclare':'Declare result','',1))
  +(ids.some(function(p){return it.e[p].code})?S('<b>Judge links</b><br>'+Array.from({length:f.judges},function(_,n){var x=pend.find(function(y){return y.item===it.id&&y.n===n+1}),off=x&&JSON.parse(x.info).off;return '<p>Judge '+(n+1)+' '+(x&&x.scores?B('apply','Apply received marks',x.k,1):B('link','Copy link',n+1,1)+(x?B('tg',off?'Enable':'Disable',x.k):''))+'</p>'}).join('')):'')}
 else{b='<nav>'+['People','Items','Leaders'].map(function(t){return B('tab',t,t,t===tab)}).join('')+'</nav>';
  if(tab==='People')b+=S(cats(f)+'<textarea id="names" rows="4" placeholder="Names, one per line"></textarea>'+B('addp','Add participants','',1))+S(f.people.map(function(p){return '<p>'+h(p.no+'. '+p.name+' - '+p.cat)+' '+B('delp','Remove',p.id)+'</p>'}).join('')||'No participants yet');
  if(tab==='Items')b+=S(cats(f)+inp('in','Item name')+'<label>Date'+inp('id','','date')+'</label>'+B('addi','Add item','',1))+f.items.map(function(i){return S('<b>'+h(i.name)+'</b><small>'+h(i.cat)+' '+h(i.date)+(i.declared?' - Declared':'')+'</small>'+B('item','Open',i.id,1)+B('deli','Delete',i.id))}).join('');
  if(tab==='Leaders'){var L=board(f),row=function(r,n){return '<p>'+(n+1)+'. '+h(r.p.name)+' ('+h(r.p.cat)+') <b>'+r.pts+' pts</b></p>'};b+=S('<b>Overall</b>'+L.slice(0,10).map(row).join(''))+f.cats.map(function(c){return S('<b>'+h(c)+'</b>'+L.filter(function(r){return r.p.cat===c}).slice(0,5).map(row).join(''))}).join('')}}
 box.innerHTML='<header><b>'+h(f?f.name:'Individual Fest')+'</b>'+B('back',f?'Back':'Close')+'</header><main>'+b+'</main>'}
function open_(a,i){load();fid=a;iid=i;if(!box){box=document.createElement('div');box.id='if';document.body.appendChild(box);var c=document.createElement('style');c.textContent='#if{position:fixed;inset:0;z-index:99999;overflow:auto;background:#0d1526;color:#eef2fa;font:15px system-ui}#if header,#if main{max-width:640px;margin:auto;padding:12px}#if header{display:flex;justify-content:space-between;align-items:center}#if section{background:#121c33;border:1px solid #243353;border-radius:14px;padding:14px;margin-bottom:12px}#if small{display:block;color:#9fb0cc;margin:4px 0}#if input,#if select,#if textarea,#if button{font:inherit;padding:10px;border-radius:10px;border:1px solid #2d3d5f;background:#17233d;color:#eef2fa;margin:4px 4px 0 0}#if input:not([type=checkbox]):not(.m),#if textarea,#if select{width:100%;box-sizing:border-box}#if .m{width:72px}#if label{display:block;margin-top:8px}#if .p{background:#ffc857;color:#14213d}';document.head.appendChild(c);box.onclick=click;box.onchange=change}
 box.hidden=false;draw();if(iid)links()}
async function links(){try{pend=(await wzApi('jlist')).list||[];if(!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))draw()}catch(e){}}
function change(ev){var f=F.find(function(x){return x.id===fid}),it=f&&f.items.find(function(x){return x.id===iid}),d=ev.target.dataset;if(!it)return;
 if(d.join){if(ev.target.checked)it.e[d.join]={code:'',m:Array(f.judges).fill('')};else delete it.e[d.join];save();draw()}
 if(d.m){var a=d.m.split(':'),v=ev.target.value;if(v!==''&&(v<0||+v>f.max)){alert('Enter 0 to '+f.max);ev.target.value='';v=''}it.e[a[0]].m[a[1]]=v;save()}}
async function click(ev){var el=ev.target.closest('[data-a]');if(!el)return;var a=el.dataset.a,v=el.dataset.v,$=function(i){return box.querySelector('#'+i)};load();var f=F.find(function(x){return x.id===fid}),it=f&&f.items.find(function(x){return x.id===iid});
 if(a==='back'){if(it)iid=0;else if(f)fid=0;else{box.hidden=true;sessionStorage.removeItem('wz-if');return}}
 if(a==='newfest'){var n=$('n').value.trim(),c=$('c').value.split(',').map(function(x){return x.trim()}).filter(Boolean);if(!n||!c.length)return alert('Enter a name and categories');F.unshift({id:Date.now(),name:n,from:$('a').value,to:$('z').value,cats:c,judges:Math.min(3,Math.max(1,+$('j').value||1)),max:+$('x').value||100,pts:$('pp').value.split(',').map(Number),people:[],items:[]});fid=F[0].id;save()}
 if(a==='open'){fid=+v;tab='People'}
 if(a==='delfest'){if(!confirm('Delete this fest and all its results?'))return;F=F.filter(function(x){return x.id!==+v});save()}
 if(a==='tab')tab=v;
 if(a==='addp'){var no=f.people.reduce(function(m,p){return Math.max(m,p.no)},0);$('names').value.split('\n').map(function(x){return x.trim()}).filter(Boolean).forEach(function(x,k){f.people.push({id:Date.now()+k,no:++no,name:x,cat:$('cat').value})});save()}
 if(a==='delp'){if(!confirm('Remove this participant?'))return;f.people=f.people.filter(function(p){return p.id!==+v});f.items.forEach(function(i){delete i.e[v]});save()}
 if(a==='addi'){if(!$('in').value.trim())return;f.items.push({id:Date.now(),name:$('in').value.trim(),cat:$('cat').value,date:$('id').value,e:{},declared:false});save()}
 if(a==='deli'){if(!confirm('Delete this item?'))return;f.items=f.items.filter(function(i){return i.id!==+v});save()}
 if(a==='item'){iid=+v;links()}
 if(a==='codes'){var ids=Object.keys(it.e);if(ids.some(function(p){return it.e[p].code})&&!confirm('Replace the existing code letters?'))return;ids.sort(function(){return Math.random()-.5}).forEach(function(p,k){it.e[p].code=(k>25?'A':'')+String.fromCharCode(65+k%26)});save()}
 if(a==='declare'){it.declared=!it.declared;save()}
 if(a==='link'){var r=await wzApi('jlink',{item:it.id,n:+v,info:{item:it.name+' ('+it.cat+')',max:f.max,codes:Object.values(it.e).map(function(x){return x.code}).filter(Boolean).sort()}});if(!r.k)return alert(r.error);var u=location.origin+'/judge.html?k='+r.k;navigator.clipboard.writeText(u).then(function(){alert('Judge link copied')},function(){prompt('Copy this link',u)});return links()}
 if(a==='tg'){await wzApi('jtoggle',{k:v});return links()}
 if(a==='apply'){var x=pend.find(function(y){return y.k===v}),s=JSON.parse(x.scores);if(!confirm(Object.keys(s).map(function(c){return c+': '+s[c]}).join('\n')+'\n\nApply these marks?'))return;Object.values(it.e).forEach(function(e){if(e.code in s)e.m[x.n-1]=s[e.code]});save();await wzApi('jdone',{k:v});return links()}
 draw()}
window.wzFest=function(){open_(0,0)};
var st=JSON.parse(sessionStorage.getItem('wz-if')||'null');if(st&&localStorage.getItem('wz-cloud'))setTimeout(function(){open_(st[0],st[1])},1200);
})();
