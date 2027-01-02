// 랜드마크 가우시안 스플랫 워커:
// 1) 미리 구워둔 LSPL (.bin.gz) 파일 받기·풀기
// 2) 전용 파일이 없는 메쉬 랜드마크도 접근 시 이방성 접평면 가우시안 스플랫으로 즉시 변환
// 3) 카메라 시선 거리순 16비트 고속 정렬 (메인 스레드 프레임 끊김 방지)
const ROW = 1024;
const SCALE_PACK = 64.0;

const half = new Float32Array(1);
const halfBits = new Uint32Array(half.buffer);
function toHalf(v) {
  half[0] = v > 65000 ? 65000 : v < -65000 ? -65000 : v;
  const b = halfBits[0];
  const s = (b >>> 16) & 0x8000;
  const e = ((b >>> 23) & 255) - 112;
  if (e <= 0) return s;
  if (e >= 31) return s | 0x7bff;
  return s | (e << 10) | ((b >>> 13) & 1023);
}

const scenes = new Map(); // heroId -> { n, pos, keys, counts }
const sortCounts = new Uint32Array(65536);

function packEntry({ id, P, S, Q, RGBA, emit, N }) {
  const n = (P.length / 3) | 0;
  const rows = Math.ceil(n / ROW);
  const tex = new Uint32Array(ROW * 2 * rows * 4);
  const texF = new Float32Array(tex.buffer);
  const pos = new Float32Array(n * 3);

  for (let i = 0; i < n; i++) {
    const x = P[i * 3];
    const y = P[i * 3 + 1];
    const z = P[i * 3 + 2];
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;

    const sx = S[i * 3];
    const sy = S[i * 3 + 1];
    const sz = S[i * 3 + 2];

    const qx = Q[i * 4];
    const qy = Q[i * 4 + 1];
    const qz = Q[i * 4 + 2];
    const qw = Q[i * 4 + 3];

    const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
    const xx = qx * x2, xy = qx * y2, xz = qx * z2;
    const yy = qy * y2, yz = qy * z2, zz = qz * z2;
    const wx = qw * x2, wy = qw * y2, wz = qw * z2;

    const m00 = (1 - (yy + zz)) * sx, m10 = (xy + wz) * sx,       m20 = (xz - wy) * sx;
    const m01 = (xy - wz) * sy,       m11 = (1 - (xx + zz)) * sy, m21 = (yz + wx) * sy;
    const m02 = (xz + wy) * sz,       m12 = (yz - wx) * sz,       m22 = (1 - (xx + yy)) * sz;

    const s00 = (m00 * m00 + m01 * m01 + m02 * m02) * SCALE_PACK;
    const s01 = (m00 * m10 + m01 * m11 + m02 * m12) * SCALE_PACK;
    const s02 = (m00 * m20 + m01 * m21 + m02 * m22) * SCALE_PACK;
    const s11 = (m10 * m10 + m11 * m11 + m12 * m12) * SCALE_PACK;
    const s12 = (m10 * m20 + m11 * m21 + m12 * m22) * SCALE_PACK;
    const s22 = (m20 * m20 + m21 * m21 + m22 * m22) * SCALE_PACK;

    const o = (((i >> 10) * ROW + (i & 1023)) * 2) * 4;
    texF[o] = x;
    texF[o + 1] = y;
    texF[o + 2] = z;
    tex[o + 3] = RGBA[i * 4] | (RGBA[i * 4 + 1] << 8) | (RGBA[i * 4 + 2] << 16) | (RGBA[i * 4 + 3] << 24);

    tex[o + 4] = toHalf(s00) | (toHalf(s01) << 16);
    tex[o + 5] = toHalf(s02) | (toHalf(s11) << 16);
    tex[o + 6] = toHalf(s12) | (toHalf(s22) << 16);
    const nx = N ? N[i * 3] : 0;
    const ny = N ? N[i * 3 + 1] : 1;
    const nz = N ? N[i * 3 + 2] : 0;
    const nx8 = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
    const ny8 = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
    const nz8 = Math.max(0, Math.min(255, Math.round((nz * 0.5 + 0.5) * 255)));
    const e8 = emit ? emit[i] : 40;
    tex[o + 7] = nx8 | (ny8 << 8) | (nz8 << 16) | (e8 << 24);
  }

  scenes.set(id, { n, pos, keys: new Uint16Array(n) });
  self.postMessage({ type: 'ready', id, n, tex, width: ROW * 2, rows }, [tex.buffer]);
}

