#!/usr/bin/env node

import { issue } from '../../qa/issue.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRoadIndex, loadNetwork, roadMatchesAt as matchesAt } from './build_traffic.mjs';
import { Surface } from './surface.mjs';

const SAMPLE_SPACING = 2;
const MAX_HEIGHT_ERROR = 0.3;
const MAX_FILE_BYTES = 3572610;
const MAX_VEHICLES = 5332;
const MAX_STREETLIGHTS = 20000;

function usage() {
  console.error('usage: node check_traffic.mjs <network.json> <seoul-traffic.js> [groundDir: 주면 도로망 중심 높이 대신 실제로 그려지는 노면 높이와 비교]');
  process.exit(2);
}

function assertFiniteTuple(tuple, size, label) {
  if (!Array.isArray(tuple) || tuple.length !== size || tuple.some((value) => !Number.isFinite(value))) {
    throw new Error(`${label} must be a ${size}-number array`);
  }
}

function routeLength(route) {
  let length = 0;
  for (let i = 1; i < route.length; i++) {
    length += Math.hypot(
      route[i][0] - route[i - 1][0],
      route[i][1] - route[i - 1][1],
      route[i][2] - route[i - 1][2]
    );
  }
  return length;
}

function routeCars(length) {
  return Math.max(3, Math.min(length > 2400 ? 85 : 14, Math.round(length / 165)));
}

function directionDot(match, dx, dz) {
  const length = Math.hypot(dx, dz) || 1;
  return (dx * match.segment.dx + dz * match.segment.dz) / (length * match.segment.horizontal);
}

function segmentHasMissingWaterElevation(match) {
  const { road, i } = match.segment;
  const elevated = (road.el[i] || 0) > 0 || (road.el[i + 1] || 0) > 0 ||
    (road.han[i] ?? -1) >= 0 || (road.han[i + 1] ?? -1) >= 0;
  const outsideChunks = road.own[i] === 'han' || road.own[i + 1] === 'han';
  return outsideChunks && !elevated;
}

function angleDegrees(ax, az, bx, bz) {
  const al = Math.hypot(ax, az);
  const bl = Math.hypot(bx, bz);
  if (al < 0.01 || bl < 0.01) return 0;
  const dot = Math.max(-1, Math.min(1, (ax * bx + az * bz) / (al * bl)));
  return Math.acos(dot) * 180 / Math.PI;
}

async function importTraffic(filename) {
  const url = pathToFileURL(path.resolve(filename));
  url.searchParams.set('check', `${Date.now()}-${process.pid}`);
  return import(url.href);
}

