const test=require('node:test'),a=require('node:assert/strict'),{build}=require('../annual-report');
const now=Date.parse('2026-06-12T14:00Z');
const charge=(date,cost,scope='owner_current')=>({id:date,date,type:'AC',cost,energy:40,scope});
test('Aynı gün kesimi ve sahiplik filtresi',()=>{
 const db={charges:[charge('2026-06-12',10),charge('2025-06-12',6),charge('2025-06-13',10),charge('2026-04-03',15,'previous_owner'),charge('2026-06-13',50)]};
 const copy=structuredClone(db),r=build(db,2026,now);
 a.deepEqual(r.sheets[0][1][8].slice(2),[10,6,4]);a.equal(r.sheets[1][1].length,7);a.deepEqual(db,copy);
});
test('Ücretsiz ve bedeli eksik şarj',()=>{
 const r=build({charges:[charge('2026-01-03',0),charge('2026-02-01',null)]},2026,now).sheets;
 a.equal(r[0][1][4][2],80);a.equal(r[0][1][9][2],0);a.equal(r[8][1][7][1],'1 / 2 şarj');
});
test('Boş rapor ve geçersiz yıl',()=>{
 const r=build({},2026,now);a.equal(r.sheets.length,9);
 for(const i of [1,3,4,8,9,10,11,12,13])a.equal(r.sheets[0][1][i][2],null);
 a.throws(()=>build({},2027,now));
});
test('Artık yıl ve mesafe ağırlığı',()=>{
 const r=build({trips:[{id:'1',date:'2024-01-01',distance:100,consumption:20},{id:'2',date:'2024-02-02',distance:300,consumption:16}]},2024,Date.parse('2024-02-29T10:00Z'));
 a.match(r.previous,/28.02.2023/);a.equal(r.sheets[0][1][3][2],17);
});
