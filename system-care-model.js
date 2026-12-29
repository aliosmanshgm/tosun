/* TOSUN Bakım ve Sistem Yönetimi 1.0. No vehicle or network commands. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNSystemCare=api;})(globalThis,function(){
'use strict';
const VERSION='1.0', OFFICIAL='https://trumore-cdn.togg.cloud/T10X_Kullanici_El_Kitabi_TR_TR.pdf#page=127', MANUAL='https://www.togg.com.tr/digital-user-manual';
const steps=[
 ['park','Hazırlık','Güvenli yerde durdum, P konumuna aldım ve şarjı sonlandırıp bağlantıyı ayırdım.'],
 ['evidence','Hazırlık','Uyarıları, varsa DTC kodlarını ve koşullarını işlemden önce kaydettim.'],
 ['safe','Hazırlık','Kritik fren, direksiyon, hava yastığı, yüksek voltaj veya başka güvenlik uyarısı yok; yazılım kurulumu devam etmiyor.']
];
const end=[['verify','Son kontrol','Göstergeyi ve araç işlevlerini kontrol ettim; uyarı kaybolsa bile arızanın onarıldığını varsaymadım.']];
const guides={
 ecu:{title:'ECU / yazılım sıfırlama',source:'Resmî üretici talimatı · T10X El Kitabı §6.9.5, s.127',description:'Üretici tüm ECU’ların yazılım sıfırlaması için bekleme veya aksesuar modu şartını belirtir. Bu işlem DTC silme veya fabrika ayarlarına dönme değildir.',steps:[...steps,['mode','Üretici talimatı','Aracın bekleme ya da aksesuar modunda olduğunu doğruladım.'],['menu','Üretici talimatı','Kontrol ekranında Ana Sayfa → Menü → Araç → 2. sayfa → Sistem Bilgileri → Daha Fazla yolunu izledim. Sürüm farklıysa güncel el kitabını kontrol ettim.'],['reset','Üretici talimatı','Yazılım sıfırlama işlevini seçtim ve aracın kapanmasını bekledim.'],['wake','Üretici talimatı','Araç kapandıktan sonra Start/Stop veya kumandanın kilit açma düğmesi ile uyandırdım.'],...end]},
 dtc:{title:'DTC sıfırlama / servis doğrulaması',source:'Kullanıcı deneyimi · resmî DTC silme talimatı doğrulanmadı',description:'Kullanıcı bildirimlerinde Sistem Bilgileri / Yazılım Sürümleri civarında ayrı bir DTC seçeneği olduğu belirtiliyor. Bu seçenek ve menü yolu 2.2.0 için üretici belgesinden doğrulanamadı. Servis teyidi olmadan kod silmeyin; kodlar teşhis için gerekli olabilir.',steps:[...steps,['consult','Servis teyidi','Yetkili servis, mevcut yazılım sürümümde DTC temizleme yapılabileceğini ve doğru yöntemi doğruladı.'],['locate','Kullanıcı deneyimi (doğrulanmamış)','Araç ekranında servisin tarif ettiği seçeneği doğruladım; seçenek yoksa işlem yapmadım.'],['follow','Servis yönlendirmesi','Yetkili servisin bu araç için verdiği yöntemi uyguladım; belgesiz veya gizli teşhis menüsü kullanmadım.'],...end]},
 update:{title:'Yazılım güncelleme kaydı',source:'Kişisel kayıt · üretici sürüm notları esas',description:'Her güncellemeden sonra DTC veya ECU sıfırlaması gerekmez. Yalnızca başarıyla tamamlanmış güncellemeleri ve gözlemleri kaydedin.',steps:[['notes','Kişisel kontrol','Üretici sürüm notlarını okudum.'],['confirmed','Kişisel kontrol','Araçta güncellemenin tamamlandığını ve görüntülenen sürümü doğruladım.'],...end]}
};
const results={clear:'Uyarı gözlenmedi',partial:'Uyarı kısmen devam ediyor',persistent:'Uyarı devam ediyor',recorded:'Sadece kayıt / gözlem',stopped:'İşlem yapılmadı / durduruldu'};
const text=(v,max=2000)=>typeof v==='string'?v.slice(0,max):'';
function records(data){return Array.isArray(data?.records)?data.records.filter(r=>r&&typeof r==='object'&&typeof r.id==='string'&&Object.hasOwn(guides,r.kind)):[]}
function read(data){return [...records(data)].sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')))}
function newRecord(kind,{id,now=new Date().toISOString(),version='',odo}={}){
 if(!Object.hasOwn(guides,kind)||!id)throw Error('İşlem türü veya kimlik geçersiz.');
 return {id,kind,guideVersion:VERSION,createdAt:now,updatedAt:now,status:'draft',version:text(version,60),...(Number.isFinite(odo)&&odo>=0?{odo}:{}),reason:'',before:'',notes:'',result:'',checked:{}};
}
function progress(r){const s=guides[r.kind]?.steps||[];return {done:s.filter(([id])=>r.checked?.[id]===true).length,total:s.length}}
function edit(r,values,now=new Date().toISOString()){
 if(r.status!=='draft')throw Error('Sonlandırılan kayıt değiştirilemez.');
 const checked={}; for(const [id] of guides[r.kind].steps)if(values.checked?.[id]===true)checked[id]=true;
 const critical=r.kind!=='update'&&values.critical===true;
 // Prevent operative steps being marked without basic safety and service confirmation.
 if(r.kind!=='update'&&(critical||!steps.every(([id])=>checked[id])))for(const [id] of guides[r.kind].steps.slice(3))delete checked[id];
 if(r.kind==='dtc'&&!checked.consult){delete checked.locate;delete checked.follow;delete checked.verify;}
 const out={...r,version:text(values.version,60).trim(),reason:text(values.reason),before:text(values.before),notes:text(values.notes),result:Object.hasOwn(results,values.result)?values.result:'',checked,critical,updatedAt:now};
 if(values.odo===''||values.odo==null){delete out.odo;}else{const odo=Number(values.odo);if(!Number.isFinite(odo)||odo<0||!Number.isInteger(odo))throw Error('Kilometre geçerli bir tam sayı olmalıdır.');out.odo=odo;}
 return out;
}
function finish(r,now=new Date().toISOString()){
 if(r.status!=='draft')throw Error('İşlem zaten sonlandırılmış.');
 if(!r.version?.trim())throw Error('Araç yazılım sürümü gerekli.');
 if(r.result==='stopped')return {...r,status:'aborted',updatedAt:now,finishedAt:now};
 if(r.critical)throw Error('Kritik uyarı varken sıfırlama yapılmamalıdır; durduruldu olarak kaydedin.');
 const p=progress(r);if(p.done!==p.total)throw Error('Tüm kontrol adımlarını tamamlayın veya işlemi durduruldu olarak kaydedin.');
 if(!Object.hasOwn(results,r.result))throw Error('İşlem sonucunu seçin.');
 return {...r,status:'complete',updatedAt:now,finishedAt:now};
}
function put(data,r){const rows=Array.isArray(data?.records)?data.records:[];return {...(data||{}),records:[...rows.filter(x=>x?.id!==r.id),r]}}
function latestVersion(data){return read(data).find(r=>r.status==='complete'&&r.version)?.version||''}
return {VERSION,OFFICIAL,MANUAL,guides,results,read,newRecord,progress,edit,finish,put,latestVersion};
});
