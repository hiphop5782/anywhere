#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROAD_RANK = new Map([
  ['motorway', 0],
  ['trunk', 1],
  ['primary', 2],
  ['secondary', 3]
]);
const CELL_SIZE = 50;
const ROUTE_MIN = 400;
const ROUTE_MAX = 9000;
const TARGET_CARS = 4750;
const MAX_CARS = 5100;
const LIGHT_SPACING = 35;
const LIGHT_LIMIT = 19800;

function usage() {
  console.error('usage: node build_traffic.mjs <network.json> <existing seoul-traffic.js> <output.js>');
  process.exit(2);
}

export function loadNetwork(filename) {
  const network = JSON.parse(fs.readFileSync(filename, 'utf8'));
  if (!network || !Array.isArray(network.roads)) throw new Error('network.roads is missing');
  for (const road of network.roads) {
    const count = road.p?.length || 0;
    if (count < 2 || road.hl?.length !== count || road.hr?.length !== count) {
      throw new Error(`road ${road.i} has inconsistent point/width arrays`);
    }
    road._len = polylineLength(road.p);
    road._badSlope = false;
    road._badTurn = false;
    road._badWater = false;
    for (let i = 1; i < count; i++) {
      const a = road.p[i - 1];
      const b = road.p[i];
      const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (run > 0.2 && Math.abs(b[1] - a[1]) / run > 0.24) road._badSlope = true;
      if (i > 1) {
        const before = road.p[i - 2];
        const ax = a[0] - before[0];
        const az = a[2] - before[2];
        const bx = b[0] - a[0];
        const bz = b[2] - a[2];
        const denom = Math.hypot(ax, az) * Math.hypot(bx, bz);
        if (denom > 0.01 && (ax * bx + az * bz) / denom < 0.25) road._badTurn = true;
      }
    }
    for (let i = 0; i < count; i++) {
      if (road.own[i] === 'han' && !(road.el[i] > 0) && !((road.han[i] ?? -1) >= 0)) road._badWater = true;
    }
  }
  return network;
}

function polylineLength(points) {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
      points[i][2] - points[i - 1][2]
    );
  }
  return length;
}

function horizontalLength(points) {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(points[i][0] - points[i - 1][0], points[i][2] - points[i - 1][2]);
  }
  return length;
}

function endpoint(road, atStart) {
  return road.p[atStart ? 0 : road.p.length - 1];
}

function horizontalGap(a, b) {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}

function edgeDirection(edge, atEnd) {
  const points = edge.road.p;
  const n = points.length;
  let a;
  let b;
  if (edge.dir > 0) {
    a = atEnd ? points[Math.max(0, n - 4)] : points[0];
    b = atEnd ? points[n - 1] : points[Math.min(n - 1, 3)];
  } else {
    a = atEnd ? points[Math.min(n - 1, 3)] : points[n - 1];
    b = atEnd ? points[0] : points[Math.max(0, n - 4)];
  }
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const length = Math.hypot(dx, dz) || 1;
  return [dx / length, dz / length];
}

function makeDirectedEdges(roads) {
  const edges = [];
  const outgoing = new Map();
  const add = (road, dir) => {
    const edge = {
      road,
      dir,
      key: `${road.i}:${dir}`,
      from: dir > 0 ? road.a : road.b,
      to: dir > 0 ? road.b : road.a
    };
    edges.push(edge);
    if (!outgoing.has(edge.from)) outgoing.set(edge.from, []);
    outgoing.get(edge.from).push(edge);
  };
  for (const road of roads) {
    if (!ROAD_RANK.has(road.c) || road._badSlope || road._badTurn || road._badWater) continue;
    add(road, 1);
    if (!road.ow) add(road, -1);
  }
  return { edges, outgoing };
}

