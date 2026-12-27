export function parts(T) { // 맞닿은 삼각형끼리 묶음
  const n = T.length / 9, par = new Int32Array(n).map((_, i) => i), at = new Map();
  const find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) {
    const q = t * 9 + v * 3, k = Math.round(T[q] * 20) * 67108864 * 4 + Math.round(T[q + 2] * 20) * 1024 + (Math.round(T[q + 1] * 2) & 1023);
    const o = at.get(k); if (o === undefined) at.set(k, t); else par[find(t)] = find(o);
  }
  const C = new Map();
  for (let t = 0; t < n; t++) { const i = find(t); let c = C.get(i); if (!c) C.set(i, (c = [])); c.push(t); }
  return [...C.values()];
}
