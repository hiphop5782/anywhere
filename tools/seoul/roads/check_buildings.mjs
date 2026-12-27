// 노면을 덮고 선 건물·명소를 찾아 고칠 방법까지 정함 (고가 아래·다리 위 구조물은 뺌)
// node check_buildings.mjs <network.json> <groundDir> [fix.json]
//   fix.json 을 주면 고칠 목록을 쓰고, 고친 뒤 남는 것을 셈. 앱(seoul-roads.js)이 청크를 읽을 때 이 목록대로 옮기거나 지움
import { issue } from '../../qa/issue.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Surface } from './surface.mjs';
import { parts } from './parts.mjs';
import { mask } from './asphalt.mjs';
const [, , NET, GDIR, OUT] = process.argv;
const S = new Surface(NET, GDIR), rows = [], paved = mask(['road', 'bridge'], 1); // paved: 교차로를 메운 노면까지 실제로 깔린 자리

const G = 1.5;
// 실제로 다른 곳에 진짜 건물이 있어 지워도 되는 어림 명소 탑
const DUP = [
  ['city-seongsu-forest', 4620, 1080, 80],     // 서울숲 안 흰 판 넷 (실제로 없는 건물)
  ['city-seongsu-forest', 4180, 770, 70],      // 서울숲 교차로 위 쌍둥이 탑 (진짜 주상복합은 4870,680 쪽에 있음)
  ['city-gwangjin-walkerhill', 7270, 1210, 80], // 건대입구 교차로의 유리 탑 셋 (진짜 스타시티는 7410,1500)
  ['city-cheongnyangni-koreauniv', 5184, -3338, 110] // 왕산로 위 탑 넷 (진짜 주상복합은 5050,-3110)
  , ['city-gangnam-yeoksam', 3475, 5880, 130]   // 강남대로 위 유리 탑 셋 (진짜 삼성타운은 3320,5950)
  , ['city-songpa-suseo-munjeong', 9988, 7088, 60], ['city-jungnang-sangbong', 8558, -5035, 60] // 사거리를 통째로 덮은 어림 상자
];
const COVER = [['city-coex-samsung', 6928, 2184, 30]]; // 큰길을 통째로 덮은 긴 건물 (강변도로 위 보행 덮개를 건물로 잘못 세운 것)
const SKIP = [['city-jamsil-lotte', 10025, 4265, 120], ['city-dongdaemun', 1915, -1735, 60], ['city-dongdaemun', 1886, -2325, 60]]; // 앱에서 새 모델로 바뀌는 것: 롯데타워·DDP·흥인지문
const near = (L, id, x, z) => L.some(([c, a, b, R]) => c === id && Math.hypot(a - x, b - z) < R);
function footprint(T, ts) {
  const B = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
  for (const t of ts) for (let v = 0; v < 9; v++) { const a = v % 3, w = T[t * 9 + v]; if (w < B[a * 2]) B[a * 2] = w; if (w > B[a * 2 + 1]) B[a * 2 + 1] = w; }
  const [x0, x1, , , z0, z1] = B, W = Math.ceil((x1 - x0) / G) + 1, H = Math.ceil((z1 - z0) / G) + 1, cells = [];
  if (W * H > 4e6) return { B, cells };
  const M = new Uint8Array(W * H);
  for (const t of ts) {
    const q = t * 9, ax = (T[q] - x0) / G, az = (T[q + 2] - z0) / G, bx = (T[q + 3] - x0) / G, bz = (T[q + 5] - z0) / G, cx = (T[q + 6] - x0) / G, cz = (T[q + 8] - z0) / G, D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(D) < 1e-3) continue;
    for (let j = Math.max(0, Math.floor(Math.min(az, bz, cz))); j <= Math.min(H - 1, Math.max(az, bz, cz)); j++) for (let i = Math.max(0, Math.floor(Math.min(ax, bx, cx))); i <= Math.min(W - 1, Math.max(ax, bx, cx)); i++) {
      const u = ((i + 0.5 - ax) * (cz - az) - (cx - ax) * (j + 0.5 - az)) / D, v = ((bx - ax) * (j + 0.5 - az) - (i + 0.5 - ax) * (bz - az)) / D;
      if (u >= 0 && v >= 0 && u + v <= 1) M[j * W + i] = 1;
    }
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (M[j * W + i]) cells.push([x0 + (i + 0.5) * G, z0 + (j + 0.5) * G]);
  return { B, cells };
}
// 자리를 (dx,dz) 옮겼을 때 노면에 걸친 칸 수. sh = 길 가장자리에서 봐주는 폭
function onRoad(o, dx, dz, sh, stop = 1e9) {
  let n = 0, el = 0, pave = 0, sample = null; const y0 = o.B[2], y1 = o.B[3];
  for (const [x, z] of o.cells) {
    const h = S.hit(x + dx, z + dz, null, null, sh, (r, k) => { const y = (r.p[k][1] + r.p[k - 1][1]) / 2; return y > y0 - 2 && y < y1 - 2; });
    if (!h) {
      const q = paved.get(x + dx, z + dz)?.find((y) => y > y0 - 2 && y < y1 - 2);
      if (q === undefined) continue;
      pave++;
      if (sh < 2) { n++; if (q > (S.ground.height(x + dx, z + dz) ?? q) + 4) el++; if (n >= stop) break; }
      continue;
    }
    n++; sample = h; const y = (h[0].p[h[1]][1] + h[0].p[h[1] - 1][1]) / 2;
    if (y > (S.ground.height(x + dx, z + dz) ?? y) + 4) el++;
    if (n >= stop) break;
  }
  return { n, el, sample, pave };
}
const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (L) => { const h = []; for (const q of L) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return half(p).concat(half(p.reverse())); };
const fixes = {}, stat = {}; let left = 0, huts = 0;
// 산속 외딴 건물: 지도에 높이가 없어 5층 상가로 서 있음 → 실제 산장·암자처럼 한 층으로 낮춤. 연주대 꼭대기 관측소·절은 그대로
const RG = new Set(); for (const r of S.roads) for (const p of r.p) RG.add(Math.floor(p[0] / 60) * 100003 + Math.floor(p[2] / 60));
const nearRoad = (x, z) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (RG.has((Math.floor(x / 60) + a) * 100003 + Math.floor(z / 60) + b)) return true; return false; };
const KEEP = [[-2143, 11792, 40]];
const steep = (x, z, y) => [[45, 0], [-45, 0], [0, 45], [0, -45]].some(([a, b]) => Math.abs((S.ground.height(x + a, z + b) ?? y) - y) > 9);
for (const c of S.ground.chunks) {
  const all = [];
  for (const kind of ['bldgs', 'landmarks']) {
    const f = path.join(GDIR, `${c.id}.${kind}.f32`);
    if (!fs.existsSync(f)) continue;
    const b = fs.readFileSync(f), T = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
    let P = parts(T).map((ts) => ({ kind, T, ts, ...footprint(T, ts) }));
    if (kind === 'landmarks') { // 몸통·지붕·간판이 따로 떨어져 있으니 겹치는 것끼리 한 건물로
      for (let again = true; again;) { again = false; for (let i = 0; i < P.length; i++) for (let j = P.length - 1; j > i; j--) { const a = P[i].B, q = P[j].B; if (a[0] < q[1] - 0.3 && q[0] < a[1] - 0.3 && a[4] < q[5] - 0.3 && q[4] < a[5] - 0.3) { P[i] = { kind, T, ts: P[i].ts.concat(P[j].ts), ...footprint(T, P[i].ts.concat(P[j].ts)) }; P.splice(j, 1); again = true; } } }
    }
    else { // 1층 상가와 위층이 따로 떨어진 건물: 평면 자리가 같고 위아래로 맞닿으면 한 건물로
      const G2 = new Map(), key = (B) => `${Math.round((B[0] + B[1]) / 2)},${Math.round((B[4] + B[5]) / 2)}`, keep = [];
      for (const o of P.sort((a, b) => a.B[2] - b.B[2])) {
        const [i, j] = key(o.B).split(',').map(Number); let m = null;
        for (let a = -1; a <= 1 && !m; a++) for (let b = -1; b <= 1 && !m; b++) m = (G2.get(`${i + a},${j + b}`) || []).find((q) => [0, 1, 4, 5].every((k) => Math.abs(q.B[k] - o.B[k]) < 0.8) && o.B[2] < q.B[3] + 1) || null;
        if (m) { m.ts = m.ts.concat(o.ts); m.B[2] = Math.min(m.B[2], o.B[2]); m.B[3] = Math.max(m.B[3], o.B[3]); if (o.cells.length > m.cells.length) m.cells = o.cells; continue; }
        keep.push(o); const k = key(o.B); if (!G2.has(k)) G2.set(k, []); G2.get(k).push(o);
      }
      P = keep;
    }
    all.push(...P);
  }
  const occ = new Map(), ok = (x, z) => Math.floor(x / 2) * 100003 + Math.floor(z / 2);
  all.forEach((o, i) => { o.i = i; for (const [x, z] of o.cells) occ.set(ok(x, z), i); });
  for (const o of all) {
    const [x0, x1, y0, y1, z0, z1] = o.B, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (y1 - y0 < 2.5 || !o.cells.length || near(SKIP, c.id, cx, cz)) continue;
    if (o.kind === 'landmarks' && x1 - x0 < 6 && z1 - z0 < 6 && y0 < -24) continue; // 옛 다리 교각: build_meshes 가 지움
    const dup = (o.kind === 'landmarks' && near(DUP, c.id, cx, cz)) || near(COVER, c.id, cx, cz);
    const deep = onRoad(o, 0, 0, 2.6);
    if (!deep.n && deep.pave < 4 && !dup) {
      const y = S.ground.height(cx, cz) ?? y0;
      if (o.kind === 'bldgs' && y1 - y0 > 5 && y > 45 && o.cells.length * G * G < 1500 && !nearRoad(cx, cz) && steep(cx, cz, y) && !KEEP.some(([a, b, R]) => Math.hypot(a - cx, b - cz) < R) && all.filter((q) => q.kind === 'bldgs' && Math.hypot((q.B[0] + q.B[1]) / 2 - cx, (q.B[4] + q.B[5]) / 2 - cz) < 110).length < 9) { (huts++, fixes[c.id] ||= []).push({ k: 'b', op: 'cap', y: +(Math.max(y, y0) + 4.2).toFixed(2), y0: +(y0 - 0.3).toFixed(2), y1: +(y1 + 6).toFixed(2), hull: hull(o.ts.flatMap((t) => [0, 3, 6].map((v) => [o.T[t * 9 + v], o.T[t * 9 + v + 2]]))).flatMap((p) => p.map((v) => +v.toFixed(2))) }); }
      continue;
    }
    const area = o.cells.length * G * G, on = onRoad(o, 0, 0, 0.6), base = S.ground.height(cx, cz) ?? y0;
    let fix = null;
    if (dup) fix = { op: 'cut' };
    else if (deep.n && deep.el > deep.n * 0.6 && on.n < o.cells.length * 0.5) { const y = (deep.sample[0].p[deep.sample[1]][1]) - 1.6; fix = y > base + 3 ? { op: 'cap', y: +y.toFixed(2) } : null; }
    else if (o.kind === 'bldgs' && area > 2200 && y1 - y0 < 22 && on.n > o.cells.length * 0.4) fix = { op: 'lift', y: +(Math.max(base, y0) + 7.5).toFixed(2) }; // 길 위 고가역: 기둥 위로
    if (!fix) {
      const R = o.kind === 'landmarks' || area > 2000 ? 70 : 16, st = area > 2000 ? 3 : 1;
      const thin = { ...o, cells: o.cells.length > 3000 ? o.cells.filter((_, i) => i % 5 === 0) : o.cells };
      find: for (let d = st; d <= R; d += st) for (let a = 0; a < 24; a++) {
        const dx = Math.cos((a * Math.PI) / 12) * d, dz = Math.sin((a * Math.PI) / 12) * d;
        if (onRoad(thin, dx, dz, 0.5, 1).n) continue;
        let hit = 0; for (const [x, z] of thin.cells) { const q = occ.get(ok(x + dx, z + dz)); if (q !== undefined && q !== o.i) hit++; }
        if (hit > thin.cells.length * 0.04) continue;
        const g1 = S.ground.height(cx + dx, cz + dz); if (g1 === null || g1 < -25) continue;
        const dy = g1 - base; if (Math.abs(dy) > 6) continue;
        fix = { op: 'move', d: [+dx.toFixed(2), +dy.toFixed(2), +dz.toFixed(2)] };
        for (const [x, z] of o.cells) occ.set(ok(x + dx, z + dz), o.i);
        break find;
      }
    }
    if (!fix && (area < 1200 ? on.n > o.cells.length * 0.12 || area < 300 : o.kind === 'bldgs' && area < 3000 && on.n > o.cells.length * 0.15)) fix = { op: 'cut' };
    if (!fix) for (let k = 0.97; k > 0.77 && !fix; k -= 0.02) { // 옮길 데 없는 큰 건물: 모서리만 걸쳤으면 제자리에서 조금 줄임
      const c = { ...o, cells: o.cells.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]) };
      if (onRoad(c, 0, 0, 0.6, 3).n < 3) fix = { op: 'fit', c: [+cx.toFixed(2), +cz.toFixed(2)], s: +k.toFixed(2) };
    }
    if (fix?.op === 'lift') { // 고가역 기둥: 찻길이 아닌 자리에 13m 넘게 띄워
      fix.cols = [];
      for (const [x, z] of o.cells) if (!S.hit(x, z, null, null, -1.2) && !fix.cols.some((p) => Math.hypot(p[0] - x, p[1] - z) < 13)) fix.cols.push([+x.toFixed(1), +z.toFixed(1), +((S.ground.height(x, z) ?? base) - 0.5).toFixed(1)]);
    }
    const h = deep.sample?.[0];
    if (!fix) left++;
    const op = fix ? fix.op : '못고침'; stat[op] = (stat[op] || 0) + 1;
    rows.push({ op, id: c.id, kind: o.kind, x: Math.round(cx), z: Math.round(cz), h: Math.round(y1 - y0), area: Math.round(area), deep: Math.round((deep.n + deep.pave) * G * G), road: h ? h.n || h.c : '-', d: fix?.d });
    if (fix) (fixes[c.id] ||= []).push({ k: o.kind === 'bldgs' ? 'b' : 'l', ...fix, y0: +(y0 - 0.3).toFixed(2), y1: +(y1 + 6).toFixed(2), hull: hull(o.ts.flatMap((t) => [0, 3, 6].map((v) => [o.T[t * 9 + v], o.T[t * 9 + v + 2]]))).flatMap((p) => p.map((v) => +v.toFixed(2))) });
  }
}
rows.sort((a, b) => b.deep - a.deep);
for (const r of rows) if (r.op === '못고침') issue('seoul-tower', r.id, '건물이 도로를 덮음', r.x, r.z, `${r.deep}㎡`, r.deep > 200 ? 'P0' : 'P1', r.road);
console.log('노면을 덮은 건물', rows.length, JSON.stringify(stat), '남는 것', left, '산속 외딴 건물 낮춤', huts);
for (const r of rows.slice(0, +process.env.TOP || 30)) console.log(' ', r.op, r.id, r.kind, r.x, r.z, '높이', r.h, '넓이', r.area, '덮은 넓이', r.deep, r.road, r.d ? r.d.join() : '');
if (OUT) fs.writeFileSync(OUT, JSON.stringify(fixes));
