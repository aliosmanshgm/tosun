(function(){
'use strict';
const $=id=>document.getElementById(id),dialog=$('menu41'),input=$('query41'),results=$('results41'),trigger=$('find41');
if(!dialog||!trigger)return;
const groups={vehicle:'Aracım',energy:'Enerji',journey:'Yolculuk',other:'Diğer'};
const sections={vehicleFile:'Araç bilgileri',maintenance:'Bakım ve servis',warranty:'Güvence ve evrak',charges:'Şarj ve sürüş',soh:'Batarya ve analiz',evRoute:'Plan ve istasyonlar',reminders:'Takip',glossary:'Yardım ve ayarlar'};
const aliases={reports:'yıllık araç raporu pdf excel servis',maintenance:'periyodik filtre servis',service:'şikayet hata arıza onarım randevu parça',warranty:'garanti teminat batarya',insurance:'trafik poliçe',documents:'dosya pdf evrak',inspection:'tüvtürk',tires:'jant',tariffs:'fiyat ücret kampanya sağlayıcı epdk',soh:'batarya sağlığı kapasite degradasyon',trips:'yol sürüş tüketim',evRoute:'rota planla navigasyon harita aktar',stationCenter:'istasyon harita epdk şarj',journeys:'defter gerçekleşen plan',reminders:'uyarı hatırlatma vergi mtv',settings:'firebase bulut veri json yedek eşitleme',costs:'masraf gider maliyet',dashboard:'özet anasayfa',analytics:'istatistik'};
const fold=s=>s.toLocaleLowerCase('tr-TR').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const pages=Array.from(document.querySelectorAll('.appnav .tab'),button=>{
 const tab=button.dataset.tab,group=button.closest('.nav-group')?.dataset.group||'';
 if(sections[tab]){
  const h=document.createElement('span');h.className='section41';h.textContent=sections[tab];button.before(h);
 }
 return {tab,group,button,label:button.textContent.trim(),tags:aliases[tab]||''};
});
const page=id=>pages.find(p=>p.tab===id);
const tasks=[
 ['charges','Şarj kaydet','chargeForm','ekle yeni ac dc fiş'],
 ['dashboard','Km ve SOC güncelle','d26QuickEntry','kilometre sayaç pil sürüş'],
 ['evRoute','Rota planla','','yol tarifi navigasyon'],
 ['stationCenter','Yakınımdaki istasyonlar','scNearSection','yakın şarj konum'],
 ['stationCenter','Favori istasyonlar','station39','kişisel deneyimlerim'],
 ['maintenance','Bakım takvimi','maintenanceHub','garanti servis'],
 ['maintenance','Bakım ve Sistem Yönetimi','systemCare','DTC ECU yazılım sıfırlama arıza kodu güncelleme'],
 ['stationCenter','İstasyon karşılaştır','decision47','karar sapma hızlı ekonomik dengeli'],
 ['evRoute','Rotada istasyon seç','auto48','otomatik sapma konum rezerv karşılaştır'],
 ['evRoute','Güzergâh deneyimi','model52','öğrenme katsayı güven kişisel tüketim mevsim'],
 ['evRoute','Yolculuk takibi','live49','canlı yolculuğu başlat kalan mesafe soc yeniden planla'],
 ['service','Arıza bildir','serviceIssueForm','yeni şikayet ekle'],
 ['trips','Sürüş kaydet','tripForm','yolculuk tüketim'],
 ['trips','Sürüş ve SOC kayıtlarım','driveHistory532','geçmiş km soc başlangıç bitiş düzenle'],
 ['trips','Sayaç kaydı ekle','consumptionForm','geçmiş tüketim'],
 ['costs','Şarj stratejisi','savings46','tasarruf tahmin operatör istasyon'],
 ['costs','Şarj ekonomisi','economy38','tasarruf fiyat maliyet'],
 ['soh','SOH ölçümü ekle','sohForm','bms batarya sağlık'],
 ['journeys','Tahmin doğruluğu','jpCard','karşılaştırma sapma'],
 ['journeys','Yolculuk arşivi','archive50','öğrenme kalibrasyon istasyon rapor pdf excel'],
 ['reminders','Uyarı kuralları','taskRulesCard','görev bildirim'],
 ['evRoute','Mesafeye göre şarj hesabı','planner','elle tüketim mesafe süre hedef soc'],
 ['settings','API ve servis bağlantıları','settingsServices55','heigit tomtom anahtar bağlantı'],
 ['settings','Bulut ve yedekler','settingsCloud55','firebase senkronizasyon'],
 ['settings','Veri kontrolü ve yedekler','dataIntegrityCard','json yedekleme kurtarma tutarlılık sistem denetimi sağlık']
].map(([tab,label,anchor,tags])=>({...page(tab),group:tab==="dashboard"?"energy":page(tab).group,label,anchor,tags,task:true}));
const all=[...tasks,...pages];
for(const p of all)p.search=fold([p.label,p.tags,groups[p.group]].join(' '));
let recent=[],scope='',account;
const uid=()=>window.TOSUNEpvysRemote?.uid?.()||null;
const locked=()=>$('appShell').hidden||document.body.classList.contains('auth-locked');
function reset(){
 recent=[];account=uid();input.value='';scope='';results.replaceChildren();$('status41').textContent='';
 if(dialog.open)dialog.close();
}
function guard(){if(locked()||account!==uid())reset()}
for(const p of pages)p.button.addEventListener('click',()=>{
 guard();if(!locked())recent=[p,...recent.filter(x=>x!==p)].slice(0,3);
});
function go(p){
 guard();if(!dialog.open||locked())return;
 dialog.close();p.button.click();
 const target=p.anchor?$(p.anchor):$(p.tab);
 if(!target)return;
 for(let node=target;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
 requestAnimationFrame(()=>{
  if(locked()||!$(p.tab)?.classList.contains('active'))return;
 if(p.anchor==='station39'){
  const sel=target.querySelector('select');
  if(sel){sel.value='favorite';sel.dispatchEvent(new Event('change'))}
 }
  if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
  target.focus({preventScroll:true});
  if(p.anchor){
   const top=target.getBoundingClientRect().top+scrollY-document.querySelector('.appbar').offsetHeight-12;
   window.scrollTo({top:Math.max(0,top),behavior:'instant'});
  }
 });
}
function add(host,tag,title,cls=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=title;host.append(el);return el;
}
function section(title,rows,grid=false){
 if(!rows.length)return;
 add(results,'h3',title);
 const box=add(results,'div','',grid?'grid41':'list41');
 for(const p of rows){
  const b=add(box,'button','');b.type='button';b.onclick=()=>go(p);
  add(b,'span',p.label);
  if(!grid)add(b,'small',groups[p.group]||'Ana ekran');
  b.dataset.jump=p.anchor||p.tab;
 }
}
function draw(){
 results.replaceChildren();results.scrollTop=0;
 const q=fold(input.value),terms=q.split(' ');
 for(const b of $('scope41').children)b.setAttribute('aria-pressed',String(b.dataset.scope===scope));
 if(q||scope){
  const matches=all.filter(p=>(!scope||scope===p.group)&&terms.every(t=>p.search.includes(t)));
  matches.sort((a,b)=>Number(fold(b.label).startsWith(q))-Number(fold(a.label).startsWith(q)));
  section('İşlemler ve ekranlar',matches);
  if(!matches.length)add(results,'p','Sonuç bulunamadı. Başka bir sözcük deneyin veya Tümü seçeneğine dokunun.');
  $('status41').textContent=matches.length+' sonuç';
 }else{
  section('Sık kullanılan işlemler',tasks.slice(0,6),true);
  section('Son açılan ekranlar',recent);
  section('Tüm ekranlar · '+pages.length,pages);
  $('status41').textContent='';
 }
}
for(const [id,label] of Object.entries({'':'Tümü',...groups})){
 const b=add($('scope41'),'button',label);b.type='button';b.dataset.scope=id;b.onclick=()=>{scope=id;if(!id)input.value='';draw()};
}
function open(){
 guard();if(locked()||document.querySelector('dialog[open]'))return;
 document.querySelector('.nav-group.open .nav-trigger')?.click();
 document.querySelector('.data-menu[open]')?.removeAttribute('open');
 input.value='';scope='';draw();dialog.showModal();input.focus();
}
trigger.onclick=open;
$('close41').onclick=()=>dialog.close();
input.oninput=draw;
dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX>=0){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.altKey)return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!locked()&&!document.querySelector('dialog[open]:not(#menu41)')){
  e.preventDefault();if(dialog.open)input.select();else open();return;
 }
 if(!dialog.open)return;
 const rows=Array.from(results.querySelectorAll('button')),i=rows.indexOf(e.target);
 if(e.target===input&&e.key==='Enter'){e.preventDefault();rows[0]?.click()}
 if((e.target===input||i>=0)&&['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();const next=i+(e.key==='ArrowDown'?1:-1);
  (next<0?input:rows[next]||rows[i]||input).focus();
 }
});
function fit(){
 if(dialog.open&&window.visualViewport)dialog.style.maxHeight=Math.max(175,window.visualViewport.height-20)+'px';
}
window.visualViewport?.addEventListener('resize',fit);
dialog.addEventListener('close',()=>dialog.style.removeProperty('max-height'));
const observer=new MutationObserver(guard);
observer.observe(document.body,{attributes:true,attributeFilter:['class']});
observer.observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
})();
