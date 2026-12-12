/* TOSUN 0.18.1 - single-user Realtime Database guarded synchronization.
   All app writes use RTDB transactions (compare exact canonical base) rather than blind set().
   Never overwrite a different device's work silently. Keep recovery snapshots outside appData.
*/
import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut,setPersistence,browserLocalPersistence} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import {getDatabase,ref,get,set,runTransaction,onValue} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-database.js';

const $=id=>document.getElementById(id);
const ui={pill:$('cloudStatusPill'),badge:$('cloudStatusBadge'),message:$('cloudSetupMessage'),form:$('cloudAuthForm'),email:$('cloudEmail'),password:$('cloudPassword'),gate:$('authGate'),shell:$('appShell'),gateMessage:$('authGateMessage'),signout:$('cloudSignOutBtn'),info:$('cloudUserInfo'),upload:$('cloudUploadBtn'),download:$('cloudDownloadBtn'),conflict:$('syncConflictPanel'),conflictText:$('syncConflictText'),exportLocal:$('syncExportLocal'),chooseRemote:$('syncChooseRemote'),chooseLocal:$('syncChooseLocal'),recoverList:$('cloudRecoveryList'),recoverRefresh:$('cloudRecoveryRefresh'),recoverDownload:$('cloudRecoveryDownload'),recoverRestore:$('cloudRecoveryRestore')};
const safe=window.TOSUNDataSafety;
let auth=null,rtdb=null,user=null,dataRef=null,recoveryRef=null,unsub=null,ready=false;
let baseline=null,baselineTag='',dirty=false,conflict=false,writing=false,writeTimer=null,session=0,lastBackupDate='';
const baseKey=uid=>`tosun_synced_base_v1_${uid}`;
const localData=()=>window.T10XApp?.getData?.()||null;
const meaningful=d=>Boolean(window.T10XApp?.hasMeaningfulData?.()||d?.meta?.updatedAt);
const same=(a,b)=>safe?.same(a,b)??JSON.stringify(a)===JSON.stringify(b);
const signature=d=>safe?.fingerprint(d)||JSON.stringify(d);
function configured(){return Boolean(firebaseConfig?.apiKey&&firebaseConfig?.authDomain&&firebaseConfig?.databaseURL&&firebaseConfig?.projectId&&firebaseConfig?.appId);}
function friendly(err){const code=err?.code||'';return ({'auth/invalid-credential':'E-posta veya şifre hatalı.','auth/network-request-failed':'Ağ bağlantısı kurulamadı.','auth/unauthorized-domain':'Firebase yetkili alan adlarını kontrol edin.','PERMISSION_DENIED':'Realtime Database erişim kuralları işlemi reddetti.'})[code]||err?.message||'Bilinmeyen bağlantı sorunu.';}
function status(mode,label,detail=''){if(ui.pill){ui.pill.textContent=`Bulut: ${label}`;ui.pill.className=`cloud-pill ${mode}`;}if(ui.badge){ui.badge.textContent=label;ui.badge.className=`badge ${mode==='online'?'good':mode==='error'?'bad':mode==='connecting'?'info':'neutral'}`;}if(detail&&ui.info)ui.info.textContent=detail;}
function message(text,error=false){if(ui.message){ui.message.textContent=text;ui.message.className=error?'info-box danger-box':'info-box';}}
function setGate(locked,text='',error=false){if(ui.gate)ui.gate.hidden=!locked;if(ui.shell)ui.shell.hidden=locked;document.body.classList.toggle('auth-locked',locked);if(text&&ui.gateMessage){ui.gateMessage.textContent=text;ui.gateMessage.className=`auth-message${error?' error':''}`;}}
function userUi(){const enabled=!!user&&ready;if(ui.upload)ui.upload.disabled=!enabled||writing;if(ui.download)ui.download.disabled=!enabled||writing;if(ui.signout)ui.signout.hidden=!user;if(ui.info&&!enabled)ui.info.textContent=user?'Bulut kontrol ediliyor…':'Oturum kapalı.';}
function setBaseline(data){baseline=data?structuredClone(data):null;baselineTag=signature(data);try{if(user)localStorage.setItem(baseKey(user.uid),baselineTag);}catch{/* best effort */}}
function storedBase(){try{return localStorage.getItem(baseKey(user.uid))||'';}catch{return '';}}
function applyRemote(data){if(!data)return;window.T10XApp?.replaceData?.(data,{emit:false});setBaseline(data);dirty=false;conflict=false;showConflict(false);}
function showConflict(visible,detail=''){if(ui.conflict)ui.conflict.hidden=!visible;if(ui.conflictText&&detail)ui.conflictText.textContent=detail;if(visible){status('error','Çakışma','Yerel ve bulut kopyaları farklı. Otomatik yazma durduruldu.');message('Veri çakışması algılandı. Hiçbir kayıt otomatik silinmedi. Ayarlar > Firebase bölümündeki seçimleri kullanın.',true);} }
function markConflict(remote,detail){conflict=true;dirty=true;clearTimeout(writeTimer);showConflict(true,detail||'Başka cihazdaki veri değişti veya bu cihazda henüz buluta kaydedilmemiş değişiklik var. Önce JSON yedeği alın.');if(remote)baseline=structuredClone(remote);/* Marker is deliberately NOT advanced: a divergent remote is not an accepted base. */}
function downloadData(filename,data){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
function backupLocal(reason,force=false){return safe?.captureLocal(localData(),{reason,force})||false;}
function freezeForError(err){status('error','Kaydedilemedi',friendly(err));message(`Buluta kaydetme tamamlanamadı: ${friendly(err)}. Yerel veriniz cihazda duruyor. Tekrar denemek için “Bu Cihazdaki Veriyi Buluta Gönder” düğmesini kullanın.`,true);}
// Daily Firebase recovery records never live under appData, so appData replacements cannot erase them.
async function backupRemote(data,{force=false,reason='automatic'}={}){
  if(!data||!recoveryRef)return true;
  const token=session,day=new Date(Date.now()+10800000).toISOString().slice(0,10).replace(/-/g,'');
  if(!force&&lastBackupDate===day)return true;
  const key=force?`manual_${Date.now()}_${Math.random().toString(36).slice(2,7)}`:`daily_${day}`;
  const location=ref(rtdb,`users/${user.uid}/recovery/${key}`);
  const snapshot={createdAt:new Date().toISOString(),reason,sourceVersion:data.meta?.schemaVersion||null,data};
  if(force)await set(location,snapshot);
  else await runTransaction(location,current=>current===null?snapshot:undefined,{applyLocally:false});
  if(token!==session)return false;
  if(!force)lastBackupDate=day;
  return true;
}
async function commitGuarded(candidate,expected,{backup=true,forceBackup=false}={}){
  const token=session,target=dataRef;
  // Backing up old cloud data before any write is required for the first daily save and manual replacements.
  if(backup&&expected)await backupRemote(expected,{force:forceBackup,reason:forceBackup?'before-manual-overwrite':'before-first-daily-change'});
  if(token!==session||!target)return null;
  const expectedSerial=safe.serialize(expected);
  const result=await runTransaction(target,current=>{
    if(token!==session)return undefined;
    if(safe.serialize(current)!==expectedSerial)return undefined;
    return safe.proposeWrite(current,expected,candidate);
  },{applyLocally:false});
  return result.committed?result.snapshot.val():null;
}
async function flush(){
  if(!user||!ready||conflict||writing||!dirty)return;
  const token=session;writing=true;userUi();status('connecting','Kaydediliyor');
  const candidate=localData(),expected=baseline?structuredClone(baseline):null;
  try{
    const written=await commitGuarded(candidate,expected);
    if(token!==session)return;
    if(!written){const latest=await get(dataRef);if(token!==session)return;markConflict(latest.exists()?latest.val():null,'Bu cihaz değişiklik yaparken bulut başka bir cihazdan güncellendi. Otomatik üzerine yazma engellendi.');return;}
    setBaseline(written);
    if(same(localData(),candidate)){applyRemote(written);status('online','Senkron','Veriler güvenli işlemle buluta kaydedildi.');message('Son değişiklik Firebase’e kaydedildi.');}
    else{dirty=true;status('connecting','Sırada','Bu sırada yeni kayıtlar girildi; sıradaki değişiklikler gönderilecek.');}
  }catch(err){if(token===session){dirty=true;freezeForError(err);}}
  finally{if(token===session){writing=false;userUi();if(dirty&&!conflict&&ready&&!writeTimer)schedule();}}
}
function schedule(){clearTimeout(writeTimer);writeTimer=setTimeout(()=>{writeTimer=null;flush();},650);}
async function reconcile(){
  const token=session,snap=await get(dataRef);if(token!==session)return;
  const cloud=snap.exists()?snap.val():null,local=localData(),stored=storedBase();
  const decision=safe.initialDecision(local,cloud,stored,meaningful(local));
  if(decision==='seed'){setBaseline(null);dirty=true;return;}
  if(decision==='receive'){backupLocal('Bulut sürümü alınmadan önce');applyRemote(cloud);message('Buluttaki güncel kayıtlar hazır.');return;}
  if(decision==='upload'){setBaseline(cloud);dirty=true;message('Bu cihazdaki çevrimdışı değişiklikler güvenli olarak buluta gönderilecek.');return;}
  markConflict(cloud,'Bu cihaz ile bulutta farklı veriler var. Hangi kopyanın korunacağına siz karar vereceksiniz. Otomatik birleştirme yapılmadı.');
}
async function connect(next){
  if(user?.uid===next.uid&&ready)return;
  window.TOSUNLogoSync?.stop();const token=++session;ui.recoverList?.replaceChildren?.();clearTimeout(writeTimer);writeTimer=null;if(unsub)unsub();unsub=null;
  user=next;dataRef=ref(rtdb,`users/${user.uid}/appData`);recoveryRef=ref(rtdb,`users/${user.uid}/recovery`);
  baseline=null;ready=false;dirty=false;conflict=false;writing=false;lastBackupDate='';showConflict(false);userUi();setGate(true,'Bulut verileri güvenli şekilde karşılaştırılıyor…');status('connecting','Bağlanıyor');
  try{
    await reconcile();if(token!==session)return;
    ready=true;userUi();window.TOSUNLogoSync?.start(user.uid);setGate(false);if(!conflict){status('online',dirty?'Bekliyor':'Senkron');if(dirty)schedule();}
    unsub=onValue(dataRef,snap=>{
      if(token!==session||!ready||writing)return;
      const incoming=snap.exists()?snap.val():null;
      if(safe.serialize(incoming)===safe.serialize(baseline))return;
      if(conflict)return; // Never silently replace local data during a conflict.
      if(dirty){markConflict(incoming,'Yerel değişiklikler henüz yüklenmeden bulutta farklı bir sürüm oluştu. Otomatik aktarım durduruldu.');return;}
      if(incoming){backupLocal('Buluttan yeni veri alınmadan önce');applyRemote(incoming);status('online','Senkron','Başka cihazdaki değişiklik güvenle alındı.');}
      else markConflict(null,'Bulut veri kaydı silinmiş görünüyor; yerel kopya korunuyor.');
    },err=>{if(token===session)freezeForError(err)});
  }catch(err){if(token!==session)return;ready=false;userUi();setGate(true,`Buluta erişim başarısız: ${friendly(err)}`,true);freezeForError(err);}
}
// EPVYS data lives outside appData and vehicle recovery snapshots.
// Publish immutable chunks first, then atomically switch the small active manifest.
window.TOSUNEpvysRemote={
  uid(){return ready&&user?user.uid:null;},
  async manifest(){if(!ready||!user)throw Error('Firebase oturumu hazır değil.');return (await get(ref(rtdb,`users/${user.uid}/epvysRegistry/active`))).val();},
  watch(callback,onError){if(!ready||!user)throw Error('Firebase oturumu hazır değil.');return onValue(ref(rtdb,`users/${user.uid}/epvysRegistry/active`),s=>callback(s.val()),onError);},
  watchAutomation(callback,onError){if(!ready||!user)throw Error('Firebase oturumu hazır değil.');return onValue(ref(rtdb,`users/${user.uid}/epvysRegistry/automation/status`),s=>callback(s.val()),onError);},
  async download(m){const uid=this.uid(),token=session;if(!uid||!m||!/^v_[a-zA-Z0-9_-]+$/.test(m.rev)||!Number.isInteger(m.chunks)||m.chunks<0||m.chunks>2000)throw Error('Geçersiz EPVYS bulut sürümü.');const base=`users/${uid}/epvysRegistry/versions/${m.rev}`,parts=[];for(let i=0;i<m.chunks;i+=4){if(token!==session)throw Error('Oturum değişti.');const batch=await Promise.all(Array.from({length:Math.min(4,m.chunks-i)},(_,j)=>get(ref(rtdb,`${base}/chunks/p${i+j}`))));parts.push(...batch.map(x=>x.val()));}const h=(await get(ref(rtdb,`${base}/history`))).val();if(token!==session)throw Error('Oturum değişti.');return window.TOSUNEpvysCloud.unpack(m,parts,h);},
  async publish(db,expected,progress){const uid=this.uid(),token=session;if(!uid)throw Error('Firebase oturumu hazır değil.');const root=`users/${uid}/epvysRegistry`,active=ref(rtdb,root+'/active'),before=(await get(active)).val();if((before?.rev||null)!==(expected||null))throw Error('Bulut sürümü değişti. Yerel veri korunuyor; önce bulut kontrolü yapın.');const packed=window.TOSUNEpvysCloud.pack(db),rev='v_'+Date.now()+'_'+crypto.randomUUID(),base=root+'/versions/'+rev;const check=()=>{if(token!==session||this.uid()!==uid)throw Error('Oturum değişti.');};check();for(let i=0;i<packed.chunks.length;i++){check();await set(ref(rtdb,`${base}/chunks/p${i}`),packed.chunks[i]);progress?.(i+1,packed.chunks.length);}check();await set(ref(rtdb,base+'/history'),packed.history);check();const m={schema:1,rev,chunks:packed.chunks.length,count:packed.count,bytes:packed.bytes,at:new Date().toISOString(),previous:before?.rev||''};const tx=await runTransaction(active,current=>(current?.rev||null)===(expected||null)?m:undefined,{applyLocally:false});if(!tx.committed){await set(ref(rtdb,base),null).catch(()=>{});throw Error('Bulut sürümü değişti. Yerel veri korunuyor.');}check(); // Keep current and immediately preceding immutable versions. Never delete an unpublished version from another device.
  if(before?.previous&&before.previous!==before.rev&&/^v_[a-zA-Z0-9_-]+$/.test(before.previous))await set(ref(rtdb,root+'/versions/'+before.previous),null).catch(()=>{});return m;}
};
// Small independent, authenticated logo library. RTDB transactions merge disjoint brand edits.
window.TOSUNLogoRemote={
  connection(cb,onError){return onValue(ref(rtdb,'.info/connected'),s=>cb(s.val()===true),onError);},
  watch(cb,onError){if(!ready||!user)throw Error('Firebase oturumu hazır değil.');const uid=user.uid,token=session;return onValue(ref(rtdb,`users/${uid}/brandLogos`),s=>{if(token===session&&user?.uid===uid)cb(s.val());},onError);},
  async commit(ops){if(!ready||!user)throw Error('Firebase oturumu hazır değil.');const uid=user.uid,token=session,M=window.TOSUNLogoLibrary,archiveOnly=ops.length===1&&ops[0].mode==='archive',key=archiveOnly?M.id(ops[0].brand):null,location=ref(rtdb,`users/${uid}/brandLogos`+(archiveOnly?'/entries/'+key:''));const result=await runTransaction(location,current=>{if(token!==session||user?.uid!==uid)return undefined;const input=archiveOnly?{schema:1,entries:current?{[key]:current}:{}}:current;const next=M.propose(input,ops);return next===undefined?undefined:JSON.parse(JSON.stringify(archiveOnly?next.entries[key]:next));},{applyLocally:false});if(token!==session||user?.uid!==uid)throw Error('Oturum değişti.');return {committed:result.committed};}
};
function disconnect(){window.TOSUNLogoSync?.stop();++session;ui.recoverList?.replaceChildren?.();clearTimeout(writeTimer);writeTimer=null;if(unsub)unsub();unsub=null;ready=false;dirty=false;writing=false;conflict=false;user=null;baseline=null;dataRef=null;recoveryRef=null;showConflict(false);userUi();setGate(true,'Uygulamayı kullanmak için Firebase hesabınızla giriş yapın.');status('local','Kilitli');}
window.addEventListener('t10x:data-changed',()=>{dirty=true;if(!ready||!user)return;if(conflict){message('Bu cihazda yeni kayıtlar var. Çakışma çözülmeden buluta aktarılmayacak.',true);return;}schedule();});
async function chooseRemote(){
  if(!user||!ready||writing)return;
  const token=session,before=localData(),snap=await get(dataRef);if(token!==session)return;
  if(writing||!same(before,localData()))return message("Kayıtlar değişti. Bulut seçimini yenileyin.",true);
  if(!snap.exists())return message('Bulutta veri yok; indirme işlemi yapılmadı.',true);
  const current=localData();
  backupLocal('Bulut sürümüne geçmeden önce',true);
  downloadData(`TOSUN_yerel_once_${new Date().toISOString().slice(0,10)}.json`,current);
  if(!confirm('Bu cihazdaki mevcut verinin JSON yedeği indirildi. Bulut sürümü kullanılacak ve yerel görünüm değiştirilecek. Onaylıyor musunuz?'))return;
  // Update base only after explicit selection; any cloud changes during fetch are included.
  applyRemote(snap.val());status('online','Senkron');message('Bulut sürümü seçildi. Önceki yerel kopyanın yedeği indirmeye sunuldu.');
}
async function chooseLocal(){
  if(!user||!ready||writing)return;
  const typed=prompt('Buluttaki farklı kayıtları bu cihazdaki kayıtlarla değiştirmek istiyorsanız YEREL yazın. Önce bulut kopyası yedeklenecek.');
  if(typed!=='YEREL')return;
  const token=session;writing=true;userUi();status('connecting','Yedekleniyor');
  try{
    const snap=await get(dataRef),cloud=snap.exists()?snap.val():null;if(token!==session)return;
    backupLocal('Buluta manuel aktarım öncesi',true);
    if(cloud)await backupRemote(cloud,{force:true,reason:'before-explicit-local-overwrite'});
    if(token!==session)return;
    const candidate=localData(),result=await commitGuarded(candidate,cloud,{backup:false});
    if(token!==session)return;
    if(!result){markConflict(null,'Bu işlem sırasında bulut verileri tekrar değişti. Üzerine yazılmadı; yeniden karşılaştırın.');return;}
    setBaseline(result);conflict=false;showConflict(false);
    if(same(localData(),candidate)){applyRemote(result);status('online','Senkron');message('Yerel kopya açık onayınızla aktarıldı. Önceki bulut kopyası kurtarma yedeğinde saklandı.');}
    else{dirty=true;schedule();}
  }catch(err){if(token===session)freezeForError(err);}
  finally{if(token===session){writing=false;userUi();}}
}
async function showRecovery(){
  if(!recoveryRef||!ui.recoverList)return;
  ui.recoverList.replaceChildren(new Option('Yedekler yükleniyor…',''));
  const token=session;try{const snap=await get(recoveryRef);if(token!==session)return;const items=Object.entries(snap.val()||{}).filter(([,v])=>v?.data).sort((a,b)=>String(b[1].createdAt).localeCompare(String(a[1].createdAt))).slice(0,35);ui.recoverList.replaceChildren(new Option(items.length?'Bir yedek seçin':'Henüz bulut yedeği yok',''));for(const [id,b] of items)ui.recoverList.add(new Option(`${b.createdAt?.slice(0,16).replace('T',' ')} · ${b.reason||id}`,id));}
  catch(err){if(token!==session)return;message(`Yedekler listelenemedi: ${friendly(err)}`,true);}
}
async function selectedRecovery(){const token=session,id=ui.recoverList?.value;if(!id||!user)return null;const snap=await get(ref(rtdb,`users/${user.uid}/recovery/${id}`));return token===session&&id===ui.recoverList?.value?snap.val()?.data||null:null;}
async function restoreRecovery(){
  if(writing||dirty||!ready||conflict)return message('Önce bekleyen eşitlemeyi veya veri çakışmasını çözün.',true);
  const token=session,before=localData(),chosen=ui.recoverList?.value;
  const changed=()=>token!==session||chosen!==ui.recoverList?.value||writing||dirty||conflict||!ready||!same(before,localData());
  const data=await selectedRecovery();if(changed())return;if(!data)return message('Geçerli bir yedek seçin.',true);
  if(!confirm('Seçili bulut yedeği bu cihazda açılacak. Önce mevcut yerel ve bulut verisi yedeklenecek. Devam edilsin mi?'))return;
  backupLocal('Kurtarma öncesi',true);
  const current=localData();downloadData(`TOSUN_kurtarma_oncesi_${new Date().toISOString().slice(0,10)}.json`,current);
  const currentSnap=await get(dataRef),cloud=currentSnap.exists()?currentSnap.val():null;
  if(changed())return;
  if(!same(cloud,baseline)){markConflict(cloud,'Bulut verileri değişti. Kurtarma durduruldu.');return;}
  if(cloud)await backupRemote(cloud,{force:true,reason:'before-restore-from-cloud-recovery'});
  if(changed()){if(token===session)message('İşlem sırasında kayıtlar değişti. Kurtarma durduruldu.',true);return;}
  // Never blind-write restored copy; treat it as local, then CAS against freshest cloud.
  setBaseline(cloud);conflict=false;showConflict(false);window.T10XApp.replaceData(data,{emit:false});dirty=true;schedule();message('Seçilen yedek bu cihaza alındı; bulutla güvenli eşitleme başlatıldı.');
}
ui.exportLocal?.addEventListener('click',()=>downloadData(`TOSUN_yerel_${new Date().toISOString().slice(0,10)}.json`,localData()));
ui.chooseRemote?.addEventListener('click',()=>chooseRemote().catch(e=>freezeForError(e)));
ui.chooseLocal?.addEventListener('click',()=>chooseLocal().catch(e=>freezeForError(e)));
ui.recoverRefresh?.addEventListener('click',()=>showRecovery());
ui.recoverDownload?.addEventListener('click',async()=>{try{const d=await selectedRecovery();if(d)downloadData(`TOSUN_bulut_kurtarma_${Date.now()}.json`,d);else message('Önce bir yedek seçin.',true);}catch(e){message(friendly(e),true);}});
ui.recoverRestore?.addEventListener('click',()=>restoreRecovery().catch(e=>freezeForError(e)));
if(!configured()){status('error','Yapılandırma');setGate(true,'Firebase yapılandırması bulunamadı.',true);userUi();}
else try{
  setGate(true,'Oturum kontrol ediliyor…');const app=initializeApp(firebaseConfig);auth=getAuth(app);rtdb=getDatabase(app);await setPersistence(auth,browserLocalPersistence);
  onAuthStateChanged(auth,current=>current?connect(current):disconnect());
  ui.form?.addEventListener('submit',async e=>{e.preventDefault();try{setGate(true,'Oturum açılıyor…');await signInWithEmailAndPassword(auth,ui.email.value.trim(),ui.password.value);ui.password.value='';}catch(err){setGate(true,friendly(err),true);status('error','Giriş Hatası');}});
  ui.signout?.addEventListener('click',()=>signOut(auth));
  ui.upload?.addEventListener('click',()=>{if(conflict)chooseLocal().catch(e=>freezeForError(e));else{dirty=true;flush();}});
  ui.download?.addEventListener('click',()=>chooseRemote().catch(e=>freezeForError(e)));
}catch(err){setGate(true,`Firebase başlatılamadı: ${friendly(err)}`,true);status('error','Başlatılamadı');}
