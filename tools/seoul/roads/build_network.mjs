// 서울 도로망 만들기 1단계: OSM 길 → 정리된 중심선 (tools/seoul/roads/README.md 참고)
// node tools/seoul/roads/build_network.mjs <seoul_ways.json> <groundDir> <out seoul-network.json>
// 좌표는 청크 모델 좌표(= three.js x 동쪽, y 위, z 남쪽, m). 우측통행.
import fs from 'node:fs';
import { Ground } from './ground.mjs';

const [, , WAYS, GROUND, OUT] = process.argv;
const LAT0 = 37.55117, LON0 = 126.98823, COS = Math.cos((LAT0 * Math.PI) / 180);
// extra-ways.json: 받아 둔 OSM 에 빠져 있던 방화대교(인천공항고속도로)와 나들목, 구역 사이 빈틈의 큰길
const extra = JSON.parse(fs.readFileSync(new URL('./extra-ways.json', import.meta.url), 'utf8'));
const extraIds = new Set(extra.map((w) => w.id));
const ways = JSON.parse(fs.readFileSync(WAYS, 'utf8')).filter((w) => !extraIds.has(w.id)).concat(extra);
const EXT = [-16900, -13000, -5700, -2600]; // 이 네모 안은 청크 밖이어도 큰길을 바탕 지형 위에 살림
// 구역과 구역 사이의 빈 땅(양옆이나 위아래 1.2km 안이 모두 구역)도 마찬가지
const holes = new Map();
const inHole = (x, z) => {
  const k = `${Math.round(x / 25)},${Math.round(z / 25)}`;
  if (!holes.has(k)) {
    const side = (dx, dz) => { for (let d = 25; d <= 1200; d += 25) if (ground.rectAt(x + dx * d, z + dz * d) !== null) return true; return false; };
    holes.set(k, (side(1, 0) && side(-1, 0)) || (side(0, 1) && side(0, -1)));
  }
  return holes.get(k);
};
const inExt = (x, z) => (x > EXT[0] && x < EXT[1] && z > EXT[2] && z < EXT[3]) || inHole(x, z);
const ground = new Ground(GROUND);

const RANK = { motorway: 6, trunk: 5, primary: 4, secondary: 3, tertiary: 2, unclassified: 1, residential: 1, living_street: 1 };
const LANES_ONE = { motorway: 4, trunk: 3, primary: 3, secondary: 2, tertiary: 1, unclassified: 1, residential: 1 };
const LANES_TWO = { motorway: 8, trunk: 6, primary: 6, secondary: 4, tertiary: 2, unclassified: 2, residential: 2 };
const LANE_W = 3.2;
const STEP = 6;

