// node tests/service-board.test.js — arıza defteri / randevu bağlantısı / sonuç modeli
const assert=require('assert');
const M=require('../service-model.js');
let n=0;const t=(name,fn)=>{fn();n++;console.log('ok -',name);};
let c=0;const newId=()=>'id'+(++c);const today='2026-12-01';
const base=()=>{const d=M.normalize({visits:[{id:'v1',entryDate:'2026-12-10',entryTime:'10:00',center:'Ankara servis',status:'planned'},{id:'v2',entryDate:'2027-01-15',status:'planned'}],
 issues:[{id:'a',title:'Kamera kesiliyor',reportDate:'2026-11-20',status:'open',stage:'reported',symptom:'Görüntü donuyor'},
         {id:'b',title:'Kapı sesi',reportDate:'2026-11-25',status:'open',stage:'reported',evidenceUrl:'https://drive.google.com/x'},
         {id:'c',title:'Eski çözülen',reportDate:'2026-01-01',status:'resolved',stage:'closed'}]});return d;};

t('normalize eski veride visitIssues alanını boş dizi olarak ekler',()=>{assert.deepStrictEqual(M.normalize({issues:[]}).visitIssues,[]);assert.deepStrictEqual(M.normalize(null).visitIssues,[]);});
t('eski firstVisitId bağlantıları randevuda görünür (sonuç bekleniyor / çözülmüşse çözüldü)',()=>{const d=base();d.issues[0].firstVisitId='v1';d.issues[2].firstVisitId='v1';
  const rows=M.issuesOfVisit(d,'v1');assert.strictEqual(rows.length,2);assert.strictEqual(rows.find(r=>r.issue.id==='a').outcome,'pending');assert.strictEqual(rows.find(r=>r.issue.id==='c').outcome,'resolved');assert.ok(rows.every(r=>r.inferred));});
t('birden çok arıza bir randevuya eklenir, tekrar eklemek çift kayıt üretmez',()=>{const d=base();let r=M.attachIssues(d,'v1',['a','b'],{newId,today});assert.deepStrictEqual([r.added,r.skipped],[2,0]);
  r=M.attachIssues(d,'v1',['a','b'],{newId,today});assert.deepStrictEqual([r.added,r.skipped],[0,2]);assert.strictEqual(d.visitIssues.length,2);
  assert.strictEqual(d.issues[0].firstVisitId,'v1');});
t('ikinci randevuya eklemek mevcut firstVisitId değerini değiştirmez',()=>{const d=base();M.attachIssues(d,'v1',['a'],{newId,today});M.attachIssues(d,'v2',['a'],{newId,today});assert.strictEqual(d.issues[0].firstVisitId,'v1');assert.strictEqual(d.visitIssues.length,2);});
t('olmayan randevu veya arıza hata döndürür',()=>{const d=base();assert.strictEqual(M.attachIssues(d,'yok',['a'],{newId}).ok,false);assert.strictEqual(M.attachIssues(d,'v1',['yok'],{newId}).ok,false);});
t('çözüldü sonucu arızayı kapatır (status+stage tutarlı)',()=>{const d=base();M.attachIssues(d,'v1',['a'],{newId,today});const r=M.setOutcome(d,'v1','a','resolved','Modül değişti',{newId,today:'2026-12-10'});assert.ok(r.ok);
  assert.strictEqual(d.issues[0].status,'resolved');assert.strictEqual(d.issues[0].stage,'closed');assert.strictEqual(d.visitIssues[0].decidedDate,'2026-12-10');});
t('devam ediyor / parça bekleniyor / tekrarlayamadı / yeniden randevu doğru durumu verir',()=>{
  const cases={continuing:['investigating','inspected'],part_waiting:['open','part_wait'],not_reproduced:['monitoring','monitoring'],revisit:['open','appointment_wait']};
  for(const [o,[st,sg]] of Object.entries(cases)){const d=base();M.attachIssues(d,'v1',['a'],{newId,today});assert.ok(M.setOutcome(d,'v1','a',o,'',{newId,today}).ok);assert.deepStrictEqual([d.issues[0].status,d.issues[0].stage],[st,sg],o);}});
t('kapsam dışı sonuç açık arızayı kapatmaz, çözülmüşse yeniden açar',()=>{const d=base();M.attachIssues(d,'v1',['b'],{newId,today});M.setOutcome(d,'v1','b','not_covered','Ücretli',{newId,today});assert.strictEqual(d.issues[1].status,'open');
  const e=base();e.issues[0].status='resolved';e.issues[0].stage='closed';M.attachIssues(e,'v1',['a'],{newId,today});M.setOutcome(e,'v1','a','not_covered','',{newId,today});assert.strictEqual(e.issues[0].status,'open');assert.notStrictEqual(e.issues[0].stage,'closed');});
