const {test}=require('node:test'),a=require('node:assert/strict'),m=require('../receipt-model');
const values=s=>Object.fromEntries(m.parse(s,['Trugo','ZES']).filter(x=>!x.conflict).map(x=>[x.field,x.value]));
test('Turkish session with split lines, amounts and decimal comma',()=>{
 a.deepEqual(values('TRUGO\nŞarj Başlangıcı 11.12.2026 15:42\nŞarj Tipi DC\nAlınan Enerji\n42,65 kWh\nŞarj Süresi 00:29:00\nBaşlangıç SOC %20\nBitiş SOC %68\nÖdenen Tutar 1.485,10 TL'),
 {Provider:'Trugo',Date:'2026-12-11T15:42',Type:'DC',Energy:'42.65',Duration:'29',StartSoc:'20',EndSoc:'68',Cost:'1485.1'});
});
test('OCR loss of percent symbols, peak only and session time',()=>{
 a.deepEqual(values('Başlangıç SOC 20\nBitiş SOC 68\nMaksimum Güç 98,5 kW\nŞarj süresi 1 saat 5 dk'),{StartSoc:'20',EndSoc:'68',Power:'98.5',Duration:'65'});
});
test('invoice date, unit price, KDV, discounts, invalid calendar and generic capacity excluded',()=>{
 a.deepEqual(values('Fatura tarihi 10.10.2026 12:13\nŞarj Başlangıcı 31.02.2026 13:15\nBirim fiyat 9,10 TL/kWh\nKDV tutarı 90 TL\nİndirim tutarı 50 TL\nKapasite 88,5 kWh\nAC/DC\nTüketim 18 kWh/100 km'),{});
});
test('conflicting readings require correction',()=>{
 a.deepEqual(values('12 kWh\n20 kWh\nTrugo\nZES\nAC\nDC'),{});
 a.ok(m.parse('12 kWh\n20 kWh')[0].conflict);
});
test('prefer amount paid over other charges, free valid',()=>{
 a.equal(values('Şarj ücreti 120 TL\nÖdenen 0,00 TL').Cost,'0');
});
test('only known brands and no implicit time',()=>{
 a.deepEqual(values('Bilinmeyen\nŞarj başlangıcı 12.12.2026\nSOC %10 → %80'),{StartSoc:'10',EndSoc:'80'});
});
test('duplicate stop, distinct owner',()=>{
 const row={date:'2026-12-11T15:42:15',energy:42.65};
 a.ok(m.duplicate([row],'2026-12-11T15:42','42.65'));a.ok(!m.duplicate([{...row,scope:'previous_owner'}],row.date,42.65));
 a.ok(!m.duplicate([row],'2026-12-11T15:43',42.65));
});
