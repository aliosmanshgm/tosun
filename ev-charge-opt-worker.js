/* TOSUN v0.22.2a: local computation only; no network API calls or writes. */
'use strict';
importScripts('ev-routing-provider-model.js','ev-route-model.js','ev-energy-model.js','charge-tariff-model.js','ev-charge-opt-model.js');
self.onmessage=({data})=>{try{const {route,segments,visible,stations,o,searchMode,corridorMode,economic,excludeStationIds,forceWide}=data;const result=self.TOSUNChargeOpt.optimizeCorridor(route,segments,stations,o,{searchMode,corridorMode,visible,economic,excludeStationIds,forceWide,onProgress:info=>self.postMessage({type:'progress',...info})});self.postMessage({type:'result',result});}catch(e){self.postMessage({type:'error',message:e.message||String(e)});}};
