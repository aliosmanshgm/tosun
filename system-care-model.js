/* TOSUN Bakım ve Sistem Yönetimi 1.2. No vehicle or network commands. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNSystemCare=api;})(globalThis,function(){
'use strict';
const VERSION='1.2', OFFICIAL='https://trumore-cdn.togg.cloud/T10X_Kullanici_El_Kitabi_TR_TR.pdf#page=127', MANUAL='https://www.togg.com.tr/digital-user-manual';
const steps=[
 ['park','Hazırlık','Güvenli yerde durdum, P konumuna aldım ve şarjı sonlandırıp bağlantıyı ayırdım.'],
 ['evidence','Hazırlık','Uyarıları, varsa DTC kodlarını ve koşullarını işlemden önce kaydettim.'],
 ['safe','Hazırlık','Kritik fren, direksiyon, hava yastığı, yüksek voltaj veya başka güvenlik uyarısı yok; yazılım kurulumu devam etmiyor.']
];
const end=[['verify','Son kontrol','Göstergeyi ve araç işlevlerini kontrol ettim; uyarı kaybolsa bile arızanın onarıldığını varsaymadım.']];
const guides={
 ecu:{title:'ECU / yazılım sıfırlama',source:'Resmî üretici talimatı · T10X El Kitabı §6.9.5, s.127',description:'Üretici tüm ECU’ların yazılım sıfırlaması için bekleme veya aksesuar modu şartını belirtir. Bu işlem DTC silme veya fabrika ayarlarına dönme değildir.',steps:[...steps,['mode','Üretici talimatı','Aracın bekleme ya da aksesuar modunda olduğunu doğruladım.'],['menu','Üretici talimatı','Kontrol ekranında Ana Sayfa → Menü → Araç → 2. sayfa → Sistem Bilgileri → Daha Fazla yolunu izledim. Sürüm farklıysa güncel el kitabını kontrol ettim.'],['reset','Üretici talimatı','Yazılım sıfırlama işlevini seçtim ve aracın kapanmasını bekledim.'],['wake','Üretici talimatı','Araç kapandıktan sonra Start/Stop veya kumandanın kilit açma düğmesi ile uyandırdım.'],...end]},
 dtc:{title:'DTC sıfırlama – adım adım',source:'Kullanıcı deneyimi · RESMÎ ÜRETİCİ TALİMATI DEĞİLDİR',description:'T10X kullanıcı rehberlerinde bildirilen menü yolu ve düğmeler aşağıdadır. 2.2.0 sürümünde birebir doğrulanmış değildir; adlar veya menü konumu değişebilir. Kodları silmeden önce kaydedin ve servis teyidi alın. Seçenek farklıysa veya yoksa durun; gizli menü, OBD veya başka sıfırlama yoluna geçmeyin. Bir kez uygulama dışında tekrarlı DTC sıfırlama önerilmez. ECU yeniden başlatma yalnız servis yönlendirmesi varsa ayrı bir işlemdir.',sources:[['Togg Rehber – kullanıcı deneyimi','https://toggrehber.com/rehber/dtc-sifirlama-ariza-kodu-temizleme'],['Şarj Hattı – kullanıcı forumu','https://www.sarjhatti.com/konular/togg-resetleme-t10x-yeniden-baslatma-nasil-yapilir.261/'],['Araç Trafik – üçüncü taraf rehber','https://www.aractrafik.com.tr/togg-t10x-dtc-sifirlama/']],steps:[...steps,
 ['consult','Güvenlik / servis teyidi','Yetkili servis mevcut yazılım sürümümde arıza kodu temizliğinin uygun olduğunu ve yöntemini doğruladı.'],
 ['mode','Hazırlık','P konumunda, araç hareketsizken fren pedalına basmadan Start/Stop ile aksesuar moduna geçtim; ekranda modu doğruladım.'],
 ['home','Menüye erişim','Orta kontrol ekranındaki Ana Sayfa ekranını açtım.'],
 ['menu','Menüye erişim','Menü düğmesine (üç çizgi simgesi; bazı sürümlerde Ayarlar) dokundum.'],
 ['vehicle','Menüye erişim','Araç sekmesini açtım; eski arayüzde Genel adıyla görünebilir.'],
 ['info','Menüye erişim','Sistem Bilgileri bölümünü açtım; gerekiyorsa Araç menüsünün ikinci sayfasına geçtim.'],
 ['more','Menüye erişim','Daha Fazla seçeneğini açtım; bazı sürümlerde Yazılım Sürümleri / Versiyonları ekranında bulunabilir.'],
 ['locate','DTC temizleme','DTC Sıfırla düğmesini (bazı kullanıcı bildirimlerinde Diagnostik Kontrolü) gördüm ve servisin tarif ettiği işlevle aynı olduğunu doğruladım. Yoksa veya farklıysa bu kutuyu işaretlemeden durun.'],
 ['press','DTC temizleme','Servis teyidine uygun DTC Sıfırla düğmesine bir kez dokundum.'],
 ['confirm','DTC temizleme','Onay penceresindeki açıklamayı okudum. DTC temizliğini açıkça doğruluyorsa Evet / Onayla düğmesini seçtim; farklı işlem yazıyorsa iptal edin ve bu kutuyu işaretlemeden durun.'],
 ['wait','DTC temizleme','İşlemin bitmesini ve düğmelerin yeniden etkinleşmesini bekledim; tekrar tekrar sıfırlamadım.'],
 ['restart','İsteğe bağlı ECU yeniden başlatma','Servis ayrıca ECU yeniden başlatmasını önerdiyse Yeniden Başlat / Cihazı Yeniden Başlat veya Yazılım Sıfırlama düğmesini seçtim; açıklamada kontrol ünitelerinin yeniden başlatıldığını doğrulayıp Evet / Onayla dedim. Önerilmediyse bu ayrı işlemi atladım.'],
 ['wake','İsteğe bağlı ECU yeniden başlatma','Yeniden başlatma yapıldıysa araç tamamen kapandıktan sonra Start/Stop veya kumandanın kilit açma düğmesiyle uyandırdım. Yapılmadıysa bu adımı atladım.'],
 ...end]},
 update:{title:'Yazılım güncelleme kaydı',source:'Kişisel kayıt · üretici sürüm notları esas',description:'Her güncellemeden sonra DTC veya ECU sıfırlaması gerekmez. Yalnızca başarıyla tamamlanmış güncellemeleri ve gözlemleri kaydedin.',steps:[['notes','Kişisel kontrol','Üretici sürüm notlarını okudum.'],['confirmed','Kişisel kontrol','Araçta güncellemenin tamamlandığını ve görüntülenen sürümü doğruladım.'],...end]}
};
// Preserve the v1.1 definition for completed/aborted records.
const legacyDtc11=guides.dtc;
guides.dtc={...legacyDtc11,description:'T10X kullanıcı rehberlerinde bildirilen menü yolu ve düğmeler aşağıdadır. 2.2.0 sürümünde birebir doğrulanmış değildir; adlar veya menü konumu değişebilir. Kodları silmeden önce kaydedin; tereddüt halinde yetkili servise danışılması önerilir, ancak servis teyidi kontrol listesinin zorunlu adımı değildir. Seçenek farklıysa veya yoksa durun; gizli menü, OBD veya başka sıfırlama yoluna geçmeyin. Tekrarlı DTC sıfırlama önerilmez. ECU yeniden başlatma isteğe bağlı ayrı bir işlemdir.',steps:legacyDtc11.steps.filter(([id])=>id!=='consult').map(([id,group,label])=>[id,group,id==='locate'?'DTC Sıfırla düğmesini (bazı kullanıcı bildirimlerinde Diagnostik Kontrolü) gördüm ve ekrandaki açıklamanın arıza kodu temizliğiyle ilgili olduğunu doğruladım. Yoksa veya farklıysa bu kutuyu işaretlemeden durun.':id==='press'?'DTC Sıfırla düğmesine bir kez dokundum.':id==='restart'?'ECU yeniden başlatmaya ihtiyaç varsa, güvenli ön koşullar devam ederken resmî ECU rehberine uygun Yeniden Başlat / Yazılım Sıfırlama düğmesini seçtim. Açıklamayı doğruladım. Gerek yoksa bu ayrı işlemi atladım.':label])};
const legacyDtc={title:'DTC sıfırlama / servis doğrulaması',source:'Kullanıcı deneyimi · resmî DTC silme talimatı doğrulanmadı',description:'Kullanıcı bildirimlerinde Sistem Bilgileri / Yazılım Sürümleri civarında ayrı bir DTC seçeneği olduğu belirtiliyor. Bu seçenek ve menü yolu 2.2.0 için üretici belgesinden doğrulanamadı. Servis teyidi olmadan kod silmeyin; kodlar teşhis için gerekli olabilir.',steps:[...steps,['consult','Servis teyidi','Yetkili servis, mevcut yazılım sürümümde DTC temizleme yapılabileceğini ve doğru yöntemi doğruladı.'],['locate','Kullanıcı deneyimi (doğrulanmamış)','Araç ekranında servisin tarif ettiği seçeneği doğruladım; seçenek yoksa işlem yapmadım.'],['follow','Servis yönlendirmesi','Yetkili servisin bu araç için verdiği yöntemi uyguladım; belgesiz veya gizli teşhis menüsü kullanmadım.'],...end]};
const results={clear:'Uyarı gözlenmedi',partial:'Uyarı kısmen devam ediyor',persistent:'Uyarı devam ediyor',recorded:'Sadece kayıt / gözlem',stopped:'İşlem yapılmadı / durduruldu'};
const text=(v,max=2000)=>typeof v==='string'?v.slice(0,max):'';
function records(data){return Array.isArray(data?.records)?data.records.filter(r=>r&&typeof r==='object'&&typeof r.id==='string'&&Object.hasOwn(guides,r.kind)):[]}
function readHistory(data){return [...records(data)].sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')))}
function read(data){return readHistory(data).map(upgradeDraft)}
function newRecord(kind,{id,now=new Date().toISOString(),version='',odo}={}){
 if(!Object.hasOwn(guides,kind)||!id)throw Error('İşlem türü veya kimlik geçersiz.');
 return {id,kind,guideVersion:VERSION,createdAt:now,updatedAt:now,status:'draft',version:text(version,60),...(Number.isFinite(odo)&&odo>=0?{odo}:{}),reason:'',before:'',notes:'',result:'',checked:{}};
}
function guideFor(r){return r?.kind==='dtc'?(r.guideVersion==='1.0'?legacyDtc:r.guideVersion==='1.1'?legacyDtc11:guides.dtc):guides[r?.kind]}
function upgradeDraft(r){
 if(r?.kind!=='dtc'||r.status!=='draft'||!['1.0','1.1'].includes(r.guideVersion))return r;
 const next={...r,guideVersion:VERSION,previousGuideVersion:r.guideVersion,checked:{}};
 // v1.0 only has equivalent preparation steps; v1.1 has all current step IDs.
 const allowed=r.guideVersion==='1.0'?steps.map(([id])=>id):guides.dtc.steps.map(([id])=>id);
 for(const id of allowed)if(r.checked?.[id]===true&&stepEnabled(next,id,next.checked))next.checked[id]=true;
 return next;
}
function stepEnabled(r,id,checked=r.checked||{}){
 const g=guideFor(r),index=g?.steps.findIndex(([key])=>key===id)??-1;
 if(index<0)return false;
 if(r.kind==='update')return true;
 if(index<steps.length)return true;
 if(r.critical||!steps.every(([key])=>checked[key]===true))return false;
 if(r.kind!=='dtc')return true;
 if(r.guideVersion==='1.0')return id==='consult'||checked.consult===true;
 return g.steps.slice(0,index).every(([key])=>checked[key]===true);
}
function progress(r){const s=guideFor(r)?.steps||[];return {done:s.filter(([id])=>r.checked?.[id]===true).length,total:s.length}}
function edit(r,values,now=new Date().toISOString()){
 if(r.status!=='draft')throw Error('Sonlandırılan kayıt için düzenleme modu kullanılmalıdır.');
 return editFields(upgradeDraft(r),values,now);
}
function editFields(r,values,now=new Date().toISOString()){
 const critical=r.kind!=='update'&&values.critical===true;
 const checked={};
 // Validate each step in order; removing an earlier prerequisite clears later marks.
 for(const [id] of guideFor(r).steps)if(values.checked?.[id]===true&&stepEnabled({...r,critical},id,checked))checked[id]=true;
 const out={...r,version:text(values.version,60).trim(),reason:text(values.reason),before:text(values.before),notes:text(values.notes),result:Object.hasOwn(results,values.result)?values.result:'',checked,critical,updatedAt:now};
 if(values.odo===''||values.odo==null){delete out.odo;}else{const odo=Number(values.odo);if(!Number.isFinite(odo)||odo<0||!Number.isInteger(odo))throw Error('Kilometre geçerli bir tam sayı olmalıdır.');out.odo=odo;}
 return out;
}
function finish(r,now=new Date().toISOString()){
 if(r.status!=='draft')throw Error('İşlem zaten sonlandırılmış.');
 r=upgradeDraft(r);
 if(!r.version?.trim())throw Error('Araç yazılım sürümü gerekli.');
 if(r.result==='stopped')return {...r,status:'aborted',updatedAt:now,finishedAt:now};
 if(r.critical)throw Error('Kritik uyarı varken sıfırlama yapılmamalıdır; durduruldu olarak kaydedin.');
 const p=progress(r);if(p.done!==p.total)throw Error('Tüm kontrol adımlarını tamamlayın veya işlemi durduruldu olarak kaydedin.');
 if(!Object.hasOwn(results,r.result))throw Error('İşlem sonucunu seçin.');
 return {...r,status:'complete',updatedAt:now,finishedAt:now};
}
// Historical corrections preserve the original guide, ID and operation timestamps.
function previewRevision(r,values,now=r.updatedAt){
 if(!['complete','aborted'].includes(r.status))throw Error('Sonlandırılmış kayıt bulunamadı.');
 return editFields(r,values,now);
}
function revise(r,values,now=new Date().toISOString()){
 const next=previewRevision(r,values,now);
 if(!next.version?.trim())throw Error('Araç yazılım sürümü gerekli.');
 if(!Object.hasOwn(results,next.result))throw Error('İşlem sonucunu seçin.');
 const status=next.result==='stopped'?'aborted':'complete';
 if(status==='complete'){
  if(next.critical)throw Error('Kritik güvenlik uyarısı varken tamamlandı olarak kaydedilemez.');
  const p=progress(next);if(p.done!==p.total)throw Error('Tamamlandı olarak kaydetmek için tüm kontrol adımlarını tamamlayın veya durduruldu sonucunu seçin.');
 }
 return {...next,status,updatedAt:now};
}
function reviseRecord(data,id,expected,values,now=new Date().toISOString()){
 const rows=Array.isArray(data?.records)?data.records:[];
 const matches=rows.filter(x=>x?.id===id);
 if(matches.length!==1||JSON.stringify(matches[0])!==JSON.stringify(expected))throw Error('Kayıt bu sırada değişti veya silindi. Yeniden açıp düzenleyin.');
 const next=revise(matches[0],values,now);
 return {...data,records:rows.map(x=>x?.id===id?next:x)};
}
function put(data,r){const rows=Array.isArray(data?.records)?data.records:[];return {...(data||{}),records:[...rows.filter(x=>x?.id!==r.id),r]}}
function removeRecord(data,id){
 const rows=Array.isArray(data?.records)?data.records:[];
 const matches=rows.filter(x=>x?.id===id);
 if(matches.length!==1||!Object.hasOwn(guides,matches[0].kind))throw Error('Benzersiz işlem kaydı bulunamadı. Başka kayıtlar silinmedi.');
 return {...(data||{}),records:rows.filter(x=>x?.id!==id)};
}
function latestVersion(data){return read(data).find(r=>r.status==='complete'&&r.version)?.version||''}
return {VERSION,OFFICIAL,MANUAL,guides,guideFor,stepEnabled,results,read,readHistory,upgradeDraft,newRecord,progress,edit,finish,previewRevision,revise,reviseRecord,put,removeRecord,latestVersion};
});
