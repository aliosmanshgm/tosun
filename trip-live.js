(function(g){
'use strict';
const node=typeof module==='object'&&module.exports,R=node?require('./ev-route-model'):g.TOSUNEVRoute;
const soc=n=>Number.isFinite(n)&&n>=0&&n<=100;
function check(ok,message){if(!ok)throw Error(message)}
function build(p,snapshot,base,draft){
 check(p?.feasible&&snapshot&&(!p.stops.length||p.roadChecked&&snapshot.verified),'Önce son yol kontrolünü tamamlayın.');
 const line=(p.route||base).coordinates.map(c=>c.slice(0,2)),total=p.totalKm;
 check(line.length>1&&total>0&&soc(snapshot.reserve)&&soc(snapshot.metrics.startSoc)&&soc(p.arrivalSoc),'Geçerli rota ve SOC gerekli.');
 const cum=[0];
 for(let i=1;i<line.length;i++)cum.push(cum[i-1]+R.distance(line[i-1],line[i]));
 check(cum.at(-1)>0,'Yol geometrisi eksik.');
 const stops=p.stops.map(s=>({km:s.actualKm,id:String(s.station.id),name:s.station.name||s.station.id,arr:s.arrivalSoc,dep:s.departureSoc}));
 check(stops.every((s,i)=>soc(s.arr)&&soc(s.dep)&&s.arr>=snapshot.reserve&&s.km>0&&s.km<total&&(!i||s.km>stops[i-1].km)),'Doğrulanmış durak kilometresi veya rezerv eksik.');
 const end=draft.at(-1),events=snapshot.points.slice(1,-1),via=[];
 let k=1;
 for(const [i,e] of events.entries()){
  if(e.kind==='auto-charge')continue;
  const km=p.legs?.[i]?.km??base.waypoints?.[k]?.km;
  check(Number.isFinite(km)&&draft[k]?.kind===e.kind,'Ara nokta sırası doğrulanamadı.');
  via.push({km,point:draft[k++]});
 }
 check(k===draft.length-1,'Ara durak sayısı değişti.');
 return {total,start:snapshot.metrics.startSoc,goal:p.arrivalSoc,reserve:snapshot.reserve,minutes:p.totalMin,
  line,dist:cum.map(x=>total*x/cum.at(-1)),stops,via,end,label:snapshot.label};
}
function locate(plan,pt,previous){
 const {line,dist}=plan,scale=Math.cos(pt[1]*Math.PI/180);
 let best=Infinity,candidates=[];
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],x=(b[0]-a[0])*scale,y=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((pt[0]-a[0])*scale*x+(pt[1]-a[1])*y)/(x*x+y*y||1)));
  const gap=R.distance(pt,[a[0]+t*(b[0]-a[0]),a[1]+t*y]),km=dist[i-1]+t*(dist[i]-dist[i-1]);
  if(km<previous-.25||gap>.5)continue;
  candidates.push({km,gap});best=Math.min(best,gap);
 }
 check(candidates.length,'Konum rota dışında veya önceki ölçümün gerisinde. Kilometreyi elle girin.');
 const near=candidates.filter(c=>c.gap<=best+.08);
 check(near.at(-1).km-near[0].km<2,'Konum birden çok etaba uyuyor. Kilometreyi elle girin.');
 return Math.max(previous,near.find(c=>c.gap===best).km);
}
function position(p,km){
 const i=Math.max(1,p.dist.findIndex(v=>v>=km)),t=(km-p.dist[i-1])/(p.dist[i]-p.dist[i-1]||1);
 return p.line[i].map((v,j)=>p.line[i-1][j]+(v-p.line[i-1][j])*t);
}
function estimate(t){
 const {plan:p,km,actual,index}=t;
 const prev=p.stops[index-1]||{km:0,dep:p.start};
 const next=p.stops[index]||{km:p.total,arr:p.goal,name:p.end.label};
 const expected=prev.dep+(next.arr-prev.dep)*Math.max(0,Math.min(1,(km-prev.km)/(next.km-prev.km)));
 const diff=actual-expected,arrival=next.arr+diff;
 return {expected,diff,arrival,next,risk:arrival<p.reserve,remaining:p.total-km};
}
function record(t,km,actual,kind,now=Date.now()){
 check(t.state==='active'&&soc(actual),'Güncel SOC için 0–100 arasında bir değer girin.');
 const next=t.plan.stops[t.index];
 if(kind==='finish')km=t.plan.total;
 check(Number.isFinite(km)&&km>=t.km&&km<=t.plan.total,'Mesafe son ölçüm ile rota sonu arasında olmalı.');
 if(kind==='charge'||kind==='skip'){
  check(next&&Math.abs(km-next.km)<=1,'Önce sıradaki istasyonun kilometre değerini kontrol edin (±1 km).');
  km=next.km;t.index++;
 }else check(!next||km<=next.km,'Önce sıradaki şarjı tamamlayın, atlayın veya yeniden planlayın.');
 t.km=km;t.actual=actual;
 const e=estimate(t);
 t.log.push({now,kind,km:t.offset+km,actual,expected:e.expected,diff:e.diff});
 if(kind==='finish'){t.state='done';t.finished=now}
 return e;
}
function remaining(t){
 return [{kind:'start',label:'Güncel konum',coordinate:position(t.plan,t.km)},...t.plan.via.filter(v=>v.km>t.km).map(v=>v.point),t.plan.end];
}
if(node){module.exports={build,locate,position,estimate,record,remaining};return}
const $=id=>document.getElementById(id),host=$('live49'),shell=$('appShell'),panel=$('evRoute');
const route=()=>g.TOSUNRoutePlannerUI,opt=()=>g.TOSUNChargeOptUI;
const uid=()=>g.TOSUNEpvysRemote?.uid?.()||'',locked=()=>shell.hidden||document.body.classList.contains('auth-locked');
const key=()=> 'tosun-live49-'+account;
const localKey=()=> 'tosun-active50-'+account;
let baseline=null,blocked=false;
function validTracking(x){
 const p=x?.plan;
 return !!(p&&['active','paused','done'].includes(x.state)&&soc(x.actual)&&soc(p.start)&&soc(p.goal)&&soc(p.reserve)&&
  p.end?.label&&p.total>0&&Number.isFinite(x.km)&&x.km>=0&&x.km<=p.total&&Array.isArray(p.stops)&&
  Number.isInteger(x.index)&&x.index>=0&&x.index<=p.stops.length&&Array.isArray(p.via)&&
  p.line?.length>1&&Array.isArray(p.line)&&p.line.every(c=>Array.isArray(c)&&c.length>=2&&c.slice(0,2).every(Number.isFinite))&&
  Array.isArray(p.dist)&&p.dist.length===p.line.length&&p.dist.every(Number.isFinite)&&
  Array.isArray(x.log)&&x.log.length&&x.log.every(l=>l&&[l.now,l.km,l.actual,l.expected].every(Number.isFinite))&&x.original);
}
function restore(){
 if(!account)return;
 let raw=null;blocked=false;
 try{baseline=localStorage.getItem(localKey());raw=baseline}catch{volatile=true}
 if(raw===null)try{raw=sessionStorage.getItem(key())}catch{}
 if(raw==null)return;
 try{
  const data=JSON.parse(raw);
  if(!validTracking(data)){blocked=true;return}
  t=data;if(t.state==='active')t.state='paused';
  if(!baseline)save();
 }catch{blocked=true}
}
let account=null,t=null,revision=0,notice,volatile=false;
const fmt=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:1});
function add(p,tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;p.append(n);return n}
function save(){
 volatile=true;
 if(!account)return;
 try{
  const persistent=t&&(t.state!=='done'||!t.recordId)&&!t.pilot&&t.initial;
  if(localStorage.getItem(localKey())!==baseline)throw Error('other tab');
  if(persistent){const payload=JSON.stringify(t);localStorage.setItem(localKey(),payload);baseline=payload}
  else{localStorage.removeItem(localKey());baseline=null}
  volatile=false;
 }catch{}
 try{
  if(t&&(volatile||t.pilot||!t.initial||t.state==='done'))sessionStorage.setItem(key(),JSON.stringify(t));else sessionStorage.removeItem(key());
 }catch{if(!baseline&&t)volatile=true}
}
function guard(){
 if(account){
  let raw;try{raw=localStorage.getItem(localKey())}catch{raw=baseline}
  if(raw!==baseline){t=null;restore();render();notice.textContent='Diğer sekmedeki takip yüklendi. Ölçümü yeniden kontrol edin.';throw Error('Diğer sekme güncel.')}
 }
 check(!locked()&&account===uid()&&panel.classList.contains('active'),'Oturum veya ekran değişti.')}