function continuationScore(previous, candidate) {
  const a = edgeDirection(previous, true);
  const b = edgeDirection(candidate, false);
  const dot = a[0] * b[0] + a[1] * b[1];
  if (dot < 0.32) return -Infinity;
  const rankDelta = Math.abs(ROAD_RANK.get(previous.road.c) - ROAD_RANK.get(candidate.road.c));
  const sameName = previous.road.n && previous.road.n === candidate.road.n ? 0.18 : 0;
  const linkPenalty = candidate.road.link ? 0.12 : 0;
  return dot * 4 + sameName - rankDelta * 0.16 - linkPenalty;
}

function buildChains(network) {
  const { edges, outgoing } = makeDirectedEdges(network.roads);
  const used = new Set();
  const sorted = [...edges].sort((a, b) => {
    const rank = ROAD_RANK.get(a.road.c) - ROAD_RANK.get(b.road.c);
    if (rank) return rank;
    if (a.road.link !== b.road.link) return a.road.link - b.road.link;
    return b.road._len - a.road._len || a.road.i - b.road.i || b.dir - a.dir;
  });
  const chains = [];

  for (const seed of sorted) {
    if (used.has(seed.key)) continue;
    const chain = [];
    let edge = seed;
    let length = 0;
    while (edge && !used.has(edge.key) && length < ROUTE_MAX) {
      if (chain.length) {
        const previous = chain[chain.length - 1];
        const previousPoint = endpoint(previous.road, previous.dir < 0);
        const nextPoint = endpoint(edge.road, edge.dir > 0);
        if (horizontalGap(previousPoint, nextPoint) > 2 || Math.abs(previousPoint[1] - nextPoint[1]) > 1) break;
      }
      chain.push(edge);
      used.add(edge.key);
      length += edge.road._len;
      if (length >= ROUTE_MAX) break;

      let best = null;
      let bestScore = -Infinity;
      for (const candidate of outgoing.get(edge.to) || []) {
        if (used.has(candidate.key)) continue;
        if (candidate.road.i === edge.road.i) continue;
        const score = continuationScore(edge, candidate);
        if (score > bestScore) {
          bestScore = score;
          best = candidate;
        }
      }
      edge = best;
    }
    if (length >= ROUTE_MIN) chains.push({ edges: chain, length });
  }
  return chains;
}

// 그려진 차선(build_meshes 의 stripe)과 같은 셈으로 차로 한가운데를 잡음. fromRight = 길 가장자리에서 몇 번째 차로
function laneOffset(edge, index, fromRight) {
  const { road, dir } = edge, hl = road.hl[index], hr = road.hr[index];
  const w = road._wmed ??= road.hl.map((v, i) => v + road.hr[i]).sort((a, b) => a - b)[road.hl.length >> 1];
  if (road.ow) {
    const count = Math.max(1, Math.round(w / 3.35)), k = Math.min(fromRight, count - 1);
    return hr - ((hl + hr) * (k + 0.5)) / count;
  }
  const count = Math.max(1, Math.round(w / 2 / 3.35)), side = dir > 0 ? hr : hl, k = Math.min(fromRight, count - 1);
  return side - (side * (k + 0.5)) / count;
}

function lanePoints(edge, fromRight) {
  const n = edge.road.p.length, order = Array.from({ length: n }, (_, i) => (edge.dir > 0 ? i : n - 1 - i));
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = edge.road.p[order[i]], a = edge.road.p[order[Math.max(0, i - 1)]], b = edge.road.p[order[Math.min(n - 1, i + 1)]];
    let ux = c[0] - a[0], uz = c[2] - a[2], vx = b[0] - c[0], vz = b[2] - c[2];
    const u = Math.hypot(ux, uz), v = Math.hypot(vx, vz);
    if (u < 0.01) { ux = vx / (v || 1); uz = vz / (v || 1); } else { ux /= u; uz /= u; }
    if (v < 0.01) { vx = ux; vz = uz; } else { vx /= v; vz /= v; }
    let tx = ux + vx, tz = uz + vz; const t = Math.hypot(tx, tz) || 1; tx /= t; tz /= t;
    const o = laneOffset(edge, order[i], fromRight) / Math.max(0.75, tx * ux + tz * uz); // 굽은 곳에서 차로 폭 유지
    out.push([c[0] - tz * o, c[1], c[2] + tx * o]); // 진행 방향 오른쪽
  }
  return out;
}

