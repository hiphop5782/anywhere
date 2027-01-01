// 산호초 스플랫 일꾼: 받기·풀기·정렬을 화면 밖에서 해서 헤엄이 끊기지 않게 함 (클로드)
// 파일 형식은 tools/ocean-splat/pack_splat.py 에 적어 둠
const ROW = 1024; // 텍스처 한 줄에 들어가는 점 수 (점 하나 = 칸 2개)
let pos = null;
let n = 0;
let keys = null;
const counts = new Uint32Array(65536);

const half = new Float32Array(1);
const halfBits = new Uint32Array(half.buffer);
function toHalf(v) {
  half[0] = v;
  const b = halfBits[0];
  const s = (b >>> 16) & 0x8000;
  const e = ((b >>> 23) & 255) - 112;
  if (e <= 0) return s;
  if (e >= 31) return s | 0x7bff;
  return s | (e << 10) | ((b >>> 13) & 1023);
}

// 봉긋한 산호가 많은 둥근 자리를 겹치지 않게 골라냄 (주변에 작은 무더기로 한 번 더 심을 것)
function pickMounds(heights, grid, halfW, want, r) {
  const cell = (2 * halfW) / grid;
  const at = (i) => (i + 0.5) * cell - halfW;
  const all = [];
  for (let j = 4; j < grid - 4; j++) {
    for (let i = 4; i < grid - 4; i++) {
      let sum = 0;
      for (let b = -5; b <= 5; b++) {
        for (let a = -5; a <= 5; a++) {
          const h = heights[Math.min(Math.max(j + b, 0), grid - 1) * grid + Math.min(Math.max(i + a, 0), grid - 1)];
          if ((a * a + b * b) * cell * cell < r * r) sum += h === 255 ? -25 : Math.min(h, 30);
        }
      }
      all.push([sum, at(i), at(j)]);
    }
  }
  all.sort((a, b) => b[0] - a[0]);
  const out = [];
  for (const [, x, z] of all) {
    if (out.length >= want) break;
    if (out.every((o) => Math.hypot(o[0] - x, o[1] - z) > r * 1.15)) out.push([x, z]);
  }
  return out;
}

