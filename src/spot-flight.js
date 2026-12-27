// 명소 사이 비행 (클로드)
// 예전에는 카메라 위치와 바라보는 점을 따로따로 섞어서, 카메라가 바라보는 점 바로 위를 지날 때 화면이 순식간에 180도 돌았음.
// 지금은
//   · 평면 경로: 목적지를 넘어가야 하면 옆으로 둥글게 비켜 감 (바라보는 점 위를 지나지 않음)
//   · 시선: 방위각·올려보는 각을 직접 이어 가고, 가장 빠른 순간에도 초당 MAX_YAW 를 넘지 않게 시간을 늘림
//   · 높이: 떠오름 → 순항 → 내려감. 25m 마다 건물·산 높이를 재서 그 위로, 날아가는 동안 새로 뜬 건물도 피함
//   · 도중에 다른 명소를 고르면 지금 속도에서 이어서 꺾음
const MAX_YAW = 40, MAX_PITCH = 24; // 도/초
const MAX_SEC = 15;
/** 이보다 멀면 날지 않고 화면을 어둡게 했다가 바꿈 (29km 를 몇 초에 날면 어지럽기만 함) */
export const FLIGHT_MAX_DIST = 4000;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c); };
const smoother = (x) => { const c = clamp(x, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10); };
const ease = (x) => 0.55 * smooth(x) + 0.45 * smoother(x); // 천천히 떠나 고르게 가다 천천히 멈춤
const near = (a, ref) => a + Math.round((ref - a) / (Math.PI * 2)) * Math.PI * 2; // ref 에 가장 가까운 같은 각

/**
 * @param {{fromPos, fromTarget, toPos, toTarget, heightAt:(x:number,z:number,pad:number)=>number, clearance?:number, maxLook?:number, duration?:number, velocity?:{x,y,z,yaw}}} o
 */
