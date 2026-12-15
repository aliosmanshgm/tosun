const test=require('node:test'),a=require('node:assert/strict'),L=require('../dashboard-layout');
test('card preference recovery and deduplication',()=>{
 const x=L.normalize({order:['cost','ghost','cost'],hidden:['tasks','files','files'],quiet:'yes'});
 a.deepEqual(x,{order:['cost','shortcuts','files','energy','health'],hidden:['files'],quiet:false});
 a.deepEqual(L.normalize(x),x);a.deepEqual(L.normalize(null),L.normalize({order:'bad'}));
});
test('last payment distinguishes missing from zero and invalid energy',()=>{
 for(const cost of [null,'',false,-1])a.equal(L.price({cost,energy:10}),null);
 a.equal(L.price({cost:5,energy:0}),null);a.equal(L.price({cost:0,energy:34}),0);a.equal(L.price({cost:390,energy:40}),9.75);
});
