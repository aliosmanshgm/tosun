/* Personal charging packages and their confirmed usage ledger. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),T=window.TOSUNChargeTariffs,app=window.T10XApp;
  const purchase=$('energyPackageForm'),use=$('energyPackageUseForm');
  if(!app||!T||!purchase||!use)return;
  const today=()=>T.localTime().date;
  const locked=()=>document.body.classList.contains('auth-locked')||$('appShell').hidden;
  const fmt=(n,d=2)=>Number.isFinite(n)?n.toLocaleString('tr-TR',{maximumFractionDigits:d}):'—';
  const add=(host,tag,value='')=>{const n=document.createElement(tag);n.textContent=value;host.append(n);return n;};
  function button(host,label,action){
    const b=add(host,'button',label);b.type='button';b.className='secondary';b.onclick=action;
  }
  let editing='',using='';
  function feedback(id,message,error=false){
    const n=$(id);n.textContent=message;n.className=message?'oc-alert '+(error?'oc-danger':'oc-success'):'';
  }
  function scopeUI(){
    const scope=purchase.elements.scope.value;
    $('energyPackageStationWrap').hidden=scope!=='stations';
    purchase.elements.stationIds.required=scope==='stations';
    purchase.elements.kind.required=scope!=='unknown';
  }
  function openPurchase(p={}){
    if(locked())return;
    editing=p.id||'';purchase.reset();
    for(const field of ['name','provider','kwh','paid','boughtOn','lastDay','kind','scope','note']){
      purchase.elements[field].value=p[field]??(field==='boughtOn'?today():field==='scope'?'unknown':'');
    }
    purchase.elements.split.checked=p.split===true;
    purchase.elements.stationIds.value=(p.stationIds||[]).join('\n');
    $('energyPackageEditor').querySelector('summary').textContent=editing?'Paketi düzenle':'Satın aldığım paketi ekle';
    scopeUI();feedback('energyPackageFeedback','');
    window.TOSUNTariffWorkspace.revealEditor('packages','energyPackageEditor',purchase.elements.name);
  }
  function update(mut){
    if(locked())return;
    app.updateData(data=>{
      data.tariffs=T.normalize(data.tariffs);
      data.tariffs.energyPackages ||= [];
      mut(data.tariffs.energyPackages,data);
    });
  }
  purchase.onsubmit=event=>{
    event.preventDefault();
    if(locked())return;
    try{
      const raw=Object.fromEntries(new FormData(purchase));
      const registry=window.TOSUNEpdkRegistryUI?.snapshot();
      const provider=window.TOSUNChargeRegistry?.canonical(registry,raw.provider)||raw.provider;
      const stationIds=raw.scope==='stations'?(raw.stationIds||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean):[];
      update(items=>{
        const index=items.findIndex(p=>p.id===editing);
        if(editing&&index<0)throw Error('Paket bulunamadı.');
        const p=T.savePackage({...raw,provider,stationIds,split:purchase.elements.split.checked},items[index]);
        if(index<0)items.push(p);else items[index]=p;
      });
      editing='';purchase.reset();scopeUI();
      $('energyPackageEditor').open=false;feedback('energyPackagesStatus','Paket kaydedildi.');
    }catch(error){feedback('energyPackageFeedback',error.message,true);}
  };
  function chargeMatches(c,p){
    return T.key(c.provider)===T.key(p.provider)&&(!p.kind||p.kind==='both'||c.type===p.kind)
      &&c.date>=p.boughtOn&&(!p.lastDay||c.date<=p.lastDay)
      &&(p.scope!=='stations'||p.stationIds.includes(c.stationId));
  }
  function openUse(p){
    using=p.id;use.reset();use.elements.date.value=today();
    const list=use.elements.chargeId;list.replaceChildren();
    add(list,'option','Elle gir').value='';
    for(const c of T.observations(app.getData()).filter(c=>chargeMatches(c,p)).slice(0,100)){
      add(list,'option',c.date+' · '+fmt(c.energy,3)+' kWh'+(c.stationName?' · '+c.stationName:'')).value=c.id;
    }
    $('energyPackageUseEditor').querySelector('summary').textContent=p.name+' · paket kullanımı';
    $('energyPackageUseEditor').hidden=false;feedback('energyPackageUseFeedback','');
    window.TOSUNTariffWorkspace.revealEditor('packages','energyPackageUseEditor',list);
  }
  function closeUse(){
    $('energyPackageUseEditor').open=false;$('energyPackageUseEditor').hidden=true;using='';
  }
  use.elements.chargeId.onchange=()=>{
    const c=T.observations(app.getData()).find(x=>x.id===use.elements.chargeId.value);
    if(c){use.elements.date.value=c.date;use.elements.kwh.value=c.energy;}
  };
  use.onsubmit=event=>{
    event.preventDefault();if(locked())return;
    try{
      const raw=Object.fromEntries(new FormData(use));
      update((items,data)=>{
        const i=items.findIndex(p=>p.id===using);
        if(i<0)throw Error('Paket bulunamadı.');
        const p=items[i];
        if(raw.chargeId){
          const c=T.observations(data).find(x=>x.id===raw.chargeId);
          if(!c||!chargeMatches(c,p)||c.date!==raw.date)throw Error('Seçili şarj kaydı paket kapsamıyla uyuşmuyor.');
          const used=items.flatMap(x=>x.uses).filter(x=>!x.voided&&x.chargeId===c.id).reduce((n,x)=>n+x.kwh,0);
          if(used+Number(raw.kwh)>c.energy+1e-8)throw Error('Paket kullanımları şarj kaydındaki toplam enerjiyi aşamaz.');
        }
        items[i]=T.recordPackageUse(p,raw);
      });
      closeUse();feedback('energyPackagesStatus','Kullanım işlenip bakiye güncellendi.');
    }catch(error){feedback('energyPackageUseFeedback',error.message,true);}
  };
  function render(){
    const host=$('energyPackageList');host.replaceChildren();if(locked())return;
    const items=T.normalize(app.getData().tariffs).energyPackages||[];
    if(!items.length){add(host,'p','Kayıtlı enerji paketi yok.');return;}
    for(const p of [...items].sort((a,b)=>Number(a.archived)-Number(b.archived)||b.boughtOn.localeCompare(a.boughtOn))){
      const card=add(host,'article');card.className='campaign-watch-item';
      const balance=T.packageBalance(p),expired=Boolean(p.lastDay&&p.lastDay<today());
      const scope=p.scope==='network'?'Operatör ağı':p.scope==='stations'?p.stationIds.length+' seçili istasyon':'Rota kapsamı teyit bekliyor';
      add(card,'h3',p.name);
      add(card,'p',[p.provider,p.kind==='both'?'AC ve DC':p.kind,scope].filter(Boolean).join(' · '));
      add(card,'p',fmt(balance.remaining,3)+' kWh kalan / '+fmt(p.kwh,3)+' kWh satın alınan · '+fmt(p.paid)+' TL ödenen · '+fmt(balance.unit,4)+' TL/kWh');
      add(card,'p',p.archived?'Arşivde':expired?'Kullanım süresi doldu':p.lastDay?'Son kullanım · '+p.lastDay:'Son kullanım tarihi yok');
      if(expired&&balance.used>0)add(card,'p','Süre sonunda kullanılan enerjiye düşen maliyet · '+fmt(p.paid/balance.used,4)+' TL/kWh');
      if(p.note)add(card,'p',p.note);
      const actions=add(card,'div');actions.className='ev-actions';
      button(actions,'Kullanım işle',()=>openUse(p));button(actions,'Düzenle',()=>openPurchase(p));
      button(actions,p.archived?'Arşivden çıkar':'Arşivle',()=>update(items=>{
        const entry=items.find(x=>x.id===p.id);if(entry)entry.archived=!entry.archived;
      }));
      const details=add(card,'details');
      add(details,'summary','Kullanım geçmişi ('+p.uses.filter(x=>!x.voided).length+')');
      const list=add(details,'ul');
      for(const x of [...p.uses].sort((a,b)=>b.date.localeCompare(a.date))){
        const row=add(list,'li',x.date+' · '+fmt(x.kwh,3)+' kWh'+(x.voided?' · Geri alındı':'')+(x.note?' · '+x.note:'')+' ');
        if(!x.voided)button(row,'Kullanımı geri al',()=>update(items=>{
          const entry=items.find(y=>y.id===p.id)?.uses.find(y=>y.id===x.id);if(entry)entry.voided=true;
        }));
      }
    }
  }
  $('energyPackageNew').onclick=()=>openPurchase();
  $('energyPackageEditCancel').onclick=()=>{$('energyPackageEditor').open=false;editing='';};
  $('energyPackageUseCancel').onclick=closeUse;
  purchase.elements.scope.onchange=scopeUI;
  window.TOSUNEnergyPackages={openPurchase};
  for(const event of ['t10x:data-changed','tosun-personal-data-changed'])window.addEventListener(event,render);
  new MutationObserver(()=>{
    if(locked()){purchase.reset();use.reset();editing='';closeUse();$('energyPackageEditor').open=false;
      for(const id of ['energyPackagesStatus','energyPackageFeedback','energyPackageUseFeedback'])feedback(id,'');}
    render();
  }).observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
  render();
})();
