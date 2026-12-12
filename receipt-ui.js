(function(){
'use strict';
const $=id=>document.getElementById(id),M=window.TOSUNReceipt,box=$('receiptBox'),file=$('receiptFile'),raw=$('receiptText'),rows=$('receiptRows'),apply=$('receiptApply'),note=t=>$('receiptStatus').textContent=t;
const locked=()=>document.body.classList.contains('auth-locked')||$('appShell').hidden;
$('receiptTools').onsubmit=e=>e.preventDefault();
const path=f=>new URL('receipt/'+f,document.baseURI).href;
let run=0,worker=null,pending=[],engine;
function drop(){pending=[];rows.replaceChildren();apply.hidden=true;}
function reset(){run++;if(worker)worker.terminate();worker=null;raw.value='';file.value='';$('receiptPage').value=1;$('receiptForce').checked=false;pageOptions();drop();note('');}
function preview(){
 if(locked())return;
 drop();
 const fields=M.parse(raw.value,Array.from($('chargeProvider').options,o=>o.value).filter(v=>v&&!v.startsWith('_')));
 for(const item of fields){
  const label=document.createElement('label'),check=document.createElement('input'),text=document.createElement('span'),line=document.createElement('small');
  check.type='checkbox';check.disabled=!!item.conflict;
  const target=$('charge'+item.field);
  text.textContent=M.labels[item.field]+' · '+(item.conflict?'Birden fazla değer var. Metni düzeltin.':item.value);
  line.textContent=item.source+(target.value&&target.value!==item.value?' • Formda '+target.value:'');
  label.append(check,text,line);rows.append(label);pending.push({...item,check,target});
 }
 apply.hidden=!pending.some(x=>!x.conflict);
 const get=k=>fields.find(x=>x.field===k&&!x.conflict)?.value;
 const dup=M.duplicate(window.T10XApp.getData().charges||[],get('Date'),get('Energy'));
 note((dup?'Olası çift kayıt. Aynı dakika ve enerjiyle bir şarj var. ':'')+(fields.length?'Kaynak satırları kontrol edip aktarılacak alanları seçin.':'Eşleşme bulunamadı. Metni düzeltin veya elle girin.'));
}
async function recognize(canvas,id){
 if(!window.Tesseract){
  engine??=new Promise((ok,no)=>{const script=document.createElement('script');script.src=path('tesseract.min.js');script.onload=ok;script.onerror=()=>{engine=null;no(Error('OCR yüklenemedi.'));};document.head.append(script);});
  await engine;
 }
 if(id!==run)return '';
 const w=await window.Tesseract.createWorker('tur',1,{workerPath:path('worker.min.js'),corePath:path('tesseract-core-lstm.wasm.js'),langPath:path('').replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none',
 logger:m=>{if(id===run&&m.status==='recognizing text')note('Metin okunuyor %'+Math.round(100*m.progress));}});
 if(id!==run){await w.terminate();return '';}
 worker=w;
 try{await w.setParameters({tessedit_pageseg_mode:'6'});return (await w.recognize(canvas)).data.text;}
 finally{if(worker===w){worker=null;await w.terminate();}}
}
async function read(f,id){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){
  const pdf=await import(path('pdf.min.mjs'));pdf.GlobalWorkerOptions.workerSrc=path('pdf.worker.min.mjs');
  const doc=await pdf.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;
  try{
   const pageNum=Number($('receiptPage').value);
   if(!Number.isInteger(pageNum)||pageNum<1||pageNum>doc.numPages)throw Error('Sayfa aralık dışında.');
   const page=await doc.getPage(pageNum),content=await page.getTextContent();
   let text='',y;
   for(const item of content.items){if(!item.str)continue;const pos=item.transform[5];if(y!=null&&Math.abs(pos-y)>3)text+='\n';text+=item.str+' ';y=pos;}
   if(text.trim().length>=12&&!$('receiptForce').checked)return text;
   const v=page.getViewport({scale:1}),view=page.getViewport({scale:Math.min(3,2400/Math.max(v.width,v.height))});
   canvas.width=view.width;canvas.height=view.height;await page.render({canvasContext:ctx,viewport:view}).promise;
  }finally{await doc.destroy();}
 }else{
  if(!/^(image\/(png|jpeg|webp))$/i.test(f.type))throw Error('Biçim');
  const url=URL.createObjectURL(f),img=new Image();
  try{img.src=url;await img.decode();const scale=Math.min(2,2400/Math.max(img.width,img.height));
   canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  }finally{URL.revokeObjectURL(url);}
 }
 return recognize(canvas,id);
}
$('receiptRead').onclick=async()=>{
 if(locked())return;
 const f=file.files[0];if(!f||f.size>15*1024*1024)return note('En fazla 15 MB büyüklüğünde PDF, PNG, JPEG veya WebP seçin.');
 const id=++run;drop();raw.value='';note('Belge bu cihazda okunuyor…');$('receiptRead').disabled=true;
 try{const text=await read(f,id);if(id!==run||locked())return;raw.value=text.slice(0,50000);preview();}
 catch{if(id===run)note('Belge okunamadı. PDF sayfasını ve dosyayı kontrol edin veya metni yapıştırın.');}
 finally{if(id===run)$('receiptRead').disabled=false;}
};
function cancel(){run++;if(worker)worker.terminate();worker=null;$('receiptRead').disabled=false;drop();note('');}
function pageOptions(){
 const pdf=/\.pdf$/i.test(file.files[0]?.name||'')||file.files[0]?.type==='application/pdf';
 for(const k of ['receiptPage','receiptForce'])$(k).closest('label').style.display=pdf?'':'none';
}
pageOptions();
file.onchange=()=>{cancel();raw.value='';pageOptions();};
for(const k of ['receiptPage','receiptForce'])$(k).onchange=file.onchange;
raw.oninput=cancel;
$('receiptPreview').onclick=()=>{cancel();preview();};
$('receiptClear').onclick=()=>{cancel();reset();};
apply.onclick=()=>{
 if(locked())return;
 if($('chargeId').value)return note('Önce düzenlenen kaydı kapatın. Aktarım yalnız yeni kayıt formuna yapılır.');
 const chosen=pending.filter(x=>x.check.checked&&!x.conflict);
 if(!chosen.length)return note('En az bir alan seçin.');
 const value=k=>chosen.find(x=>x.field===k)?.value??$('charge'+k).value;
 if(value('StartSoc')&&value('EndSoc')&&+value('StartSoc')>=+value('EndSoc'))return note('Başlangıç ve bitiş SOC değerlerini kontrol edin.');
 if(M.duplicate(window.T10XApp.getData().charges||[],value('Date'),value('Energy')))return note('Aynı dakika ve enerjiyle bir şarj var. Çift kayıt riskini inceleyin. Aktarım yapılmadı.');
 for(const {target,value} of chosen){
  const test=target.cloneNode(true);test.value=value;
  if(target.disabled||test.value===''||!test.checkValidity())return note('Alan geçersiz veya kullanılamıyor. Metni ve EPDK listesini kontrol edin.');
 }
 const changes=chosen.filter(x=>x.target.value&&x.target.value!==x.value);
 if(changes.length&&!confirm('Dolu alanlar değişecek. '+changes.map(x=>M.labels[x.field]+' '+x.target.value+' → '+x.value).join(' · ')+'. Sağlayıcı değişirse istasyonu yeniden seçin. Devam edilsin mi?'))return;
 for(const {target,value} of chosen){if(target.value===value)continue;target.value=value;for(const kind of ['input','change'])target.dispatchEvent(new Event(kind,{bubbles:true}));}
 reset();note('Seçilen alanlar forma aktarıldı. Henüz kaydedilmedi. Tarih, tür, sağlayıcı, istasyon ve kayıt dönemini doğrulayın.');
 $('chargeDate').scrollIntoView({block:'center'});
};
function clean(){cancel();reset();box.open=false;}
$('chargeForm').addEventListener('reset',clean);
new MutationObserver(()=>{if(locked())clean();}).observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
new MutationObserver(()=>{if(locked())clean();}).observe(document.body,{attributes:true,attributeFilter:['class']});
window.addEventListener('pagehide',clean);
})();