async function handleLoad({ id, url }) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`lspl ${res.status}`);
  let buf = await res.arrayBuffer();
  const sig = new Uint8Array(buf, 0, 2);
  if (sig[0] === 0x1f && sig[1] === 0x8b) {
    buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4c50534c) throw new Error('lspl header');
  const n = dv.getUint32(4, true);
  const flags = dv.getUint32(8, true);
  const lo = [dv.getFloat32(12, true), dv.getFloat32(16, true), dv.getFloat32(20, true)];
  const span = [dv.getFloat32(24, true), dv.getFloat32(28, true), dv.getFloat32(32, true)];
  let at = 36;

  const u16Plane = () => {
    const out = new Uint16Array(buf.slice(at, at + n * 2));
    at += n * 2;
    return out;
  };
  const u8Plane = () => {
    const out = new Uint8Array(buf, at, n);
    at += n;
    return out;
  };

  const px = u16Plane(), py = u16Plane(), pz = u16Plane();
  const sx = u8Plane(), sy = u8Plane(), sz = u8Plane();
  const qx = u8Plane(), qy = u8Plane(), qz = u8Plane();
  const cr = u8Plane(), cg = u8Plane(), cb = u8Plane(), ca = u8Plane();
  const emit = u8Plane();
  const hasNorm = (flags & 1) !== 0;
  const nx = hasNorm ? u8Plane() : null;
  const ny = hasNorm ? u8Plane() : null;
  const nz = hasNorm ? u8Plane() : null;

  const P = new Float32Array(n * 3);
  const S = new Float32Array(n * 3);
  const Q = new Float32Array(n * 4);
  const RGBA = new Uint8Array(n * 4);
  const N = hasNorm ? new Float32Array(n * 3) : null;

  const scaleLut = new Float32Array(256);
  for (let i = 0; i < 256; i++) scaleLut[i] = Math.exp((i / 255) * 10.0 - 8.5);

  for (let i = 0; i < n; i++) {
    P[i * 3] = lo[0] + (px[i] / 65535) * span[0];
    P[i * 3 + 1] = lo[1] + (py[i] / 65535) * span[1];
    P[i * 3 + 2] = lo[2] + (pz[i] / 65535) * span[2];

    S[i * 3] = scaleLut[sx[i]];
    S[i * 3 + 1] = scaleLut[sy[i]];
    S[i * 3 + 2] = scaleLut[sz[i]];

    const vx = (qx[i] / 255) * 2 - 1;
    const vy = (qy[i] / 255) * 2 - 1;
    const vz = (qz[i] / 255) * 2 - 1;
    const vw = Math.sqrt(Math.max(0, 1 - (vx * vx + vy * vy + vz * vz)));
    Q[i * 4] = vx;
    Q[i * 4 + 1] = vy;
    Q[i * 4 + 2] = vz;
    Q[i * 4 + 3] = vw;

    RGBA[i * 4] = cr[i];
    RGBA[i * 4 + 1] = cg[i];
    RGBA[i * 4 + 2] = cb[i];
    RGBA[i * 4 + 3] = ca[i];

    if (hasNorm) {
      let n0 = (nx[i] / 255) * 2 - 1;
      let n1 = (ny[i] / 255) * 2 - 1;
      let n2 = (nz[i] / 255) * 2 - 1;
      const nl = Math.hypot(n0, n1, n2) || 1;
      N[i * 3] = n0 / nl;
      N[i * 3 + 1] = n1 / nl;
      N[i * 3 + 2] = n2 / nl;
    }
  }

  packEntry({ id, P, S, Q, RGBA, emit, N });
}