// ── 1. 고르기: 간선·보조간선·집산로 + 이름이 '~로'인 동네길. 골목('~길')·진입로·터널은 뺌
const edges = [];
const use = new Map();
const key = (g) => `${g.lat.toFixed(7)},${g.lon.toFixed(7)}`;
const picked = [];
const cls = (t) => { const link = /_link$/.test(t.highway || ''), c = (t.highway || '').replace(/_link$/, ''); return { c, link, rank: RANK[c] || 0 }; };
const isUnder = (t) => (t.tunnel && t.tunnel !== 'no' && t.tunnel !== 'building_passage') || (Number(t.layer) < 0 && !t.bridge && t.covered === 'yes');
const usable = (t) => cls(t).rank && t.area !== 'yes' && t.access !== 'private' && t.access !== 'no';
const flat = (q) => [(q.lon - LON0) * 111320 * COS, -(q.lat - LAT0) * 111320];
// 터널·지하차도: 짧고(320m) 위가 언덕이 아니고 지상 도로와 안 겹치면 지상 도로로 이음. 나머지는 입구만 세움(portals)
const surfaced = new Set(), portals = [];
{
  const cover = new Set(), ck = (x, z) => Math.round(x / 6) * 100003 + Math.round(z / 6);
  const walk = (g, fn) => { for (let i = 1; i < g.length; i++) { const [a, b] = flat(g[i - 1]), [c, d] = flat(g[i]), n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 4)); for (let q = 0; q < n; q++) fn(a + ((c - a) * q) / n, b + ((d - b) * q) / n); } };
  for (const w of ways) if (usable(w.tags) && !isUnder(w.tags) && cls(w.tags).rank >= 2) walk(w.geometry, (x, z) => cover.add(ck(x, z)));
  const un = ways.filter((w) => usable(w.tags) && isUnder(w.tags) && (cls(w.tags).rank >= 2 || cls(w.tags).link)), at = new Map();
  un.forEach((w, i) => { for (const g of [w.geometry[0], w.geometry[w.geometry.length - 1]]) { const q = key(g); if (!at.has(q)) at.set(q, []); at.get(q).push(i); } });
  const seen = new Set();
  let ns = 0;
  un.forEach((_, i0) => {
    if (seen.has(i0)) return;
    const comp = [], st = [i0]; seen.add(i0);
    while (st.length) { const i = st.pop(); comp.push(un[i]); for (const g of [un[i].geometry[0], un[i].geometry[un[i].geometry.length - 1]]) for (const n of at.get(key(g))) if (!seen.has(n)) { seen.add(n); st.push(n); } }
    const cnt = new Map(); for (const w of comp) for (const g of [w.geometry[0], w.geometry[w.geometry.length - 1]]) cnt.set(key(g), [(cnt.get(key(g))?.[0] || 0) + 1, g]);
    const ends = [...cnt.values()].filter(([n]) => n === 1).map(([, g]) => flat(g));
    let L = 0, n = 0, on = 0, top = -1e9;
    for (const w of comp) walk(w.geometry, (x, z) => { n++; L += 4; let c = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (cover.has(ck(x + a * 6, z + b * 6))) c = true; if (c) on++; top = Math.max(top, ground.height(x, z) ?? -1e9); });
    const lip = Math.max(...ends.map(([x, z]) => ground.height(x, z) ?? -1e9));
    if (comp.length && L < 320 * Math.max(1, ends.length / 2) && on < n * 0.45 && top < lip + 5 && !comp.some((w) => /율곡로/.test(w.tags.name || ''))) { comp.forEach((w) => surfaced.add(w)); ns++; } else for (const [x, z] of ends) portals.push([+x.toFixed(1), +z.toFixed(1)]);
  });
  console.log('지상으로 이은 지하차도', ns, '입구를 세울 터널 끝', portals.length);
}
for (const w of ways) {
  const t = w.tags;
  let c = t.highway;
  const link = c.endsWith('_link');
  if (link) c = c.slice(0, -5);
  const rank = RANK[c];
  if (!rank || t.area === 'yes' || t.access === 'private' || t.access === 'no') continue;
  if (isUnder(t) && !surfaced.has(w)) continue;
  if (rank === 1) {
    const l = Number(t.lanes) || 0;
    if (!(l >= 2 || /로$/.test(t.name || ''))) continue;
  }
  const ow = t.oneway === 'yes' || t.oneway === '1' || t.junction === 'roundabout' || (link && t.oneway !== 'no') || c === 'motorway';
  let g = w.geometry;
  if (t.oneway === '-1') g = g.slice().reverse();
  picked.push({ id: w.id, c, link, rank: link ? Math.min(rank, 2) : rank, ow: ow || t.oneway === '-1', name: t.name || '', bridge: !!t.bridge && t.bridge !== 'no', layer: surfaced.has(w) ? 0 : Number(t.layer) || (t.bridge && t.bridge !== 'no' ? 1 : 0), lanes: Number(t.lanes) || 0, round: t.junction === 'roundabout', g });
  g.forEach((q, i) => {
    const k = key(q);
    use.set(k, (use.get(k) || 0) + (i === 0 || i === g.length - 1 ? 2 : 1));
  });
}
const nodes = new Map();
const nodeAt = (q) => {
  const k = key(q);
  let n = nodes.get(k);
  if (!n) nodes.set(k, (n = { k, x: (q.lon - LON0) * 111320 * COS, z: -(q.lat - LAT0) * 111320, e: new Set() }));
  return n;
};
const xz = (q) => [(q.lon - LON0) * 111320 * COS, -(q.lat - LAT0) * 111320];
for (const w of picked) {
  let start = 0;
  for (let i = 1; i < w.g.length; i++) {
    if (i < w.g.length - 1 && use.get(key(w.g[i])) < 2) continue;
    const e = { ...w, g: undefined, a: nodeAt(w.g[start]), b: nodeAt(w.g[i]), p: w.g.slice(start, i + 1).map(xz) };
    e.len = plen(e.p);
    start = i;
    if (e.len < 0.3) continue;
    edges.push(e);
    e.a.e.add(e);
    e.b.e.add(e);
  }
}
function plen(p) {
  let s = 0;
  for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return s;
}
const live = new Set(edges);
const kill = (e) => { live.delete(e); e.a.e.delete(e); e.b.e.delete(e); };
const covered = (x, z) => ground.rectAt(x, z) !== null;
const nearCoverEdge = (n) => !covered(n.x + 60, n.z) || !covered(n.x - 60, n.z) || !covered(n.x, n.z + 60) || !covered(n.x, n.z - 60);

