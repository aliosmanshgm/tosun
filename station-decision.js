(function(g){
'use strict';
const node=typeof module==='object'&&module.exports;
const C=node?require('./ownership-cost-model'):g.TOSUNOwnershipCost;
function indexHistory(db,at){
 const groups=new Map(),owner=C.date(db.settings?.ownershipStartDate),odo=C.num(db.settings?.ownershipStartOdo);
 function put(id,type,energy,min){
  const key=JSON.stringify([String(id),type]),x=groups.get(key)||{energy:0,min:0,n:0};
  x.energy+=energy;x.min+=min;x.n++;groups.set(key,x);
 }
 for(const r of db.charges||[]){
  if(!r?.stationId)continue;
  const day=C.date(r.date);
  if(r.scope==='previous_owner'||!day||day>at||day<owner||(C.num(r.odo)!=null&&C.num(r.odo)<odo)||
   !(C.num(r.energy)>0&&C.num(r.durationMin)>0))continue;
  put(r.stationId,r.type,+r.energy,+r.durationMin);
 }
 const archive=node?require('./archive50'):g.TosunArchive;
 for(const [id,rows] of archive?.stationIndex(db,at)||[])for(const l of rows)put(id,'DC',l.kwh,l.min);
 return (id,type)=>{
  const x=groups.get(JSON.stringify([String(id),type]));
  return x?{n:x.n,kw:60*x.energy/x.min}:{n:0,kw:null};
 };
}
function history(db,id,type,at){return indexHistory(db,at)(id,type)}
function evaluate(q,p){
 const {net,consumption,speed,value}=p;
 const {price,km,wait,limit,observed,fallback}=q;
 if(![net,consumption,speed,limit,fallback].every(x=>Number.isFinite(x)&&x>0)||
 ![price,km,wait,value].every(x=>Number.isFinite(x)&&x>=0))return null;
 const kw=Math.min(limit,observed>0?observed:fallback);
 const extra=km*consumption/100,energy=net+extra,cost=energy*price;
 const drive=60*km/speed,charge=60*energy/kw,time=drive+charge+wait;
 return {...q,kw,extra,energy,cost,drive,charge,time,score:cost+time*value/60};
}
function rank(rows){
 const best=(k,t)=>rows.slice().sort((a,b)=>a[k]-b[k]||a[t]-b[t])[0];
 return [best('cost','time'),best('time','cost'),best('score','time')];
}
if(node){module.exports={indexHistory,history,evaluate,rank};return}
g.TosunDecisionHistory=history;g.TosunHistoryIndex=indexHistory;
const host=document.getElementById('decision47'),shell=document.getElementById('appShell'),panel=document.getElementById('stationCenter');
const fmt=x=>x.toLocaleString('tr-TR',{maximumFractionDigits:2});
const norm=x=>String(x||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
const add=(p,t,s='',cls='')=>{const a=document.createElement(t);a.textContent=s;a.className=cls;p.append(a);return a};
function field(p,name,val,min=0){
 const l=add(p,'label',name),i=add(l,'input');i.type='number';i.min=min;i.step='any';i.value=val;return i;
}
const val=i=>i.valueAsNumber;
let db,items=[],pool=[],results,search,list,fields,choices,who;
function clear(){
 cacheDb=lookup=cachedDay=null;
 host.replaceChildren();items=[];pool=[];db=results=search=list=fields=choices=who=null;
}
function active(){return panel.classList.contains('active')&&!shell.hidden&&!document.body.classList.contains('auth-locked')}
function uid(){return g.TOSUNEpvysRemote?.uid?.()}
let cachedDay,cacheDb,lookup;
function calc(){
 if(!active()||who!==uid()){clear();return}
 results.replaceChildren();
 const [net,consumption,speed,value,ac,dc]=fields.map(val);
 if(![net,consumption,speed,ac,dc].every(x=>x>0)||!(value>=0)){add(results,'p','Ortak değerleri kontrol edin.');return}
 host.querySelector('summary').textContent='Hesap ayarları · '+fmt(net)+' kWh · '+fmt(consumption)+' kWh/100 km';
 const ctx=g.TOSUNStationPrices.context(db),rows=[];
 if(db!==cacheDb||ctx.when.date!==cachedDay){cachedDay=ctx.when.date;cacheDb=db;lookup=indexHistory(db,cachedDay)}
 for(const item of items){
  const {s,select,km,wait,msg}=item;
  const q=ctx.station(s).rows.find(r=>r.socket===item.sockets[+select.value]);
  const socket=q?.socket;
  if(!socket||q.rate.price==null||q.rate.stale){msg.textContent='Geçerli, teyitli fiyat yok. Tarife veya soket bilgisini kontrol edin.';continue}
  const h=lookup(s.id,socket.type);
  const desc=q.rate.price.toLocaleString('tr-TR',{maximumFractionDigits:4})+' TL/kWh'+(q.discount?' · İndirimli (normal '+fmt(q.base.price)+' TL/kWh)':'');
  const r=evaluate({name:s.name||s.id,id:s.id,price:q.rate.price,km:val(km),wait:val(wait),limit:socket.powerKw,observed:h.kw,fallback:socket.type==='AC'?ac:dc},{net,consumption,speed,value});
  if(!r){msg.textContent=desc+' · Ek yolu ve beklemeyi girin.';continue}
  msg.textContent=desc+' · '+fmt(r.kw)+' kW ('+(h.n?h.n+' geçmiş oturum':'varsayım')+')';
  rows.push(r);
 }
 if(!rows.length){add(results,'p','Karşılaştırmak için iki istasyon seçin ve her birinin toplam ek yolunu girin.','muted');return}
 if(rows.length<2)add(results,'p','Sıralama için ikinci bir geçerli istasyon gerekli.');
 else{
  const winners=rank(rows);
  const wrap=add(results,'div','','wins47');
  winners.forEach((r,i)=>{
   const box=add(wrap,'div');add(box,'small',['En ekonomik','En hızlı','Dengeli'][i]);
   add(box,'strong',r.name);add(box,'span',fmt(r.cost)+' TL · '+fmt(r.time)+' dk');
  });
  if(rows.length===2){
   const [low,high]=rows.slice().sort((a,b)=>a.price-b.price);
   if(low.price>0&&low.price<high.price){
    const km=(high.cost/low.price-net)*100/consumption;
    add(results,'p',low.name+' için toplam ek yol '+fmt(km)+' km olduğunda iki ödemenin tutarı eşitlenir.','muted');
   }
  }
  if(winners[0]!==winners[1])add(results,'p','En hızlı seçeneğe geçerseniz '+fmt(winners[0].time-winners[1].time)+' dakika kazanır, '+fmt(winners[1].cost-winners[0].cost)+' TL fazla ödersiniz.');
 }
 add(results,'h3','Hesap ayrıntıları · '+rows.length+' / '+items.length+' istasyon');
 for(const r of rows){
  const d=add(results,'details');add(d,'summary',r.name+' · '+fmt(r.cost)+' TL');
  add(d,'p',r.id+' · '+fmt(net)+' kWh + '+fmt(r.extra)+' kWh sapma = '+fmt(r.energy)+' kWh. Ek yolun bedeli '+fmt(r.extra*r.price)+' TL.');
  add(d,'p','Sürüş '+fmt(r.drive)+' dk + şarj '+fmt(r.charge)+' dk + bekleme '+fmt(r.wait)+' dk = '+fmt(r.time)+' dk.');
  add(d,'p','Zaman dahil karşılaştırma değeri '+fmt(r.score)+' TL.');
 }
}
function choose(s){
 const sockets=s.sockets.filter(x=>x.type==='DC'&&['DC_CCS','DC_CCS2'].includes(x.connector)||x.type==='AC'&&x.connector==='AC_TYPE2');
 const box=add(choices,'div','','candidate47'),head=add(box,'div','','head47');
 add(head,'strong',(s.name||s.id)+' · '+(s.brand||s.operator||''));
 const remove=add(head,'button','Kaldır','secondary');remove.type='button';
 const select=add(box,'select');select.setAttribute('aria-label','Soket');
 sockets.forEach((x,i)=>select.add(new Option(x.type+' · '+x.powerKw+' kW · '+(x.id||i+1),i)));
 const grid=add(box,'div','','fields47'),km=field(grid,'Toplam ek yol (km)',''),wait=field(grid,'Bekleme (dk)',0);
 km.placeholder='Örn. 4,5';
 const msg=add(box,'small');const item={s,sockets,select,km,wait,msg};items.push(item);
 remove.onclick=()=>{items=items.filter(x=>x!==item);box.remove();find();calc()};
 search.value='';find();calc();km.focus();
}
function find(){
 list.replaceChildren();const key=norm(search.value.trim());
 if(key.length<2)return;
 const matches=pool.filter(x=>x.key.includes(key)&&!items.some(i=>i.s.id===x.s.id)).slice(0,10);
 if(!matches.length)add(list,'p','Uygun kayıt bulunamadı.');
 for(const {s} of matches){
  const b=add(list,'button',[s.name,s.brand||s.operator,s.province,s.id].filter(Boolean).join(' · '),'secondary');b.type='button';b.onclick=()=>choose(s);
 }
}
function mount(){
 clear();if(!active())return;
 who=uid();db=g.T10XApp.getData();
 add(host,'span','TOSUN · ŞARJ KARARI','cockpit-eyebrow');add(host,'h2','İstasyon karşılaştır');
 add(host,'p','Aynı net enerji için sapma, şarj ve bekleme süresini karşılaştırın.','muted');
 const link=add(host,'button','Rotada otomatik karşılaştır','secondary');link.type='button';
 link.onclick=()=>{
  document.querySelector('.appnav [data-tab=evRoute]').click();
  if(document.getElementById('evRoute').dataset.plannerMode==='advanced')document.getElementById('guidedStandard').click();
  requestAnimationFrame(()=>document.getElementById('auto48').scrollIntoView({block:'center'}));
 };
 const config=add(host,'details');add(config,'summary','Hesap ayarları · varsayımları düzenle');
 const grid=add(config,'div','','fields47');
 fields=[['Net enerji (kWh)',40],['Tüketim (kWh/100 km)',20],['Ek yolda hız (km/sa)',40],['Zaman değeri (TL/sa)',120],['AC ortalama (kW)',7],['DC ortalama (kW)',80]].map(([k,v],i)=>field(grid,k,v,i===3?0:0.01));
 add(config,'p','Geçmiş varsa aynı istasyon ve şarj türündeki toplam enerji süreye bölünür. Güç soketle sınırlıdır. Dengeli seçim ödeme ile zamanın TL karşılığı toplamını en aza indirir.');
 const data=g.TOSUNEpdkRegistryUI?.snapshot?.()?.rows||[];
 pool=data.filter(s=>s.id&&!s.missing&&s.registrySource==='epdk-rest'&&s.sockets?.some(x=>x.type==='DC'&&['DC_CCS','DC_CCS2'].includes(x.connector)||x.type==='AC'&&x.connector==='AC_TYPE2')).map(s=>({s,key:norm([s.name,s.brand,s.operator,s.id,s.province,s.district].join(' '))}));
 const l=add(host,'label','İstasyon ekle · '+pool.length.toLocaleString('tr')+' uygun kayıt');search=add(l,'input');search.type='search';search.placeholder='Ad, operatör, il veya kimlik';search.oninput=find;
 list=add(host,'div','','list47');
 add(host,'small','Ek yol, ana rotaya göre gidiş ve dönüşün toplam farkıdır. Rotanız üzerindeyse 0 girin.');
 choices=add(host,'div');results=add(host,'div');results.setAttribute('aria-live','polite');
 host.oninput=e=>{if(e.target!==search)calc()};
 const refresh=add(host,'button','Fiyatları yeniden hesapla','secondary');refresh.type='button';refresh.onclick=calc;
 add(host,'p','Bekleme varsayılanı 0 dk. Kayıtlı fiyatlar hesap anına aittir. Şarj kaybı, doluluk eğrisi, canlı müsaitlik ve erişim rezervi hesaplanmaz.','muted');
 calc();
}
new MutationObserver(mount).observe(panel,{attributes:true,attributeFilter:['class']});
new MutationObserver(mount).observe(shell,{attributes:true,attributeFilter:['hidden']});
let lock=document.body.classList.contains('auth-locked');
new MutationObserver(()=>{if(lock!==document.body.classList.contains('auth-locked')){lock=!lock;mount()}}).observe(document.body,{attributes:true,attributeFilter:['class']});
for(const e of ['tosun-epvys-changed','t10x:data-changed'])window.addEventListener(e,mount);
mount();
})(globalThis);