function cutLine(points, from, to) { // 앞에서 from, 뒤에서 to 만큼 잘라 냄
  let P = points;
  for (const d of [from, to]) {
    let left = d; const Q = P.slice();
    while (Q.length > 2 && left > 0) { const L = horizontalGap(Q[0], Q[1]); if (L > left) break; left -= L; Q.shift(); }
    const L = horizontalGap(Q[0], Q[1]); if (left > 0 && L > left) Q[0] = Q[0].map((v, i) => v + ((Q[1][i] - v) * left) / L);
    P = Q.reverse();
  }
  return P;
}

// 길 토막마다 제 차로로 달리고, 교차로 안에서만 부드러운 곡선으로 다음 차로에 이어짐
function chainPoints(chain, fromRight, roadIndex) {
  const E = chain.edges.map((edge) => ({ edge, p: lanePoints(edge, fromRight) })).filter((e, i, all) => i === 0 || i === all.length - 1 || horizontalLength(e.p) > 14);
  for (const e of E) e.len = horizontalLength(e.p);
  const curve = (P, Q, ca, cb) => { // P 끝을 ca, Q 앞을 cb 잘라 이은 곡선 (양 끝점 포함)
    const A = cutLine(P, 0, ca), B = cutLine(Q, cb, 0), a = A[A.length - 1], a0 = A[A.length - 2], b = B[0], b1 = B[1], L = horizontalGap(a, b);
    const la = horizontalGap(a0, a) || 1, lb = horizontalGap(b, b1) || 1, steps = Math.max(2, Math.ceil(L / 2)), out = [a];
    const ta = [(a[0] - a0[0]) / la, (a[2] - a0[2]) / la], tb = [(b1[0] - b[0]) / lb, (b1[2] - b[2]) / lb];
    for (let s = 1; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2;
      out.push([h0 * a[0] + h1 * L * ta[0] + h2 * b[0] + h3 * L * tb[0], a[1] + (b[1] - a[1]) * t, h0 * a[2] + h1 * L * ta[1] + h2 * b[2] + h3 * L * tb[1]]);
    }
    out.push(b);
    return out;
  };
  const cost = (C) => { // 노면을 벗어나거나 거꾸로 가거나 급히 꺾이면 비쌈
    let c = 0;
    for (let i = 1; i < C.length; i++) {
      const m = [0, 1, 2].map((k) => (C[i - 1][k] + C[i][k]) / 2), dx = C[i][0] - C[i - 1][0], dz = C[i][2] - C[i - 1][2], d = Math.hypot(dx, dz) || 1;
      const hit = roadMatchesAt(roadIndex, m, -0.7, 2.5);
      if (!hit.length) c += 10;
      else if (hit.every((h) => h.segment.road.ow && (h.segment.dx * dx + h.segment.dz * dz) / (h.segment.horizontal * d) < -0.2)) c += 6;
      if (i > 1) { const ex = C[i - 1][0] - C[i - 2][0], ez = C[i - 1][2] - C[i - 2][2], q = (ex * dx + ez * dz) / ((Math.hypot(ex, ez) || 1) * d); if (q < 0.95) c += (0.95 - q) * 12; }
    }
    return c;
  };
  const joints = E.slice(1).map((e, i) => {
    const P = E[i].p, Q = e.p, want = 7 + horizontalGap(P[P.length - 1], Q[0]) * 2.2; let best = null;
    for (const f of [1, 1.6, 0.6, 2.4, 0.3, 3.5]) for (const g of [1, 1.8, 0.55]) {
      const ca = Math.min(want * f * g, E[i].len * 0.42), cb = Math.min((want * f) / g, e.len * 0.42), C = curve(P, Q, ca, cb), c = cost(C) + Math.abs(f - 1) * 0.3 + Math.abs(g - 1) * 0.3;
      if (!best || c < best.c) best = { c, ca, cb, C };
    }
    return best;
  });
  const points = [];
  E.forEach((e, i) => {
    points.push(...cutLine(e.p, i ? joints[i - 1].cb : 0, i < joints.length ? joints[i].ca : 0));
    if (joints[i]) points.push(...joints[i].C.slice(1, -1));
  });
  return points;
}

