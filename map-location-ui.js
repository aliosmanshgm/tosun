/* Device location only. Separate from journey origin, nearby filter and persistence. */
(function(root){'use strict';
function create({button,stopButton,status,getMap,openMap,isActive,isReady=()=>true,geolocation=()=>root.navigator?.geolocation,secure=()=>root.isSecureContext,markerFactory=el=>new root.maplibregl.Marker({element:el})}){
 let marker=null,seq=0,watch=null,api=null,timer=null;
 const say=t=>{status.textContent=t;};
 function stop(clear=true){seq++;clearTimeout(timer);timer=null;if(watch!==null){try{api?.clearWatch(watch);}catch{}watch=null;}api=null;button.disabled=false;stopButton.hidden=clear; if(clear){marker?.remove();marker=null;say('Konum: cihaz konumunu göstermek için düğmeye dokunun.');}}
 function valid(p){return p&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180;}
 async function locate(){stop();if(!isActive())return;if(!secure()){say('Konum için HTTPS ve tarayıcı konum izni gerekir.');return;}api=geolocation();if(!api){say('Bu tarayıcı cihaz konumunu desteklemiyor.');return;}const g=api,token=++seq;button.disabled=true;stopButton.hidden=false;say('Cihaz konumu bekleniyor…');
 const fail=e=>{if(token!==seq)return;stop();say(e?.code===1?'Konum izni verilmedi. Telefon ve tarayıcının site konum iznini kontrol edin.':e?.code===3?'Konum isteği zaman aşımına uğradı. Konum servislerini açıp yeniden deneyin.':'Cihaz konumu alınamadı. Konum servislerini ve bağlantıyı kontrol edin.');};
 try{await openMap();if(token!==seq||!isActive())return;const map=getMap();if(!map)throw Error('Harita açılamadı.');let first=true;const update=p=>{if(token!==seq||!isActive()||getMap()!==map)return;if(!valid(p?.coords))return fail({code:2});clearTimeout(timer);timer=null;const c=p.coords,coord=[c.longitude,c.latitude];try{if(!marker){const node=document.createElement('div');node.className='tosun-device-position';node.title='Cihaz konumu';node.setAttribute('aria-label','Cihaz konumu');marker=markerFactory(node).setLngLat(coord).addTo(map);}else marker.setLngLat(coord);if(first){const center=()=>{if(token===seq&&getMap()===map)map.easeTo({center:coord,zoom:Math.max(14,map.getZoom()),duration:250});};if(!isReady()&&typeof map.once==='function')map.once('load',()=>requestAnimationFrame(()=>requestAnimationFrame(center)));else if(typeof requestAnimationFrame==='function')requestAnimationFrame(center);else center();first=false;}say('Cihaz konumu'+(Number.isFinite(c.accuracy)?' · yaklaşık ±'+Math.round(c.accuracy)+' m':'')+' · rota ve filtreler değişmedi.');button.disabled=false;}catch{fail({code:2});}};
 timer=setTimeout(()=>fail({code:3}),18000);const opts={enableHighAccuracy:true,timeout:15000,maximumAge:5000};if(typeof g.watchPosition==='function'){const id=g.watchPosition(update,fail,opts);if(token===seq)watch=id;else g.clearWatch(id);}else g.getCurrentPosition(update,fail,opts);
 }catch(e){if(token===seq){stop();say('Konum gösterilemedi: '+e.message);}}
 }
 button.addEventListener('click',locate);stopButton.addEventListener('click',()=>stop());stop();return {locate,stop};
}
root.TOSUNMapLocation={create};if(typeof module==='object'&&module.exports)module.exports={create};
})(globalThis);