// ── 2. 막다른 동네길·짧은 꼬리 쳐내기 (끝에서부터 되풀이)
function pruneTails(maxRank, maxLen) {
  let again = true, n = 0;
  while (again) {
    again = false;
    for (const nd of nodes.values()) {
      if (nd.e.size !== 1 || nearCoverEdge(nd)) continue;
      // 막다른 끝에서 갈림길까지의 가닥
      const chain = [];
      let cur = nd, e = [...nd.e][0], L = 0, ok = true;
      for (;;) {
        if (e.rank > maxRank) { ok = false; break; }
        chain.push(e); L += e.len;
        cur = e.a === cur ? e.b : e.a;
        if (cur.e.size !== 2) break;
        const nx = [...cur.e].find((q) => q !== e);
        if (!nx || chain.includes(nx)) break;
        e = nx;
      }
      if (!ok || L > maxLen) continue;
      chain.forEach(kill);
      n += chain.length;
      again = true;
    }
  }
  return n;
}
// 지워진 골목으로 이어지던 램프 꼬리: 갈 곳이 없으니 갈림길까지 걷어냄 (터널 입구는 남김)
function pruneLinks(maxLen) {
  let n = 0, again = true;
  while (again) {
    again = false;
    for (const nd of nodes.values()) {
      if (nd.e.size !== 1 || nearCoverEdge(nd) || portals.some(([x, z]) => Math.hypot(x - nd.x, z - nd.z) < 5)) continue;
      const chain = []; let cur = nd, e = [...nd.e][0], L = 0;
      while (e && e.link) { chain.push(e); L += e.len; cur = e.a === cur ? e.b : e.a; if (cur.e.size !== 2) break; e = [...cur.e].find((q) => !chain.includes(q)); }
      if (!chain.length || L > maxLen) continue;
      chain.forEach(kill); n += chain.length; again = true;
    }
  }
  return n;
}
console.log('edges', edges.length);
console.log('minor tails', pruneTails(1, 1e9), 'collector tails', pruneTails(2, 90), 'stubs', pruneTails(6, 28));

// 동네길 중 큰길 사이를 잇지만 100m 도 안 되는 지름길, 서로 너무 붙은 평행길 제거
for (const e of [...live]) {
  if (e.rank !== 1 || !live.has(e)) continue;
  if (e.a.e.size >= 3 && e.b.e.size >= 3 && e.len < 70) kill(e);
}
pruneTails(1, 1e9);
// 동네길끼리만 이어진 덩어리가 짧으면(작은 고리·삼각형) 제거
{
  const seen = new Set();
  for (const e0 of [...live]) {
    if (e0.rank !== 1 || seen.has(e0)) continue;
    const comp = [], st = [e0]; seen.add(e0);
    while (st.length) { const e = st.pop(); comp.push(e); for (const n of [e.a, e.b]) for (const q of n.e) if (q.rank === 1 && !seen.has(q)) { seen.add(q); st.push(q); } }
    const touch = new Set(); for (const e of comp) for (const n of [e.a, e.b]) if ([...n.e].some((q) => q.rank > 1)) touch.add(n);
    if (comp.reduce((s, e) => s + e.len, 0) < 300 || touch.size < 2) comp.forEach(kill);
  }
}
pruneTails(1, 1e9);
// 외딴 조각(이어진 길이 합이 250m 미만) 제거
{
  const seen = new Set();
  for (const e0 of [...live]) {
    if (seen.has(e0)) continue;
    const comp = [], st = [e0]; seen.add(e0);
    while (st.length) { const e = st.pop(); comp.push(e); for (const n of [e.a, e.b]) for (const q of n.e) if (!seen.has(q)) { seen.add(q); st.push(q); } }
    if (comp.reduce((s, e) => s + e.len, 0) < 250) comp.forEach(kill);
  }
}

console.log('램프 꼬리', pruneLinks(450));

// ── 3. 갈림 없는 마디를 이어 긴 가닥으로
const sameKind = (e, f) => e.c === f.c && e.link === f.link && e.ow === f.ow && e.bridge === f.bridge && e.round === f.round;
const lanesOf = (e) => e.lanes || (e.link ? 1 : (e.ow ? LANES_ONE : LANES_TWO)[e.c] || 1);
let roads = [];
{
  const done = new Set();
  const ext = (e, n) => { // n 쪽으로 이어질 다음 조각
    if (n.e.size !== 2) return null;
    const f = [...n.e].find((q) => q !== e);
    if (!f || done.has(f) || !sameKind(e, f)) return null;
    if (e.ow && ((e.b === n) !== (f.a === n))) return null;
    return f;
  };
  for (const e0 of live) {
    if (done.has(e0)) continue;
    done.add(e0);
    const seq = [[e0, 1]];
    let n = e0.b, e = e0, f;
    while ((f = ext(e, n))) { done.add(f); seq.push([f, f.a === n ? 1 : -1]); n = f.a === n ? f.b : f.a; e = f; }
    const endN = n;
    n = e0.a; e = e0;
    while ((f = ext(e, n))) { done.add(f); seq.unshift([f, f.b === n ? 1 : -1]); n = f.b === n ? f.a : f.b; e = f; }
    const p = [], lanes = [];
    for (const [s, dir] of seq) {
      const q = dir > 0 ? s.p : s.p.slice().reverse();
      for (let i = p.length ? 1 : 0; i < q.length; i++) { p.push(q[i]); lanes.push(lanesOf(s)); }
    }
    roads.push({ c: e0.c, link: e0.link, rank: e0.rank, ow: e0.ow, bridge: e0.bridge, layer: Math.max(...seq.map(([s]) => s.layer)), round: e0.round, name: e0.name, a: n, b: endN, p, lanes });
  }
}

