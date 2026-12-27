// 서울 도로망 만들기 2단계: 중심선 → 청크별 노면·차선·연석·인도·고가 메시
// node tools/seoul/roads/build_meshes.mjs <seoul-network.json> <groundDir> <outDir=src/assets/roads>
// 저장 꼴: 띠(strip) = 가로 cols × 세로 rows 점. 앞으로 가며 왼→오른쪽 순서면 앞면이 위. 색인은 읽을 때 만듦.
import fs from 'node:fs';
import path from 'node:path';
import { Surface } from './surface.mjs';

const [, , NET, GDIR, OUT] = process.argv;
const S = new Surface(NET, GDIR);
const GROUPS = ['road', 'line', 'yellow', 'curb', 'walk', 'deck', 'bridge'];
const chunks = new Map();
const lerp = (a, b, t) => a + (b - a) * t;
const count = {};
function strip(id, g, cols, pts) { // pts: [x,y,z] 를 줄마다 cols 개
  if (pts.length < cols * 2) return;
  let c = chunks.get(id);
  if (!c) chunks.set(id, (c = Object.fromEntries(GROUPS.map((q) => [q, []]))));
  c[g].push([cols, pts.length / cols, pts]);
  count[g] = (count[g] || 0) + (pts.length / cols - 1) * (cols - 1) * 2;
}
const owner = (r, k) => (r.han[k] >= 0 || r.han[k - 1] >= 0 || r.own[k] === 'han' || r.own[k - 1] === 'han' || (r.el[k] > 0 && S.T(r.p[k][0], r.p[k][2]) < -24.5) ? 'han' : r.own[k]);

