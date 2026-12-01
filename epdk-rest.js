/* EPDK REST snapshot import. No network access or Firebase writes in this module. */
(function(root){'use strict';
const M=typeof module==='object'&&module.exports?require('./epdk-registry'):root.TOSUNEpdkRegistry;
const provinces='ADANA|ADIYAMAN|AFYONKARAHİSAR|AĞRI|AMASYA|ANKARA|ANTALYA|ARTVİN|AYDIN|BALIKESİR|BİLECİK|BİNGÖL|BİTLİS|BOLU|BURDUR|BURSA|ÇANAKKALE|ÇANKIRI|ÇORUM|DENİZLİ|DİYARBAKIR|EDİRNE|ELAZIĞ|ERZİNCAN|ERZURUM|ESKİŞEHİR|GAZİANTEP|GİRESUN|GÜMÜŞHANE|HAKKARİ|HATAY|ISPARTA|MERSİN|İSTANBUL|İZMİR|KARS|KASTAMONU|KAYSERİ|KIRKLARELİ|KIRŞEHİR|KOCAELİ|KONYA|KÜTAHYA|MALATYA|MANİSA|KAHRAMANMARAŞ|MARDİN|MUĞLA|MUŞ|NEVŞEHİR|NİĞDE|ORDU|RİZE|SAKARYA|SAMSUN|SİİRT|SİNOP|SİVAS|TEKİRDAĞ|TOKAT|TRABZON|TUNCELİ|ŞANLIURFA|UŞAK|VAN|YOZGAT|ZONGULDAK|AKSARAY|BAYBURT|KARAMAN|KIRIKKALE|BATMAN|ŞIRNAK|BARTIN|ARDAHAN|IĞDIR|YALOVA|KARABÜK|KİLİS|OSMANİYE|DÜZCE'.split('|');
const provinceIndex=new Map(provinces.map(p=>[M.norm(p),p]));
const text=v=>typeof v==='string'||typeof v==='number'?String(v).trim():'';
function province(address){return provinceIndex.get(M.norm(text(address).split('/').at(-1)))||'';}
const num=v=>text(v)&&Number.isFinite(Number(text(v).replace(',','.')))?Number(text(v).replace(',','.')):null;
const id=v=>M.id(v);
const dist=(a,b)=>{const r=Math.PI/180,d=(b[1]-a[1])*r,l=(b[0]-a[0])*r;return 12742*Math.asin(Math.min(1,Math.sqrt(Math.sin(d/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(l/2)**2)));};
const quantile=(a,q)=>a[Math.floor((a.length-1)*q)];
function isEnvelope(raw){return !!raw&&typeof raw==='object'&&!Array.isArray(raw)&&('data' in raw||'result' in raw||'fault' in raw)&&('numRows' in raw||'statusCode' in raw||'fault' in raw);}
function parse(raw){
 if(!raw||typeof raw!=='object')throw Error('EPDK JSON nesnesi bekleniyor.');
 if(raw.fault)throw Error('EPDK hata yanıtı: '+text(raw.fault.faultStatusCode||raw.fault.faultCode));
 if(raw.statusCode!==200&&raw.statusCode!=='200')throw Error('EPDK HTTP/işlem durumu başarılı değil.');
 if(raw.errors!=null&&(!Array.isArray(raw.errors)||raw.errors.length))throw Error('EPDK yanıtında hata kaydı var.');
 // Actual public response has result:null AND a populated data array.
 const data=raw.data??raw.result;
 if(!Array.isArray(data)||!data.length||!Number.isSafeInteger(Number(raw.numRows))||Number(raw.numRows)!==data.length)throw Error('EPDK data dizisi boş veya numRows ile uyuşmuyor.');
 const seen=new Set(),socketIds=new Set(),rows=[];
 for(const r of data){
  if(!r||!/^srj\/\d+$/.test(id(r.sarjIstasyonuNo)))throw Error('Geçersiz EPDK istasyon numarası.');
  const key=id(r.sarjIstasyonuNo);if(seen.has(key))throw Error('Mükerrer istasyon: '+r.sarjIstasyonuNo);seen.add(key);
  const address=text(r.adres),pr=province(address),coordinate=[num(r.boylam),num(r.enlem)],coordIssues=[],socketIssues=[];
  if(!M.valid(coordinate))coordIssues.push('Koordinat eksik veya Türkiye yaklaşık coğrafi aralığı dışında');
  if(!pr)coordIssues.push('Adres sonundan geçerli il belirlenemedi');
  if(!Array.isArray(r.soketler))throw Error('Soket listesi bulunamadı: '+r.sarjIstasyonuNo);
  const service=text(r.hizmetSekli);if(!['HALKA_ACIK','OZEL'].includes(service))throw Error('Bilinmeyen hizmet şekli: '+r.sarjIstasyonuNo);
  const sockets=r.soketler.map(x=>{if(!x||!/^skt\/\d+$/.test(id(x.soketNo)))throw Error('Geçersiz soket numarası: '+r.sarjIstasyonuNo);const sid=id(x.soketNo);if(socketIds.has(sid))throw Error('Mükerrer soket: '+x.soketNo);socketIds.add(sid);const type=text(x.soketTipi),connector=text(x.soketTuru),powerKw=num(x.soketGucu),issues=[];if(!['AC','DC'].includes(type)||!connector.startsWith(type+'_'))issues.push('Akım tipi / bağlantı tipi uyuşmuyor');if(!(powerKw>0))issues.push('Geçersiz güç');if(issues.length)socketIssues.push(text(x.soketNo)+': '+issues.join('; '));return {id:text(x.soketNo),type,connector,powerKw:powerKw>0?powerKw:null, ...(issues.length?{qualityIssues:issues}:{})};});
  if(!sockets.length)socketIssues.push('Soket kaydı yok');
  rows.push({id:text(r.sarjIstasyonuNo),name:text(r.sarjIstasyonuAdi),service,brand:text(r.marka),operator:text(r.sarjAgiIsletmecisiUnvan),operatorLicense:text(r.sarjAgiIsletmecisiLisansNo),owner:text(r.sarjIstasyonuIsletmecisi),green:text(r.yesilSarjIstasyonuMu),address,province:pr,sockets,apiCoordinate:coordinate,apiQuality:{coordinateIssues:coordIssues,socketIssues},registrySource:'epdk-rest',distributionLicense:text(r.olumluGorusVerenDagitimSirketiLisansNo),distributionOperator:text(r.olumluGorusVerenDagitimSirketiLisansUnvani),distributionApproval:text(r.dagitimSirketiOlumluGorusBelgeNumarasi)});
 }
 // Conservative outlier screen from the SAME snapshot, NOT an independent province boundary check.
 // 95th-percentile radius + 35 km, minimum 60 km. No inference for fewer than 5 records.
 const groups=new Map();for(const s of rows)if(s.province&&M.valid(s.apiCoordinate)){const a=groups.get(s.province)||[];a.push(s.apiCoordinate);groups.set(s.province,a);}
 const envelopes=new Map();for(const [pr,points] of groups){if(points.length<5)continue;const mid=[0,1].map(i=>quantile(points.map(p=>p[i]).sort((a,b)=>a-b),.5));const radius=Math.max(60,quantile(points.map(p=>dist(mid,p)).sort((a,b)=>a-b),.95)+35);envelopes.set(pr,{mid,radius});}
 for(const s of rows){const e=envelopes.get(s.province);if(e&&M.valid(s.apiCoordinate)&&dist(e.mid,s.apiCoordinate)>e.radius)s.apiQuality.coordinateIssues.push('İl içi dağılıma göre uzak aykırı koordinat (yaklaşık kontrol; sınır doğrulaması değil)');}
 return rows;
}
function summary(rows){return {rows:rows.length,sockets:rows.reduce((n,s)=>n+s.sockets.length,0),public:rows.filter(s=>s.service==='HALKA_ACIK').length,located:rows.filter(s=>M.valid(s.apiCoordinate)).length,coordinateReview:rows.filter(s=>s.apiQuality.coordinateIssues.length).length,socketReview:rows.filter(s=>s.apiQuality.socketIssues.length).length,eligible:rows.filter(s=>s.service==='HALKA_ACIK'&&M.valid(s.apiCoordinate)&&!s.apiQuality.coordinateIssues.length&&s.sockets.some(x=>!x.qualityIssues?.length&&x.powerKw>0)).length};}
function signature(s){return JSON.stringify([s.name,s.service,s.brand,s.operator,s.owner,s.green,s.address,s.operatorLicense||'',s.distributionLicense||'',s.distributionOperator||'',s.distributionApproval||'',s.apiCoordinate||null,[...s.sockets].sort((a,b)=>id(a.id).localeCompare(id(b.id)))]);}
function merge(old,rows,{complete=false,now=new Date().toISOString(),file='EPDK JSON',retrievedAt=null}={}){
 if(!rows.length)throw Error('Boş EPDK veri seti.');
 const prev=new Map((old?.rows||[]).map(s=>[id(s.id),s])),incoming=new Set(rows.map(s=>id(s.id))),out=new Map(prev);let added=0,changed=0,unchanged=0,missing=0;
 for(const s of rows){const k=id(s.id),p=prev.get(k);if(!p)added++;else if(signature(s)!==signature(p)||p.missing)changed++;else unchanged++;
  const valid=M.valid(s.apiCoordinate),safe=valid&&!s.apiQuality.coordinateIssues.length;
  let location=valid?{coordinate:s.apiCoordinate.slice(),source:'epdk-rest',quality:safe?'EPDK':'EPDK_REVIEW',at:now,attribution:{source:'epdk',provider:'EPDK kamuya açık REST servisi'}}:null;
  // Keep legacy geocode/coordinate evidence separately. API remains primary; previous exact user corrections not silently discarded.
  const retainedManual=p?.registrySource==='epdk-rest'&&p.location?.source==='manual'&&M.valid(p.location.coordinate)&&JSON.stringify(p.apiCoordinate)===JSON.stringify(s.apiCoordinate)&&M.norm(p.address)===M.norm(s.address)&&M.norm(p.name)===M.norm(s.name)&&p.operatorLicense===s.operatorLicense&&p.service===s.service; if(retainedManual)location=p.location;const previousLocation=!retainedManual&&p?.location&&p.location.source!=='epdk-rest'?p.location:p?.previousLocation||null;
  out.set(k,{...p,...s,location,previousLocation,geoReview:p?.geoReview||null,acceptedAt:p?.acceptedAt||now,seenAt:now,apiRetrievedAt:retrievedAt,missing:false});
 }
 if(complete)for(const [k,s] of prev)if(!incoming.has(k)){out.set(k,{...s,missing:true});missing++;}
 // A socket moved to a new station must never appear twice as active. Unseen old rows remain but are held for review.
 const activeOwners=new Map();for(const s of rows)for(const x of s.sockets)activeOwners.set(id(x.id),id(s.id));
 let held=0;for(const [k,s] of out)if(!incoming.has(k)&&!s.missing&&s.sockets.some(x=>activeOwners.has(id(x.id))&&activeOwners.get(id(x.id))!==k)){out.set(k,{...s,missing:true});held++;}
 const h={at:now,source:'epdk-rest',file,retrievedAt,files:1,received:rows.length,duplicates:0,added,changed,unchanged,missing,held,complete,expected:complete?rows.length:null,...summary(rows)};
 return {rows:[...out.values()],history:[h,...(old?.history||[])].slice(0,100)};
}
const api={isEnvelope,parse,merge,summary,province};if(typeof module==='object'&&module.exports)module.exports=api;else root.TOSUNEpdkRest=api;
})(typeof window!=='undefined'?window:globalThis);
