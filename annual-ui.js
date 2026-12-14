(function(){
'use strict';
const $=id=>document.getElementById(id),panel=$('reports'),host=$('body45'),pick=$('year45'),note=$('notice45');
const fmt=v=>v==null?'—':typeof v==='number'?v.toLocaleString('tr-TR',{maximumFractionDigits:2}):v;
const locked=()=>$('appShell').hidden||document.body.classList.contains('auth-locked');
let report,account;
function add(p,t,s='',cls=''){const n=document.createElement(t);n.textContent=s;n.className=cls;p.append(n);return n}
function render(){
 host.replaceChildren();note.textContent='';report=null;
 $('pdf45').disabled=$('xls45').disabled=true;
 const uid=window.TOSUNEpvysRemote?.uid?.();
 if(locked()||uid!==account){pick.replaceChildren();account=uid}
 if(locked()||!panel.classList.contains('active'))return;
 try{
  const db=window.T10XApp.getData(),today=TOSUNJourneyReview.localDay(Date.now()),year=+today.slice(0,4);
  if(!pick.options.length)for(let y=year;y>=2000;y--)pick.add(new Option(String(y),String(y)));
  report=TosunAnnual.build(db,+pick.value);
  const {sheets,period,previous}=report;
  add(host,'p',period+' · Önceki dönem '+previous,'muted');
  const tiles=add(host,'div','','tiles45');
  for(const i of [1,3,4,10]){
   const [label,unit,v]=sheets[0][1][i],box=add(tiles,'div');
   add(box,'small',label);add(box,'strong',fmt(v)+(v==null?'':' '+unit));
  }
  const coverage=sheets.at(-1)[1];
  add(host,'p','Sayaç aralığı · '+coverage[5][1]+'\nEnerji bilgisi · '+coverage[6][1]+'\nÖdeme bilgisi · '+coverage[7][1],'note45');
  const months=sheets[1][1].slice(1),valid=months.filter(r=>r[2]!=null);
  if(valid.length){
   add(host,'h3','Aylık tüketim · kWh/100 km');
   const max=Math.max(...valid.map(r=>r[2]));
   for(const r of valid){
    const row=add(host,'div','','chart45');
    add(row,'span',new Date(r[0]+'-01T12:00:00Z').toLocaleString('tr-TR',{month:'short'}));
    const track=add(row,'div');add(track,'i').style.width=100*r[2]/max+'%';add(row,'b',fmt(r[2]));
   }
  }
  add(host,'p','Fark, rapor yılı eksi önceki dönemdir. Çizgi, verinin eksik veya yetersiz olduğunu gösterir.','muted');
  for(const [name,rows] of sheets){
   const section=add(host,'details');add(section,'summary',name);
   if(name==='Yıllık özet')section.open=true;
   if(rows.length===1){add(section,'p','Bu dönemde kayıt yok.');continue}
   const wrap=add(section,'div','','wrap45'),table=add(wrap,'table');wrap.tabIndex=0;
   for(const [i,row] of rows.entries()){
    const tr=add(table,'tr');
    for(const v of row)add(tr,i?'td':'th',fmt(v));
   }
  }
  $('pdf45').disabled=$('xls45').disabled=false;
 }catch(err){note.textContent='Rapor oluşturulamadı. '+err.message}
}
function pdf(r){
 const images=[],canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754;
 const ctx=canvas.getContext('2d');let y=0;
 function text(str,x,y,size,weight=400,color='#16323e',align='left',width=1080){
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.textAlign=align;ctx.fillText(str,x,y,width);
 }
 function finish(){
  text('TOSUN    /    Kişisel araç raporu',72,1690,21,600,'#526873');
  text(String(images.length+1),1168,1690,22,700,'#526873','right');
  images.push(Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.92).split(',')[1]),s=>s.charCodeAt(0)));
 }
 function page(){
  if(y)finish();
  ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);ctx.fillStyle='#12363d';ctx.fillRect(0,0,1240,195);
  text('TOSUN   /   '+(r.title||r.year+'   •   Yıllık araç raporu'),72,85,44,700,'#ffffff');
  text((r.subtitle||r.period+'    |    Önceki dönem '+r.previous),72,145,25,400,'#b5f2e8');
  y=245;
 }
 page();
 for(const [name,rows] of r.sheets){
  if(y+125+Math.min(rows.length-1,4)*51>1620)page();
  const len=rows[0].length,widths=({2:[360,736],3:[470,300,326],4:[310,260,270,256],5:[351,205,180,180,180]})[len];
  function line(row,head){
   ctx.fillStyle=head?'#155e65':'#f0f6f6';ctx.fillRect(72,y,1096,48);
   let x=72;row.forEach((v,i)=>{const right=i>0&&len>2;text(fmt(v),x+(right?widths[i]-14:14),y+32,22,head?700:400,head?'#fff':'#16323e',right?'right':'left',widths[i]-26);x+=widths[i]});y+=51;
  }
  function heading(){text(name,72,y+27,30,700);y+=48;line(rows[0],true)}
  heading();
  if(rows.length===1){text('Bu dönemde kayıt yok.',88,y+30,23);y+=51}
  for(const row of rows.slice(1)){if(y+51>1620){page();heading()}line(row,false)}
  y+=28;
 }
 finish();canvas.width=0;
 const chunks=[],offsets=[0];let size=0;
 function put(data){const bytes=typeof data==='string'?new TextEncoder().encode(data):data;chunks.push(bytes);size+=bytes.length}
 function obj(id,data){offsets[id]=size;put(id+' 0 obj\n'+data+'\nendobj\n')}
 put('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>');
 images.forEach((img,i)=>{
  const id=3+i*3,cmd='q 595 0 0 842 0 0 cm /Img Do Q\n';
  obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Img '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>');
  obj(id+1,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'endstream');
  offsets[id+2]=size;put((id+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n');put(img);put('\nendstream\nendobj\n');
 });
 const start=size;
 put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(const offset of offsets.slice(1))put(String(offset).padStart(10,'0')+' 00000 n \n');
 put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');
 return new Blob(chunks,{type:'application/pdf'});
}
window.TosunReportPDF=pdf;
function save(ext){
 if(locked()||!report||!panel.classList.contains('active'))return;
 if(account!==window.TOSUNEpvysRemote?.uid?.()){render();return}
 try{
  const blob=ext==='pdf'?pdf(report):new Blob([TOSUNTariffWorkbook.exportSheets(report.sheets)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const a=document.createElement('a');a.download='TOSUN-'+report.year+'-Yillik.'+ext;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  note.textContent=a.download+' indirmeye hazırlandı.';
 }catch(err){note.textContent='Dosya hazırlanamadı. '+err.message}
}
pick.onchange=render;$('pdf45').onclick=()=>save('pdf');$('xls45').onclick=()=>save('xlsx');
const observer=new MutationObserver(render);
observer.observe(panel,{attributes:true,attributeFilter:['class']});
observer.observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
let wasLocked=locked();new MutationObserver(()=>{if(wasLocked!==locked()){wasLocked=locked();render()}}).observe(document.body,{attributes:true,attributeFilter:['class']});
for(const name of ['t10x:data-changed','tosun-personal-data-changed'])window.addEventListener(name,render);
render();
})();
