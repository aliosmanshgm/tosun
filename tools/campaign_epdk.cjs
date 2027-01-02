'use strict';

const fs = require('node:fs');
const { parse } = require('../epdk-rest');

function summarize(raw) {
  const brands = new Map();
  for (const station of parse(raw)) {
    if (station.service !== 'HALKA_ACIK' || !station.brand) continue;
    const brand = station.brand.slice(0, 120);
    const entry = brands.get(brand) || { brand, national: 0, ankara: 0 };
    entry.national += 1;
    if (station.province === 'ANKARA') entry.ankara += 1;
    brands.set(brand, entry);
  }
  if (!brands.size || ![...brands.values()].some(entry => entry.ankara > 0)) {
    throw new Error('EPDK yanıtında Ankara kapsamı bulunamadı.');
  }
  return [...brands.values()];
}

if (require.main === module) {
  process.stdout.write(JSON.stringify(summarize(JSON.parse(fs.readFileSync(0, 'utf8')))));
}
module.exports = { summarize };