function pointLineDistance3(point, a, b) {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const length2 = abx * abx + aby * aby + abz * abz;
  if (length2 < 1e-9) return Math.hypot(point[0] - a[0], point[1] - a[1], point[2] - a[2]);
  const t = Math.max(0, Math.min(1, (
    (point[0] - a[0]) * abx + (point[1] - a[1]) * aby + (point[2] - a[2]) * abz
  ) / length2));
  return Math.hypot(
    point[0] - (a[0] + abx * t),
    point[1] - (a[1] + aby * t),
    point[2] - (a[2] + abz * t)
  );
}

function simplifyPoints(points, tolerance = 0.11) {
  if (points.length <= 2) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [start, end] = stack.pop();
    let farthest = -1;
    let maxDistance = tolerance;
    for (let i = start + 1; i < end; i++) {
      const distance = pointLineDistance3(points[i], points[start], points[end]);
      if (distance > maxDistance) {
        maxDistance = distance;
        farthest = i;
      }
    }
    if (farthest >= 0) {
      keep[farthest] = 1;
      stack.push([start, farthest], [farthest, end]);
    }
  }
  return points.filter((_, index) => keep[index]);
}

function routeCars(length) {
  return Math.max(3, Math.min(length > 2400 ? 85 : 14, Math.round(length / 165)));
}

function routeCells(points, size = 1000) {
  const cells = new Set();
  for (const point of points) cells.add(`${Math.floor(point[0] / size)},${Math.floor(point[2] / size)}`);
  return cells;
}

function maxRouteTurn(points) {
  let maximum = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const ax = points[i][0] - points[i - 1][0];
    const az = points[i][2] - points[i - 1][2];
    const bx = points[i + 1][0] - points[i][0];
    const bz = points[i + 1][2] - points[i][2];
    const denom = Math.hypot(ax, az) * Math.hypot(bx, bz);
    if (denom < 0.01) continue;
    const dot = Math.max(-1, Math.min(1, (ax * bx + az * bz) / denom));
    maximum = Math.max(maximum, Math.acos(dot) * 180 / Math.PI);
  }
  return maximum;
}

function selectRoutes(chains, roadIndex) {
  const landmarks = [
    [-1000, -2700], // Gwanghwamun
    [-1060, -1600], // central Seoul / Sejong-daero
    [-5320, 2570],  // Yeouido
    [5360, 5170],   // Teheran-ro
    [3480, 5900]    // Gangnam-daero
  ];
  const candidates = chains.map((chain, index) => {
    const raw = chainPoints(chain, index % 2, roadIndex); // 절반은 가장자리 차로, 절반은 그 안쪽 차로
    const points = simplifyPoints(raw);
    const length = polylineLength(points);
    const bestRank = Math.min(...chain.edges.map((edge) => ROAD_RANK.get(edge.road.c)));
    const bridgeLength = chain.edges.reduce((sum, edge) => {
      const hasElevated = edge.road.el.some((value) => value > 0);
      return sum + (hasElevated ? edge.road._len : 0);
    }, 0);
    return {
      index,
      chain,
      points,
      length,
      cars: routeCars(length),
      cells: routeCells(points),
      landmarks: landmarks.flatMap((site, siteIndex) => points.some((point) =>
        Math.hypot(point[0] - site[0], point[2] - site[1]) < 850
      ) ? [siteIndex] : []),
      bestRank,
      bridgeLength,
      maxTurn: maxRouteTurn(points),
      selected: false
    };
  }).filter((candidate) => candidate.length >= ROUTE_MIN && candidate.maxTurn < 70);

  const selected = [];
  const covered = new Set();
  const coveredLandmarks = new Set();
  let cars = 0;
  while (cars < TARGET_CARS && selected.length < 340) {
    let best = null;
    let bestScore = -Infinity;
    for (const candidate of candidates) {
      if (candidate.selected || cars + candidate.cars > MAX_CARS) continue;
      let fresh = 0;
      for (const cell of candidate.cells) if (!covered.has(cell)) fresh++;
      let freshLandmarks = 0;
      for (const landmark of candidate.landmarks) if (!coveredLandmarks.has(landmark)) freshLandmarks++;
      const density = candidate.length / 1000;
      const score = fresh * 22 + freshLandmarks * 90 + candidate.bridgeLength / 700 + (3 - candidate.bestRank) * 2.4
        + Math.min(7, density) - candidate.cars * 0.035;
      if (score > bestScore || (score === bestScore && candidate.index < best?.index)) {
        bestScore = score;
        best = candidate;
      }
    }
    if (!best) break;
    best.selected = true;
    selected.push(best);
    cars += best.cars;
    for (const cell of best.cells) covered.add(cell);
    for (const landmark of best.landmarks) coveredLandmarks.add(landmark);
  }
  return { selected, cars };
}