// 곧고 고른 구간의 점 솎기. 이후 노면은 남은 점 사이의 평면으로 정의 (차선·연석도 같은 면을 씀)
const M = 4;
// 앱에서 구역을 잘라내고 직접 다시 그리는 청크(광화문·숭례문 등)는 잘게 두어야 자른 자리가 깔끔함
const FINE = new Set(['city-gwanghwamun', 'city-sungnyemun-seosomun', 'namsan-seoul-station', 'city-gyeongbokgung-bukchon', 'city-seoul-cityhall']);
function thin(r) {
  const n = r.p.length, off = (k, i) => lerp(-r.hl[k], r.hr[k], i / M);
  const E = r.p.map((_, k) => Array.from({ length: M + 1 }, (_, i) => { const o = off(k, i), [x, z] = S.at(r, k, o); return [x, S.y(r, k, o), z]; }));
  const own = r.p.map((_, k) => (k ? owner(r, k) : null));
  own[0] = own[1];
  const ok = (a, b) => {
    const L = r.s[b] - r.s[a];
    if (L > (FINE.has(own[a + 1]) ? 7 : 70)) return false;
    for (let k = a + 1; k <= b; k++) if (own[k] !== own[a + 1] || r.med[k] !== r.med[a + 1] || r.han[k] !== r.han[a + 1] || Math.abs(r.up[k] - r.up[a + 1]) > 0.5) return false;
    for (let k = a + 1; k < b; k++) {
      const t = (r.s[k] - r.s[a]) / L;
      for (let i = 0; i <= M; i += 1) {
        if (Math.abs(lerp(E[a][i][1], E[b][i][1], t) - E[k][i][1]) > 0.07) return false;
        if (i % 2 === 0 && Math.hypot(lerp(E[a][i][0], E[b][i][0], t) - E[k][i][0], lerp(E[a][i][2], E[b][i][2], t) - E[k][i][2]) > (i === 0 || i === M ? 0.16 : 0.6)) return false;
      }
    }
    return true;
  };
  const K = [0];
  let a = 0;
  while (a < n - 1) { let b = a + 1; while (b < n - 1 && ok(a, b + 1)) b++; K.push(b); a = b; }
  r.K = K; r.E = K.map((k) => E[k]); r.O = K.map((k) => own[k]);
  let cols = M;
  const flat = (st) => r.E.every((e) => e.every((q, i) => { const lo = Math.floor(i / st) * st, hi = Math.min(M, lo + st); return hi === lo || Math.abs(lerp(e[lo][1], e[hi][1], (i - lo) / (hi - lo)) - q[1]) < 0.06; }));
  if (flat(4)) cols = 1; else if (flat(2)) cols = 2;
  r.cols = cols;
}
let zebra = 0, piers = 0;
for (const r of S.roads) {
  thin(r);
  const { K, E, O, cols } = r, n = K.length;
  const hl = K.map((k) => r.hl[k]), hr = K.map((k) => r.hr[k]), med = K.map((k) => r.med[k]), up = K.map((k) => r.up[k]), han = K.map((k) => r.han[k]), sK = K.map((k) => r.s[k]);
  const step = M / cols;
  // 줄 j-1..j 사이 t, 중심에서 o: 노면 위 점
  const row = (j, o) => { const u = ((o + hl[j]) / (hl[j] + hr[j])) * cols, i = Math.max(0, Math.min(cols - 1, Math.floor(u))), a = E[j][i * step], b = E[j][(i + 1) * step], f = u - i; const g = Math.max(0, Math.min(1, f)); return [lerp(a[0], b[0], f), lerp(a[1], b[1], g), lerp(a[2], b[2], f)]; };
  const pt = (j, t, o, dy = 0) => { const a = row(j - 1, o), b = row(j, o); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + dy, lerp(a[2], b[2], t)]; };
  const pt2 = (j, t, f, dy = 0) => { const a = row(j - 1, f(j - 1)), b = row(j, f(j)); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + dy, lerp(a[2], b[2], t)]; };
  // ── 노면
  for (let j = 1; j < n; ) {
    let e = j; while (e + 1 < n && O[e + 1] === O[j]) e++;
    const p = [];
    for (let q = j - 1; q <= e; q++) for (let i = 0; i <= cols; i++) p.push(E[q][i * step]);
    strip(O[j], 'road', cols + 1, p);
    j = e + 1;
  }
  // ── 약 2m 토막: 가로지르는 길에 덮인 곳
  const L = sK[n - 1], I = [];
  for (let j = 1; j < n; j++) { const d = sK[j] - sK[j - 1], c = Math.max(1, Math.ceil(d / 2)); for (let q = 0; q < c; q++) I.push({ j, a: q / c, b: (q + 1) / c, s: sK[j - 1] + (d * (q + 0.5)) / c, d: d / c }); }
  const dir = K.map((k) => r.t[k]);
  const wmed = r.p.map((_, k) => r.hl[k] + r.hr[k]).sort((a, b) => a - b)[r.p.length >> 1];
  const cross = I.map(({ j, a, b }) => [-0.75 * hl[j], 0, 0.75 * hr[j]].some((o) => { const [x, y, z] = pt(j, (a + b) / 2, o); return !!S.hit(x, z, y, r, 0.2, (q, w) => Math.abs(q.t[w][0] * dir[j][0] + q.t[w][1] * dir[j][1]) < 0.82); }));
  const clear = new Uint8Array(I.length);
  const wipe = (s0, s1) => { for (let q = 0; q < I.length; q++) if (I[q].s >= s0 && I[q].s <= s1) clear[q] = 1; };
  const at = (s) => { let j = 1; while (j < n - 1 && sK[j] < s) j++; return [j, Math.max(0, Math.min(1, (s - sK[j - 1]) / Math.max(1e-6, sK[j] - sK[j - 1])))]; };
  const want = !r.link && !r.rb && r.rank >= 2 && r.rank <= 5 && wmed >= 6;
  for (let a = 0; a < I.length; ) {
    let b = a; while (b + 1 < I.length && cross[b + 1] === cross[a]) b++;
    const s0 = I[a].s - I[a].d / 2, s1 = I[b].s + I[b].d / 2;
    if (cross[a]) { wipe(s0 - 4, s1 + 4); a = b + 1; continue; }
    if (want && s1 - s0 >= 44) for (const [e, d] of [[s0, 1], [s1, -1]]) {
      if ((d === 1 && a === 0) || (d === -1 && b === I.length - 1)) continue;
      const A = at(e + d * 2.2), B = at(e + d * 5.8), j = A[0];
      if (up[A[0]] > 0 || up[B[0]] > 0) continue;
      const lo = d > 0 ? A : B, hi = d > 0 ? B : A;
      for (let o = -hl[j] + (med[j] ? 0.2 : 0.7); o + 0.5 <= hr[j] - 0.7; o += 1.05) {
        const c = pt(...lo, o + 0.25), c2 = pt(...hi, o + 0.25);
        if (S.hit(c[0], c[2], c[1], r, 0.1) || S.hit(c2[0], c2[2], c2[1], r, 0.1)) continue;
        strip(O[j], 'line', 2, [pt(...lo, o, 0.035), pt(...lo, o + 0.5, 0.035), pt(...hi, o, 0.035), pt(...hi, o + 0.5, 0.035)]);
      }
      zebra++;
      const inb = r.ow ? (d < 0 ? [-hl[j] + 0.4, hr[j] - 0.4] : null) : d < 0 ? [0.3, hr[j] - 0.4] : [-hl[j] + 0.4, -0.3];
      if (inb) { const P = at(e + d * 7.6), Q = at(e + d * 8.1), l = d > 0 ? P : Q, h = d > 0 ? Q : P; strip(O[j], 'line', 2, [pt(...l, inb[0], 0.035), pt(...l, inb[1], 0.035), pt(...h, inb[0], 0.035), pt(...h, inb[1], 0.035)]); }
      wipe(d > 0 ? e : e - 9, d > 0 ? e + 9 : e);
    }
    a = b + 1;
  }
  // ── 이어진 띠: vis(토막) 인 동안 한 띠로. 점은 줄(솎고 남은 점)마다만
  const runs = (vis, emit) => {
    for (let a = 0; a < I.length; ) {
      if (!vis[a]) { a++; continue; }
      let b = a; while (b + 1 < I.length && vis[b + 1] === vis[a] && O[I[b + 1].j] === O[I[a].j]) b++;
      const P = [[I[a].j, I[a].a]];
      for (let q = a; q <= b; q++) if (q === b || I[q + 1].j !== I[q].j) P.push([I[q].j, I[q].b]);
      emit(O[I[a].j], P, vis[a]);
      a = b + 1;
    }
  };
  const stripe = (g, f, w, dash) => {
    if (dash) {
      for (let s = 2; s + 3.2 < L; s += 8) {
        const [j, t] = at(s), [j2, t2] = at(s + 3.2), c = pt2(j, t, f), c2 = pt2(j2, t2, f);
        let bad = false; for (const q of I) if (q.s > s - 1.2 && q.s < s + 4.4 && clear[I.indexOf(q)]) { bad = true; break; }
        if (bad || S.hit(c[0], c[2], c[1], r, 0.35) || S.hit(c2[0], c2[2], c2[1], r, 0.35)) continue;
        const l = (q) => f(q) - w / 2, h = (q) => f(q) + w / 2, p = [pt2(j, t, l, 0.03), pt2(j, t, h, 0.03)];
        for (let q = j; q < j2; q++) p.push(pt2(q, 1, l, 0.03), pt2(q, 1, h, 0.03));
        p.push(pt2(j2, t2, l, 0.03), pt2(j2, t2, h, 0.03));
        strip(O[j], g, 2, p);
      }
      return;
    }
    const vis = I.map((q, i) => { if (clear[i]) return 0; const c = pt2(q.j, (q.a + q.b) / 2, f); return S.hit(c[0], c[2], c[1], r, 0.35) ? 0 : 1; });
    runs(vis, (id, P) => strip(id, g, 2, P.flatMap(([j, t]) => [pt2(j, t, (q) => f(q) - w / 2, 0.03), pt2(j, t, (q) => f(q) + w / 2, 0.03)])));
  };
  if (L > 14 && !r.rb) {
    if (r.ow) {
      const ln = Math.max(1, Math.round(wmed / 3.35));
      if (!r.link) stripe('yellow', (k) => -hl[k] + (med[k] ? 0.2 : 0.4), 0.15); else stripe('line', (k) => -hl[k] + 0.4, 0.15);
      for (let i = 1; i < ln; i++) stripe('line', (k) => lerp(-hl[k], hr[k], i / ln), 0.14, true);
      if (r.rank >= 3) stripe('line', (k) => hr[k] - 0.4, 0.15);
    } else {
      const side = Math.max(1, Math.round(wmed / 2 / 3.35));
      if (wmed >= 11) { stripe('yellow', () => -0.17, 0.15); stripe('yellow', () => 0.17, 0.15); } else if (wmed >= 6) stripe('yellow', () => 0, 0.15);
      for (let i = 1; i < side; i++) { stripe('line', (k) => (hr[k] * i) / side, 0.14, true); stripe('line', (k) => (-hl[k] * i) / side, 0.14, true); }
      if (r.rank >= 3) { stripe('line', (k) => hr[k] - 0.4, 0.15); stripe('line', (k) => -hl[k] + 0.4, 0.15); }
    }
  }
  // ── 가장자리: 1 연석, 2 연석+인도, 3 난간+옆판, 4 난간(전용 한강 다리)
  const W = r.link || r.rank >= 5 ? 0 : r.rank >= 3 ? 3.2 : r.rank === 2 ? 2.2 : 1.4;
  for (const sg of [1, -1]) {
    const e = (k) => (sg > 0 ? hr[k] : -hl[k]);
    const vis = I.map(({ j, a, b }) => {
      if (sg < 0 && med[j] && med[j - 1]) return 0;
      const t = (a + b) / 2, m = pt2(j, t, (k) => e(k) + sg * 0.25);
      if (S.hit(m[0], m[2], m[1], r, 0)) return 0;
      if (han[j] >= 0) return 4;
      if (up[j] > 0.35 || m[1] - S.T(m[0], m[2]) > 1.6) return 3;
      if (!W) return 1;
      for (const f of [0.5, 1]) { const w = pt2(j, t, (k) => e(k) + sg * W * f); if (S.hit(w[0], w[2], w[1], r, 0)) return 1; }
      return 2;
    });
    const prof = (id, g, P, list) => { // list: [옆거리, 높이] 도로 쪽에서 바깥으로
      const c = sg > 0 ? list : list.slice().reverse();
      strip(id, g, c.length, P.flatMap(([j, t]) => c.map(([o, y]) => pt2(j, t, (k) => e(k) + sg * o, y))));
    };
    runs(vis, (id, P, v) => {
      if (v === 1) prof(id, 'curb', P, [[0, -0.05], [0, 0.16], [0.32, 0.16], [0.32, -1.8]]);
      else if (v === 2) {
        prof(id, 'curb', P, [[0, -0.05], [0, 0.16], [0.32, 0.16]]);
        const q = P.map(([j, t]) => { const i = pt2(j, t, (k) => e(k) + sg * 0.32, 0.15), o = pt2(j, t, (k) => e(k) + sg * W); o[1] = Math.min(o[1] + 0.6, Math.max(o[1] - 0.6, S.field(o[0], o[2]))) + 0.1; return [i, o, [o[0], o[1] - 1.9, o[2]]]; });
        strip(id, 'walk', 3, q.flatMap((x) => (sg > 0 ? x : x.slice().reverse())));
      } else prof(id, 'deck', P, v === 4 ? [[0, -0.05], [0, 0.85], [0.3, 0.85], [0.3, -0.5]] : [[0, -0.05], [0, 0.85], [0.3, 0.85], [0.3, -1.4]]);
    });
  }
  // ── 고가 아랫면
  for (let j = 1; j < n; ) {
    const on = (q) => han[q] < 0 && up[q] >= 0.35 && up[q - 1] >= 0.35;
    if (!on(j)) { j++; continue; }
    let b = j; while (b + 1 < n && on(b + 1) && O[b + 1] === O[j]) b++;
    const p = []; for (let q = j - 1; q <= b; q++) { const A = E[q][M], B = E[q][0]; p.push([A[0], A[1] - 1.38, A[2]], [B[0], B[1] - 1.38, B[2]]); }
    strip(O[j], 'deck', 2, p);
    j = b + 1;
  }
  // ── 기둥
  for (let s = 14; s < L - 8; ) {
    const [j, t] = at(s);
    if (han[j] >= 0 || up[j] < 0.6 || up[j - 1] < 0.6) { s += 10; continue; }
    const o = (hr[j] - hl[j]) / 2, c = pt(j, t, o), gy = S.T(c[0], c[2]);
    if (c[1] - gy < 3.2) { s += 10; continue; }
    const hw = Math.min(7, Math.max(1.1, (hl[j] + hr[j]) * 0.3)), hd = 0.9;
    if ([-hw, 0, hw].some((q) => { const v = pt(j, t, o + q); return S.hit(v[0], v[2], null, r, -1, (x, w) => x.p[w][1] < c[1] - 2.5); })) { s += 6; continue; }
    const [tx, tz] = dir[j], bot = gy - (gy < -24 ? 5 : 1.5), top = c[1] - 1.35, p = [];
    for (const [a, b] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd]]) { const x = c[0] - tz * a + tx * b, z = c[2] + tx * a + tz * b; p.push([x, bot, z], [x, top, z]); }
    strip(O[j], 'deck', 2, p);
    piers++; s += 34;
  }
}
// ── 노면을 뚫고 나온 땅 깎기 (앱에서 지형 꼭짓점을 이 높이로 내림)
{
  let poke = 0, deep = 0, left = 0;
  for (let pass = 0; pass < 4; pass++) for (const r of S.roads) {
    for (let j = 1; j < r.K.length; j++) {
      const A = r.E[j - 1], B = r.E[j], L = r.s[r.K[j]] - r.s[r.K[j - 1]], n = Math.max(1, Math.ceil(L / 3)), st = M / r.cols;
      const W = Math.max(1, Math.ceil((r.hl[r.K[j]] + r.hr[r.K[j]]) / 3));
      for (let a = 0; a <= n; a++) for (let b = 0; b <= W; b++) {
        const t = a / n, u = (b / W) * r.cols, i = Math.min(r.cols - 1, Math.floor(u)), f = u - i;
        const P = (q) => lerp(lerp(A[i * st][q], A[(i + 1) * st][q], f), lerp(B[i * st][q], B[(i + 1) * st][q], f), t);
        const x = P(0), y = P(1) - 0.07, z = P(2), g = S.ground.height(x, z);
        if (g === null || g <= y) continue;
        if (pass === 0) { poke++; if (g - y > 1) deep++; }
        if (pass === 3) left++;
        S.ground.lower(x, z, y - 0.05);
      }
    }
  }
  let ed = 0;
  for (const c of S.ground.chunks) if (c.edit?.size) {
    ed += c.edit.size;
    for (const [k, y] of c.edit) { const [a, b] = k.split(',').map(Number); if (!chunks.has(c.id)) continue; (chunks.get(c.id).cut ||= []).push([1, 1, [[a / 20, y, b / 20]]]); }
  }
  console.log('노면 위로 나온 땅(3m 표본)', poke, '1m 넘게', deep, '→ 깎은 꼭짓점', ed, '남음', left);
}
// ── 마디 메움: 꺾이거나 갈라지는 곳의 틈을 둥근 판으로
{
  const ends = new Map();
  for (const r of S.roads) for (const [nd, k] of [[r.a, 0], [r.b, r.p.length - 1]]) { if (!ends.has(nd)) ends.set(nd, []); ends.get(nd).push([r, k]); }
  for (const l of ends.values()) {
    if (l.length < 2) continue;
    const R = l.map(([r, k]) => Math.min(r.hl[k], r.hr[k])).sort((a, b) => b - a)[1];
    const [r, k] = l.slice().sort((a, b) => b[0].hl[b[1]] + b[0].hr[b[1]] - (a[0].hl[a[1]] + a[0].hr[a[1]]))[0];
    const [x, , z] = r.p[k], up = r.up[k], c = [x, S.y(r, k, 0) - 0.015, z], p = [], q = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R, f = S.field(px, pz); p.push(c); q.push([px, (up >= 1 ? r.p[k][1] : Math.max(f, f * (1 - up) + r.p[k][1] * up)) - 0.015, pz]); }
    strip(owner(r, Math.max(1, k)), 'road', 11, [...p, ...q]);
  }
}
// ── 청크에 있던 납작한 다리 띠(BridgeDeck): 새 도로와 겹치는 것, 청크 경계선에 생긴 가짜 다리는 버리고 철교·육교만 남김