async function load({ url, bed, bedN, bedHalf, mounds, moundR }) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`splat ${res.status}`);
  let buf = await res.arrayBuffer();
  // 서버가 이미 풀어서 준 경우(Content-Encoding)도 있어 앞 두 바이트로 확인
  const sig = new Uint8Array(buf, 0, 2);
  if (sig[0] === 0x1f && sig[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x314c5053) throw new Error('splat format');
  n = dv.getUint32(4, true);
  const grid = dv.getUint32(8, true);
  const halfW = dv.getFloat32(12, true);
  const lo = [0, 1, 2].map((a) => dv.getFloat32(16 + a * 4, true));
  const span = [0, 1, 2].map((a) => dv.getFloat32(28 + a * 4, true));
  const heights = new Uint8Array(buf.slice(40, 40 + grid * grid));
  let at = 40 + grid * grid;
  const xyz = [0, 1, 2].map((a) => new Uint16Array(buf.slice(at + a * n * 2, at + (a + 1) * n * 2)));
  at += n * 6;
  const plane = () => {
    const p = new Uint8Array(buf, at, n);
    at += n;
    return p;
  };
  const sc = [plane(), plane(), plane()];
  const rgb = [plane(), plane(), plane()];
  const al = plane();
  const rot = [plane(), plane(), plane()];

  const X = new Float32Array(n);
  const Y = new Float32Array(n);
  const Z = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    X[i] = lo[0] + (xyz[0][i] / 65535) * span[0];
    Y[i] = lo[1] + (xyz[1][i] / 65535) * span[1];
    Z[i] = lo[2] + (xyz[2][i] / 65535) * span[2];
  }
  // 높이 칸을 부드럽게 읽음(cm 가 아니라 m). 밖은 0
  const heightAt = (x, z) => {
    const u = ((x + halfW) / (2 * halfW)) * grid - 0.5;
    const v = ((z + halfW) / (2 * halfW)) * grid - 0.5;
    const iu = Math.floor(u);
    const iv = Math.floor(v);
    const g = (a, b) => {
      if (a < 0 || b < 0 || a >= grid || b >= grid) return 0;
      const h = heights[b * grid + a];
      return h === 255 ? 0 : h * 0.02;
    };
    const fu = u - iu;
    const fv = v - iv;
    return (g(iu, iv) * (1 - fu) + g(iu + 1, iv) * fu) * (1 - fv) + (g(iu, iv + 1) * (1 - fu) + g(iu + 1, iv + 1) * fu) * fv;
  };
  // 큰 조각 하나 + 작은 무더기들. 무더기는 봉긋한 산호만 남겨 둥근 접시처럼 잘린 티가 안 나게 함
  const srcs = pickMounds(heights, grid, halfW, mounds.length, moundR);
  const copies = srcs.map(([x, z], i) => ({ x, z, to: mounds[i], cos: Math.cos(mounds[i][2]), sin: Math.sin(mounds[i][2]) }));
  const ids = [];
  const fades = [];
  const owner = [];
  for (let i = 0; i < n; i++) {
    ids.push(i);
    fades.push(1);
    owner.push(-1);
  }
  copies.forEach((c, k) => {
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(X[i] - c.x, Z[i] - c.z) / moundR;
      if (d > 1) continue;
      if (d > 0.7 && (Y[i] < -0.04 || Math.max(sc[0][i], sc[1][i], sc[2][i]) > 156)) continue; // 가장자리의 땅속 점·크고 흐린 점은 검게 번져 보임
      const t = Math.min(Math.max((heightAt(X[i], Z[i]) - 0.07 - Math.max(0, d - 0.6) * 0.3) / 0.07, 0), 1);
      if (t < 0.15) continue;
      ids.push(i);
      fades.push(t);
      owner.push(k);
    }
  });
  const src = n;
  n = ids.length;
  const rows = Math.ceil(n / ROW);
  const tex = new Uint32Array(ROW * 2 * rows * 4);
  const texF = new Float32Array(tex.buffer);
  pos = new Float32Array(n * 3);
  keys = new Uint16Array(n);
  const size = new Float32Array(256);
  for (let i = 0; i < 256; i++) size[i] = Math.exp((i / 255) * 9 - 9) ** 2 * 1024; // 분산 × 1024 (반정밀도 자리수 확보)
  for (let o = 0; o < n; o++) {
    const i = ids[o];
    const c0 = owner[o] < 0 ? null : copies[owner[o]];
    const co = c0 ? c0.cos : 1;
    const si = c0 ? c0.sin : 0;
    let x = X[i];
    let z = Z[i];
    let sink = 0;
    if (c0) {
      const dx = x - c0.x;
      const dz = z - c0.z;
      const e = Math.max(0, Math.hypot(dx, dz) / moundR - 0.4) / 0.6;
      sink = 0.06 + 0.5 * e * e; // 둘레로 갈수록 모래에 묻어 잘린 면이 안 보이게
      x = c0.to[0] + dx * co + dz * si;
      z = c0.to[1] - dx * si + dz * co;
    }
    // 바닥 굴곡을 따라 앉힘
    const u = Math.min(Math.max(((x + bedHalf) / (2 * bedHalf)) * (bedN - 1), 0), bedN - 1.001);
    const v = Math.min(Math.max(((z + bedHalf) / (2 * bedHalf)) * (bedN - 1), 0), bedN - 1.001);
    const iu = u | 0;
    const iv = v | 0;
    const fu = u - iu;
    const fv = v - iv;
    const k = iv * bedN + iu;
    const y = Y[i] - sink
      + (bed[k] * (1 - fu) + bed[k + 1] * fu) * (1 - fv) + (bed[k + bedN] * (1 - fu) + bed[k + bedN + 1] * fu) * fv;
    pos[o * 3] = x;
    pos[o * 3 + 1] = y;
    pos[o * 3 + 2] = z;
    const qx = (rot[0][i] / 255) * 2 - 1;
    const qy = (rot[1][i] / 255) * 2 - 1;
    const qz = (rot[2][i] / 255) * 2 - 1;
    const qw = Math.sqrt(Math.max(0, 1 - qx * qx - qy * qy - qz * qz));
    const a = size[sc[0][i]];
    const b = size[sc[1][i]];
    const c = size[sc[2][i]];
    const r00 = 1 - 2 * (qy * qy + qz * qz), r01 = 2 * (qx * qy - qw * qz), r02 = 2 * (qx * qz + qw * qy);
    const m10 = 2 * (qx * qy + qw * qz), m11 = 1 - 2 * (qx * qx + qz * qz), m12 = 2 * (qy * qz - qw * qx);
    const r20 = 2 * (qx * qz - qw * qy), r21 = 2 * (qy * qz + qw * qx), r22 = 1 - 2 * (qx * qx + qy * qy);
    const m00 = co * r00 + si * r20, m01 = co * r01 + si * r21, m02 = co * r02 + si * r22;
    const m20 = co * r20 - si * r00, m21 = co * r21 - si * r01, m22 = co * r22 - si * r02;
    const t = o * 8;
    texF[t] = x;
    texF[t + 1] = y;
    texF[t + 2] = z;
    tex[t + 3] = (rgb[0][i] | (rgb[1][i] << 8) | (rgb[2][i] << 16) | (Math.round(al[i] * fades[o]) << 24)) >>> 0;
    tex[t + 4] = (toHalf(m00 * m00 * a + m01 * m01 * b + m02 * m02 * c) | (toHalf(m00 * m10 * a + m01 * m11 * b + m02 * m12 * c) << 16)) >>> 0;
    tex[t + 5] = (toHalf(m00 * m20 * a + m01 * m21 * b + m02 * m22 * c) | (toHalf(m10 * m10 * a + m11 * m11 * b + m12 * m12 * c) << 16)) >>> 0;
    tex[t + 6] = (toHalf(m10 * m20 * a + m11 * m21 * b + m12 * m22 * c) | (toHalf(m20 * m20 * a + m21 * m21 * b + m22 * m22 * c) << 16)) >>> 0;
  }
  postMessage({ type: 'ready', n, src, copies, tex, width: ROW * 2, rows, heights, grid, halfW }, [tex.buffer, heights.buffer]);
}

