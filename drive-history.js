(function (root) {
'use strict';
const named = {observation:'Araç durumu', session:'Sürüş / park', trip:'Elle girilen sürüş', charge:'Şarj', park:'Parkta SOC düşüşü'};
const tz = 3 * 3600000;
const stamp = value => {
  if (typeof value !== 'string') return NaN;
  return Date.parse(value.includes('T') && !/(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? value+'+03:00' : value);
};
const local = value => Number.isFinite(stamp(value)) ? new Date(stamp(value) + tz).toISOString().slice(0,16) : '';
const day = value => local(value).slice(0, 10);
const equalTime = (a,b) => !!a && !!b && (a === b || stamp(a) === stamp(b));
const samePoint = (row,date,odo) => equalTime(row.date,date) && Number(row.odo) === Number(odo);
const byId = (rows,id) => rows.find(row => String(row.id) === String(id));
const counterRows = (data,date,odo) => data.consumptionSnapshots.filter(row =>
  row.source === 'dashboard-quick' && samePoint(row,date,odo));

function retimeCounters(rows,next) {
  for (const row of rows) {
    row.date = next.date;
    row.odo = next.odo;
  }
}

function syncCurrent(data, edits) {
  const s = data.settings;
  const previous = stamp(s.currentSocUpdatedAt);
  const ownerEdits = edits.filter(({next}) => next.scope !== 'previous_owner');
  if (!ownerEdits.some(({old,next}) => stamp(old.date) === previous || stamp(next.date) >= previous)) return;
  const latest = data.socSnapshots.reduce((pick,row) => {
    if (row.scope === 'previous_owner' || row.soc == null || row.soc === '' || !Number.isFinite(stamp(row.date)) || stamp(row.date) > Date.now()) return pick;
    return !pick || stamp(row.date) > stamp(pick.date) ? row : pick;
  },null);
  const latestEdit = ownerEdits.find(({next}) => latest && equalTime(next.date,latest.date));
  const current = latestEdit?.next || latest;
  if (current) Object.assign(s,{currentOdo:current.odo,currentSoc:current.soc,currentSocUpdatedAt:current.date});
}

function update(data,kind,id,patch,expected) {
  const record = byId(kind === 'session' ? data.driveSessions : data.socSnapshots,id);
  if (!record || (expected && JSON.stringify(record) !== expected)) {
    throw new Error('Kayıt değişti. Listeyi yenileyip tekrar açın.');
  }
  const edits = [];
  if (kind === 'observation') {
    const old = {...record};
    if (data.activeDrive && String(data.activeDrive.id) === String(record.sessionId)) {
      throw new Error('Bu SOC noktası açık bir sürüşe bağlı. Önce sürüşü tamamlayın.');
    }
    Object.assign(record,patch);
    retimeCounters(counterRows(data,old.date,old.odo),record);
    edits.push({old,next:record});
  } else {
    if (record.complete && (stamp(patch.startAt) >= stamp(patch.endAt) || patch.startOdo > patch.endOdo)) {
      throw new Error('Bitiş zamanı başlangıçtan sonra olmalı ve bitiş kilometresi başlangıçtan düşük olmamalı.');
    }
    const old = {...record};
    Object.assign(record,patch);
    if (record.complete) record.distance = record.endOdo - record.startOdo;
    const startCounters = record.complete && old.startAt ? counterRows(data,old.startAt,old.startOdo) : [];
    const endCounters = old.endAt ? counterRows(data,old.endAt,old.endOdo) : [];
    function syncBoundary(side,counters) {
      const date = record[side+'At'], odo = record[side+'Odo'], soc = record[side+'Soc'];
      retimeCounters(counters,{date,odo});
      for (const point of data.socSnapshots) {
        if (String(point.sessionId) !== String(record.id)) continue;
        const isStart = point.kind === 'drive_start';
        const isEnd = point.kind === 'drive_end' || point.kind === 'drive_end_unpaired';
        if ((side === 'start' && isStart) || (side === 'end' && isEnd)) {
          const prior = {...point};
          Object.assign(point,{date,odo,soc});
          edits.push({old:prior,next:point});
        }
      }
    }
    if (record.complete) syncBoundary('start',startCounters);
    syncBoundary('end',endCounters);
    for (const trip of data.trips) {
      if (String(trip.linkedDriveId) !== String(record.id)) continue;
      Object.assign(trip,{date:day(record.endAt),distance:record.distance,consumption:record.consumption,
        startSoc:record.startSoc,endSoc:record.endSoc});
    }
  }
  syncCurrent(data,edits);
}

if (typeof module === 'object' && module.exports) {
  module.exports = {update};
  return;
}
const $ = id => document.getElementById(id);
const dialog = $('historyEdit532');
const types = $('historyKind532');
const search = $('historySearch532');
const tbody = $('historyRows532');
const showMore = $('historyMore532');
const asText = (value, unit='',digits=0) => value === '' || value == null || !Number.isFinite(Number(value))
  ? '—' : Number(value).toLocaleString('tr-TR',{maximumFractionDigits:digits}) + unit;
const dateText = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? value.split('-').reverse().join('.')
  : local(value).split('T').map((v,i) => i ? v : v.split('-').reverse().join('.')).join(' ');
function add(parent,tag,text,cls='') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  parent.append(node);
  return node;
}
let items = [], limit = 20, selected = null;
function draw() {
  const query = search.value.trim().toLocaleLowerCase('tr-TR');
  const filtered = items.filter(item => (!types.value || item.kind === types.value) &&
    (!query || (item.query.toLocaleLowerCase('tr-TR').includes(query)||(/^\d{4,}$/.test(query)&&String(item.record.odo??'').includes(query)))));
  tbody.replaceChildren();
  $('historyResult532').textContent = filtered.length ? 'Gösterilen '+Math.min(limit,filtered.length)+' / '+filtered.length : 'Bu filtreye uygun kayıt yok.';
  showMore.hidden = filtered.length <= limit;
  for (const entry of filtered.slice(0,limit)) {
    const row = add(tbody,'article','','history-row532'+(entry.kind==='charge'?' history-charge55':entry.kind==='park'?' history-park552':''));
    const main = add(row,'div','');
    add(main,'b',entry.title);
    add(main,'small',entry.info);
    add(main,'span',entry.soc,'history-soc532');
    if(entry.kind==='park'){
      if(entry.park.editable){
        const label=add(row,'label','Neden · isteğe bağlı','park-cause552');
        const reason=document.createElement('select');
        reason.add(new Option('Nedeni bilinmiyor',''));
        for(const [value,text] of Object.entries(root.TOSUNParkSoc.labels))reason.add(new Option(text,value));
        reason.value=entry.park.reason;
        label.append(reason);
        reason.onchange=()=>{
          if(locked())return;
          try{
            root.T10XApp.updateData(data=>root.TOSUNParkSoc.annotate(data,entry.park,reason.value));
            $('historyResult532').textContent+=' · Park nedeni kaydedildi.';
          }catch(error){
            reason.value=entry.park.reason;
            $('historyResult532').textContent=error.message;
          }
        };
      }
      continue;
    }
    const button = add(row,'button','Düzenle','secondary');
    button.type = 'button';
    button.setAttribute('aria-label',entry.title+' · düzenle');
    button.onclick = () => open(entry);
    if (entry.kind !== 'charge' && (entry.kind !== 'observation' || entry.record.kind !== 'drive_start')) {
      const remove = add(row,'button','Sil','link-btn');
      remove.type = 'button';
      remove.onclick = () => root[entry.kind === 'session'?'deleteDriveSession':entry.kind === 'trip'?'deleteTrip':'deleteSocSnapshot'](entry.record.id);
    }
  }
}

function render(data) {
  const ids = new Set(data.driveSessions.map(row => String(row.id)));
  const startEnd = (start,end) => 'Başlangıç '+asText(start,'%',2)+' · Bitiş '+asText(end,'%',2);
  const entry = (record,kind,date,info,soc,km) => ({record,kind,date,info,soc, title:named[kind]+' · '+(dateText(date)||'Tarih eksik'),
    query:[date,dateText(date),info,km].join(' ')});
  items = [
    ...(root.TOSUNParkSoc?.observations(data)||[]).map(park=>{
      const minutes=Math.round((park.to-park.from)/60000);
      const duration=minutes>=60?`${Math.floor(minutes/60)} sa ${minutes%60} dk`:minutes>=1?`${minutes} dk`:'1 dakikadan kısa';
      const info=asText(park.odo,' km',1)+' · '+dateText(new Date(park.from).toISOString())+' → '+dateText(park.endDate)+' · '+duration;
      return {...entry({odo:park.odo},'park',park.endDate,info,
        startEnd(park.startSoc,park.endSoc)+' · −'+asText(park.drop,' puan',2),park.odo),park};
    }),
    ...(data.charges||[]).filter(Boolean).map(row => {
      const type = ['AC','DC'].includes(row.type) ? row.type : '';
      const minutes = Number(row.durationMin);
      const startsAt = stamp(row.date);
      const exact = String(row.date||'').includes('T') && Number.isFinite(startsAt);
      const endsAt = exact && Number.isFinite(minutes) && minutes > 0 && minutes <= 10080
        ? dateText(new Date(startsAt+minutes*60000).toISOString()) : '';
      const validSoc = value => value !== null && value !== '' && value !== undefined && Number.isFinite(Number(value)) && Number(value)>=0 && Number(value)<=100;
      const delta = validSoc(row.startSoc)&&validSoc(row.endSoc) ? Number(row.endSoc)-Number(row.startSoc) : null;
      const info = [asText(row.odo,' km',1),row.energy==null?'':asText(row.energy,' kWh',2),
        row.provider||row.location,endsAt?'Bitiş '+endsAt:'',row.scope==='previous_owner'?'Önceki sahip':''].filter(Boolean).join(' · ');
      const charge = entry(row,'charge',row.date,info,startEnd(row.startSoc,row.endSoc)+
        (delta===null?'':' · '+(delta>0?'+':'')+asText(delta,' puan',2)),row.odo);
      charge.title = (type?type+' şarj':'Şarj')+' · '+(dateText(row.date)||'Tarih eksik');
      charge.query += ' '+charge.title+' '+charge.soc;
      return charge;
    }),
    ...data.socSnapshots.filter(row => !ids.has(String(row.sessionId))).map(row => {
      const counter = counterRows(data,row.date,row.odo);
      const counterInfo = counter.length === 1 ? ' · Son şarjdan beri '+asText(counter[0].sinceCharge,' kWh/100 km',2) : '';
      return entry(row,'observation',row.date,asText(row.odo,' km',1)+counterInfo,'SOC '+asText(row.soc,'%',2),row.odo);
    }),
    ...data.driveSessions.map(row => entry(row,'session',row.endAt || row.startAt,
      row.complete ? asText(row.distance,' km',1)+' · '+asText(row.consumption,' kWh/100 km',2) : asText(row.endOdo,' km',1)+' · Başlangıç kaydı yok',
      startEnd(row.startSoc,row.endSoc),[row.startOdo,row.endOdo].join(' '))),
    ...data.trips.filter(row => !ids.has(String(row.linkedDriveId))).map(row => entry(row,'trip',row.date,
      [asText(row.distance,' km',1),asText(row.consumption,' kWh/100 km',2),row.route].filter(Boolean).join(' · '),
      startEnd(row.startSoc,row.endSoc),'')),
  ].sort((a,b) => (stamp(b.date)||0)-(stamp(a.date)||0));
  draw();
}

const typesByField = {
  date:['Tarih ve saat (Türkiye)','datetime-local'],
  odo:['Kilometre','number',0],
  soc:['SOC (%)','number',0,100],
  startAt:['Başlangıç tarihi ve saati (Türkiye)','datetime-local'],
  startOdo:['Başlangıç kilometresi','number',0],
  startSoc:['Başlangıç SOC (%)','number',0,100],
  endAt:['Bitiş tarihi ve saati (Türkiye)','datetime-local'],
  endOdo:['Bitiş kilometresi','number',0],
  endSoc:['Bitiş SOC (%)','number',0,100],
  consumption:['Sürüş ortalaması (kWh/100 km)','number',0,100],
  temp:['Dış hava sıcaklığı (°C)','number',-50,60],
};
const locked = () => $('appShell').hidden || document.body.classList.contains('auth-locked');
function open(entry) {
  if (locked()) return;
  if (entry.kind === 'charge') {
    root.editCharge(entry.record.id);
    return;
  }
  if (entry.kind === 'trip') {
    root.editTrip(entry.record.id);
    return;
  }
  const fields = $('historyFields532');
  fields.replaceChildren();
  $('historyError532').textContent = '';
  $('historyTitle532').textContent = entry.title;
  selected = entry;
  const {record,kind} = entry;
  const keys = kind === 'observation' ? ['date','odo','soc','temp'] :
    [...(record.complete ? ['startAt','startOdo','startSoc'] : []),'endAt','endOdo','endSoc','consumption','temp'];
  for (const key of keys) {
    const [labelText,type,min,max] = typesByField[key];
    const label = add(fields,'label',labelText);
    const input = document.createElement('input');
    input.type = type;
    input.name = key;
    input.value = type === 'datetime-local' ? local(record[key]) : record[key] ?? '';
    input.required = type === 'datetime-local' || key.toLowerCase().endsWith('odo') || key.toLowerCase().endsWith('soc');
    if (type === 'number') {
      input.step = 'any';
      if (min !== undefined) input.min = String(min);
      if (max !== undefined) input.max = String(max);
    }
    label.append(input);
  }
  dialog.showModal();
}

$('historyEditForm532').addEventListener('submit',event => {
  event.preventDefault();
  if (!selected || locked()) { dialog.close(); return; }
  const {kind,record} = selected;
  const patch = {};
  try {
    for (const [key,value] of new FormData(event.currentTarget)) {
      if (typesByField[key][1] === 'datetime-local') {
        patch[key] = value === local(record[key]) ? record[key] : new Date(value+'+03:00').toISOString();
        if (stamp(patch[key]) > Date.now()) throw new Error('Kayıt tarihi gelecekte olamaz.');
      } else {
        patch[key] = value === '' ? null : Number(value);
      }
    }
    if (patch.temp !== (record.temp ?? null)) {
      patch.tempSource = patch.temp == null ? null : 'manual';
      patch.tempObservedAt = patch.temp == null ? null : patch.date || patch.endAt;
    }
    root.T10XApp.updateData(data => update(data,kind,record.id,patch,JSON.stringify(record)));
    dialog.close();
    $('historyResult532').textContent += ' · Kayıt güncellendi.';
  } catch (error) {
    $('historyError532').textContent = error.message;
  }
});
$('historyCancel532').onclick = () => dialog.close();
dialog.addEventListener('close',() => { selected = null; });
showMore.onclick = () => { limit += 20; draw(); };
for (const control of [types,search]) control.addEventListener('input',() => { limit = 20; draw(); });
document.querySelectorAll('[data-drive-history]').forEach(button => {
  button.onclick = () => {
    document.querySelector('.appnav [data-tab="trips"]').click();
    types.value=button.dataset.driveHistory==='park'?'park':'';
    search.value='';
    limit=20;
    draw();
    $('driveHistory532').scrollIntoView({block:'start'});
    search.focus({preventScroll:true});
  };
});
root.TOSUNDriveHistory = {render};
})(globalThis);