export function planFlight({ fromPos: A, fromTarget: At, toPos: B, toTarget: T, heightAt, clearance = 24, maxLook = Infinity, duration = 0, velocity = null }) {
  const D = Math.hypot(B.x - A.x, B.z - A.z);
  const D3 = Math.hypot(D, B.y - A.y);
  const yaw0 = Math.atan2(At.x - A.x, At.z - A.z);
  const pitch0 = Math.atan2(At.y - A.y, Math.hypot(At.x - A.x, At.z - A.z));
  const look0 = Math.hypot(At.x - A.x, At.y - A.y, At.z - A.z);
  const yaw1 = Math.atan2(T.x - B.x, T.z - B.z);
  const pitch1 = Math.atan2(T.y - B.y, Math.hypot(T.x - B.x, T.z - B.z));
  const look1 = Math.hypot(T.x - B.x, T.y - B.y, T.z - B.z);
  const rA = Math.hypot(T.x - A.x, T.z - A.z), rB = Math.hypot(T.x - B.x, T.z - B.z);

  // ── 평면 경로 후보: 곧장 / 왼쪽으로 돌기 / 오른쪽으로 돌기
  const nx = D > 1 ? -(B.z - A.z) / D : 1, nz = D > 1 ? (B.x - A.x) / D : 0;
  const k = D > 1 ? clamp(((T.x - A.x) * (B.x - A.x) + (T.z - A.z) * (B.z - A.z)) / (D * D), 0, 1) : 0;
  const side = (A.x + (B.x - A.x) * k - T.x) * nx + (A.z + (B.z - A.z) * k - T.z) * nz; // 곧은 길이 목적지의 어느 쪽으로 지나는가
  const keep = Math.min(rA, rB) * 0.9;
  const paths = [0];
  if (k > 0.02 && k < 0.98 && Math.abs(side) < keep) {
    const f = 1 / Math.max(0.35, 2 * k * (1 - k)); // 조절점을 그만큼 밀면 그 자리에서 keep 만큼 비켜남
    paths.push((keep - side) * f, (-keep - side) * f);
  }
  const at = (c, u) => {
    const w = 2 * u * (1 - u) * c;
    return [lerp(A.x, B.x, u) + nx * w, lerp(A.z, B.z, u) + nz * w];
  };
  const N = 90;
  // 방위각: 처음 보던 쪽에서 '목적지 쪽'으로 차츰 넘어감. prog(p) = 시간 비율 p 일 때 길의 어디쯤인지
  const turn = (c, mode, prog) => {
    const yaw = new Float64Array(N + 1), end = near(yaw1, yaw0);
    let prev = yaw0, peak = 0;
    for (let i = 0; i <= N; i++) {
      const [x, z] = at(c, prog(i / N));
      if (Math.hypot(T.x - x, T.z - z) > 1) prev = near(Math.atan2(T.x - x, T.z - z), prev);
      yaw[i] = mode ? lerp(yaw0, prev, smooth(i / N / 0.7)) : lerp(yaw0, end, smooth(i / N));
      if (i) peak = Math.max(peak, Math.abs(yaw[i] - yaw[i - 1]) * N);
    }
    return { c, yaw, peak };
  };
  let best = null;
  for (const c of paths) {
    for (const mode of [1, 0]) {
      const q = turn(c, mode, ease);
      const cost = q.peak + (mode ? 0 : 0.9) + Math.abs(c) / Math.max(400, D) * 0.6;
      if (!best || cost < best.cost) best = { ...q, mode, cost };
    }
  }

  // ── 높이
  const M = clamp(Math.ceil(D / 25), 24, 220);
  const cruise = clamp((D - 350) * 0.07, 0, 260);
  const need = new Float64Array(M + 1), Y = new Float64Array(M + 1);
  const baseY = (u) => lerp(A.y, B.y, smooth(u)) + cruise * smooth(u / 0.28) * smooth((1 - u) / 0.34);
  const edge = (u) => clamp((Math.min(u, 1 - u) * D) / 140, 0, 1);
  for (let i = 0; i <= M; i++) {
    const u = i / M, [x, z] = at(best.c, u), e = edge(u);
    const h = heightAt(x, z, 1.5 + 12 * e);
    need[i] = h > -40 ? h + 3 + (clearance - 3) * e : -Infinity;
    Y[i] = i === 0 || i === M ? baseY(u) : Math.max(baseY(u), need[i]);
  }
  // 앞에 높은 것이 있으면 미리 완만하게 오르고, 지나서 완만하게 내림
  const dl = D / M, slope = 0.55;
  for (let i = 1; i < M; i++) Y[i] = Math.max(Y[i], Y[i - 1] - slope * dl);
  for (let i = M - 1; i > 0; i--) Y[i] = Math.max(Y[i], Y[i + 1] - slope * dl);
  for (let pass = 0; pass < 16; pass++) {
    let p = Y[0];
    for (let i = 1; i < M; i++) { const v = Math.max(need[i], p * 0.25 + Y[i] * 0.5 + Y[i + 1] * 0.25); p = Y[i]; Y[i] = v; }
  }
  const curve = (F, f) => { // 매끈한 보간
    const n = F.length - 1, i = Math.min(n - 1, Math.floor(f)), t = f - i, a = F[Math.max(0, i - 1)], b = F[i], c = F[i + 1], d = F[Math.min(n, i + 2)];
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };

  // ── 길이(오르내림 포함) 기준으로 고르게 나아감: 가파르게 오를 때는 옆으로 천천히
  const run = new Float64Array(M + 1);
  for (let i = 1; i <= M; i++) { const [x0, z0] = at(best.c, (i - 1) / M), [x1, z1] = at(best.c, i / M); run[i] = run[i - 1] + Math.hypot(x1 - x0, z1 - z0, Y[i] - Y[i - 1]); }
  const len = run[M] || 1;
  // 고층 건물 사이 눈높이 자리처럼 벽을 타듯 솟아야 하는 길 → 날지 말고 화면 전환
  let rough = false;
  for (let i = 1; i <= M; i++) if (Math.abs(Y[i] - Y[i - 1]) > Math.max(30, 2.2 * dl)) rough = true;
  const prog = (p) => {
    const g = ease(p) * len;
    let lo = 0, hi = M;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (run[m] <= g) lo = m; else hi = m; }
    return (lo + (g - run[lo]) / Math.max(1e-6, run[hi] - run[lo])) / M;
  };
  best = turn(best.c, best.mode, prog);
  // 가파르게 꺾이는 곳을 고르게 폄 (양 끝은 그대로)
  const even = (F, n) => { for (let q = 0; q < n; q++) { let p = F[0]; for (let i = 1; i < N; i++) { const v = p * 0.25 + F[i] * 0.5 + F[i + 1] * 0.25; p = F[i]; F[i] = v; } } let m = 0; for (let i = 1; i <= N; i++) m = Math.max(m, Math.abs(F[i] - F[i - 1]) * N); return m; };
  best.peak = even(best.yaw, 40);
  const pitch = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const p = i / N, u = prog(p), [x, z] = at(best.c, u);
    const aim = clamp(Math.atan2(T.y - curve(Y, u * M), Math.max(1, Math.hypot(T.x - x, T.z - z))), -0.8, 0.5);
    pitch[i] = lerp(lerp(pitch0, aim, smooth(p / 0.7)), pitch1, smooth((p - 0.4) / 0.6));
  }
  const pitchPeak = even(pitch, 60);

  // ── 시간: 거리에 맞게, 그리고 화면이 너무 빨리 돌지 않게
  let sec = duration > 0 ? duration : 2 + 1.35 * Math.pow(len / 300, 0.8);
  sec = clamp(Math.max(sec, (best.peak * 180) / Math.PI / MAX_YAW, (pitchPeak * 180) / Math.PI / MAX_PITCH), 1.6, MAX_SEC);

  // 도중에 갈아탄 비행: 지금 속도를 1.2초에 걸쳐 풂
  const TAU = Math.min(1.2, sec * 0.5);
  const carry = (t) => (velocity && t < TAU ? t * (1 - t / TAU) ** 2 : 0);
  let lift = 0;
  return {
    duration: sec,
    rough,
    /** t초일 때 카메라·바라보는 점을 채움. dt 를 주면 새로 뜬 건물도 피함 */
    sample(t, pos, tgt, dt = 0) {
      const p = clamp(t / sec, 0, 1);
      if (p >= 1) { pos.copy(B); tgt.copy(T); return true; }
      const u = prog(p), q = carry(t);
      const [x, z] = at(best.c, u);
      let y = curve(Y, u * M);
      if (dt > 0) {
        let want = 0;
        for (const a of [0, 0.03, 0.07]) {
          const v = Math.min(1, u + a), e = edge(v), [hx, hz] = at(best.c, v), h = heightAt(hx, hz, 1.5 + 8 * e);
          if (h > -40) want = Math.max(want, (h + 3 + (clearance - 3) * 0.7 * e - curve(Y, v * M)) * smooth((1 - v) / 0.05));
        }
        const rate = want > lift ? 2.6 : 0.9;
        lift += (want - lift) * (1 - Math.exp(-rate * dt));
        y += lift * smooth((1 - p) / 0.12);
      }
      pos.set(x + (velocity ? velocity.x * q : 0), y + (velocity ? velocity.y * q : 0), z + (velocity ? velocity.z * q : 0));
      const s = smooth(p);
      const yaw = curve(best.yaw, p * N) + (velocity ? velocity.yaw * q : 0);
      const toT = Math.hypot(T.x - pos.x, T.z - pos.z);
      const w = smooth((p - 0.55) / 0.45), tilt = curve(pitch, p * N);
      const L = Math.min(maxLook * 0.98, Math.max(4, lerp(look0, lerp(Math.hypot(toT, T.y - pos.y), look1, w), s)));
      const ch = Math.cos(tilt) * L;
      tgt.set(pos.x + Math.sin(yaw) * ch, pos.y + Math.sin(tilt) * L, pos.z + Math.cos(yaw) * ch);
      return false;
    }
  };
}
