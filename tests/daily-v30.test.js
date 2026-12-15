const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../ownership-cost-model');
const M=require('../dashboard-v26-model');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),ui=fs.readFileSync(require.resolve('../dashboard-v26-ui.js'),'utf8');
test('30 calendar days, previous owner, invalid and future dates, no writes',()=>{
 const d={charges:['2026-12-12','2026-11-13','2026-11-12','2026-12-13','2026-11-31'].map(date=>({date,energy:10,cost:30})).concat({scope:'previous_owner',date:'2026-12-12',energy:50})};
 const copy=structuredClone(d),r=M.daily(d,'2026-12-12');assert.equal(r.count,2);assert.equal(r.energy.value,20);assert.equal(r.cost.value,60);assert.deepEqual(d,copy);
});
test('free charges and missing prices stay distinct',()=>{
 const r=M.daily({charges:[{date:'2026-12-11',energy:null,cost:0},{date:'2026-12-10',energy:'15.5',cost:''}]},'2026-12-12');
 assert.deepEqual(r.cost,{value:0,count:1});assert.deepEqual(r.energy,{value:15.5,count:1});
});
test('older last charge outside totals',()=>{
 const r=M.daily({charges:[{date:'2026-10-01',energy:5}]},'2026-12-12');assert.equal(r.count,0);assert.equal(r.last.energy,5);assert.equal(r.cost.value,null);
});
test('daily actions and anchors present',()=>{
 const controls=html.split('class="daily-actions"')[1].split('</div>')[0];assert.equal(controls.match(/<button/g).length,4);
 for(const [,id] of controls.matchAll(/data-d26-(?:anchor|tab)="([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'));
 assert.equal(html.split('id="dailySummary"').length,2);
});
test('navigation opens target details, parent details and focuses entry',()=>{
 let clicked=0,focused=0,scrolled=0;
 const parent={tagName:'DETAILS'},input={parentElement:parent,matches:()=>true,focus:()=>focused++,scrollIntoView:()=>scrolled++},panel={tagName:'DETAILS',matches:()=>false,scrollIntoView:()=>scrolled++};
 const ctx={document:{querySelector:()=>({click:()=>clicked++})},CSS:{escape:x=>x},$:id=>id==='quickCurrentOdo'?input:panel,requestAnimationFrame:f=>f()};
 vm.runInNewContext(ui.slice(ui.indexOf('function nav('),ui.indexOf('function renderShortcuts')),ctx);
 ctx.nav('settings','calibrationPanel');ctx.nav('dashboard','quickCurrentOdo');assert.ok(parent.open&&panel.open);assert.deepEqual([clicked,focused,scrolled],[2,1,2]);
});