function segmentCellRange(segment, padding = 0) {
  const minX = Math.min(segment.a[0], segment.b[0]) - padding;
  const maxX = Math.max(segment.a[0], segment.b[0]) + padding;
  const minZ = Math.min(segment.a[2], segment.b[2]) - padding;
  const maxZ = Math.max(segment.a[2], segment.b[2]) + padding;
  return {
    x0: Math.floor(minX / CELL_SIZE),
    x1: Math.floor(maxX / CELL_SIZE),
    z0: Math.floor(minZ / CELL_SIZE),
    z1: Math.floor(maxZ / CELL_SIZE)
  };
}

export function buildRoadIndex(network) {
  const cells = new Map();
  const segments = [];
  for (const road of network.roads) {
    for (let i = 0; i < road.p.length - 1; i++) {
      const a = road.p[i];
      const b = road.p[i + 1];
      const dx = b[0] - a[0];
      const dz = b[2] - a[2];
      const horizontal = Math.hypot(dx, dz);
      if (horizontal < 0.01) continue;
      const segment = { road, i, a, b, dx, dz, horizontal };
      const id = segments.length;
      segments.push(segment);
      const padding = Math.max(road.hl[i], road.hr[i], road.hl[i + 1], road.hr[i + 1]) + 1.5;
      const range = segmentCellRange(segment, padding);
      for (let x = range.x0; x <= range.x1; x++) {
        for (let z = range.z0; z <= range.z1; z++) {
          const key = `${x},${z}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(id);
        }
      }
    }
  }
  return { cells, segments };
}

export function roadMatchesAt(index, point, horizontalEpsilon = 0.04, verticalLimit = Infinity) {
  const key = `${Math.floor(point[0] / CELL_SIZE)},${Math.floor(point[2] / CELL_SIZE)}`;
  const ids = index.cells.get(key) || [];
  const matches = [];
  for (const id of ids) {
    const segment = index.segments[id];
    const { a, b, dx, dz, horizontal, road, i } = segment;
    const length2 = horizontal * horizontal;
    const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[2] - a[2]) * dz) / length2));
    const cx = a[0] + dx * t;
    const cz = a[2] + dz * t;
    const cy = a[1] + (b[1] - a[1]) * t;
    const leftX = dz / horizontal;
    const leftZ = -dx / horizontal;
    const lateral = (point[0] - cx) * leftX + (point[2] - cz) * leftZ;
    const hl = road.hl[i] + (road.hl[i + 1] - road.hl[i]) * t;
    const hr = road.hr[i] + (road.hr[i + 1] - road.hr[i]) * t;
    const heightDiff = Math.abs(point[1] - cy);
    if (lateral >= -hr - horizontalEpsilon && lateral <= hl + horizontalEpsilon && heightDiff <= verticalLimit) {
      matches.push({ segment, t, cx, cy, cz, lateral, hl, hr, heightDiff });
    }
  }
  return matches;
}

function sampleRoadAt(road, distance) {
  let remaining = Math.max(0, Math.min(road._len, distance));
  for (let i = 0; i < road.p.length - 1; i++) {
    const a = road.p[i];
    const b = road.p[i + 1];
    const span = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (remaining <= span || i === road.p.length - 2) {
      const t = span > 0 ? Math.max(0, Math.min(1, remaining / span)) : 0;
      let tx = b[0] - a[0];
      let tz = b[2] - a[2];
      const horizontal = Math.hypot(tx, tz) || 1;
      tx /= horizontal;
      tz /= horizontal;
      return {
        x: a[0] + (b[0] - a[0]) * t,
        y: a[1] + (b[1] - a[1]) * t,
        z: a[2] + (b[2] - a[2]) * t,
        tx,
        tz,
        hl: road.hl[i] + (road.hl[i + 1] - road.hl[i]) * t,
        hr: road.hr[i] + (road.hr[i + 1] - road.hr[i]) * t
      };
    }
    remaining -= span;
  }
  throw new Error(`cannot sample road ${road.i}`);
}

function buildStreetlights(selected, roadIndex) {
  const roads = new Map();
  for (const route of selected) {
    for (const edge of route.chain.edges) {
      if (!edge.road.link && ROAD_RANK.has(edge.road.c)) roads.set(edge.road.i, edge.road);
    }
  }
  const lights = [];
  const sortedRoads = [...roads.values()].sort((a, b) => a.i - b.i);
  for (const road of sortedRoads) {
    if (road._len < LIGHT_SPACING * 0.7) continue;
    const count = Math.floor(road._len / LIGHT_SPACING);
    const margin = (road._len - (count - 1) * LIGHT_SPACING) * 0.5;
    for (let i = 0; i < count; i++) {
      const sample = sampleRoadAt(road, margin + i * LIGHT_SPACING);
      const leftSide = ((i + road.i) & 1) === 0;
      const offset = (leftSide ? sample.hl : -sample.hr) + (leftSide ? 0.9 : -0.9);
      const x = sample.x + sample.tz * offset;
      const z = sample.z - sample.tx * offset;
      const point = [x, sample.y, z];
      if (roadMatchesAt(roadIndex, point, 0.2, 2).length) continue;
      const towardX = sample.x - x;
      const towardZ = sample.z - z;
      const yaw = Math.atan2(-towardZ, towardX);
      lights.push([x, sample.y, z, yaw]);
    }
  }
  if (lights.length <= LIGHT_LIMIT) return lights;
  const reduced = [];
  for (let i = 0; i < LIGHT_LIMIT; i++) reduced.push(lights[Math.floor(i * lights.length / LIGHT_LIMIT)]);
  return reduced;
}

function roundNumber(value, digits) {
  const scale = 10 ** digits;
  const rounded = Math.round(value * scale) / scale;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundRoutes(routes) {
  return routes.map((route) => route.points.map((point) => [
    roundNumber(point[0], 2),
    roundNumber(point[1], 2),
    roundNumber(point[2], 2)
  ]));
}

function roundLights(lights) {
  return lights.map((light) => [
    roundNumber(light[0], 2),
    roundNumber(light[1], 2),
    roundNumber(light[2], 2),
    roundNumber(light[3], 4)
  ]);
}

function replaceExport(source, name, value) {
  const expression = `export const ${name} = `;
  const start = source.indexOf(expression);
  if (start < 0) throw new Error(`missing export ${name}`);
  const end = source.indexOf(';', start);
  if (end < 0) throw new Error(`unterminated export ${name}`);
  return source.slice(0, start) + expression + JSON.stringify(value) + source.slice(end);
}

export function networkAnomalies(network) {
  const nodes = new Map();
  for (const road of network.roads) {
    for (const [node, point] of [[road.a, road.p[0]], [road.b, road.p[road.p.length - 1]]]) {
      if (!nodes.has(node)) nodes.set(node, []);
      nodes.get(node).push({ road: road.i, point });
    }
  }
  const gaps = [];
  for (const [node, ends] of nodes) {
    if (ends.length < 2) continue;
    const origin = ends[0];
    for (let i = 1; i < ends.length; i++) {
      const gap = horizontalGap(origin.point, ends[i].point);
      const dy = Math.abs(origin.point[1] - ends[i].point[1]);
      if (gap > 1 || dy > 1) gaps.push({ node, roads: [origin.road, ends[i].road], gap, dy, point: ends[i].point });
    }
  }
  gaps.sort((a, b) => Math.max(b.gap, b.dy) - Math.max(a.gap, a.dy));
  const slopes = [];
  for (const road of network.roads) {
    for (let i = 1; i < road.p.length; i++) {
      const a = road.p[i - 1];
      const b = road.p[i];
      const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const dy = Math.abs(b[1] - a[1]);
      if (run > 0.5 && dy > 3 && dy / run > 0.35) slopes.push({ road: road.i, index: i, dy, run, point: b });
    }
  }
  slopes.sort((a, b) => b.dy / b.run - a.dy / a.run);
  return { gaps, slopes };
}

function formatAnomaly(anomaly) {
  if ('node' in anomaly) {
    return `node ${anomaly.node}, roads ${anomaly.roads.join('/')}, gap ${anomaly.gap.toFixed(2)}m, dy ${anomaly.dy.toFixed(2)}m @ [${anomaly.point.map((v) => v.toFixed(2)).join(', ')}]`;
  }
  return `road ${anomaly.road} point ${anomaly.index}, rise ${anomaly.dy.toFixed(2)}m / run ${anomaly.run.toFixed(2)}m @ [${anomaly.point.map((v) => v.toFixed(2)).join(', ')}]`;
}

export async function buildTraffic(networkFile, existingFile, outputFile) {
  const network = loadNetwork(networkFile);
  const chains = buildChains(network);
  const roadIndex = buildRoadIndex(network);
  const { selected, cars } = selectRoutes(chains, roadIndex);
  if (!selected.length) throw new Error('no routes selected');
  const lights = buildStreetlights(selected, roadIndex);
  const routes = roundRoutes(selected);
  const roundedLights = roundLights(lights);

  const original = fs.readFileSync(existingFile, 'utf8');
  let output = replaceExport(original, 'SEOUL_STREETLIGHTS', roundedLights);
  output = replaceExport(output, 'SEOUL_TRAFFIC_ROUTES', routes);
  fs.mkdirSync(path.dirname(path.resolve(outputFile)), { recursive: true });
  fs.writeFileSync(outputFile, output, 'utf8');

  const routePoints = routes.reduce((sum, route) => sum + route.length, 0);
  const routeLength = routes.reduce((sum, route) => sum + polylineLength(route), 0);
  const anomalies = networkAnomalies(network);
  console.log(`routes: ${routes.length}, points: ${routePoints}, length: ${(routeLength / 1000).toFixed(1)} km`);
  console.log(`vehicles: ${cars}, streetlights: ${roundedLights.length}, bytes: ${Buffer.byteLength(output)}`);
  console.log(`selected road segments: ${new Set(selected.flatMap((route) => route.chain.edges.map((edge) => edge.road.i))).size}`);
  if (anomalies.gaps.length) {
    console.log(`network endpoint anomalies: ${anomalies.gaps.length}`);
    for (const anomaly of anomalies.gaps.slice(0, 3)) console.log(`  ${formatAnomaly(anomaly)}`);
  }
  if (anomalies.slopes.length) {
    console.log(`network slope anomalies: ${anomalies.slopes.length}`);
    for (const anomaly of anomalies.slopes.slice(0, 3)) console.log(`  ${formatAnomaly(anomaly)}`);
  }
  return { routes, lights: roundedLights, cars, bytes: Buffer.byteLength(output), anomalies };
}

const invokedAsScript = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (invokedAsScript) {
  if (process.argv.length !== 5) usage();
  buildTraffic(process.argv[2], process.argv[3], process.argv[4]).catch((error) => {
    console.error(error.stack || error.message || error);
    process.exit(1);
  });
}