function hashSeed(x, y, z) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

// 메쉬 삼각형 데이터를 고밀도 접평면 이방성 가우시안 스플랫으로 베이킹
function handleBake({ id, triPos, triNrm, triRgb, triEmit, triArea, targetCount }) {
  const triCount = (triArea.length) | 0;
  if (triCount === 0) throw new Error('empty geometry');
  let totalArea = 0;
  const cdf = new Float64Array(triCount);
  for (let i = 0; i < triCount; i++) {
    totalArea += triArea[i];
    cdf[i] = totalArea;
  }
  if (totalArea <= 1e-6) throw new Error('zero area');

  const n = Math.min(48000, Math.max(4000, targetCount | 0));
  const avgSpacing = Math.sqrt(totalArea / n);
  const P = new Float32Array(n * 3);
  const S = new Float32Array(n * 3);
  const Q = new Float32Array(n * 4);
  const RGBA = new Uint8Array(n * 4);
  const emit = new Uint8Array(n);
  const N = new Float32Array(n * 3);

  let rngS = 133791;
  const rand = () => {
    rngS = (rngS * 1664525 + 1013904223) >>> 0;
    return rngS / 4294967296;
  };

  for (let i = 0; i < n; i++) {
    const u = ((i + rand()) / n) * totalArea;
    let lo = 0, hi = triCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < u) lo = mid + 1;
      else hi = mid;
    }
    const ti = lo;
    const base9 = ti * 9;
    let r1 = Math.sqrt(rand());
    let r2 = rand();
    const w0 = 1 - r1;
    const w1 = r1 * (1 - r2);
    const w2 = r1 * r2;

    const px = triPos[base9] * w0 + triPos[base9 + 3] * w1 + triPos[base9 + 6] * w2;
    const py = triPos[base9 + 1] * w0 + triPos[base9 + 4] * w1 + triPos[base9 + 7] * w2;
    const pz = triPos[base9 + 2] * w0 + triPos[base9 + 5] * w1 + triPos[base9 + 8] * w2;
    P[i * 3] = px;
    P[i * 3 + 1] = py;
    P[i * 3 + 2] = pz;

    const base3 = ti * 3;
    const nx = triNrm[base3];
    const ny = triNrm[base3 + 1];
    const nz = triNrm[base3 + 2];
    N[i * 3] = nx;
    N[i * 3 + 1] = ny;
    N[i * 3 + 2] = nz;

    // Build orthonormal tangent basis -> quaternion (cols: t, b, n)
    let ux = 0, uy = 1, uz = 0;
    if (Math.abs(ny) > 0.9) { ux = 1; uy = 0; uz = 0; }
    let tx = ny * uz - nz * uy;
    let ty = nz * ux - nx * uz;
    let tz = nx * uy - ny * ux;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    const bx = ny * tz - nz * ty;
    const by = nz * tx - nx * tz;
    const bz = nx * ty - ny * tx;

    const tr = tx + by + nz;
    let qw, qx, qy, qz;
    if (tr > 0) {
      const s = 0.5 / Math.sqrt(tr + 1.0);
      qw = 0.25 / s;
      qx = (bz - ny) * s;
      qy = (nx - tz) * s;
      qz = (ty - bx) * s;
    } else if (tx > by && tx > nz) {
      const s = 2.0 * Math.sqrt(1.0 + tx - by - nz);
      qw = (bz - ny) / s;
      qx = 0.25 * s;
      qy = (ty + bx) / s;
      qz = (nx + tz) / s;
    } else if (by > nz) {
      const s = 2.0 * Math.sqrt(1.0 + by - tx - nz);
      qw = (nx - tz) / s;
      qx = (ty + bx) / s;
      qy = 0.25 * s;
      qz = (ny + bz) / s;
    } else {
      const s = 2.0 * Math.sqrt(1.0 + nz - tx - by);
      qw = (ty - bx) / s;
      qx = (nx + tz) / s;
      qy = (ny + bz) / s;
      qz = 0.25 * s;
    }
    const ql = Math.hypot(qx, qy, qz, qw) || 1;
    Q[i * 4] = qx / ql;
    Q[i * 4 + 1] = qy / ql;
    Q[i * 4 + 2] = qz / ql;
    Q[i * 4 + 3] = qw / ql;

    const sigT = Math.min(0.48, Math.max(0.035, avgSpacing * 0.62));
    S[i * 3] = sigT;
    S[i * 3 + 1] = sigT * (0.88 + rand() * 0.24);
    S[i * 3 + 2] = Math.min(0.09, sigT * 0.14);

    // Subtle micro-grain + upward cavity modulation
    const grain = 0.91 + 0.18 * hashSeed(px * 0.37, py * 0.37, pz * 0.37);
    const skyCue = 0.86 + 0.16 * Math.max(-0.5, Math.min(1.0, ny));
    const shade = grain * skyCue;
    RGBA[i * 4] = Math.min(255, Math.max(0, Math.round(triRgb[base3] * shade)));
    RGBA[i * 4 + 1] = Math.min(255, Math.max(0, Math.round(triRgb[base3 + 1] * shade)));
    RGBA[i * 4 + 2] = Math.min(255, Math.max(0, Math.round(triRgb[base3 + 2] * shade)));
    RGBA[i * 4 + 3] = 255;
    emit[i] = triEmit[ti];
  }

  packEntry({ id, P, S, Q, RGBA, emit, N });
}