t('çözüldüden bekliyora dönmek arızayı yeniden açar',()=>{const d=base();M.attachIssues(d,'v1',['a'],{newId,today});M.setOutcome(d,'v1','a','resolved','',{newId,today});M.setOutcome(d,'v1','a','pending','',{newId,today});assert.strictEqual(d.issues[0].status,'open');assert.notStrictEqual(d.issues[0].stage,'closed');assert.strictEqual(d.visitIssues[0].decidedDate,'');});
t('eski randevudaki karar, daha yeni bir randevu kararını ezmez',()=>{const d=base();M.attachIssues(d,'v1',['a'],{newId,today});M.attachIssues(d,'v2',['a'],{newId,today});
  M.setOutcome(d,'v2','a','resolved','',{newId,today:'2027-01-15'});M.setOutcome(d,'v1','a','continuing','',{newId,today:'2026-12-10'});assert.strictEqual(d.issues[0].status,'resolved');});
t('legacy (firstVisitId) bağlantısında ilk karar gerçek bağlantı kaydı oluşturur',()=>{const d=base();d.issues[0].firstVisitId='v1';const r=M.setOutcome(d,'v1','a','continuing','',{newId,today});assert.ok(r.ok);assert.strictEqual(d.visitIssues.length,1);assert.strictEqual(M.issuesOfVisit(d,'v1').filter(x=>x.issue.id==='a')[0].inferred,false);});
t('bağlı olmayan arıza için sonuç verilemez; geçersiz sonuç reddedilir',()=>{const d=base();assert.strictEqual(M.setOutcome(d,'v1','a','resolved','',{newId,today}).ok,false);M.attachIssues(d,'v1',['a'],{newId,today});assert.strictEqual(M.setOutcome(d,'v1','a','kötü','',{newId,today}).ok,false);});
t('randevudan çıkarma bağlantıyı ve firstVisitId alanını temizler',()=>{const d=base();M.attachIssues(d,'v1',['a'],{newId,today});assert.ok(M.detachIssue(d,'v1','a'));assert.strictEqual(d.visitIssues.length,0);assert.strictEqual(d.issues[0].firstVisitId,'');assert.strictEqual(M.detachIssue(d,'v1','a'),false);});
t('randevuya eklenmemiş açık arızalar: çözülenler ve planlı randevuya bağlılar hariç',()=>{const d=base();assert.deepStrictEqual(M.unassignedOpenIssues(d).map(i=>i.id),['a','b']);M.attachIssues(d,'v1',['a'],{newId,today});assert.deepStrictEqual(M.unassignedOpenIssues(d).map(i=>i.id),['b']);
  d.visits[0].status='closed';assert.deepStrictEqual(M.unassignedOpenIssues(d).map(i=>i.id),['a','b']);});
t('zaman çizelgesi randevuyu ve sonucu içerir',()=>{const d=base();M.attachIssues(d,'v1',['a'],{newId,today});M.setOutcome(d,'v1','a','part_waiting','Parça siparişte',{newId,today:'2026-12-10'});const tl=M.timeline(d,'a');
  assert.ok(tl.some(x=>x.type==='visit'&&x.id==='v1'));const o=tl.find(x=>x.type==='outcome');assert.ok(o&&o.label.includes('Parça bekleniyor')&&o.description==='Parça siparişte'&&o.date==='2026-12-10');});
t('randevu metni arıza listesini, belirtiyi ve bağlantıyı içerir',()=>{const d=base();M.attachIssues(d,'v1',['a','b'],{newId,today});const s=M.appointmentText(d,'v1');
  assert.ok(s.includes('10.12.2026')&&s.includes('Ankara servis')&&s.includes('(2)')&&s.includes('1) Kamera kesiliyor')&&s.includes('Belirti: Görüntü donuyor')&&s.includes('https://drive.google.com/x'));assert.strictEqual(M.appointmentText(d,'yok'),'');});
t('özet sayaçları',()=>{const d=base();M.attachIssues(d,'v1',['a'],{newId,today});const s=M.boardStats(d);assert.deepStrictEqual(s,{openIssues:2,unassigned:1,upcomingVisits:2,pendingOutcomes:1});});
t('arıza doğrulaması: HTTP kanıt bağlantısı reddedilir',()=>{const d=base();const e=M.validateIssue({id:'x',title:'t',reportDate:'2026-12-01',status:'open',stage:'reported',evidenceUrl:'http://x.com'},d);assert.ok(e.some(m=>m.includes('HTTPS')));
  assert.deepStrictEqual(M.validateIssue({id:'x',title:'t',reportDate:'2026-12-01',status:'open',stage:'reported',evidenceUrl:'https://x.com'},d),[]);});
console.log(n+' tests passed');