// ── 4. 모난 곳 다듬고 고르게 나누기 + 폭
for (const r of roads) {
  const P = [r.p[0]], L = [r.lanes[0]];
  for (let i = 1; i < r.p.length; i++) {
    const [x0, z0] = r.p[i - 1], [x1, z1] = r.p[i];
    const d = Math.hypot(x1 - x0, z1 - z0);
    if (d < 0.05) continue;
    const n = Math.max(1, Math.ceil(d / STEP));
    for (let k = 1; k <= n; k++) { P.push([x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n]); L.push(r.lanes[i]); }
  }
  if (P.length < 2) { r.dead = true; continue; }
  for (let it = 0; it < 3; it++) {
    const Q = P.map((q) => q.slice());
    for (let i = 1; i < P.length - 1; i++) for (const k of [0, 1]) P[i][k] = Q[i][k] * 0.5 + (Q[i - 1][k] + Q[i + 1][k]) * 0.25;
  }
  // 차로 수는 40m 창으로 부드럽게
  let W = L.map((l) => Math.max(r.ow ? 1.25 : 2, Math.min(l, r.ow ? 6 : 12)) * LANE_W + 0.8);
  if (r.round) W = W.map((w) => Math.max(w, 6.5));
  r.w = W.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - 5); k <= Math.min(W.length - 1, i + 5); k++) { s += W[k]; n++; } return s / n; });
  r.p = P;
  r.ln = Math.round(L.slice().sort((a, b) => a - b)[L.length >> 1]);
}
roads = roads.filter((r) => !r.dead);
const tang = (p, i) => {
  const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
roads.forEach((r, i) => { r.i = i; r.t = r.p.map((_, k) => tang(r.p, k)); });

// ── 5. 상하행 짝: 왼쪽에 마주 오는 일방통행이 있으면 그 가운데까지 넓혀 중앙선이 딱 맞게
const CELL = 24;
const grid = new Map();
const gk = (x, z) => Math.floor(x / CELL) * 100003 + Math.floor(z / CELL);
roads.forEach((r) => r.p.forEach((q, k) => { const g = gk(q[0], q[1]); if (!grid.has(g)) grid.set(g, []); grid.get(g).push([r, k]); }));
function* near(x, z, R) {
  const n = Math.ceil(R / CELL);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = grid.get(gk(x + i * CELL, z + j * CELL)); if (l) yield* l; }
}
for (const r of roads) {
  r.hl = r.w.map((w) => w / 2); r.hr = r.w.map((w) => w / 2); r.med = r.p.map(() => 0);
  if (!r.ow || r.link || r.round) continue;
  const gap = r.p.map(([x, z], k) => {
    const [tx, tz] = r.t[k];
    let best = 99;
    for (const [s, m] of near(x, z, 40)) {
      if (s === r || !s.ow || s.link || s.round || s.layer !== r.layer && Math.abs(s.layer - r.layer) > 1) continue;
      const [ux, uz] = s.t[m];
      if (tx * ux + tz * uz > -0.93) continue;
      const dx = s.p[m][0] - x, dz = s.p[m][1] - z;
      const along = dx * tx + dz * tz, left = dx * tz - dz * tx; // 왼쪽 = (tz,-tx)
      if (Math.abs(along) > 7 || left < 2) continue;
      if (left < best) best = left;
    }
    return best;
  });
  // 가운데값으로 튀는 값 없애기
  const med = gap.map((_, i) => { const a = gap.slice(Math.max(0, i - 3), i + 4).sort((p, q) => p - q); return a[a.length >> 1]; });
  r.p.forEach((_, k) => {
    const d = med[k], w = r.w[k];
    if (d < 99 && d / 2 <= w / 2 + 3.2) {
      r.med[k] = 1; r.hl[k] = d / 2; r.hr[k] = Math.max(w - d / 2, w * 0.5);
    }
  });
  const sm = (a) => a.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - 2); k <= Math.min(a.length - 1, i + 2); k++) { s += a[k]; n++; } return s / n; });
  r.hr = sm(r.hr);
}