function handleSort({ id, cam, dir, order }) {
  const s = scenes.get(id);
  if (!s) {
    self.postMessage({ type: 'order', id, order, count: 0 }, [order.buffer]);
    return;
  }
  const { n, pos, keys } = s;
  const cx = cam[0], cy = cam[1], cz = cam[2];
  const fx = dir[0], fy = dir[1], fz = dir[2];
  sortCounts.fill(0);
  let lo = Infinity;
  let hi = -Infinity;
  const dists = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const dx = pos[i * 3] - cx;
    const dy = pos[i * 3 + 1] - cy;
    const dz = pos[i * 3 + 2] - cz;
    const fwd = dx * fx + dy * fy + dz * fz;
    if (fwd < -6.0) {
      dists[i] = -1;
      continue;
    }
    const d = dx * dx + dy * dy + dz * dz;
    dists[i] = d;
    if (d < lo) lo = d;
    if (d > hi) hi = d;
  }
  if (!Number.isFinite(lo) || hi <= lo) {
    self.postMessage({ type: 'order', id, order, count: 0 }, [order.buffer]);
    return;
  }
  const span = 65534 / Math.max(1e-5, hi - lo);
  let count = 0;
  for (let i = 0; i < n; i++) {
    const d = dists[i];
    if (d < 0) continue;
    const k = 65535 - Math.min(65534, Math.floor((d - lo) * span));
    keys[i] = k;
    sortCounts[k]++;
    count++;
  }
  let acc = 0;
  for (let b = 0; b < 65536; b++) {
    const c = sortCounts[b];
    sortCounts[b] = acc;
    acc += c;
  }
  for (let i = 0; i < n; i++) {
    if (dists[i] < 0) continue;
    order[sortCounts[keys[i]]++] = i;
  }
  self.postMessage({ type: 'order', id, order, count }, [order.buffer]);
}

self.onmessage = ({ data }) => {
  if (data.type === 'load') {
    handleLoad(data).catch((e) => self.postMessage({ type: 'error', id: data.id, why: e?.message || String(e) }));
  } else if (data.type === 'bake') {
    try {
      handleBake(data);
    } catch (e) {
      self.postMessage({ type: 'error', id: data.id, why: e?.message || String(e) });
    }
  } else if (data.type === 'sort') {
    handleSort(data);
  } else if (data.type === 'drop') {
    scenes.delete(data.id);
  }
};
