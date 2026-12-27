// 구역마다 땅이 차지하는 네모 → src/data/seoul-chunk-rects.js (구역 중심이 멀어도 모서리가 가까우면 불러오게)
// node tools/seoul/roads/build_chunk_rects.mjs <groundDir>
import fs from 'node:fs';
import { Ground } from './ground.mjs';
const G = new Ground(process.argv[2]), o = {};
for (const c of G.chunks) o[c.id] = [c.x0, c.z0, c.x1, c.z1].map(Math.round);
fs.writeFileSync(new URL('../../../src/data/seoul-chunk-rects.js', import.meta.url), `// tools/seoul/roads/build_chunk_rects.mjs 가 만듦: 구역별 [x0, z0, x1, z1]\nexport const SEOUL_CHUNK_RECTS = ${JSON.stringify(o)};\n`);
console.log('구역', G.chunks.length);
