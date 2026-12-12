(function(g){
'use strict';
const names={shortcuts:'Kısayollarım',files:'Dijital araç dosyam',energy:'Enerji özeti',cost:'Sahiplik maliyetleri',health:'Batarya sağlığı'};
const keys=Object.keys(names);
function normalize(raw){
 const valid=v=>Array.isArray(v)?v.filter(k=>keys.includes(k)):[];
 return {order:[...new Set([...valid(raw?.order),...keys])],hidden:[...new Set(valid(raw?.hidden))],quiet:raw?.quiet===true};
}
function price(x){
 const clean=n=>typeof n==='number'||typeof n==='string'&&n.trim()?Number(n):NaN;
 const paid=clean(x?.cost),energy=clean(x?.energy);
 return Number.isFinite(paid)&&paid>=0&&Number.isFinite(energy)&&energy>0?paid/energy:null;
}
if(typeof module==='object'&&module.exports){module.exports={normalize,price};return}
const $=id=>document.getElementById(id),grid=$('d26Grid'),dialog=$('layout42'),M=g.TOSUNDashboard26Model;
if(!grid||!dialog||!M)return;
const cards=Object.fromEntries(keys.map((k,i)=>[k,$(['dailySummary','d26Files','d26EnergyBody','d26CostBody','d26HealthBody'][i]).closest('article')]));
const tasks=grid.querySelector('.d26-tasks'),hero=grid.querySelector('.d26-cockpit'),period=grid.querySelector('.d26-period');
let prefs=normalize(),draft,owner,critical=0;
const uid=()=>g.TOSUNEpvysRemote?.uid?.()||null;
const key=id=>'tosun.cards.v1:'+id;
function load(){
 const id=uid();if(id===owner)return;
 dialog.close();draft=null;owner=id;prefs=normalize();$('layoutNotice42').textContent='';
 if(id)try{prefs=normalize(JSON.parse(localStorage.getItem(key(id))))}catch{}
}
function apply(){
 tasks.hidden=prefs.quiet&&!critical;
 const link=document.querySelector('.d26-heading-actions [data-d26-tab="reminders"]');
 if(link){
  link.classList.toggle('urgent42',critical>0);
  link.textContent=critical?critical+' kritik görev':'Görev merkezi';
 }
 hero.classList.toggle('solo42',tasks.hidden);
 const ordered=prefs.order.map(k=>cards[k]);
 for(const k of keys)cards[k].hidden=prefs.hidden.includes(k);
 const first=ordered.find(c=>!c.hidden&&c.classList.contains('d26-analysis'));
 period.hidden=!first;
 ordered.splice(first?ordered.indexOf(first):ordered.length,0,period);
 ordered.forEach((el,i)=>{if(grid.children[i+2]!==el)grid.insertBefore(el,grid.children[i+2]||null)});
 let run=[];
 function finish(){for(const c of run)c.dataset.span42=String(12/run.length);run=[]}
 for(const el of ordered)if(!el.hidden){if(el.classList.contains('d26-analysis'))run.push(el);else finish()}
 finish();
}
function editor(focus){
 const box=$('list42');box.replaceChildren();
 $('quiet42').checked=draft.quiet;
 for(const [i,k] of draft.order.entries()){
  const row=document.createElement('div'),label=document.createElement('label'),check=document.createElement('input');
  check.type='checkbox';check.checked=!draft.hidden.includes(k);
  check.onchange=()=>{draft.hidden=draft.hidden.filter(x=>x!==k);if(!check.checked)draft.hidden.push(k)};
  label.append(check,names[k]);row.append(label);
  for(const step of [-1,1]){
   const b=document.createElement('button');b.type='button';b.textContent=step<0?'↑':'↓';b.className='secondary';
   b.setAttribute('aria-label',names[k]+(step<0?' yukarı':' aşağı'));b.disabled=!draft.order[i+step];
   b.onclick=()=>{draft.order.splice(i,1);draft.order.splice(i+step,0,k);editor(k);$('editNote42').textContent=names[k]+' · '+(i+step+1)+'. sırada'};
   row.append(b);
  }
  box.append(row);if(focus===k)check.focus();
 }
}
$('edit42').onclick=()=>{
 load();draft=normalize(prefs);editor();$('editNote42').textContent='';dialog.showModal();
};
$('quiet42').onchange=e=>draft.quiet=e.target.checked;
$('reset42').onclick=()=>{draft=normalize();editor();$('editNote42').textContent='Varsayılan sıra hazır. Uygulamak için kaydedin.'};
$('cancel42').onclick=()=>dialog.close();
$('save42').onclick=()=>{
 if(!draft||!dialog.open||uid()!==owner||$('appShell').hidden||document.body.classList.contains('auth-locked')){dialog.close();return}
 prefs=normalize(draft);let saved=false;
 if(owner)try{localStorage.setItem(key(owner),JSON.stringify(prefs));saved=true}catch{}
 $('layoutNotice42').textContent=saved?'':'Tercihler yalnız bu oturumda geçerli.';
 apply();dialog.close();
};
function render(last,a,files,count){
 load();critical=count;apply();
 const unit=price(last),fmt=(v,n)=>M.fmt(v,n);
 const box=$('glance42');box.replaceChildren();
 function item(title,value,detail,tab,anchor){
  const b=document.createElement('button');b.type='button';b.dataset.d26Tab=tab;
  if(anchor)b.dataset.d26Anchor=anchor;
  for(const [tag,text] of [['small',title],['strong',value],['span',detail]]){
   const el=document.createElement(tag);el.textContent=text;b.append(el);
  }
  box.append(b);
 }
 item('Son şarj',unit==null?'—':fmt(unit,2)+' TL/kWh',last?[M.date(last.date),last.type].filter(Boolean).join(' · '):'Kayıt yok','charges');
 item(a.p.mode==='month'?'Bu ay · tüketim':'Sahiplik · tüketim',a.rate==null?'—':fmt(a.rate,1)+' kWh/100 km',a.method,'trips');
 const m=files.find(f=>f.id==='maintenance'),w=files.find(f=>f.id==='warranty');
 item('Sonraki bakım',m?.nextMaintenance?.date||'—',m?.nextMaintenance?.odo||'—','maintenance','maintenanceHub');
 const vehicle=w?.limits?.find(x=>x.type==='vehicle'),battery=w?.limits?.find(x=>x.type==='battery');
 item('Araç garantisi',vehicle?.label||'—','Batarya · '+(battery?.label||'—'),'warranty');
}
function lock(){
 if(!$('appShell').hidden&&!document.body.classList.contains('auth-locked'))return;
 dialog.close();draft=owner=undefined;prefs=normalize();critical=0;apply();
 $('glance42').replaceChildren();$('list42').replaceChildren();$('layoutNotice42').textContent='';
}
const observer=new MutationObserver(lock);
observer.observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
observer.observe(document.body,{attributes:true,attributeFilter:['class']});
g.TosunLayout42={render};
})(globalThis);
