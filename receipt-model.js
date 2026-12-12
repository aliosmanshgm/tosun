(function(root){
'use strict';
const fold=s=>String(s).toLocaleLowerCase('tr-TR').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[ \t]+/g,' ').trim();
function number(x){
 let s=x.replace(/\s/g,'');
 if(/^\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replaceAll('.','');
 if(/^\d{1,3}(,\d{3})+\.\d+$/.test(s))s=s.replaceAll(',','');
 return /^\d{1,7}([.,]\d{1,4})?$/.test(s)?Number(s.replace(',','.')):NaN;
}
const labels={Date:'Şarj başlangıcı',Provider:'EPDK markası',Type:'Şarj türü',Energy:'Enerji (kWh)',Cost:'Tutar (TL)',Duration:'Süre (dk)',StartSoc:'Başlangıç SOC (%)',EndSoc:'Bitiş SOC (%)',Power:'En yüksek güç (kW)'};
function parse(text,brands=[]){
 const lines=String(text).slice(0,50000).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const found=new Map(),operators=brands.filter(b=>b&&fold(b).length>=3).map(b=>[fold(b),b]);
 function add(field,value,source,priority=1){
  if(value==null||typeof value==='number'&&!Number.isFinite(value))return;
  const old=found.get(field);
  if(!old||old.priority<priority)found.set(field,{field,value:String(value),source,priority});
  else if(old.priority===priority&&old.value!==String(value))old.conflict=true;
 }
 for(let i=0;i<lines.length;i++){
  let source=lines[i].slice(0,300),s=fold(source);
  if(!/\d/.test(s)&&/(enerji|tutar|toplam|baslangic|bitis|sure|sarj tipi|odenen|miktar|guc)/.test(s)&&lines[i+1]&&/^(?:%|₺|tl|\d|ac\b|dc\b)/i.test(lines[i+1])){source+=' '+lines[i+1].slice(0,120);s=fold(source);}
  const b=s.replace(/^(?:operator|saglayici|marka|sarj agi)\s*[:\-]?\s*/,'');
  for(const [key,name] of operators)if(b===key||b.startsWith(key+' '))add('Provider',name,source);
  if(!/\bac\s*\/\s*dc\b|\bdc\s*\/\s*ac\b/.test(s)){
   for(const m of s.matchAll(/\b(ac|dc)\b/g))add('Type',m[1].toUpperCase(),source);
  }
  if(!/birim|tarife|\/\s*100|kwh\s*\/|(?:tl|₺)\s*\/|kapasite|bakiye|indirim/.test(s)){
   for(const m of s.matchAll(/(?<![\d.,+-])(\d[\d.,]*)\s*kw\s*h\b/g)){
    const v=number(m[1]);if(v>0&&v<=200)add('Energy',+v.toFixed(2),source);
   }
  }
  if(!/birim|tarife|indirim|ara toplam|kdv haric|bakiye|mahsup|iade|vergisiz|provizyon|\/\s*kwh/.test(s)){
   const priority=/odenecek|odenen|tahsil edilen|genel toplam|kdv dahil/.test(s)?3:/toplam|tutar|maliyet|ucret/.test(s)?2:0;
   if(priority){
    const m=s.match(/(?:₺|tl|try)\s*([\d][\d.,]*)\s*$/)||s.match(/(?<![\d.,+-])(\d[\d.,]*)\s*(?:tl|₺|try)\s*$/)||s.match(/:\s*(\d+[.,]\d\d)$/);
    if(m&&!/^\d{1,3}[.,]\d{3}$/.test(m[1])&&!/\bkdv\b/.test(s.replace('kdv dahil',''))&&number(m[1])<=100000)add('Cost',+number(m[1]).toFixed(2),source,priority);
   }
  }
  if(/baslangic|sarj basla|oturum basla|baslama/.test(s)){
   const m=s.match(/\b(\d{2}|\d{4})[.\/-](\d\d)[.\/-](\d{4}|\d{2})[ ,t]+(\d{1,2}):(\d\d)/);
   if(m){const [,a,mo,c,h,min]=m,day=(a.length===4?a:c)+'-'+mo+'-'+(a.length===4?c:a),t=Date.parse(day+'T00:00:00Z');
    if(Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===day&&+h<24&&+min<60)add('Date',day+'T'+h.padStart(2,'0')+':'+min,source);}
  }
  if(/sure|duration/.test(s)){
   const clock=s.match(/\b(\d{1,2}):([0-5]\d):([0-5]\d)\b/),hr=s.match(/(\d+)\s*(?:saat|sa\b|h\b)/),mn=s.match(/(\d+)\s*(?:dakika|dk|min|dak\b)/);
   const v=clock?Math.round(+clock[1]*60+ +clock[2]+clock[3]/60):(hr?+hr[1]*60:0)+(mn?+mn[1]:0);
   if(v>0&&v<=1440)add('Duration',v,source);
  }
  const power=s.match(/(?:maksimum|max\.?|en yuksek|tepe)[^\d]{0,25}(\d+(?:[.,]\d+)?)\s*kw\b/);
  if(power&&number(power[1])>0&&number(power[1])<=500)add('Power',+number(power[1]).toFixed(1),source);
  const pair=s.match(/%?\s*(\d{1,3})\s*%?\s*(?:→|->|–|-)\s*%?\s*(\d{1,3})\s*%?/);
  if(pair&&!/indirim|kdv|vergi|kampanya/.test(s)&&pair[0].includes('%')&&+pair[1]<+pair[2]&&+pair[2]<=100){add('StartSoc',+pair[1],source);add('EndSoc',+pair[2],source);}
  else if(/soc|batarya|doluluk|sarj seviye|sarj orani/.test(s)){
   const m=s.match(/%\s*(\d{1,3})\b|\b(\d{1,3})\s*%/),v=m?Number(m[1]??m[2]):Number(s.match(/\bsoc\s*[:=-]?\s*(\d{1,3})$/)?.[1]);
   if(v<=100&&/baslangic|ilk|bitis|son/.test(s))add(/baslangic|ilk/.test(s)?'StartSoc':'EndSoc',v,source);
  }
 }
 return Object.keys(labels).map(k=>found.get(k)).filter(Boolean);
}
function duplicate(rows,date,energy){
 return !!date&&+energy>0&&rows.some(x=>x?.scope!=='previous_owner'&&String(x?.date).slice(0,16)===date.slice(0,16)&&Math.abs(Number(x?.energy)-energy)<.005);
}
const api={parse,duplicate,labels};if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNReceipt=api;
})(globalThis);
