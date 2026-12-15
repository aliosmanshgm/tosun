const test=require('node:test'),a=require('node:assert/strict'),m=require('../calibration-model');
const now=Date.parse('2026-12-12T12:00:00Z');
function sample(){return {settings:{acChargeEfficiency:90,dcChargeEfficiency:96,referenceCapacity:88.5},charges:Array.from({length:5},(_,i)=>({id:i,date:'2026-12-0'+(i+1),type:'AC',energy:50,startSoc:15,endSoc:65,odo:500+i}))};}
test('only empty profile fields and no private identifiers',()=>{
 const p=m.fill({brand:'Togg',color:'Gri',plate:'x'});a.deepEqual(Object.keys(p),['model','variant','modelYear','equipment']);a.equal(m.fill({model:'T10F'}),null);a.equal(m.fill({modelYear:2024}),null);
});
test('capacity source and read-only AC estimation',()=>{
 const db=sample(),original=structuredClone(db),r=m.analyze(db,now);a.equal(r.AC.grid,250);a.equal(r.AC.battery,225);a.equal(r.AC.median,90);a.equal(r.usable,null);a.equal(r.ref,88.5);a.deepEqual(db,original);
});
test('DC calibration independent of AC',()=>{
 const d=sample();d.charges.push(...d.charges.map(x=>({...x,id:x.id+10,type:'DC',energy:45})));
 const r=m.analyze(d,now);a.equal(r.AC.median,90);a.equal(r.DC.median,86.4);
});
test('exclusions and minimum sample size',()=>{
 const db=sample(),x=db.charges.pop();db.charges.push({...db.charges[0],id:'clone'},...[
 {scope:'previous_owner'},{date:'2026-02-30'},{date:'2026-12-13'},{date:'2024-10-10'},{energy:null},{startSoc:''},{startSoc:40},{energy:300}
 ].map(v=>({...x,...v})));
 const r=m.analyze(db,now);a.equal(r.AC.median,null);a.deepEqual(r.skipped,{scope:1,date:3,missing:2,span:1,repeat:1,range:1});
});
test('median limits effect of extreme sessions',()=>{
 const d=sample();d.charges[0].energy=75;const r=m.analyze(d,now);a.equal(r.AC.high,90);a.equal(r.AC.median,90);
});
test('250 km reserve crossing',()=>{
 const x=m.scenario(88.5,80,15,250,22),y=m.scenario(84,80,15,250,22);
 a.equal(x.arrival.toFixed(2),'17.85');a.equal(y.arrival.toFixed(2),'14.52');a.equal(x.shortfall,0);a.equal(y.shortfall.toFixed(1),'0.4');a.equal(m.scenario(84,'',15,250,22),null);
});
test('UI isolation and capacity refresh with simulated DOM',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const nodes={},get=id=>{a.ok(html.includes('id="'+id+'"'),id);return nodes[id]??={addEventListener(k,f){this[k]=f},replaceChildren(){this.rows=[]},append(x){this.rows.push(x.textContent)},dispatchEvent(e){this.last=e.type}}};
 const db=sample();Object.assign(db.settings,{currentSoc:80,plannerReserveSoc:15,batteryUsableCapacity:84});
 get('calibrationPanel').open=true;get('calKm').value=250;get('calRate').value=22;
 const window={TOSUNCalibration:m,T10XApp:{getData:()=>db}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../calibration-ui.js'),'utf8'),{window,document:{getElementById:get,createElement:()=>({}),body:{classList:{contains:()=>false}}},MutationObserver:class{observe(){}},Event});
 window.TOSUNCalibrationUI.render();a.equal(get('calOutput').rows.length,2);get('calUseProfile').click();a.equal(get('evCapacity').value,84);a.equal(get('evCapacity').last,'input');
 get('appShell').hidden=true;window.TOSUNCalibrationUI.render();a.equal(get('calAC').textContent,'');
});