// 먼 것부터 그리게 줄 세움(65536칸 세기 정렬). 카메라 뒤 점은 뺌
function sort({ cam, dir, order }) {
  const d0 = dir[0] * cam[0] + dir[1] * cam[1] + dir[2] * cam[2];
  let far = 0.1;
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const d = pos[j] * dir[0] + pos[j + 1] * dir[1] + pos[j + 2] * dir[2] - d0;
    if (d > far) far = d;
  }
  const k = 65534 / far;
  counts.fill(0);
  let m = 0;
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const d = pos[j] * dir[0] + pos[j + 1] * dir[1] + pos[j + 2] * dir[2] - d0;
    const q = d < 0.05 ? 65535 : 65534 - ((d * k) | 0);
    keys[i] = q;
    if (q < 65535) {
      counts[q]++;
      m++;
    }
  }
  let sum = 0;
  for (let q = 0; q < 65535; q++) {
    const c = counts[q];
    counts[q] = sum;
    sum += c;
  }
  for (let i = 0; i < n; i++) if (keys[i] < 65535) order[counts[keys[i]]++] = i;
  postMessage({ type: 'order', order, count: m }, [order.buffer]);
}

onmessage = (e) => {
  if (e.data.type === 'load') load(e.data).catch((err) => postMessage({ type: 'fail', why: String(err) }));
  else if (pos) sort(e.data);
};