// ── 6. 높이: 땅 위는 지형 + 여유, 다리·강 위는 '팽팽한 줄'처럼
const LIFT = 0.32;
const WATER = -25; // 이보다 낮은 땅은 한강 바닥/수면
let missing = 0;
for (const r of roads) {
  r.g = []; r.el = []; r.own = [];
  r.p.forEach(([x, z], k) => {
    const [tx, tz] = r.t[k];
    let hi = -Infinity, own = ground.rectAt(x, z); const smp = []; // own: 중심이 구역 밖이어도 폭이 걸치면 그 구역 것
    for (const o of [-r.hl[k], -r.hl[k] / 2, 0, r.hr[k] / 2, r.hr[k]]) {
      const y = ground.height(x - tz * o, z + tx * o);
      if (y !== null) { smp.push(y); own ??= ground.rectAt(x - tz * o, z + tx * o); }
    }
    if (smp.length) hi = smp.sort((p, q) => p - q)[smp.length >> 1]; // 가로 표본의 가운데값: 길가 절벽에 끌려가지 않게
    r.own.push(own);
    if (hi === -Infinity) {
      // 청크 밖: 강을 건너는 다리만 바탕 지형 높이로 살림
      const d = ground.demHeight(x, z);
      if (d !== null && r.rank >= 3 && (r.bridge || d < WATER)) { r.own[k] = 'han'; r.g.push(d + LIFT); r.el.push(r.bridge ? 1 : 2); return; }
      if (d !== null && inExt(x, z) && (r.rank >= 3 || r.link)) { r.own[k] = 'han'; r.g.push(d + LIFT + (r.bridge ? 0 : 1.6)); r.el.push(r.bridge ? 1 : d < WATER ? 2 : 0); return; } // 바탕 지형은 화면에서 더 성긴 그물이라 1.6m 여유
      r.g.push(null); r.el.push(0); missing++; return;
    }
    r.g.push(hi + LIFT);
    r.el.push(r.bridge ? 1 : hi < WATER ? 2 : 0);
  });
}
fs.writeFileSync(OUT + '.stage.json', JSON.stringify({ n: roads.length }));
// 청크 밖(지형 없음)은 버림 → 남는 구간으로 쪼갬. 단 양쪽이 청크인 다리(강 건너기)는 살림
{
  const out = [];
  for (const r of roads) {
    const n = r.p.length;
    const keep = r.g.map((g) => g !== null);
    // 구역과 구역 사이 빈틈 메우기: 바탕 지형 높이로
    for (let i = 0; i < n; i++) if (!keep[i]) { let j = i; while (j < n && !keep[j]) j++; if (i > 0 && j < n && (j - i) * STEP < 900) for (let k = i; k < j; k++) { const d = ground.demHeight(r.p[k][0], r.p[k][1]) ?? -30; keep[k] = true; r.own[k] = 'han'; r.g[k] = d < WATER ? d : d + LIFT + 1.6; r.el[k] = d < WATER ? 2 : r.bridge ? 1 : 0; } i = j; }
    let s = -1;
    for (let i = 0; i <= n; i++) {
      if (i < n && keep[i]) { if (s < 0) s = i; continue; }
      if (s >= 0 && i - s >= 2) {
        const o = { ...r };
        for (const f of ['p', 't', 'w', 'hl', 'hr', 'med', 'g', 'el', 'own']) o[f] = r[f].slice(s, i);
        o.a = s === 0 ? r.a : { k: `cut${out.length}a`, cut: true };
        o.b = i === n ? r.b : { k: `cut${out.length}b`, cut: true };
        out.push(o);
      }
      s = -1;
    }
  }
  roads = out;
  roads.forEach((r, i) => { r.i = i; });
}
// 그래프: 점마다 이웃. 끝점은 마디 공유
const NV = [];
const nodeV = new Map();
for (const r of roads) {
  r.v = r.p.map((q, k) => {
    const nd = k === 0 ? r.a : k === r.p.length - 1 ? r.b : null;
    if (nd && nodeV.has(nd.k)) { const v = nodeV.get(nd.k); v.g = Math.max(v.g, r.g[k]); v.els.push(r.el[k]); return v; }
    const v = { x: q[0], z: q[1], g: r.g[k], els: [r.el[k]], lo: -1e9, nb: [] };
    NV.push(v);
    if (nd) nodeV.set(nd.k, v);
    return v;
  });
  for (let k = 1; k < r.v.length; k++) { const d = Math.max(0.5, Math.hypot(r.p[k][0] - r.p[k - 1][0], r.p[k][1] - r.p[k - 1][1])); r.v[k].nb.push([r.v[k - 1], d]); r.v[k - 1].nb.push([r.v[k], d]); }
}
for (const v of NV) { v.free = v.els.every((e) => e > 0) || (v.els.some((e) => e > 0) && v.g < WATER + 1); v.over = v.g < WATER + 1; v.lo = v.over ? -19 : v.g; v.y = Math.max(v.g, v.lo); if (v.over) v.up = true; }

// 지형에 있는 좁은 혹(하천 옹벽·건물 자리 등)은 없는 셈 침: 길을 따라 28m 안의 침식→팽창. 남는 땅은 2단계에서 깎음
{
  const reach = (v, R) => { const m = new Map([[v, 0]]), Q = [v]; for (let i = 0; i < Q.length; i++) for (const [n, d] of Q[i].nb) { const t = m.get(Q[i]) + d; if (t <= R && (!m.has(n) || m.get(n) > t)) { if (!m.has(n)) Q.push(n); m.set(n, t); } } return Q; };
  for (const v of NV) v.rc = reach(v, 28);
  for (const v of NV) { v.er = Infinity; for (const n of v.rc) v.er = Math.min(v.er, n.g); }
  let cut = 0;
  for (const v of NV) { let o = -Infinity; for (const n of v.rc) o = Math.max(o, n.er); if (!v.over && v.g - o > 1.2) { v.g = o + 0.4; v.lo = v.g; v.y = v.g; cut++; } }
  for (const v of NV) { v.rc = null; }
  console.log('지형 혹 무시한 점', cut);
}

