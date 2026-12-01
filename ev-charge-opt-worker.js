/* TOSUN v0.22.2a: local computation only; no network API calls or writes. */
'use strict';
importScripts('ev-route-model.js','ev-energy-model.js','ev-charge-opt-model.js');
self.onmessage=({data})=>{try{const {route,segments,visible,o,searchMode}=data;const result=self.TOSUNChargeOpt.optimize(route,segments,visible,o,{searchMode,onProgress:info=>self.postMessage({type:'progress',...info})});self.postMessage({type:'result',result});}catch(e){self.postMessage({type:'error',message:e.message||String(e)});}};
