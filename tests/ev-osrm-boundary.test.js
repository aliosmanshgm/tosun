const A=require('node:assert/strict'),P=require('../ev-routing-provider-model'),G=require('../ev-route-model');
const a=[30.2,38.46],b=[30.259748,38.463005],c=[30.31,38.46],m=[30.29,38.46],shift=(p,d)=>[p[0],p[1]+d];
const line=coordinates=>({type:'LineString',coordinates});
const leg=(coords,distance=5000,duration=300)=>({distance,duration,steps:[{geometry:line(coords)},{geometry:line([coords.at(-1),coords.at(-1)])}]});
const fixture=()=>({code:'Ok',waypoints:[a,b,c].map(location=>({location})),routes:[{geometry:line([a,b,m,c]),distance:10000,duration:600,legs:[leg([a,b]),leg([b,m,c])]}]});
// The original bug: ~0.8 m difference in reported snap, ~0.4 m step boundary difference.
let f=fixture();f.waypoints[1].location=shift(b,.000007);f.routes[0].legs[0].steps[1].geometry.coordinates=[shift(b,.000004),shift(b,.000004)];f.routes[0].legs[1].steps[0].geometry.coordinates[0]=shift(b,.000004);
let route=P.fromOSRM(f,3);A.deepEqual(route.coordinates,[a,b,m,c]);A.deepEqual(route.waypointIndices,[0,1,3]);A.equal(route.distanceMeters,10000);A.equal(route.durationSeconds,600);
// A different snap, step gap, interior overview mismatch or reversed event cannot pass.
for(const [mut,code] of [[x=>x.waypoints[1].location=shift(b,.0001),'OSRM_LEG_BOUNDARY'],[x=>x.routes[0].legs[0].steps[1].geometry.coordinates=[shift(b,.0001)],'OSRM_STEP_JOIN'],[x=>x.routes[0].geometry.coordinates[2]=shift(m,.00001),undefined]]){f=fixture();mut(f);A.throws(()=>P.fromOSRM(f,3),e=>code?e.code===code&&e.legIndex===0:e.message.includes('tam rota'));}
// Full overview waypoint itself must satisfy the tolerance; no stacked tolerance.
f=fixture();f.waypoints[1].location=shift(b,.000017);f.routes[0].geometry.coordinates[1]=shift(b,-.000017);A.throws(()=>P.fromOSRM(f,3),/tam rota ile durak/);
// Confirm a collapsed OSRM leg. Only an optional lock pin can be removed.
f={code:'Ok',waypoints:[a,b,b,c].map(location=>({location})),routes:[{geometry:line([a,b,c]),distance:10000,duration:600,legs:[leg([a,b]),leg([b,b],0,0),leg([b,c])]}]};
let err;try{P.fromOSRM(f,4);}catch(e){err=e;}A.equal(err.code,'OSRM_COLLAPSED_LEG');A.equal(err.legIndex,1);
const controls=[{eventIndex:0,coordinate:a},{discovery:true,coordinate:b},{coordinate:b},{eventIndex:1,coordinate:c}];
const request={ordered:controls,coordinates:controls.map(x=>x.coordinate),attempt:1,eventCount:2,avoidFeatures:[]};
const retry=P.retryCollapsedLock(request,err);A.deepEqual(retry.ordered,[controls[0],controls[1],controls[3]]);A.equal(retry.attempt,2);A.equal(request.ordered.length,4);A.equal(P.retryCollapsedLock(retry,err),null);
A.equal(P.retryCollapsedLock({...request,ordered:[controls[0],controls[1],{eventIndex:1,coordinate:b},controls[3]]},err),null);A.equal(P.retryCollapsedLock(request,{...err,code:'OSRM_LEG_BOUNDARY'}),null);
// Explicitly empty steps with confirmed zero metrics may also be retried.
const empty=structuredClone(f);empty.routes[0].legs[1].steps=[];A.throws(()=>P.fromOSRM(empty,4),{code:'OSRM_COLLAPSED_LEG'});
// Empty geometry with nonzero distance is corruption, not a removable pin.
f.routes[0].legs[1].distance=50;A.throws(()=>P.fromOSRM(f,4),{code:'OSRM_INVALID_LEG'});
// Repeated waypoint at an earlier vertex must still map by actual leg order.
f=fixture();f.routes[0].legs[0]=leg([a,b,m,b]);f.routes[0].geometry=line([a,b,m,b,m,c]);route=P.fromOSRM(f,3);A.deepEqual(route.waypointIndices,[0,3,5]);
console.log('OSRM boundary: metre precision, exact overview preserved, corrupt paths rejected, collapsed optional lock retry, mandatory pins and repeated stop order retained.');