// 전용 한강 다리(seoul-hanriver-bridges.glb): 곧은 상판을 실제 길 중심선 모양으로 옆으로 밀 양(off)과 쓸 구간(s0~s1)을 구하고, 그 구간 노면 높이를 상판에 고정
const HANF = new URL('./han-bridges.json', import.meta.url);
const HAN = JSON.parse(fs.readFileSync(HANF, 'utf8'));
const HB = 10;
const hanV = new Map(); // 옆으로 옮길 점 → [dx, dz]
roads.forEach((r) => { r.han = r.p.map(() => -1); });
HAN.bridges.forEach((h, hi) => {
  if (h.rail) return; // 철교는 rail_bridge.mjs 가 맞춤
  const dx = h.b[0] - h.a[0], dz = h.b[1] - h.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const N = Math.floor(L / HB) + 2, bins = Array.from({ length: N }, () => []);
  delete h.off; delete h.s0; delete h.s1;
  const lower = h.y < -18; // 잠수교
  for (const r of roads) {
    if (r.link || r.rank < 2) continue;
    r.p.forEach(([x, z], k) => {
      const s = (x - h.a[0]) * ux + (z - h.a[1]) * uz, o = (x - h.a[0]) * -uz + (z - h.a[1]) * ux;
      const al = r.t[k][0] * ux + r.t[k][1] * uz;
      if (s < 0 || s > L || Math.abs(o) > 100 || Math.abs(al) < 0.93) return;
      if (r.name.includes('잠수') !== lower && (lower || r.name.includes('잠수'))) return;
      // 왼쪽 방향은 (tz,-tx) → 다리 좌표 o 로
      const sg = al > 0 ? -1 : 1;
      bins[Math.round(s / HB)].push({ r, k, o, e: [o + sg * r.hl[k], o - sg * r.hr[k]] });
    });
  }
  const isW = (i) => { const g = ground.height(h.a[0] + ux * i * HB, h.a[1] + uz * i * HB); return g === null || g < WATER; };
  const track = (seed, so) => {
    const off = new Array(N).fill(null), mem = [];
    for (const dir of [1, -1]) {
      let c = so, miss = 0;
      for (let i = seed; i >= 0 && i < N; i += dir) {
        const q = bins[i].filter((p) => Math.abs(p.o - c) < h.half + 14);
        if (!q.length) { if (++miss > 4) break; continue; }
        const lo = Math.min(...q.flatMap((p) => p.e)), hi2 = Math.max(...q.flatMap((p) => p.e));
        const m = (lo + hi2) / 2;
        if (hi2 - lo > 2 * h.half + 32 || Math.abs(m - c) > 9 + miss * 4) break;
        c = c * 0.4 + m * 0.6; miss = 0; off[i] = m; mem.push(...q);
      }
    }
    return { off, mem };
  };
  let best = null;
  for (let i = 0; i < N; i += 5) { if (!isW(i)) continue; const cs = bins[i].map((p) => p.o); for (const p of bins[i]) for (const q of bins[i]) if (q.o > p.o + 4 && q.o < p.o + 30) cs.push((p.o + q.o) / 2);
    for (const c0 of cs) { const t = track(i, c0); const n = t.off.filter((v) => v !== null).length + t.mem.length / 3 - Math.abs(c0) / 4; if (!best || n > best.n) best = { ...t, n }; } }
  if (!best || best.n < 20) { console.log('han', hi, h.name || '-', 'no road'); return; }
  const v = best.off, idx = v.map((q, i) => (q === null ? -1 : i)).filter((i) => i >= 0);
  const s0 = idx[0], s1 = idx[idx.length - 1];
  for (let i = s0; i <= s1; i++) if (v[i] === null) { let j = i; while (v[j] === null) j++; for (let k = i; k < j; k++) v[k] = v[i - 1] + ((v[j] - v[i - 1]) * (k - i + 1)) / (j - i + 1); }
  const sm = v.map((q, i) => { if (q === null) return null; let s = 0, n = 0; for (let k = Math.max(s0, i - 4); k <= Math.min(s1, i + 4); k++) { s += v[k]; n++; } return s / n; });
  // 땅 위로 올라온 양끝은 자름: 땅이 상판보다 1.2m 아래까지만
  const okG = (i) => { const o = sm[i]; const g = ground.height(h.a[0] + ux * i * HB - uz * o, h.a[1] + uz * i * HB + ux * o); return g === null || g < h.y - 1.2; };
  let a = s0, b = s1; while (a < b && !okG(a)) a++; while (b > a && !okG(b)) b--;
  h.s0 = a * HB; h.s1 = b * HB; h.off = Array.from({ length: N }, (_, i) => Math.round((sm[Math.min(b, Math.max(a, i))]) * 100) / 100);
  h.name = best.mem.map((p) => p.r.name).sort((x, y, ) => 0)[0];
  // 상하행이 상판 폭 안에서 가운데 맞닿게 모음: 본 다리 구간은 다 옮기고, 앞뒤 90m 는 점점 풀어 줌
  {
    const byR = new Map();
    for (const { r, k, o } of best.mem) { const s = (r.p[k][0] - h.a[0]) * ux + (r.p[k][1] - h.a[1]) * uz; if (s < h.s0 - 1 || s > h.s1 + 1) continue; if (!byR.has(r)) byR.set(r, []); const al = r.t[k][0] * ux + r.t[k][1] * uz; byR.get(r).push([k, o - h.off[Math.min(h.off.length - 1, Math.round(s / HB))], al > 0 ? 1 : -1]); }
    const cap = h.half - 0.8;
    for (const [r, l] of byR) for (const [k, o, al] of l) {
      const w = Math.min(r.hl[k] + r.hr[k], r.ow ? cap : cap * 2);
      const want = r.ow ? (al > 0 ? w / 2 : -w / 2) : 0; // 우측통행: 나아가는 쪽의 오른쪽(+o 는 a→b 의 오른쪽)
      (r.sh ||= []).push([k, want - o]);
      r.hanW ||= {}; r.hanW[k] = [w / 2, r.ow];
      hanV.set(r.v[k], [(want - o) * -uz, (want - o) * ux]);
    }
  }
  let n = 0;
  for (const { r, k } of best.mem) { const s = (r.p[k][0] - h.a[0]) * ux + (r.p[k][1] - h.a[1]) * uz; if (s < h.s0 - 1 || s > h.s1 + 1) continue; r.han[k] = hi; const w = r.v[k]; w.fix = h.y + 0.12; w.y = w.fix; w.free = true; n++; }
  console.log('han', hi, h.name, 'use', h.s0, '-', h.s1, 'of', Math.round(L), 'off', Math.min(...h.off).toFixed(1), Math.max(...h.off).toFixed(1), 'pts', n);
});
fs.writeFileSync(HANF, JSON.stringify(HAN));
{
  // 옮긴 양을 길을 따라 이웃으로 풀어 보냄
  const D = new Map(), Q = [];
  for (const [v, d] of hanV) { D.set(v, [0, d]); Q.push(v); }
  for (let i = 0; i < Q.length; i++) { const v = Q[i], [d0, m] = D.get(v); for (const [u, d] of v.nb) if (d0 + d < 110 && (!D.has(u) || D.get(u)[0] > d0 + d + 0.01)) { D.set(u, [d0 + d, m]); Q.push(u); } }
  for (const r of roads) {
    let ch = false;
    r.v.forEach((v, k) => {
      const e = D.get(v);
      if (!e) return;
      const t = 1 - e[0] / 110, f = t * t * (3 - 2 * t);
      r.p[k] = [r.p[k][0] + e[1][0] * f, r.p[k][1] + e[1][1] * f]; ch = true;
    });
    if (r.hanW) for (const k of Object.keys(r.hanW)) { const [w, ow] = r.hanW[k]; r.hl[k] = r.hr[k] = w; r.med[k] = ow ? 1 : 0; }
    if (ch) r.t = r.p.map((_, k) => tang(r.p, k));
  }
}

