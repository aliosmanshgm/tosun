(function(){
'use strict';
const M=window.TOSUNStationMemory,$=id=>document.getElementById(id),dialog=$('smDialog'),app=window.T10XApp;
const locked=()=>document.body.classList.contains('auth-locked')||$('appShell').hidden;
const account=()=>window.TOSUNEpvysRemote?.uid?.()||null;
const fmt=x=>x==null?'—':x.toLocaleString('tr-TR',{maximumFractionDigits:1});
const date=s=>s?s.slice(0,10).split('-').reverse().join('.')+' '+s.slice(11,16):'—';
const msg=s=>$('smMessage').textContent=s;
const el=(parent,tag,str)=>{const n=document.createElement(tag);n.textContent=str;parent.append(n);return n;};
const btn=(parent,str,fn)=>{const b=el(parent,'button',str);b.className='secondary';b.type='button';b.onclick=fn;return b;};
let map=new Map(),station,uid,editing,base;
for(const [id,opts] of [['smReason',M.reasons],['smAccess',M.access]])for(const [v,label] of Object.entries(opts))$(id).add(new Option(label,v));
for(const [v,label] of Object.entries(M.amenities)){
 const l=el($('smFeatures'),'label',label),c=document.createElement('input');c.type='checkbox';c.value=v;l.prepend(c);
}
const boxes=()=>Array.from($('smFeatures').querySelectorAll('input'));
let directory=new Map(),limit=4,mode='frequent',owner;
function board(){
 const host=$('station39');if(!host)return;
 host.replaceChildren();
 if(locked())return;
 const rows=M.ranked(map,mode);
 el(host,'h3','Kişisel istasyonlarım');
 const label=el(host,'label','Görünüm'),filter=el(label,'select','');
 for(const [v,t] of [['frequent','Sık kullandıklarım'],['favorite','Favorilerim'],['latest','Son ziyaretler'],['failed','Sorun yaşadıklarım']])filter.add(new Option(t,v));
 filter.value=mode;filter.onchange=()=>{mode=filter.value;limit=4;board()};
 if(!rows.length)el(host,'p',map.size?'Bu görünümde kayıt yok.':'Rehberde istasyon detayından favori ekleyin veya şarj kaydınızı istasyona bağlayın.');
 for(const g of rows.slice(0,limit)){
  const e=directory.get(g.id),card=el(host,'article','');card.className='st39Card';
  const header=el(card,'div','');header.className='st39Head';
  el(header,'strong',e?.s.name||g.name);
  const star=btn(header,g.favorite?'★':'☆',()=>{
   if(locked()||owner!==account())return;
   try{
    app.updateData(db=>{
     if(!!M.index(db).get(g.id)?.favorite!==g.favorite)throw Error('Favori değişmiş. Listeyi yenileyin.');
     db.stationMemory=M.update(db,g,{kind:'favorite',id:id(),value:!g.favorite});
    });refresh(app.getData());
   }catch(error){el(card,'p',error.message)}
  });
  star.setAttribute('aria-label',g.favorite?'Favorilerden çıkar':'Favorilere ekle');star.setAttribute('aria-pressed',String(g.favorite));
  el(card,'small',[e?.s.brand,g.id,g.last?date(g.last).slice(0,10):'Ziyaret yok'].filter(Boolean).join(' · '));
  const grid=el(card,'div','');grid.className='st39Grid';
  function metric(k,v){const tile=el(grid,'div','');el(tile,'small',k);el(tile,'b',v)}
  metric('Başarılı / deneme',g.total?g.success+' / '+g.total+(g.total>=3?' · %'+fmt(g.rate):''):'—');
  metric('Bekleme',g.waitCount?fmt(g.wait)+' dk · '+g.waitCount+' kayıt':'—');
  for(const type of ['AC','DC']){
   const p=g.power[type],v=g.spend[type];
   if(!p&&!v)continue;
   metric(type+' güç · '+(p?.count||0)+' kayıt',p?fmt(p.kw)+' kW':'—');
   metric(type+' maliyet · '+(v?.count||0)+' kayıt',v?v.price.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' TL/kWh':'—');
  }
  const fail=g.visits.find(v=>!v.invalid&&!v.chargeId);
  if(fail)el(card,'p','Son sorun · '+M.reasons[fail.reason]+' · '+date(fail.at).slice(0,10));
  if(g.total&&g.total<3)el(card,'small','Karşılaştırma için üçten az deneme var.');
  const actions=el(card,'div','');actions.className='st39Actions';
  btn(actions,'Deneyimlerim',()=>open(g));
  const url=M.directions(e,window.TOSUNEpdkRegistry?.valid);
  if(url){const link=el(actions,'a','Yol tarifi ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',g.name+' için Google Haritalar yol tarifi')}
  else el(actions,'small','Yol tarifi için teyitli konum gerekli.');
 }
 if(rows.length>limit)btn(host,'Daha fazla göster ('+(rows.length-limit)+')',()=>{limit+=4;board()});
 if(rows.length)el(host,'p','Kişisel geçmiş · Oranlar canlı müsaitliği göstermez. Güç süreye, fiyat enerjiye göre ağırlıklıdır. Yol tarifi Google Haritalar’da açılır.').className='muted';
}
function refresh(db,entries){
 if(locked())return clear();
 if(dialog.open&&uid!==account())clear();
 if(owner!==account()){directory.clear();mode='frequent';limit=4;owner=account()}
 map=M.index(db);
 if(entries){
  directory=new Map();
  for(const e of entries){
   if(e.s.registrySource!=='epdk-rest')continue;
   const k=M.key(e.s.id);
   if(map.has(k))directory.set(k,directory.has(k)?null:e);
  }
 }
 board();
 const rows=Array.from(map.values()).sort((a,b)=>Number(b.favorite)-Number(a.favorite)||(b.last||'').localeCompare(a.last||''));
 const pick=$('smPast'),last=pick.value;
 pick.replaceChildren(...rows.map(g=>new Option((g.favorite?'★ ':'')+g.name+' · '+g.id,g.id)));
 if(map.has(last))pick.value=last;
 if(!rows.length)pick.add(new Option('Henüz kayıt yok',''));
 $('smOpen').disabled=!rows.length;
 $('smTotals').textContent=rows.filter(x=>x.favorite).length+' favori · '+rows.reduce((n,x)=>n+x.success,0)+' kayıtlı şarj · '+rows.reduce((n,x)=>n+x.failed,0)+' başarısız deneme';
}
const group=s=>s.registrySource==='epdk-rest'?map.get(M.key(s.id)):null;
function matches(s){
 const g=group(s),v=$('smFilter').value;
 return !v||!!(g&&(v==='favorite'?g.favorite:v==='visited'?g.total:v==='failed'?g.failed:g.features.includes(v)));
}
function badge(s,host){
 const g=group(s);if(!g)return;
 el(host,'small',(g.favorite?'★ Favorim · ':'')+g.success+' şarj · '+g.failed+' başarısız'+(g.wait!=null?' · '+fmt(g.wait)+' dk bekleme':'' )).className='sm-badge';
}
function attach(s,host){
 if(s.registrySource!=='epdk-rest'||!s.id)return;
 badge(s,host);btn(host,'Deneyimlerim ve favoriler',()=>open(s));
}
function toggle(){
 const fail=$('smOutcome').value==='failure';
 $('smLinked').hidden=fail;$('smFailure').hidden=!fail;
 $('smDate').disabled=$('smReason').disabled=!fail;$('smCharge').disabled=fail;
}
function form(v){
 const g=map.get(station.id),select=$('smCharge');editing=v?.id;
 $('smForm').reset();$('smTitle').textContent=v?'Deneyimi düzenle':'Yeni deneyim';
 const available=(g?.charges||[]).filter(c=>!g.visits.some(x=>x.chargeId===c.id&&x.id!==editing));
 select.replaceChildren(new Option(available.length?'Oturum seçin':'Değerlendirilecek bağlı şarj yok',''));
 for(const c of available)select.add(new Option(date(c.at)+' · '+(c.type||'')+' · '+fmt(c.energy)+' kWh',c.id));
 if(v?.chargeId)select.value=available.some(c=>c.id===v.chargeId)?v.chargeId:'';
 $('smOutcome').value=v?(v.chargeId?'charge':'failure'):(available.length?'charge':'failure');
 $('smOutcome').disabled=!!v;
 $('smReason').value=v?.reason||'';$('smDate').value=v?.at||M.local(Date.now());
 $('smWait').value=v?.wait??'';$('smAccess').value=v?.access||'';$('smNote').value=v?.note||'';
 for(const c of boxes())c.checked=!!v?.features?.includes(c.value);
 toggle();
}
function draw(){
 const g=map.get(station.id),stats=$('smStats'),hist=$('smHistory');
 $('smName').textContent=station.name+' · '+station.id;
 $('smFavorite').textContent=g?.favorite?'★ Favorilerden çıkar':'☆ Favorilere ekle';
 stats.replaceChildren();hist.replaceChildren();
 if(g?.total){
  const grid=el(stats,'div','');grid.className='sm-pair';
  const tile=(k,v)=>{const d=el(grid,'div','');el(d,'small',k);el(d,'strong',v);};
  tile('Başarılı / toplam',g.success+' / '+g.total+' · %'+fmt(g.rate));
  tile('Ortalama bekleme',g.wait==null?'—':fmt(g.wait)+' dk · '+g.waitCount+' kayıt');
  for(const t of ['AC','DC']){const p=g.power[t];tile(t+' ortalama güç',p?fmt(p.kw)+' kW · '+p.count+' kayıt':'—');}
  for(const [type,p] of Object.entries(g.spend))tile(type+' ödeme · '+p.count+' kayıt',fmt(p.cost)+' TL / '+fmt(p.energy)+' kWh');
  el(stats,'p','Son ziyaret '+date(g.last)+' · Son erişim değerlendirmesi '+(M.access[g.access]||'—'));
  if(g.features.length)el(stats,'p','Geçmişte gözlenenler · '+g.features.map(k=>M.amenities[k]).join(' · '));
  if(g.total<3)el(stats,'small','Üçten az deneme var. Bu oranla istasyonları karşılaştırmak yanıltıcı olabilir.');
 }else el(stats,'p','Başarılı oturumlar istasyon kimliği bağlı şarj kayıtlarından alınır. Başarısız denemeleri buradan ekleyebilirsiniz.');
 if(g?.duplicates)el(stats,'p',g.duplicates+' olası çift kayıt sayılmadı.');
 for(const v of g?.visits||[]){
  const row=el(hist,'div','');el(row,'strong',date(v.at)+' · '+(v.invalid?'Bağlantı kontrol edilmeli · hesap dışı':v.chargeId?'Kayıtlı şarj':M.reasons[v.reason]));
  el(row,'p',[v.wait!=null?fmt(v.wait)+' dk bekleme':'',M.access[v.access],...Object.keys(M.amenities).filter(k=>v.features?.includes(k)).map(k=>M.amenities[k]),v.note].filter(Boolean).join(' · '));
  btn(row,'Düzenle',()=>{form(v);msg('');$('smTitle').scrollIntoView({block:'center'});});
  btn(row,'Sil',()=>{if(confirm('Bu deneyim silinsin mi? Asıl şarj kaydı korunur.'))commit({kind:'remove',id:v.id});});
 }
 if(!hist.children.length)el(hist,'p','Henüz ek değerlendirme yok.');
}
function open(s){
 if(locked())return;
 uid=account();station={id:M.key(s.id),name:s.name||s.id};base=JSON.stringify(map.get(station.id));msg('');draw();form();dialog.showModal();dialog.scrollTop=0;
}
function commit(action){
 if(locked()||!station||uid!==account()){clear();return;}
 try{
  app.updateData(db=>{
   if(JSON.stringify(M.index(db).get(station.id))!==base)throw Error('İstasyon verisi değişti. Kapatıp yeniden açın.');
   db.stationMemory=M.update(db,station,action);
  });
  refresh(app.getData());base=JSON.stringify(map.get(station.id));draw();if(action.kind!=='favorite')form();
  msg(action.kind==='remove'?'Deneyim silindi.':'Kaydedildi.');dialog.scrollTop=0;
 }catch(e){msg(e.message);$('smMessage').scrollIntoView({block:'center'});}
}
const id=()=>crypto.randomUUID?.()||crypto.getRandomValues(new Uint32Array(4)).join('-');
$('smOutcome').onchange=toggle;$('smClose').onclick=()=>dialog.close();
$('smCancel').onclick=()=>{form();msg('');};
$('smOpen').onclick=()=>{const g=map.get($('smPast').value);if(g)open(g);};
$('smFavorite').onclick=()=>commit({kind:'favorite',id:id(),value:!map.get(station.id)?.favorite});
$('smForm').onsubmit=e=>{
 e.preventDefault();const linked=$('smOutcome').value==='charge';
 if(linked&&!$('smCharge').value){msg('Önce bağlı şarj oturumunu seçin.');$('smMessage').scrollIntoView();return;}
 commit({kind:'visit',id:editing||id(),chargeId:linked?$('smCharge').value:'',at:$('smDate').value,reason:$('smReason').value,wait:$('smWait').value,access:$('smAccess').value,note:$('smNote').value,features:boxes().filter(c=>c.checked).map(c=>c.value)});
};
function clear(){
 directory.clear();owner=null;mode='frequent';limit=4;$('station39')?.replaceChildren();
 dialog.close();station=uid=editing=base=null;map.clear();$('smFilter').value='';$('smForm').reset();
 for(const k of ['smPast','smStats','smHistory','smTotals','smCharge','smMessage','smName','smFavorite'])$(k).replaceChildren();
}
window.TOSUNStationMemoryUI={refresh,clear,matches,badge,attach};
})();
