// 도시 품질 검사 한 번에: 서울 도로·지형·건물·차·명소 시점·비행 + 다른 도시 GLB 원본
// node tools/qa/run_all.mjs <network.json> <서울 groundDir> <seoul_ways.json> <다른 도시 groundDir> <출력 폴더>
//   출력: report.json(전부), report.md(종류별 개수 + 심한 순 목록). P0 가 있으면 끝 코드 1
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
const [, , NET, GROUND, WAYS, OTHER, OUT] = process.argv;
if (!OUT) { console.error('쓰는 법: run_all.mjs <network.json> <groundDir> <seoul_ways.json> <otherGroundDir> <outDir>'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const R = 'tools/seoul/roads/', jobs = [
  ['청크 경계', [R + 'check_seams.mjs', NET, GROUND]],
  ['깎은 뒤 경계', [R + 'check_cuts.mjs', GROUND]],
  ['끊긴 도로', [R + 'check_deadends.mjs', NET, GROUND, WAYS]],
  ['노면', [R + 'check_surface.mjs', NET, GROUND]],
  ['차량', [R + 'check_traffic.mjs', NET, 'src/data/seoul-traffic.js', GROUND]],
  ['건물', [R + 'check_buildings.mjs', NET, GROUND]],
  ['명소 시점', ['tools/qa/check_views.mjs', GROUND]],
  ['비행', ['tools/qa/check_flights.mjs', GROUND]],
  ['다른 도시', ['tools/qa/check_chunks.mjs', OTHER]]
];
const all = [], fail = [], q = jobs.slice(), t0 = Date.now();
const run = ([name, args], i) => new Promise((res) => {
  const f = path.join(OUT, `.${i}.jsonl`), log = [];
  fs.rmSync(f, { force: true });
  const p = spawn(process.execPath, ['--max-old-space-size=6000', ...args], { env: { ...process.env, QA_OUT: f } });
  p.stdout.on('data', (d) => log.push(d)); p.stderr.on('data', (d) => log.push(d));
  p.on('close', (code) => {
    fs.writeFileSync(path.join(OUT, `${name.replace(/ /g, '_')}.log`), Buffer.concat(log));
    const n = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
    for (const o of n) all.push({ check: name, ...o });
    fs.rmSync(f, { force: true });
    const crashed = code !== 0 && /Error:|at file:|Cannot find/.test(Buffer.concat(log).toString());
    if (crashed) fail.push(name);
    console.log(crashed ? '검사 자체가 멈춤' : '끝', name, `${((Date.now() - t0) / 1000).toFixed(0)}초`, `문제 ${n.length}`);
    res();
  });
});
let k = 0;
await Promise.all(Array.from({ length: Math.min(4, Math.max(1, os.cpus().length >> 1)) }, async () => { while (q.length) await run(q.shift(), k++); }));
all.sort((a, b) => a.sev.localeCompare(b.sev) || parseFloat(b.value) - parseFloat(a.value));
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(all, null, 1));
const by = {};
for (const o of all) { const c = (by[`${o.check} | ${o.type}`] ||= { P0: 0, P1: 0, P2: 0 }); c[o.sev]++; }
const md = ['# 도시 품질 검사', '', '| 검사 | 종류 | P0 | P1 | P2 |', '|---|---|--:|--:|--:|', ...Object.entries(by).map(([n, c]) => `| ${n} | ${c.P0} | ${c.P1} | ${c.P2} |`), '', '| 심각도 | 도시 | 파일 | 종류 | x, z | 측정값 | 메모 |', '|---|---|---|---|---|---|---|', ...all.slice(0, 400).map((o) => `| ${o.sev} | ${o.city} | ${o.glb} | ${o.type} | ${o.x}, ${o.z} | ${o.value} | ${o.note} |`)];
fs.writeFileSync(path.join(OUT, 'report.md'), md.join('\n') + '\n');
console.log(`문제 ${all.length} (P0 ${all.filter((o) => o.sev === 'P0').length})`, fail.length ? `멈춘 검사: ${fail.join()}` : '', '→', path.join(OUT, 'report.md'));
process.exitCode = fail.length || all.some((o) => o.sev === 'P0') ? 1 : 0;
