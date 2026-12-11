/* In-memory emulation for real firebase-sync.js transaction/control flow.
   No remote Firebase connection; validates concurrency and recovery behavior. */
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const S=require('../data-safety.js');
const src=fs.readFileSync(path.join(__dirname,'../firebase-sync.js'),'utf8').replace(/import\s*(?:\{[\s\S]*?\}|[^;\n]+)\s*from\s*'[^']+';\s*/g,'')+'\nreturn {state:()=>({ready,dirty,conflict,writing}),chooseRemote,chooseLocal};';
const initial=()=>({meta:{schemaVersion:22,updatedAt:'2026-11-29T08:00:00.000Z'},settings:{currentOdo:33300,ownershipStartOdo:32356},charges:[],trips:[],sohTests:[],service:{issues:[],visits:[],components:[],actions:[]}});
const backend={tree:{users:{owner:{appData:initial(),recovery:{}}}},listeners:[]};
const getNode=location=>location.split('/').reduce((x,k)=>x?.[k],backend.tree);
const setNode=(location,value)=>{const parts=location.split('/'),name=parts.pop();let target=backend.tree;for(const p of parts)target=target[p]||(target[p]={});target[name]=structuredClone(value);if(location==='users/owner/appData')for(const f of backend.listeners)f({exists:()=>true,val:()=>structuredClone(value)});};
const wrap=value=>({exists:()=>value!=null,val:()=>structuredClone(value)});
const refs={ref:(_db,s)=>s,get:async loc=>wrap(getNode(loc)??null),set:async(loc,d)=>setNode(loc,d),runTransaction:async(loc,fn)=>{const old=getNode(loc)??null,next=fn(structuredClone(old));if(next===undefined)return{committed:false,snapshot:wrap(old)};setNode(loc,next);return{committed:true,snapshot:wrap(next)};},onValue:(loc,cb)=>{backend.listeners.push(cb);const data=getNode(loc);if(data)cb(wrap(data));return()=>{backend.listeners=backend.listeners.filter(x=>x!==cb);}}};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function device(label){
  const elem={};const getId=id=>elem[id]||(elem[id]={value:'',disabled:false,hidden:false,textContent:'',className:'',addEventListener(type,callback){this[type]=callback;}});
  const store={};const localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>delete store[k]};
  let data=initial(),authCallback=null;
  const window={TOSUNDataSafety:S,TOSUNLogoLibrary:require('../brand-logo-library'),TOSUNEpvysCloud:require('../epdk-cloud.js'),T10XApp:{getData:()=>structuredClone(data),replaceData(next){data=structuredClone(next)},hasMeaningfulData:()=>!!data.meta.updatedAt},addEventListener(event,cb){this[event]=cb;}};
  const config={apiKey:'ok',authDomain:'ok',databaseURL:'ok',projectId:'ok',appId:'ok'};
  const func=new AsyncFunction('window','document','firebaseConfig','initializeApp','getAuth','onAuthStateChanged','signInWithEmailAndPassword','signOut','setPersistence','browserLocalPersistence','getDatabase','ref','get','set','runTransaction','onValue','localStorage','confirm','prompt','setTimeout','clearTimeout','console',src);
  const debug=await func(window,{getElementById:getId,body:{classList:{toggle(){}},append(){}},createElement(){return{click(){},remove(){}}}},config,()=>({}),()=>({}),(_auth,cb)=>{authCallback=cb},async()=>{},async()=>{},async()=>{},'local',()=>({}),refs.ref,refs.get,refs.set,refs.runTransaction,refs.onValue,localStorage,()=>true,()=> 'YEREL',setTimeout,clearTimeout,console);
  authCallback({uid:'owner',email:`${label}@test.local`});await delay(20);
  return{label,logo:window.TOSUNLogoRemote,epvys:window.TOSUNEpvysRemote,get:()=>structuredClone(data),setOdo(value){data.settings.currentOdo=value;data.meta.updatedAt=new Date(Date.now()+value).toISOString();window['t10x:data-changed']({detail:{db:data}});},debug,elem};
}
(async()=>{
 const a=await device('A'),b=await device('B');
 assert.equal(a.debug.state().ready,true);assert.equal(b.debug.state().ready,true);
 a.setOdo(34001);b.setOdo(34002);
 await delay(1050);
 assert.equal(getNode('users/owner/appData').settings.currentOdo,34001,'first atomic write wins');
 assert.equal(b.debug.state().conflict,true,'second device blocked, not overwritten');
 assert.equal(b.get().settings.currentOdo,34002,'unsynced local edit stays on device');
 await b.debug.chooseRemote();
 assert.equal(b.get().settings.currentOdo,34001,'explicit cloud selection restores remote state');
 b.setOdo(34003);await delay(1000);
 assert.equal(getNode('users/owner/appData').settings.currentOdo,34003,'next write succeeds');
 assert.equal(a.get().settings.currentOdo,34003,'other device observes remote changes');
 b.setOdo(34004);a.setOdo(35000);await delay(1100);
 assert.equal(a.debug.state().conflict,true,'remote changed while local edit pending');
 await a.debug.chooseLocal();
 assert.equal(getNode('users/owner/appData').settings.currentOdo,35000,'explicit local overwrite succeeds');
 const backups=Object.values(getNode('users/owner/recovery'));
 assert(backups.some(x=>x.reason==='before-explicit-local-overwrite'&&x.data.settings.currentOdo===34004),'overwritten cloud state preserved in recovery');
 const registry={rows:[{id:'ŞRJ/1',sockets:[{id:'SKT/1',powerKw:null}],location:null}],history:[{received:1}]};
 const originalVehicle=getNode('users/owner/appData');
 const m=await a.epvys.publish(registry,null);assert.equal(m.count,1);assert.deepEqual(await b.epvys.download(await b.epvys.manifest()),registry);
 await assert.rejects(b.epvys.publish({rows:[],history:[]},null),/sürümü değişti/);
 const updated={...registry,history:[{received:1},{received:1}]};const m2=await b.epvys.publish(updated,m.rev);assert.deepEqual(await a.epvys.download(m2),updated);assert.deepEqual(await a.epvys.download(m),registry);assert.deepEqual(getNode('users/owner/appData'),originalVehicle);
 const m3=await a.epvys.publish(registry,m2.rev);assert.equal(getNode('users/owner/epvysRegistry/versions/'+m.rev),null);assert.deepEqual(await b.epvys.download(m3),registry);
 const [png]=require('./logo-fixture.json'),M=require('../brand-logo-library'),at='2026-12-12T00:00:00Z',rev='logo_rev_00000001';
 assert((await a.logo.commit([{brand:'Trugo',expected:null,rev,at,value:{png,source:'test'}}])).committed);
 assert((await b.logo.commit([{brand:'ZES',expected:null,rev:'logo_rev_00000002',at,value:{png,source:'test'}}])).committed);
 const ref={id:'file_123456789',kind:'original',at};
 assert((await b.logo.commit([{mode:'archive',brand:'Trugo',expected:rev,archive:ref}])).committed);
 const lib=M.normalize(getNode('users/owner/brandLogos'));assert.equal(M.entry(lib,'Trugo').archive.id,ref.id);assert.equal(M.entry(lib,'ZES').png,png);
 assert.equal((await a.logo.commit([{mode:'archive',brand:'Trugo',expected:'logo_rev_00000000',archive:ref}])).committed,false);
 assert.deepEqual(getNode('users/owner/appData'),originalVehicle);
 console.log('firebase-sync: vehicle, EPVYS and brand archive transactions passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