// ── 터널 입구: 길이 땅속으로 들어가는 끝에 콘크리트 문틀과 어두운 안쪽, 뒤로 낮아지는 지붕
{
  const deg = new Map(); let np = 0;
  for (const r of S.roads) for (const e of [r.a, r.b]) deg.set(e, (deg.get(e) || 0) + 1);
  for (const r of S.roads) for (const [e, k, dir] of [[r.a, 0, -1], [r.b, r.p.length - 1, 1]]) {
    if (deg.get(e) !== 1 || !(S.net.portals || []).some((p) => Math.hypot(p.x - r.p[k][0], p.z - r.p[k][2]) < 6)) continue;
    const id = owner(r, Math.max(1, k)); if (!id || id === 'han') continue;
    const [tx, tz] = r.t[k].map((v) => v * dir), y = S.y(r, k, 0) - 0.4;
    const L = dir > 0 ? r.hl[k] : r.hr[k], R = dir > 0 ? r.hr[k] : r.hl[k]; // 들어가는 쪽을 보고 왼·오른쪽
    const at = (o, d, h) => [r.p[k][0] - tz * o + tx * d, y + h, r.p[k][2] + tx * o + tz * d];
    let D = 16; // 뒤쪽 길이: 지상의 다른 길을 덮지 않는 데까지
    for (let d = 2; d <= 16; d += 2) if ([-L, 0, R].some((o) => S.hit(...[at(o, d, 0)].flatMap((p) => [p[0], p[2]]), null, r, 0))) { D = d - 2; break; }
    if (D < 2) continue;
    const H = 5.4, B = 1.5, W = 0.9, a = -L - W, b = R + W, quad = (g, p) => { strip(id, g, 2, p); strip(id, g, 2, [p[1], p[0], p[3], p[2]]); }; // 앞뒤 다 보이게
    quad('road', [at(-L, 1.2, 0), at(R, 1.2, 0), at(-L, 1.2, H), at(R, 1.2, H)]);
    quad('deck', [at(a, 0, H), at(b, 0, H), at(a, 0, H + B), at(b, 0, H + B)]);
    quad('deck', [at(a, 0, 0), at(-L, 0, 0), at(a, 0, H), at(-L, 0, H)]);
    quad('deck', [at(R, 0, 0), at(b, 0, 0), at(R, 0, H), at(b, 0, H)]);
    quad('deck', [at(-L, 0, 0), at(-L, 1.2, 0), at(-L, 0, H), at(-L, 1.2, H)]);
    quad('deck', [at(R, 0, 0), at(R, 1.2, 0), at(R, 0, H), at(R, 1.2, H)]);
    quad('deck', [at(-L, 0, H), at(R, 0, H), at(-L, 1.2, H), at(R, 1.2, H)]);
    quad('deck', [at(a, 0, H + B), at(b, 0, H + B), at(a, D, -0.6), at(b, D, -0.6)]);
    for (const o of [a, b]) quad('deck', [at(o, 0, -0.6), at(o, D, -0.6), at(o, 0, H + B), at(o, D, -0.6)]);
    np++;
  }
  console.log('터널 입구', np);
}