export async function checkTraffic(networkFile, trafficFile, groundDir = null) {
  const surface = groundDir ? new Surface(networkFile, groundDir) : null;
  const network = surface ? surface.net : loadNetwork(networkFile);
  const roadMatchesAt = (idx, point, eps, limit) => {
    if (!surface) return matchesAt(idx, point, eps, limit);
    const list = matchesAt(idx, point, eps, Infinity);
    for (const m of list) m.heightDiff = Math.abs(point[1] - surface.segY(m.segment.road, m.segment.i, m.t, m.lateral));
    return list.filter((m) => m.heightDiff <= limit);
  };
  const data = await importTraffic(trafficFile);
  const routes = data.SEOUL_TRAFFIC_ROUTES;
  const lights = data.SEOUL_STREETLIGHTS;
  if (!Array.isArray(routes) || !Array.isArray(lights)) throw new Error('traffic and streetlight exports must be arrays');
  const index = buildRoadIndex(network);

  let routeLengthTotal = 0;
  let routePointCount = 0;
  let vehicleCount = 0;
  let sampleCount = 0;
  let outsideCount = 0;
  let reverseCount = 0;
  let waterWithoutElevation = 0;
  let maxHeightError = 0, highCount = 0;
  let sharpTurns = 0;
  let maxTurn = 0;
  let maxSampleStep = 0;
  let shortestRoute = Infinity;
  const examples = { outside: [], reverse: [], height: [], water: [], turn: [] };

  for (let routeIndex = 0; routeIndex < routes.length; routeIndex++) {
    const route = routes[routeIndex];
    if (!Array.isArray(route) || route.length < 2) throw new Error(`route ${routeIndex} needs at least two points`);
    route.forEach((point, pointIndex) => assertFiniteTuple(point, 3, `route ${routeIndex} point ${pointIndex}`));
    const length = routeLength(route);
    shortestRoute = Math.min(shortestRoute, length);
    routeLengthTotal += length;
    routePointCount += route.length;
    vehicleCount += routeCars(length);

    for (let i = 1; i < route.length - 1; i++) {
      const a = route[i - 1];
      const b = route[i];
      const c = route[i + 1];
      const angle = angleDegrees(b[0] - a[0], b[2] - a[2], c[0] - b[0], c[2] - b[2]);
      maxTurn = Math.max(maxTurn, angle);
      if (angle > 75) {
        sharpTurns++;
        if (examples.turn.length < 4) examples.turn.push({ route: routeIndex, point: i, angle, at: b });
      }
    }

    let previousSample = null;
    for (let segmentIndex = 0; segmentIndex < route.length - 1; segmentIndex++) {
      const a = route[segmentIndex];
      const b = route[segmentIndex + 1];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const dz = b[2] - a[2];
      const span = Math.hypot(dx, dy, dz);
      if (span < 0.001) continue;
      const steps = Math.max(1, Math.ceil(span / SAMPLE_SPACING));
      for (let step = 0; step < steps; step++) {
        const t = (step + 0.5) / steps;
        const point = [a[0] + dx * t, a[1] + dy * t, a[2] + dz * t];
        if (previousSample) maxSampleStep = Math.max(maxSampleStep, Math.hypot(
          point[0] - previousSample[0], point[1] - previousSample[1], point[2] - previousSample[2]
        ));
        previousSample = point;
        sampleCount++;
        const matches = roadMatchesAt(index, point, 0.08, Infinity);
        if (!matches.length) {
          outsideCount++;
          if (examples.outside.length < 4) examples.outside.push({ route: routeIndex, segment: segmentIndex, at: point });
          continue;
        }
        const bestHeight = Math.min(...matches.map((match) => match.heightDiff));
        maxHeightError = Math.max(maxHeightError, bestHeight);
        if (bestHeight > MAX_HEIGHT_ERROR) highCount++;
        if (bestHeight > MAX_HEIGHT_ERROR && examples.height.length < 4) {
          examples.height.push({ route: routeIndex, segment: segmentIndex, error: bestHeight, at: point });
        }
        const nearLevel = matches.filter((match) => match.heightDiff <= bestHeight + 0.12);
        const legalDirection = nearLevel.some((match) => !match.segment.road.ow || directionDot(match, dx, dz) >= -0.02);
        if (!legalDirection) {
          reverseCount++;
          if (examples.reverse.length < 4) examples.reverse.push({ route: routeIndex, segment: segmentIndex, at: point });
        }
        if (nearLevel.every(segmentHasMissingWaterElevation)) {
          waterWithoutElevation++;
          if (examples.water.length < 4) examples.water.push({ route: routeIndex, segment: segmentIndex, at: point });
        }
      }
    }
  }

  let lightsInsideRoad = 0;
  const badLights = [];
  for (let i = 0; i < lights.length; i++) {
    assertFiniteTuple(lights[i], 4, `streetlight ${i}`);
    if (roadMatchesAt(index, lights[i], 0.02, 1.25).length) {
      lightsInsideRoad++;
      if (badLights.length < 6) badLights.push({ index: i, at: lights[i] });
    }
  }

  const fileBytes = fs.statSync(trafficFile).size;
  const outsideRatio = sampleCount ? outsideCount / sampleCount : 1;
  const reverseRatio = sampleCount ? reverseCount / sampleCount : 1;
  const failures = [];
  if (!routes.length) failures.push('no traffic routes');
  if (shortestRoute < 399.5) failures.push(`short route ${shortestRoute.toFixed(1)}m`);
  if (outsideCount) failures.push(`${outsideCount} route samples outside roadway`);
  if (reverseCount) failures.push(`${reverseCount} route samples travel against one-way traffic`);
  if (maxHeightError > MAX_HEIGHT_ERROR + 1e-6) failures.push(`height error ${maxHeightError.toFixed(3)}m exceeds ${MAX_HEIGHT_ERROR}m`);
  if (waterWithoutElevation) failures.push(`${waterWithoutElevation} samples over chunkless water without elevation metadata`);
  if (sharpTurns) failures.push(`${sharpTurns} route vertices turn more than 75 degrees`);
  if (maxSampleStep > SAMPLE_SPACING + 0.06) failures.push(`sample step ${maxSampleStep.toFixed(3)}m indicates a discontinuity`);
  if (lightsInsideRoad) failures.push(`${lightsInsideRoad} streetlights are inside roadways`);
  if (vehicleCount > MAX_VEHICLES) failures.push(`${vehicleCount} vehicles exceeds existing ${MAX_VEHICLES}`);
  if (lights.length > MAX_STREETLIGHTS) failures.push(`${lights.length} streetlights exceeds ${MAX_STREETLIGHTS}`);
  if (fileBytes > MAX_FILE_BYTES) failures.push(`${fileBytes} bytes exceeds existing ${MAX_FILE_BYTES}`);

  console.log(`routes: ${routes.length}, points: ${routePointCount}, length: ${(routeLengthTotal / 1000).toFixed(1)} km`);
  console.log(`samples (2m): ${sampleCount}`);
  console.log(`outside roadway: ${outsideCount} (${(outsideRatio * 100).toFixed(5)}%)`);
  console.log(`wrong-way: ${reverseCount} (${(reverseRatio * 100).toFixed(5)}%)`);
  console.log(`max surface height error: ${maxHeightError.toFixed(3)} m, over limit: ${highCount}`);
  console.log(`sharp turns: ${sharpTurns}, max turn: ${maxTurn.toFixed(2)} deg, max sample step: ${maxSampleStep.toFixed(3)} m`);
  console.log(`water without elevation metadata: ${waterWithoutElevation}`);
  console.log(`vehicles: ${vehicleCount}`);
  console.log(`streetlights: ${lights.length}, inside roadway: ${lightsInsideRoad}`);
  console.log(`file bytes: ${fileBytes}`);
  for (const [kind, list] of Object.entries(examples)) {
    for (const example of list) issue('seoul-tower', '', { outside: '도로 밖을 달리는 차', reverse: '거꾸로 달리는 차', height: '차와 노면 높이 차', water: '물 위를 달리는 차', turn: '급하게 꺾는 차' }[kind], example.at?.x ?? example.at?.[0] ?? 0, example.at?.z ?? example.at?.at?.(-1) ?? 0, example.error ? `${example.error.toFixed(2)}m` : '1곳', kind === 'outside' || kind === 'water' ? 'P0' : 'P2');
    for (const example of list) console.log(`example ${kind}: ${JSON.stringify(example)}`);
  }
  for (const light of badLights) console.log(`example streetlight: ${JSON.stringify(light)}`);

  if (failures.length) {
    console.error('FAIL');
    for (const failure of failures) console.error(`- ${failure}`);
    return { ok: false, failures };
  }
  console.log('PASS');
  return {
    ok: true,
    routes: routes.length,
    routePointCount,
    routeLengthTotal,
    sampleCount,
    outsideCount,
    reverseCount,
    maxHeightError,
    vehicleCount,
    streetlights: lights.length,
    lightsInsideRoad,
    fileBytes
  };
}

const invokedAsScript = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (invokedAsScript) {
  if (process.argv.length < 4 || process.argv.length > 5) usage();
  checkTraffic(process.argv[2], process.argv[3], process.argv[4]).then((result) => {
    if (!result.ok) process.exit(1);
  }).catch((error) => {
    console.error(error.stack || error.message || error);
    process.exit(1);
  });
}
