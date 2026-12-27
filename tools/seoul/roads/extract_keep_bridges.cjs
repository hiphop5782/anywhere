// 도로가 아닌 진짜 다리(철교·보행교) 자리만 뽑아 keep-bridges.json 으로. node extract_keep_bridges.cjs <osm 폴더>
const fs = require('fs'), path = require('path');
const D = process.argv[2], m = new Map();
for (const f of fs.readdirSync(D).filter((f) => /^osm_(chunk\d|p\d|anguk|namsan)/.test(f))) {
  let j; try { j = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); } catch { continue; }
  for (const e of j.elements || []) {
    const t = e.tags || {};
    if (e.type !== 'way' || !e.geometry || !t.bridge || t.bridge === 'no') continue;
    if (/^(rail|subway|light_rail|monorail)$/.test(t.railway || '')) m.set(e.id, [1, e.geometry]);
    else if (/^(footway|path|pedestrian|cycleway|steps)$/.test(t.highway || '')) m.set(e.id, [0, e.geometry]);
  }
}
const K = 111320 * Math.cos((37.55117 * Math.PI) / 180), r = (v) => Math.round(v * 10) / 10;
const out = [...m.values()].map(([k, g]) => [k, g.map((l) => [r((l.lon - 126.98823) * K), r(-(l.lat - 37.55117) * 110990)])]);
fs.writeFileSync(path.join(__dirname, 'keep-bridges.json'), JSON.stringify(out));
console.log('철교', out.filter((o) => o[0]).length, '보행교', out.filter((o) => !o[0]).length);
