// 서울 차량 길이 차선 안에 있는지: 5m 마다 차 폭(±0.93m) 안에 차선·중앙선 칠이 얼마나 자주 닿나, 노면을 벗어나나
import { mask } from '../seoul/roads/asphalt.mjs';
const { SEOUL_TRAFFIC_ROUTES: R } = await import('../../src/data/seoul-traffic.js');
const road = mask(['road', 'bridge'], 1), line = mask(['line'], 0.25), yel = mask(['yellow'], 0.25);
console.log('칸', road.size, line.size, yel.size);
const near = (q, y) => q && q.some((e) => Math.abs(e - y) < 2.5);
let n = 0, off = 0, on = 0, cy = 0, turn = 0; const hist = {}, bad = [];
R.forEach((p, r) => { let rb = 0, rn = 0, ry = 0;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (L < 0.1) continue; const tx = (b[0] - a[0]) / L, tz = (b[2] - a[2]) / L;
    if (i > 1) { const c = p[i - 2], M = Math.hypot(a[0] - c[0], a[2] - c[2]) || 1; const cs = ((a[0] - c[0]) * tx + (a[2] - c[2]) * tz) / M; if (cs < 0.82) turn++; }
    for (let d = 0; d < L; d += 5) { const x = a[0] + tx * d, z = a[2] + tz * d, y = a[1] + ((b[1] - a[1]) * d) / L; n++; rn++;
      if (!near(road.get(x, z), y)) { off++; continue; }
      let best = 9, by = 9; for (let s = -4; s <= 4; s += 0.25) for (const e of [0, 1.7, 3.4]) { const X = x - tz * s + tx * e, Z = z + tx * s + tz * e; if (near(line.get(X, Z), y)) best = Math.min(best, Math.abs(s)); if (near(yel.get(X, Z), y)) by = Math.min(by, Math.abs(s)); }
      const k = Math.min(best, by); hist[Math.floor(k * 2) / 2] = (hist[Math.floor(k * 2) / 2] || 0) + 1; if (k < 0.9) { on++; rb++; } if (by < 0.9) { cy++; ry++; }
    } }
  bad.push([r, rn, rb, ry, Math.round(p[0][0]), Math.round(p[0][2])]); });
console.log('경로', R.length, '표본', n, '노면 밖', off, '차선을 밟음', on, (100 * on / n).toFixed(1) + '%', '중앙선을 밟음', cy, '35도 넘게 꺾임', turn); console.log('차선까지 거리', JSON.stringify(hist));
bad.sort((a, b) => b[2] - a[2]); console.log(bad.slice(0, 12).map((b) => b.join(' ')).join('\n'));
