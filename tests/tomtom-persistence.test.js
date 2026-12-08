const A=require('node:assert/strict'),{createTomTomStore,TOMTOM_KEY}=require('../api-services');
const disk=new Map(),storage={getItem:k=>disk.get(k)||null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
let s=createTomTomStore(storage);A.equal(s.unlock().key,'');A(s.save('test-tt',false).ok);A(!disk.has(TOMTOM_KEY));s.lock();A.equal(s.unlock().key,'');A(s.save('test-tt',true).ok);A.equal(disk.get(TOMTOM_KEY),'test-tt');s.lock();A.equal(s.snapshot().key,'');s=createTomTomStore(storage);A.equal(s.unlock().key,'test-tt');A(s.snapshot().remember);A(s.save('test-tt',false).ok);A(!disk.has(TOMTOM_KEY));A(s.save('new',true).ok);A(s.clear().ok);A.equal(s.unlock().key,'');A(!disk.has(TOMTOM_KEY));
console.log('PASS optional device persistence, reload, lock, forgetting and deletion');