{
  let kept = 0, drop = 0;
  // 진짜 철교(12m 안)·보행교(6m 안) 자리인지
  const real = new Map();
  // 찻길 다리에 붙은 보도(축에서 45m 안)는 다리 모델에 이미 있으니 따로 남기지 않음
  const hanB = JSON.parse(fs.readFileSync(new URL('./han-bridges.json', import.meta.url), 'utf8')).bridges.filter((h) => !h.rail && h.off).map((h) => { const dx = h.b[0] - h.a[0], dz = h.b[1] - h.a[1], L = Math.hypot(dx, dz); return { h, L, ux: dx / L, uz: dz / L }; });
  const onHan = (x, z) => hanB.some(({ h, L, ux, uz }) => { const s = (x - h.a[0]) * ux + (z - h.a[1]) * uz, o = -(x - h.a[0]) * uz + (z - h.a[1]) * ux; return s > -20 && s < L + 20 && Math.abs(o - h.off[Math.max(0, Math.min(h.off.length - 1, Math.round(s / 10)))]) < 45; });
  for (const [rail, p] of JSON.parse(fs.readFileSync(new URL('./keep-bridges.json', import.meta.url), 'utf8'))) for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]], R = rail ? 12 : 6, e = [a, b, R];
    if (!rail && onHan((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
    for (let x = Math.floor((Math.min(a[0], b[0]) - R) / 40); x <= Math.floor((Math.max(a[0], b[0]) + R) / 40); x++) for (let z = Math.floor((Math.min(a[1], b[1]) - R) / 40); z <= Math.floor((Math.max(a[1], b[1]) + R) / 40); z++) { const k = `${x},${z}`; if (!real.has(k)) real.set(k, []); real.get(k).push(e); }
  }
  const isReal = (x, z) => (real.get(`${Math.floor(x / 40)},${Math.floor(z / 40)}`) || []).some(([a, b, R]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < R; });
  for (const c of S.ground.chunks) {
    const f = path.join(GDIR, `${c.id}.bridges.f32`);
    if (!fs.existsSync(f)) continue;
    const b = fs.readFileSync(f), T = new Float32Array(b.buffer, b.byteOffset, b.length / 4), n = T.length / 9;
    const par = Array.from({ length: n }, (_, i) => i), find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, at = new Map();
    for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) { const q = t * 9 + v * 3, k = `${Math.round(T[q] * 10)},${Math.round(T[q + 1] * 10)},${Math.round(T[q + 2] * 10)}`; if (at.has(k)) par[find(t)] = find(at.get(k)); else at.set(k, t); }
    const comp = new Map();
    const edge = (x, z) => Math.min(x - c.x0, c.x1 - x, z - c.z0, c.z1 - z);
    for (let t = 0; t < n; t++) {
      const q = t * 9, x = (T[q] + T[q + 3] + T[q + 6]) / 3, y = (T[q + 1] + T[q + 4] + T[q + 7]) / 3, z = (T[q + 2] + T[q + 5] + T[q + 8]) / 3;
      const area = Math.abs((T[q + 3] - T[q]) * (T[q + 8] - T[q + 2]) - (T[q + 6] - T[q]) * (T[q + 5] - T[q + 2])) / 2;
      const i = find(t); if (!comp.has(i)) comp.set(i, { t: [], a: 0, r: 0 });
      const g = comp.get(i);
      if (edge(x, z) < 13 && Math.max(edge(T[q], T[q + 2]), edge(T[q + 3], T[q + 5]), edge(T[q + 6], T[q + 8])) < 26) { drop++; continue; }
      if (!isReal(x, z)) { drop++; continue; }
      g.t.push(t); g.a += area;
      let h = false; for (const [dx, dz] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) if (S.hit(x + dx, z + dz, null, null)) h = true;
      if (h) g.r += area;
    }
    for (const g of comp.values()) {
      if (g.r > g.a * 0.45) { drop += g.t.length; continue; }
      for (const t of g.t) { const q = t * 9, v = (i) => [T[q + i * 3], T[q + i * 3 + 1], T[q + i * 3 + 2]]; strip(c.id, 'bridge', 2, [v(0), v(1), v(2), v(2)]); kept++; }
    }
    if (!chunks.get(c.id)?.bridge.length) (chunks.get(c.id) || {}).noBridge = true;
  }
  // 다리 받침 자료(hanriver-bridge-piers.json)도 남긴 다리 아래 것만
  {
    const f = new URL('../../../src/assets/terrain/hanriver-bridge-piers.json', import.meta.url), d = JSON.parse(fs.readFileSync(f, 'utf8'));
    const OFF = [0.402, 0, -0.398], SC = 0.9944; // 장면 좌표 = 청크 좌표 × SC + OFF
    const G = new Set();
    for (const c of chunks.values()) for (const [, , p] of c.bridge) { const [A, B, C2] = p, n = Math.max(1, Math.ceil(Math.max(Math.hypot(B[0] - A[0], B[2] - A[2]), Math.hypot(C2[0] - A[0], C2[2] - A[2]), Math.hypot(C2[0] - B[0], C2[2] - B[2])) / 2)); for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const u = i / n, v = j / n; G.add(`${Math.floor((A[0] + u * (B[0] - A[0]) + v * (C2[0] - A[0])) / 4)},${Math.floor((A[2] + u * (B[2] - A[2]) + v * (C2[2] - A[2])) / 4)}`); } }
    const on = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (G.has(`${Math.floor(x / 4) + i},${Math.floor(z / 4) + j}`)) return true; return false; };
    // 청크 _Landmarks 에 박혀 있는 옛 다리 교각(5m 네모 상자): 남긴 다리 밑이 아니면 지울 목록으로
    let np = 0, kp = 0;
    for (const c of S.ground.chunks) {
      const f2 = path.join(GDIR, `${c.id}.granite.f32`);
      if (!fs.existsSync(f2) || !chunks.has(c.id)) continue;
      const b = fs.readFileSync(f2), T = new Float32Array(b.buffer, b.byteOffset, b.length / 4), n = T.length / 9;
      const par = Array.from({ length: n }, (_, i) => i), find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, at = new Map(), C = new Map();
      for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) { const q = t * 9 + v * 3, k = [T[q], T[q + 1], T[q + 2]].map((x) => Math.round(x * 50)).join(); if (at.has(k)) par[find(t)] = find(at.get(k)); else at.set(k, t); }
      for (let t = 0; t < n; t++) { const i = find(t); if (!C.has(i)) C.set(i, [0, 1e9, -1e9, 1e9, -1e9, 1e9, -1e9]); const e = C.get(i); e[0]++; for (let v = 0; v < 9; v++) { const a = v % 3; e[1 + a * 2] = Math.min(e[1 + a * 2], T[t * 9 + v]); e[2 + a * 2] = Math.max(e[2 + a * 2], T[t * 9 + v]); } }
      for (const e of C.values()) {
        if (e[0] !== 12 || e[2] - e[1] > 6 || e[6] - e[5] > 6 || e[3] > -24 || e[4] > -5) continue;
        const x = (e[1] + e[2]) / 2, z = (e[5] + e[6]) / 2;
        if (on(x, z)) { kp++; continue; }
        (chunks.get(c.id).pier ||= []).push([1, 1, [[x, e[4], z]]]); np++;
      }
    }
    console.log('청크 안 옛 교각: 지움', np, '남김', kp);
    const n0 = d.piers.length, g0 = d.girders.length;
    d.piers = d.piers.filter(([x, z]) => on((x - OFF[0]) / SC, (z - OFF[2]) / SC));
    d.girders = d.girders.filter(([x0, z0, x1, z1]) => on(((x0 + x1) / 2 - OFF[0]) / SC, ((z0 + z1) / 2 - OFF[2]) / SC));
    fs.writeFileSync(f, JSON.stringify(d));
    console.log('다리 받침 교각', n0, '→', d.piers.length, '거더', g0, '→', d.girders.length);
  }
  console.log('chunk bridge tris kept', kept, 'dropped', drop);
}
// ── 저장: 1cm 정수 차분(int16)
fs.mkdirSync(OUT, { recursive: true });
let total = 0;
for (const [id, c] of chunks) {
  const head = {}, all = [];
  let off = 0;
  for (const g of [...GROUPS, 'cut', 'pier']) {
    if (!c[g]?.length) continue;
    const enc = []; let last = [0, 0, 0], v = 0, n = 0;
    const add = (d) => { if (d > 32767 || d < -32767) enc.push(-32768, d >> 16, (d << 16) >> 16); else enc.push(d); };
    for (const [cols, rows, pts] of c[g]) {
      enc.push(cols, rows); v += pts.length; n += (cols - 1) * (rows - 1) * 6;
      for (const p of pts) for (let a = 0; a < 3; a++) { const w = Math.round(p[a] * 100); add(w - last[a]); last[a] = w; }
    }
    head[g] = [off, enc.length, v, n]; off += enc.length; all.push(Buffer.from(Int16Array.from(enc).buffer));
  }
  let h = Buffer.from(JSON.stringify(head)); if (h.length % 2) h = Buffer.concat([h, Buffer.from(' ')]);
  const len = Buffer.alloc(4); len.writeUInt32LE(h.length);
  const buf = Buffer.concat([len, h, ...all]);
  fs.writeFileSync(path.join(OUT, `${id}.bin`), buf);
  total += buf.length;
}
console.log('chunks', chunks.size, 'MB', (total / 1e6).toFixed(1), 'han MB', (fs.statSync(path.join(OUT, 'han.bin')).size / 1e6).toFixed(2), 'tris', count, 'zebra', zebra, 'piers', piers);