// 서로 엇갈려 지나는(이어지지 않은) 다리와 아랫길: 위쪽은 아랫길 + 5.4m
const segGrid = new Map();
for (const r of roads) for (let k = 1; k < r.p.length; k++) { const g = gk((r.p[k][0] + r.p[k - 1][0]) / 2, (r.p[k][1] + r.p[k - 1][1]) / 2); if (!segGrid.has(g)) segGrid.set(g, []); segGrid.get(g).push([r, k]); }
const crossings = [];
for (const r of roads) for (let k = 1; k < r.p.length; k++) {
  if (r.layer < 1 && !r.el[k]) continue;
  const [ax, az] = r.p[k - 1], [bx, bz] = r.p[k];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [s, m] of segGrid.get(gk((ax + bx) / 2 + i * CELL, (az + bz) / 2 + j * CELL)) || []) {
    if (s === r || s.layer >= r.layer) continue;
    const [cx, cz] = s.p[m - 1], [dx, dz] = s.p[m];
    const D = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
    if (Math.abs(D) < 1e-6) continue;
    const u = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / D, w = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / D;
    if (u < -0.1 || u > 1.1 || w < -0.1 || w > 1.1) continue;
    const X = ax + (bx - ax) * u, Z = az + (bz - az) * u; // 마디를 나눠 가진 길끼리 그 마디 근처에서 만나는 건 교차로
    if ([[r.a, r.v[0]], [r.b, r.v[r.v.length - 1]]].some(([n, v]) => (n === s.a || n === s.b) && Math.hypot(v.x - X, v.z - Z) < 40)) continue;
    crossings.push([r, k, s, m]);
  }
}
crossings.sort((a, b) => a[0].layer - b[0].layer);
const SLOPE = 0.065;
function ease() { // 땅 위 길의 잔 출렁임 고르기
  for (let it = 0; it < 6; it++) for (const v of NV) {
    if (v.fix !== undefined || v.free || v.nb.length < 2) continue;
    let s = 0, w = 0; for (const [n, d] of v.nb) { s += n.y / d; w += 1 / d; }
    v.y = Math.max(v.up ? v.lo : v.y - 1, (v.y + s / w) / 2);
  }
}
function solve() {
  // 아래 한계를 경사 제한으로 퍼뜨림(다익스트라 흉내) → 진입로가 완만하게 올라감
  for (let it = 0; it < 90; it++) {
    let ch = 0;
    for (const v of NV) { if (v.fix !== undefined) continue; for (const [n, d] of v.nb) { const y = n.y - (n.up || n.fix !== undefined || v.free ? SLOPE : 0.1) * d; if (y > v.y + 0.01) { v.y = y; if (n.up || n.fix !== undefined || v.free) v.up = true; ch++; } } }
    if (!ch) break;
  }
  for (let it = 0; it < 400; it++) for (const v of NV) {
    if (v.fix !== undefined || (!v.free && !v.up) || v.nb.length < 2) continue;
    let s = 0, w = 0;
    for (const [n, d] of v.nb) { s += n.y / d; w += 1 / d; }
    v.y = Math.max(v.lo, s / w);
  }
}
solve();
for (let pass = 0; pass < 3; pass++) {
  for (const [r, k, s, m] of crossings) {
    const y = (s.v[m].y + s.v[m - 1].y) / 2 + 5.4;
    for (const v of [r.v[k - 1], r.v[k]]) if (v.fix === undefined && v.lo < y) { v.lo = y; v.y = Math.max(v.y, y); v.up = true; }
  }
  // 높이가 고정된 한강 다리 바로 옆에서는 8% 경사로 닿을 수 있는 만큼만 올림
  {
    const D = new Map(), Q = [];
    for (const v of NV) if (v.fix !== undefined) { D.set(v, [0, v.fix]); Q.push(v); }
    for (let i = 0; i < Q.length; i++) { const v = Q[i], [d0, y] = D.get(v); for (const [u, d] of v.nb) if (u.fix === undefined && d0 + d < 140 && (!D.has(u) || D.get(u)[0] > d0 + d + 0.01)) { D.set(u, [d0 + d, y]); Q.push(u); } }
    for (const [v, [d, y]] of D) if (v.fix === undefined) { const m = Math.max(v.g, y + 0.08 * d); if (v.lo > m) v.lo = m; if (v.y > m) v.y = m; }
  }
  solve();
}

