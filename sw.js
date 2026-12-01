const CACHE='tosun-v0.22.2a-charge-opt';
const ASSETS=['./','./index.html','./app.css','./theme.css','./nav.js','./ev-route-model.js','./ev-route-ui.js','./ev-energy-model.js','./ev-energy-ui.js','./ev-charge-opt-model.js','./ev-charge-opt-worker.js','./ev-charge-opt-ui.js','./ev-charge-opt.css','./api-services.js','./station-data.js','./epdk-xls.js','./epdk-xlsx.js','./epdk-registry.js','./epdk-rest.js','./epdk-registry-ui.js','./epdk-center-model.js','./epdk-center-ui.js','./epdk-center.css','./epdk-geocode.js','./epdk-cloud.js','./weather.js','./soc-model.js','./consumption-model.js','./monthly-energy-model.js','./monthly-energy-ui.js','./ownership-cost-model.js','./ownership-cost-ui.js','./soh-model.js','./range-model.js','./seasonal-range.js','./maintenance-model.js','./inspection-model.js','./inspection-ui.js','./coverage-model.js','./service-model.js','./service-workflow-ui.js','./service-board-ui.js','./phase5-model.js','./phase5-ui.js','./tire-model.js','./tire-ui.js','./tire-units-model.js','./tire-units-ui.js','./data-safety.js','./task-center-model.js','./task-center-ui.js','./app.js','./firebase-sync.js','./firebase-config.js','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return; // Never cache Firebase/identity/weather endpoints.
  e.respondWith(fetch(e.request).then(r=>{if(!r.ok||r.type!=='basic')return r;const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});return r;}).catch(()=>caches.match(e.request)));
});
