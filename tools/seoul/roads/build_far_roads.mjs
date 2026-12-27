// 청크 밖에 깔린 도로 자리 → src/data/seoul-far-roads.js (바탕 시가지가 그 위에 집을 세우지 않게)
// node tools/seoul/roads/build_far_roads.mjs <network.json>
import fs from 'node:fs';
const net = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), out = [];
for (const r of net.roads) for (let k = 0; k < r.p.length; k += 2) {
  if (r.own[k] !== 'han') continue;
  const [x, , z] = r.p[k];
  out.push(Math.round(x), Math.round(z), Math.ceil(Math.max(r.hl[k], r.hr[k])));
}
fs.writeFileSync(new URL('../../../src/data/seoul-far-roads.js', import.meta.url), `// tools/seoul/roads/build_far_roads.mjs 가 만듦: x, z, 반폭 (12m 간격)\nexport const SEOUL_FAR_ROADS = [${out.join(',')}];\n`);
console.log('점', out.length / 3);