ease();
// ── 7. 저장
const f1 = (v) => Math.round(v * 10) / 10, f2 = (v) => Math.round(v * 100) / 100;
const ids = new Map();
const nid = (n) => { if (!ids.has(n.k)) ids.set(n.k, ids.size); return ids.get(n.k); };
const out = {
  about: 'x 동쪽, y 노면 높이, z 남쪽 (m, 청크 모델 좌표). p 는 달리는 방향(일방) 순서. hl/hr = 중심선에서 왼쪽/오른쪽 차도 끝까지. med=1 이면 왼쪽 끝이 마주 오는 차도와 맞닿은 중앙선. el: 0 땅, 1 다리, 2 물 위. han: 전용 한강 다리 번호(-1 없음)',
  portals: portals.map(([x, z]) => ({ x, z })), // 터널 입구
  roads: roads.map((r) => ({
    i: r.i, c: r.c, link: +r.link, ow: +r.ow, ln: r.ln, ly: r.layer, rb: +r.round, n: r.name, a: nid(r.a), b: nid(r.b),
    p: r.p.map((q, k) => [f2(q[0]), f2(r.v[k].y), f2(q[1])]), hl: r.hl.map(f2), hr: r.hr.map(f2), med: r.med, el: r.p.map((_, k) => (r.han[k] >= 0 ? 3 : r.v[k].y > r.g[k] + 1.6 ? Math.max(1, r.el[k]) : r.el[k] === 2 ? 2 : 0)), han: r.han, own: r.own
  }))
};
fs.writeFileSync(OUT, JSON.stringify(out));
fs.rmSync(OUT + '.stage.json');
const worst = [];
for (const r of roads) for (let i = 1; i < r.p.length; i++) { const d = Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]), h = Math.abs(r.v[i].y - r.v[i - 1].y); if (h > 1.8) worst.push([h.toFixed(1), d.toFixed(1), r.name, r.c, r.link, r.layer, Math.round(r.p[i][0]), Math.round(r.p[i][1]), r.v[i - 1].y.toFixed(1), r.v[i].y.toFixed(1), r.g[i - 1].toFixed(1), r.g[i].toFixed(1)]); }
worst.sort((a, b) => b[0] - a[0]);
console.log('높이 튐(1.8m 넘음)', worst.length); worst.slice(0, 14).forEach((w) => console.log(' ', w.join(' ')));
const km = {};
let steep = 0, tot = 0;
for (const r of roads) { const k = r.c + (r.link ? '_link' : ''); km[k] = (km[k] || 0) + plen(r.p) / 1000; for (let i = 1; i < r.p.length; i++) { const d = Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]); tot++; if (d > 2 && Math.abs(r.v[i].y - r.v[i - 1].y) / d > 0.16) steep++; } }
console.log('roads', roads.length, 'km', Object.fromEntries(Object.entries(km).map(([k, v]) => [k, Math.round(v)])), 'crossings', crossings.length, 'steep%', ((100 * steep) / tot).toFixed(2), 'missing', missing, 'MB', (fs.statSync(OUT).size / 1e6).toFixed(1));