function act(p,label,fn,cls='secondary'){
 const b=add(p,'button',label,cls);b.type='button';
 b.onclick=async()=>{const rev=revision;try{guard();await fn()}catch(e){if(rev===revision&&notice)notice.textContent=e.message}};
 return b;
}
function capture(){
 const a=opt().getAssistantState(),flow=g.TOSUNGuidedPlannerUI.getWorkflowState();
 check(!flow.busy&&!a.busy&&!a.roadBusy&&flow.socConfirmed&&route().routeCurrent()&&g.TOSUNRouteEnergyUI.estimateCurrent(),'Standart modda SOC değerini teyit edin ve güncel bir plan hesaplayın.');
 const src=opt().getVerifiedChoices(),r=src?.rows.find(x=>x.index===src.selected);
 check(r,'Etkin plan için yol ve hava kontrolünü tamamlayın.');
 const base=route().getContext().route;
 return {...build(r.plan,r.snapshot,base,route().getDraftPoints()),snapshot:r.snapshot,pilot:r.snapshot.routing?.providerId==='tomtom'||base.routing?.providerId==='tomtom'};
}
function start(){
 const plan=capture();
 const {snapshot:initial,pilot}=plan;delete plan.snapshot;
 t={plan,initial,pilot,state:'active',original:{goal:plan.goal,total:plan.total,minutes:plan.minutes,label:plan.label},started:Date.now(),index:0,actual:plan.start,km:0,offset:0,log:[]};
 record(t,0,t.actual,'start');commit();
}
function archive(){
 if(!t.initial||t.pilot||!g.TosunArchive||!g.T10XApp?.updateData)return 'Bu takip için yalnızca sekme raporu hazır.';
 try{
  let id;
  g.T10XApp.updateData(db=>{id=g.TosunArchive.archive(db,t)});
  t.recordId=id;return 'Yolculuk Defteri’ne kaydedildi. Eşitleme için bulut durumunu kontrol edin.';
 }catch(e){return 'Arşiv kaydı tamamlanamadı. '+e.message}
}
function commit(msg=''){save();render();notice.textContent=msg}
function field(p,label,max){
 const l=add(p,'label',label),i=add(l,'input');i.type='number';i.min=0;i.max=max;i.step='any';i.inputMode='decimal';return i;
}
function report(){
 const min=(t.finished-t.started)/60000,dist=t.offset+t.km;
 const lines=['TOSUN · Yolculuk raporu',t.original.label,'Başlangıç '+new Date(t.started).toLocaleString('tr-TR'),
 'Bitiş '+new Date(t.finished).toLocaleString('tr-TR'),'Mola dahil '+fmt(min)+' dk · İlk plan '+fmt(t.original.minutes)+' dk',
 'Rota üzerinden '+fmt(dist)+' km · İlk plan '+fmt(t.original.total)+' km',
 'Varış SOC %'+fmt(t.actual)+' · İlk tahmin %'+fmt(t.original.goal)+' · Fark '+fmt(t.actual-t.original.goal)+' puan',
 'Şarj bildirimi '+t.log.filter(l=>l.kind==='charge').length+' · Yeniden planlama '+t.log.filter(l=>l.kind==='replan').length];
 return lines;
}
const names={start:'Başlangıç',measure:'Ölçüm',skip:'Durak atlandı',charge:'Şarj sonrası',finish:'Varış',replan:'Yeni rota'};
function logLines(){return t.log.map(r=>new Date(r.now).toLocaleString('tr-TR')+' · '+names[r.kind]+' · '+fmt(r.km)+' km · SOC %'+fmt(r.actual)+' · plan %'+fmt(r.expected))}
function reset(){
 if(!confirm('Bu takip ve ölçümler silinsin mi? Kayıtlı yolculuklarınız korunur.'))return;
 t=null;commit();
}
function render(){
 revision++;host.replaceChildren();if(locked()||!panel.classList.contains('active'))return;
 add(host,'span','TOSUN · YOLCULUK','cockpit-eyebrow');
 add(host,'h3',t?.state==='done'?'Yolculuk raporu':'Yolculuk takibi');
 notice=add(host,'p','','msg49');notice.role='status';
 if(blocked){
  add(host,'p','Etkin takip okunamadı. Üzerine yazılmadı. Kurtarma kopyası alabilirsiniz.','warn49');
  act(host,'Ham takibi indir',()=>{
   const blob=new Blob([baseline??sessionStorage.getItem(key())],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='TOSUN-Takip-Kurtarma.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
  act(host,'Bozuk takibi temizle',()=>{
   if(!confirm('Okunamayan yerel takip silinsin mi? Bu işlem geri alınamaz.'))return;
   localStorage.removeItem(localKey());sessionStorage.removeItem(key());baseline=null;blocked=false;t=null;render();
  });
  return;
 }
 if(!t){
  add(host,'p','Planı doğruladıktan sonra takibi başlatın. SOC ve konumu yalnızca park hâlindeyken güncelleyin.','muted');
  act(host,'Takibi başlat',start,'');return;
 }
 const live=t.state==='active',done=t.state==='done';
 if(done){
  if(t.recordId&&g.TosunArchive)act(host,'Arşivi aç',()=>{g.TosunArchive.select(t.recordId);document.querySelector('.appnav [data-tab=journeys]').click();$('archive50').scrollIntoView({block:'center'})});
  else if(t.initial&&!t.pilot&&g.TosunArchive)act(host,'Arşivlemeyi yeniden dene',()=>commit(archive()));
  add(host,'div',report().join('\n'),'summary49');
  act(host,'Raporu indir',()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([[...report(),'',...logLines()].join('\n')],{type:'text/plain;charset=utf-8'}));a.download='TOSUN-yolculuk-'+t.started+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  },'');
 }else{
  const p=t.plan,e=estimate(t);
  const hero=add(host,'div','','summary49');
  add(hero,'small',(live?'Takip açık':'Duraklatıldı')+' · Son ölçüm '+new Date(t.log.at(-1).now).toLocaleTimeString('tr-TR'));
  add(hero,'strong',fmt(e.remaining)+' km kaldı');
  add(hero,'div','SOC %'+fmt(t.actual)+' · Plan %'+fmt(e.expected)+' · Fark '+fmt(e.diff)+' puan');
  const bar=add(hero,'progress');bar.max=p.total;bar.value=t.km;
  add(host,'h4',t.index<p.stops.length?'Sıradaki şarj · '+e.next.name:'Varış · '+e.next.name);
  add(host,'p',fmt(e.next.km-t.km)+' km sonra · '+(e.arrival<0?'Tahmini enerji yetersiz':'Tahmini SOC %'+fmt(Math.min(100,e.arrival)))+' · Rezerv %'+fmt(p.reserve));
  if(e.risk||e.diff<=-5)add(host,'p',e.risk?'Tahmin rezervin altında. Devam etmeden önce daha yakın bir şarj seçeneği için yeniden planlayın.':'SOC planın en az 5 puan altında. Tüketim beklenenden yüksek olabilir.','warn49');
  act(host,live?'Duraklat':'Devam et',()=>{t.state=live?'paused':'active';commit()});
  if(live)controls(p);
 }
 const d=add(host,'details');add(d,'summary','Ölçümler · '+t.log.length);
 for(const line of logLines())add(d,'p',line);
 add(host,'small',volatile?'Yalnızca bellekte. Sayfa yenilenirse takip kaybolabilir.':done?(t.recordId?'Arşiv kaydı, bu raporu kapattığınızda korunur.':(t.initial&&!t.pilot?'Arşivleme bekliyor. Bu cihazda yeniden deneyebilirsiniz.':'Rapor bu sekmede. Kapatmadan indirin.')):t.pilot||!t.initial?'Bu plan yalnızca bu sekmede tutulur.':'Takip bu cihazda aynı hesapla sürdürülebilir. Buluta yalnızca tamamlanan yolculuk kaydedilir.');
 act(host,done?'Raporu kapat ve temizle':'Takibi sil',reset);
}
function controls(p){
 const grid=add(host,'div','','fields47');
 const km=field(grid,'Bu rotada gidilen km',p.total),battery=field(grid,'Güncel SOC (%)',100);
 km.value=t.km;
 battery.placeholder='Araçtan okuyun';
 let gpsPoint=null;
 km.oninput=()=>{gpsPoint=null};
 const group=add(host,'div','','buttons49');
 const gps=act(group,'Konumla km bul',async()=>{
  check(navigator.geolocation,'Konum desteği yok. Kilometreyi elle girin.');
  const id=revision,old=km.value;gps.disabled=true;
  try{
   const pos=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(res,()=>rej(Error('Konum alınamadı. Kilometreyi elle girin.')),{enableHighAccuracy:true,maximumAge:0,timeout:15000}));
   guard();if(id!==revision||km.value!==old)return;
   check(pos.coords.accuracy<=200,'Konum hassasiyeti yetersiz. Elle kilometre girin.');
   const point=[pos.coords.longitude,pos.coords.latitude],value=locate(p,point,t.km);
   km.value=Math.min(p.total,Math.max(t.km,+value.toFixed(2)));gpsPoint=point;
   notice.textContent='Konum eşleşti. Mesafeyi kontrol edip SOC girin.';
  }finally{gps.disabled=false}
 });
 const details=add(host,'details');add(details,'summary','Şarj veya varış bilgileri · isteğe bağlı');
 const optional=(title,max,min=0)=>{
  const input=field(details,title,max);input.min=min;
  return ()=>{check(input.validity.valid,title+' değerini kontrol edin.');return input.value===''?null:input.valueAsNumber};
 };
 let energy,minutes,price,distance,used,temp;
 if(t.index<p.stops.length){
  energy=optional('Bu şarj (kWh)',250,.01);minutes=optional('Şarj süresi (dk)',1440,.01);price=optional('Ödeme (TL)',1000000);
 }else{
  distance=optional('Yolculuğun tamamı (km)',100000,.01);used=optional('Toplam sürüş enerjisi (kWh)',100000,.01);temp=optional('Ortalama sıcaklık (°C)',65,-60);
 }
 add(details,'small','Bu değerler Şarj tamamlandı veya Yolculuğu tamamla ile kaydedilir. Boş alan bilinmiyor anlamına gelir.');
 function apply(kind){
  const v=km.valueAsNumber;
  if((kind==='measure'||kind==='skip')&&[...details.querySelectorAll('input')].some(i=>i.value!==''))throw Error('Ek bilgileri şarj veya varış işlemiyle kaydedin. Ölçüm için ek alanları boş bırakın.');
  if(kind==='skip'&&!confirm('Bu durakta şarj almadan devam ettiğinizi onaylıyor musunuz?'))return;
  const stop=p.stops[t.index];
  const info=kind==='charge'?{stationId:stop.id,stationName:stop.name,kwh:energy(),min:minutes(),cost:price()}:null;
  const measured=kind==='finish'?{km:distance(),energy:used(),temp:temp()}:null;
  record(t,v,battery.valueAsNumber,kind);
  if(info)Object.assign(t.log.at(-1),info);
  if(measured)t.measured=measured;
  t.point=gpsPoint&&Math.abs(t.km-v)<.1?gpsPoint:null;
  delete t.pending;commit(kind==='finish'?archive():'');
 }
 act(group,'Ölçümü kaydet',()=>apply('measure'),'');
 if(t.index<p.stops.length){
  act(group,'İstasyondayım',()=>{km.value=p.stops[t.index].km;gpsPoint=null;notice.textContent='İstasyon km değeri seçildi. SOC değerini girin.'});
  act(group,'Şarj tamamlandı',()=>apply('charge'));
  act(group,'Şarjı atla',()=>apply('skip'));
 }
 add(host,'small','Yalnız park hâlinde güncelleyin. Ara SOC, duraklar arasında mesafeye göre yaklaşık hesaplanır. Yeniden planlama son kaydı kullanır.');
 const actions=add(host,'div','','buttons49');
 const next=p.stops[t.index];
 let avoid;
 if(next&&next.id&&!p.via.some(v=>v.point.stationId===next.id)){
  const label=add(host,'label','', 'checkbox-label');avoid=add(label,'input');avoid.type='checkbox';
  add(label,'span','Yeni hesapta '+next.name+' yerine alternatif ara');
  host.insertBefore(label,actions);
 }
 act(actions,'Kalan yolu yeniden planla',()=>{
  check(!battery.value&&Math.abs(km.valueAsNumber-t.km)<.001,'Önce güncel ölçümü kaydedin.');
  check(t.km<p.total&&t.actual>=p.reserve,'Rota sonundasınız veya SOC rezervin altında. Başlangıcı ve erişilebilir şarj seçeneklerini elle kontrol edin.');
  const flow=g.TOSUNGuidedPlannerUI.getWorkflowState(),a=opt().getAssistantState();
  check(panel.dataset.plannerMode==='standard'&&!flow.busy&&!a.busy&&!a.roadBusy&&!$('run48').disabled&&!route().isBrowsingAlternatives(),'Standart planlayıcıyı açın ve süren işlemi tamamlayın.');
  const points=remaining(t);if(t.point)points[0].coordinate=t.point;
  check(confirm('Son ölçümdeki %'+fmt(t.actual)+' SOC ile '+(t.point?'GPS noktasından':'rota üzerindeki yaklaşık noktadan')+' kalan yol hesaplansın mı? Etkin plan değişir. İlerideki zorunlu noktalar korunur. Otomatik şarjlar yeniden seçilir. Rota ve hava servislerine sorgu gönderilir.'),'Yeniden planlama iptal edildi.');
  route().loadDraftPoints(points,{preserveLabels:true});
  const socInput=$('evStartSoc');socInput.value=t.actual;socInput.dispatchEvent(new Event('input',{bubbles:true}));
  $('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));
  $('guidedDepartureMode').value='now';$('guidedDepartureMode').dispatchEvent(new Event('change'));
  $('gps48').checked=false;
  t.omit=avoid?.checked?[next.id]:[];t.pending=points;commit('Yeni planı aşağıda kontrol edip takibe alın.');
  $('run48').onclick(t.omit);$('auto48').scrollIntoView({block:'center'});
 },'');
 if(t.pending)act(actions,'Seçili planı takibe al',()=>{
  const fresh=capture(),draft=route().getDraftPoints();
  check(!fresh.stops.some(s=>t.omit?.includes(s.id))&&draft.length===t.pending.length&&draft.every((pt,i)=>pt.kind===t.pending[i].kind&&R.distance(pt.coordinate,t.pending[i].coordinate)<.1)&&Math.abs(fresh.start-t.actual)<.01&&fresh.reserve>=p.reserve,'Başlangıç, SOC, ara noktalar veya rezerv değişti. Yeniden hesaplayın.');
  t.pilot=!!(t.pilot||fresh.pilot);delete fresh.snapshot;t.offset+=t.km;t.plan=fresh;t.km=0;t.index=0;t.point=null;delete t.pending;
  record(t,0,t.actual,'replan');commit('Yeni rota takibe alındı. Kalan mesafe ve SOC güncellendi.');
 });
 act(actions,'Yolculuğu tamamla',()=>{
  check(t.index===p.stops.length,'Önce şarj duraklarını tamamlayın veya yeniden planlayın.');
  check(soc(battery.valueAsNumber),'Varış SOC değerini girin.');
  if(confirm('Hedefe ulaştınız mı? '+(t.pilot||!t.initial?'Sekme raporu hazırlanacak.':'İlk plan, duraklar ve ölçümler Yolculuk Defteri’ne kaydedilip mevcut bulut hesabıyla eşitlenecek.')))apply('finish');
 });
}
function sync(){
 const user=uid();
 if(locked()||account!==user){
  if(account)try{sessionStorage.removeItem(key())}catch{}
  account=null;t=null;baseline=null;blocked=false;volatile=false;host.replaceChildren();revision++;
  if(locked())return;
  account=user;
  restore();
 }
 render();
}
let wasLocked=locked();
function gate(){if(locked()!==wasLocked||uid()!==account){wasLocked=locked();sync()}}
for(const [el,attr] of [[shell,'hidden'],[document.body,'class']])new MutationObserver(gate).observe(el,{attributes:true,attributeFilter:[attr]});
new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['class']});
g.addEventListener('t10x:data-changed',gate);
sync();
})(globalThis);
