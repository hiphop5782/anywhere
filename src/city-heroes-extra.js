// 추가 정밀 랜드마크 히어로 빌더 (싱가포르 마리나 베이 샌즈·아트사이언스·슈퍼트리 / 경주 첨성대·대릉원·계림 숲)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { envCube } from './landmark-models.js?v=314';

const LITE = typeof location !== 'undefined' && /(?:\?|&)lite=1/.test(location.search);

function makeRayGroundFinder(model) {
  const terrain = [];
  model.traverse((o) => {
    if (o.isMesh && !o.userData.overlay && /Terrain/i.test(o.name || '')) terrain.push(o);
  });
  model.updateMatrixWorld(true);
  const inv = model.matrixWorld.clone().invert();
  const rc = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const p = new THREE.Vector3();
  return (x, z, fallback = 0) => {
    if (!terrain.length) return fallback;
    p.set(x, 600, z).applyMatrix4(model.matrixWorld);
    rc.set(p, down);
    const hits = rc.intersectObjects(terrain, false);
    if (hits.length > 0) return hits[0].point.applyMatrix4(inv).y;
    return fallback;
  };
}

function addPartUV(buckets, key, geo, uvScale = 0.08) {
  if (!geo) return;
  let arr = buckets[key];
  if (!arr) buckets[key] = arr = [];
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.uv) {
    const pos = g.attributes.position;
    if (!g.attributes.normal) g.computeVertexNormals();
    const nrm = g.attributes.normal;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
      if (ny >= nx && ny >= nz) { uv[i * 2] = x * uvScale; uv[i * 2 + 1] = z * uvScale; }
      else if (nx >= nz) { uv[i * 2] = z * uvScale; uv[i * 2 + 1] = y * uvScale; }
      else { uv[i * 2] = x * uvScale; uv[i * 2 + 1] = y * uvScale; }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') g.deleteAttribute(attr);
  }
  arr.push(g);
}

function addBoxUV(buckets, key, w, h, d, x, y, z, rotY = 0, rotX = 0, rotZ = 0, uvScale = 0.06) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const nrm = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i));
    if (ny > 0.5) uv.setXY(i, uv.getX(i) * w * uvScale, uv.getY(i) * d * uvScale);
    else if (nx > 0.5) uv.setXY(i, uv.getX(i) * d * uvScale, uv.getY(i) * h * uvScale);
    else uv.setXY(i, uv.getX(i) * w * uvScale, uv.getY(i) * h * uvScale);
  }
  if (rotX) g.rotateX(rotX);
  if (rotY) g.rotateY(rotY);
  if (rotZ) g.rotateZ(rotZ);
  g.translate(x, y, z);
  addPartUV(buckets, key, g, uvScale);
}

function addStrut(buckets, key, a, b, rad = 0.45, segs = 6) {
  const v0 = new THREE.Vector3(...a);
  const v1 = new THREE.Vector3(...b);
  const len = v0.distanceTo(v1);
  if (len < 0.05) return;
  const g = new THREE.CylinderGeometry(rad * 0.9, rad, len, segs, 1, false);
  const mid = v0.clone().add(v1).multiplyScalar(0.5);
  const dir = v1.clone().sub(v0).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  addPartUV(buckets, key, g, 0.08);
}

function flushBucketsUV(root, buckets, matMap, prefix) {
  for (const [key, list] of Object.entries(buckets)) {
    if (!list.length || !matMap[key]) continue;
    const geo = mergeGeometries(list);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, matMap[key]);
    m.name = `${prefix}_${key}`;
    m.castShadow = !LITE;
    m.receiveShadow = true;
    root.add(m);
  }
}

const _extraTex = {};
function cachedTex(key, size, painter) {
  if (_extraTex[key]) return _extraTex[key];
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  painter(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  _extraTex[key] = t;
  return t;
}

function makeMbsGlassTextures() {
  const day = cachedTex('mbsGlassDay', 256, (ctx, S) => {
    ctx.fillStyle = '#385269';
    ctx.fillRect(0, 0, S, S);
    const cols = 8;
    const rows = 8;
    const cw = S / cols;
    const rh = S / rows;
    for (let j = 0; j < rows; j++) {
      // Concrete/aluminum horizontal slab balcony band
      ctx.fillStyle = '#b4bcc4';
      ctx.fillRect(0, j * rh, S, rh * 0.22);
      ctx.fillStyle = '#1f3040';
      ctx.fillRect(0, j * rh + rh * 0.22, S, 2);
      for (let i = 0; i < cols; i++) {
        const s = Math.sin(i * 19.7 + j * 41.3) * 43758.5;
        const f = s - Math.floor(s);
        ctx.fillStyle = f > 0.65 ? '#486a88' : f > 0.30 ? '#2c465e' : '#1e3246';
        ctx.fillRect(i * cw + 2, j * rh + rh * 0.24, cw - 4, rh * 0.72);
        // Louver / vertical fin divider
        ctx.fillStyle = '#8b97a4';
        ctx.fillRect(i * cw, j * rh, 2, rh);
      }
    }
  });
  const night = cachedTex('mbsGlassNight', 256, (ctx, S) => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, S, S);
    const cols = 8;
    const rows = 8;
    const cw = S / cols;
    const rh = S / rows;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const s = Math.sin(i * 23.1 + j * 53.7) * 43758.5;
        const f = s - Math.floor(s);
        if (f > 0.48) {
          const temp = Math.sin(i * 7.3 + j * 11.9) * 43758.5;
          const tf = temp - Math.floor(temp);
          ctx.fillStyle = tf > 0.72 ? '#cbe5ff' : '#ffd891';
          ctx.fillRect(i * cw + 3, j * rh + rh * 0.28, cw - 6, rh * 0.60);
        }
      }
    }
  });
  return [day, night];
}

function makeSillaGraniteTex() {
  return cachedTex('sillaGranite', 256, (ctx, S) => {
    ctx.fillStyle = '#978b79';
    ctx.fillRect(0, 0, S, S);
    const rows = 10;
    const cols = 6;
    const rh = S / rows;
    const cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const h = Math.sin(r * 17.3 + c * 31.7) * 43758.5;
        const f = h - Math.floor(h);
        const l = Math.round(136 + (f - 0.5) * 28);
        ctx.fillStyle = `rgb(${l + 6}, ${l - 2}, ${l - 14})`;
        ctx.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
      }
      ctx.fillStyle = 'rgba(54, 46, 36, 0.42)';
      ctx.fillRect(0, r * rh, S, 1.8);
    }
  });
}

function makeMossyTurfTex() {
  return cachedTex('mossyTurf', 256, (ctx, S) => {
    ctx.fillStyle = '#486032';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 600; i++) {
      const h = Math.sin(i * 12.98 + 4.1) * 43758.5;
      const f = h - Math.floor(h);
      const h2 = Math.sin(i * 78.23 + 9.7) * 43758.5;
      const f2 = h2 - Math.floor(h2);
      const g = Math.round(76 + f * 32);
      ctx.fillStyle = `rgb(${Math.round(g * 0.72)}, ${g}, ${Math.round(g * 0.45)})`;
      ctx.fillRect(f * S, f2 * S, 6 + (i % 8), 6 + ((i * 3) % 8));
    }
  });
}

// =========================================================================
// 1. 싱가포르 마리나 베이 (3동 아치형 트윈레그 호텔·340m 스카이파크·연꽃 아트사이언스·슈퍼트리 그로브)
// =========================================================================
export function buildMarinaBayHero(model, hideNodes) {
  hideNodes(model, /_Landmarks$/);
  const groundAt = makeRayGroundFinder(model);
  const root = new THREE.Group();
  root.name = 'MarinaBayHero';

  const B = {};
  const mbsYaw = (18 * Math.PI) / 180;
  const cosY = Math.cos(mbsYaw);
  const sinY = Math.sin(mbsYaw);
  const cx0 = 0;
  const cz0 = 45; // Three.js coord matches Blender (0, -45) -> +45 Z
  const gzMbs = groundAt(cx0, cz0, 1.5);

  // 마리나 베이 샌즈 3개 타워 (각 타워는 곡선형 동측 아치 다리 + 수직 서측 다리가 상부 V형 아트리움을 형성)
  for (const offX of [-52, 0, 52]) {
    const tx = cx0 + cosY * offX;
    const tz = cz0 - sinY * offX;
    const baseY = Math.max(0.8, groundAt(tx, tz, gzMbs) - 0.5);
    const nx = -sinY; // marina waterfront normal direction
    const nz = -cosY;
    const tiers = 10;
    const totalH = 198;
    const th = totalH / tiers;

    for (let k = 0; k < tiers; k++) {
      const f = k / (tiers - 1);
      const y = baseY + (k + 0.5) * th;
      // 아치형 동측 레그(큰 곡률) & 완만하게 기울어진 서측 레그가 상층에서 한 몸으로 결합
      const gapHalf = (1 - Math.pow(f, 0.85)) * 10.5 + 1.4;
      const spineShift = -Math.sin(f * Math.PI * 0.5) * 4.0;
      const legDepth = 11.5 - f * 2.2;
      const legW = 36.0 - f * 2.0;

      // Bayfront (West) curving wing + Garden (East) sloping wing
      for (const s of [-1, 1]) {
        const dOff = spineShift + s * gapHalf * (s > 0 ? 1.18 : 0.82);
        addBoxUV(B, 'mbsGlass', legW, th + 0.2, legDepth, tx + nx * dOff, y, tz + nz * dOff, mbsYaw, 0, 0, 0.032);
      }
      // Recessed warm atrium glazed core connecting both legs up to ~120m
      if (f < 0.72) {
        addBoxUV(B, 'atrium', legW * 0.82, th, gapHalf * 1.4, tx + nx * spineShift, y, tz + nz * spineShift, mbsYaw, 0, 0, 0.04);
      }
      // White architectural fin shear walls capping tower outer sides
      for (const sx of [-1, 1]) {
        addBoxUV(B, 'concrete', 2.4, th + 0.2, gapHalf * 2.2 + legDepth, tx + cosY * (sx * legW * 0.5) + nx * spineShift, y, tz - sinY * (sx * legW * 0.5) + nz * spineShift, mbsYaw, 0, 0, 0.04);
      }
    }
    // 23층 아트리움 지붕 테라스 포디움 연결부
    addBoxUV(B, 'concrete', 36, 4.5, 34, tx + nx * 1.0, baseY + 58, tz + nz * 1.0, mbsYaw, 0, 0, 0.04);
    // 지상 컨벤션 & 쇼핑 포디움 기단 (베이프론트 산책로 연결)
    addBoxUV(B, 'concrete', 48, 12, 42, tx + nx * 4, baseY + 6, tz + nz * 4, mbsYaw, 0, 0, 0.04);
  }

  // 340m 선박형 스카이파크 옥상 덱 + 북단 67m 캔틸레버 전망대 + 150m 인피니티 풀
  {
    const deckY = gzMbs + 198;
    const shipShape = new THREE.Shape([
      new THREE.Vector2(-152, -18),
      new THREE.Vector2(98, -20),
      new THREE.Vector2(168, -10),
      new THREE.Vector2(182, 0),
      new THREE.Vector2(168, 10),
      new THREE.Vector2(98, 20),
      new THREE.Vector2(-152, 18),
      new THREE.Vector2(-162, 0)
    ]);
    const deckGeo = new THREE.ExtrudeGeometry(shipShape, { depth: 7.2, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.7, bevelSegments: 2 });
    deckGeo.rotateX(Math.PI / 2);
    deckGeo.rotateY(mbsYaw);
    deckGeo.translate(cx0 - sinY * (-4.5), deckY + 7.2, cz0 - cosY * (-4.5));
    addPartUV(B, 'steelHull', deckGeo, 0.025);

    // 150m 루프탑 인피니티 풀 + 목재 선박 데크 + 슬림한 유리 전망 파빌리온 (상자 블록 제거)
    addBoxUV(B, 'pool', 148, 0.9, 12.5, cx0 - sinY * (-10), deckY + 8.0, cz0 - cosY * (-10), mbsYaw, 0, 0, 0.04);
    addBoxUV(B, 'timber', 248, 0.7, 26, cx0 - sinY * (-2), deckY + 7.7, cz0 - cosY * (-2), mbsYaw, 0, 0, 0.04);
    addBoxUV(B, 'atrium', 64, 3.2, 18, cx0 + cosY * 138 - sinY * (-3), deckY + 9.2, cz0 - sinY * 138 - cosY * (-3), mbsYaw, 0, 0, 0.04);
    addBoxUV(B, 'steelHull', 146, 0.6, 0.8, cx0 - sinY * (-16.5), deckY + 8.4, cz0 - cosY * (-16.5), mbsYaw, 0, 0, 0.04);
    for (let px = -95; px <= 115; px += 22) {
      const pTop = new THREE.SphereGeometry(3.2, 7, 5);
      pTop.scale(1, 0.55, 1);
      pTop.translate(cx0 + cosY * px - sinY * 2, deckY + 11.2, cz0 - sinY * px - cosY * 2);
      addPartUV(B, 'palm', pTop, 0.1);
    }
  }

  // 아트사이언스 뮤지엄 (백색 연꽃 꽃잎 10매 — 노란 꼭짓점 박스 제거, 순백 채광 글레이즈)
  {
    const ax = -167;
    const az = -278;
    const ay = Math.max(0.6, groundAt(ax, az, 1.0));
    const pond = new THREE.CylinderGeometry(35, 36, 1.2, 28);
    pond.translate(ax, ay + 0.4, az);
    addPartUV(B, 'pool', pond, 0.05);
    const core = new THREE.CylinderGeometry(16, 12, 8.5, 10);
    core.translate(ax, ay + 4.8, az);
    addPartUV(B, 'lotus', core, 0.05);
    for (let p = 0; p < 10; p++) {
      const ang = (p / 10) * Math.PI * 2 + 0.15;
      const isTall = p % 2 === 0;
      const h = isTall ? 29.0 : 21.5;
      const lean = isTall ? 0.34 : 0.46;
      const petal = new THREE.CylinderGeometry(4.6, 2.2, h, 8, 1);
      petal.scale(1.1, 1.0, 0.42);
      petal.rotateX(lean);
      petal.translate(0, h * 0.46 + 4.5, 11.5);
      petal.rotateY(ang);
      petal.translate(ax, ay, az);
      addPartUV(B, 'lotus', petal, 0.05);
    }
  }

  // 가든스 바이 더 베이 본체 지형 버텍스에 자연스러운 열대 공원 잔디색을 입혀 네모난 판 경계를 없앰 + 대형 슈퍼트리 그로브(52~64m)
  {
    const gTex = model.getObjectByName('sg_marina_bay_Terrain');
    const colA = gTex?.geometry?.getAttribute('color');
    const posA = gTex?.geometry?.getAttribute('position');
    if (colA && posA) {
      let mod = 0;
      for (let i = 0; i < posA.count; i++) {
        const vx = posA.getX(i), vy = posA.getY(i), vz = posA.getZ(i);
        if (vy < 0.8) continue;
        const dOval = Math.hypot((vx - 345) / 185, (vz - 215) / 165);
        if (dOval < 1.0) {
          const blend = Math.max(0, Math.min(1, (1.0 - dOval) * 2.2));
          const lr = colA.getX(i), lg = colA.getY(i), lb = colA.getZ(i);
          colA.setXYZ(i, lr + (0.045 - lr) * blend, lg + (0.105 - lg) * blend, lb + (0.036 - lb) * blend);
          mod++;
        }
      }
      if (mod > 0) colA.needsUpdate = true;
    }
  }
  {
    const trees = [
      [322, 212, 56, 21.0, true],
      [370, 245, 64, 24.5, false],
      [414, 198, 50, 18.0, true],
      [348, 294, 46, 16.5, false],
      [294, 266, 40, 14.5, true]
    ];
    for (const [sx, sz, h, capR, isEmerald] of trees) {
      const sy = Math.max(0.8, groundAt(sx, sz, 1.5));
      // Tapered hyperboloid steel-concrete core + green vertical garden exo-ribs
      const core = new THREE.CylinderGeometry(2.2, 4.6, h * 0.84, 10);
      core.translate(sx, sy + h * 0.42, sz);
      addPartUV(B, 'concrete', core, 0.06);
      const vineWrap = new THREE.CylinderGeometry(2.8, 5.2, h * 0.72, 10);
      vineWrap.translate(sx, sy + h * 0.36, sz);
      addPartUV(B, 'palm', vineWrap, 0.08);
      // Inverted umbrella steel crown + radial cantilever trusses + subtle magenta/cyan glow ring
      const crownY = sy + h * 0.78;
      const canopy = new THREE.CylinderGeometry(capR * 0.96, 3.0, 3.4, 16);
      canopy.translate(sx, crownY + 0.4, sz);
      addPartUV(B, isEmerald ? 'supertreeCyan' : 'supertreeMagenta', canopy, 0.05);
      const rimRing = new THREE.TorusGeometry(capR, 0.55, 5, 16);
      rimRing.rotateX(Math.PI / 2);
      rimRing.translate(sx, crownY + 1.8, sz);
      addPartUV(B, 'steelHull', rimRing, 0.05);
      for (let r = 0; r < 12; r++) {
        const ra = (r / 12) * Math.PI * 2;
        addStrut(B, 'steelHull', [sx + Math.cos(ra) * 3.0, crownY - 4.4, sz + Math.sin(ra) * 3.0], [sx + Math.cos(ra) * capR * 1.05, crownY + 2.4, sz + Math.sin(ra) * capR * 1.05], 0.34, 4);
      }
    }
    // Elevated OCBC Skyway bridge linking the primary tall Supertrees
    const ySky = Math.max(0.8, groundAt(370, 245, 1.5)) + 23;
    addStrut(B, 'goldGlass', [322, ySky, 212], [370, ySky + 1, 245], 1.3, 6);
    addStrut(B, 'goldGlass', [370, ySky + 1, 245], [414, ySky - 1, 198], 1.3, 6);

    // Bayfront Conservatory glass gridshell blisters (Flower Dome & Cloud Forest)
    for (const [dx, dz, rx, ry, rz, yaw] of [
      [355, 86, 36, 26, 52, 0.4],
      [295, 138, 28, 34, 38, -0.3]
    ]) {
      const dy = Math.max(0.5, groundAt(dx, dz, 1.5));
      const dome = new THREE.SphereGeometry(1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
      dome.scale(rx, ry, rz);
      dome.rotateY(yaw);
      dome.translate(dx, dy, dz);
      addPartUV(B, 'conservatoryGlass', dome, 0.04);
    }
  }

  const env = envCube();
  const [mbsDayTex, mbsNightTex] = makeMbsGlassTextures();
  const mbsGlassMat = new THREE.MeshStandardMaterial({
    name: 'MbsCurtainGlass',
    color: 0xdbeafe,
    map: mbsDayTex,
    roughness: 0.16,
    metalness: 0.62,
    envMap: env,
    envMapIntensity: 1.15,
    emissive: 0xffffff,
    emissiveMap: mbsNightTex,
    emissiveIntensity: 0
  });
  const concreteMat = new THREE.MeshStandardMaterial({ name: 'MbsShearConcrete', color: 0xd6d2ca, roughness: 0.78, emissive: 0x334155, emissiveIntensity: 0 });
  const steelHullMat = new THREE.MeshStandardMaterial({ name: 'MbsSkyParkSteel', color: 0x6c7480, roughness: 0.34, metalness: 0.68, envMap: env, envMapIntensity: 0.9, emissive: 0x1e293b, emissiveIntensity: 0 });
  const atriumMat = new THREE.MeshStandardMaterial({ name: 'MbsAtriumGlass', color: 0x1e3547, roughness: 0.18, metalness: 0.4, emissive: 0xfbbf24, emissiveIntensity: 0 });
  const goldGlassMat = new THREE.MeshStandardMaterial({ name: 'MbsSkyGold', color: 0xb88636, roughness: 0.22, metalness: 0.72, emissive: 0xf59e0b, emissiveIntensity: 0 });
  const skyparkGlowMat = new THREE.MeshStandardMaterial({ name: 'MbsSkyDeckGlow', color: 0xe2e8f0, roughness: 0.3, emissive: 0xfde68a, emissiveIntensity: 0 });
  const poolMat = new THREE.MeshStandardMaterial({ name: 'MbsInfinityPoolAqua', color: 0x0ea5e9, roughness: 0.08, metalness: 0.45, envMap: env, envMapIntensity: 1.25, emissive: 0x0284c7, emissiveIntensity: 0 });
  const timberMat = new THREE.MeshStandardMaterial({ name: 'MbsTeakDeck', color: 0x8a6142, roughness: 0.84 });
  const lotusMat = new THREE.MeshStandardMaterial({ name: 'ArtScienceLotus', color: 0xf4f3ef, roughness: 0.30, metalness: 0.12, envMap: env, envMapIntensity: 0.65, emissive: 0x93c5fd, emissiveIntensity: 0 });
  const palmMat = new THREE.MeshStandardMaterial({ name: 'SgTropicalLeaf', color: 0x2f5a2e, roughness: 0.86 });
  const stCyanMat = new THREE.MeshStandardMaterial({ name: 'SupertreeEmeraldCrown', color: 0x3b484f, roughness: 0.56, metalness: 0.38, emissive: 0x22d3ee, emissiveIntensity: 0 });
  const stMagMat = new THREE.MeshStandardMaterial({ name: 'SupertreeVioletCrown', color: 0x4b4252, roughness: 0.56, metalness: 0.38, emissive: 0xe879f9, emissiveIntensity: 0 });
  const consGlassMat = new THREE.MeshStandardMaterial({ name: 'SgConservatoryGlass', color: 0x7ca2b8, roughness: 0.14, metalness: 0.55, envMap: env, envMapIntensity: 1.0, emissive: 0x38bdf8, emissiveIntensity: 0 });

  flushBucketsUV(root, B, {
    mbsGlass: mbsGlassMat,
    concrete: concreteMat,
    steelHull: steelHullMat,
    atrium: atriumMat,
    goldGlass: goldGlassMat,
    skyparkGlow: skyparkGlowMat,
    pool: poolMat,
    timber: timberMat,
    lotus: lotusMat,
    palm: palmMat,
    supertreeCyan: stCyanMat,
    supertreeMagenta: stMagMat,
    conservatoryGlass: consGlassMat
  }, 'MarinaBay');

  function setNight(b) {
    const lit = THREE.MathUtils.smoothstep(b, 0.25, 0.88);
    mbsGlassMat.emissiveIntensity = 1.18 * lit;
    concreteMat.emissiveIntensity = 0.22 * lit;
    steelHullMat.emissiveIntensity = 0.35 * lit;
    atriumMat.emissiveIntensity = 0.72 * lit;
    goldGlassMat.emissiveIntensity = 0.72 * lit;
    skyparkGlowMat.emissiveIntensity = 0.55 * lit;
    poolMat.emissiveIntensity = 0.45 * lit;
    lotusMat.emissiveIntensity = 0.28 * lit;
    stCyanMat.emissiveIntensity = 1.05 * lit;
    stMagMat.emissiveIntensity = 1.02 * lit;
    consGlassMat.emissiveIntensity = 0.35 * lit;
    palmMat.color.setHex(0x2f5a2e).lerp(new THREE.Color(0x182321), b * 0.8);
  }
  setNight(0);
  return { root, setNight };
}

// =========================================================================
// 2. 경주 역사유적지구 (첨성대 석재 질감 + 대릉원 고분 잔디 + 계림 소나무 군락 160그루)
// =========================================================================
export function buildGyeongjuHistoricHero(model) {
  const groundAt = makeRayGroundFinder(model);
  const root = new THREE.Group();
  root.name = 'GyeongjuHistoricHero';

  // GLB 첨성대 석재(과다 백색 발광) & 대릉원 고분 잔디(형광 연두) 질감 교정
  const graniteTex = makeSillaGraniteTex();
  const turfTex = makeMossyTurfTex();
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (m.name === 'GraniteLight') {
        m.color.setHex(0xa89f90);
        m.map = graniteTex;
        m.roughness = 0.90;
        m.metalness = 0.02;
        m.envMapIntensity = 0.25;
        m.needsUpdate = true;
      } else if (m.name === 'PlazaLawn') {
        m.color.setHex(0x698249);
        m.map = turfTex;
        m.roughness = 0.94;
        m.metalness = 0.0;
        m.needsUpdate = true;
      }
    }
  });

  // 계림(雞林)·반월성·남천 일대 소나무(Pinus densiflora) 160그루 식재 (건물·첨성대·도로·고분 제외 구역)
  const avoid = [
    [0, 0, 58],       // 첨성대 및 광장 중앙
    [-190, -140, 125], // 대릉원 중앙 왕릉군
    [-120, 480, 75],   // 월정교 인근
    [-330, -240, 65]   // 교촌/기타 유적
  ];
  const zones = [
    { cx: -115, cz: 195, rx: 140, rz: 110, n: 120 }, // 계림 숲 본구역 밀집
    { cx: 145, cz: 145, rx: 145, rz: 115, n: 90 },   // 반월성/월성 능선 숲
    { cx: -320, cz: 85, rx: 110, rz: 110, n: 65 },   // 교촌·내물왕릉 인근 소나무
    { cx: 45, cz: 350, rx: 185, rz: 65, n: 55 }      // 남천 호안 버드나무·소나무
  ];

  const trunkPts = [];
  const crownPts = [];
  let seed = 17;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (const z of zones) {
    for (let k = 0; k < z.n; k++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd());
      const px = z.cx + Math.cos(a) * z.rx * r;
      const pz = z.cz + Math.sin(a) * z.rz * r;
      if (avoid.some(([ax, az, ar]) => Math.hypot(px - ax, pz - az) < ar)) continue;
      const gy = groundAt(px, pz, -999);
      if (gy < 6.0 || gy > 45.0) continue;
      const sc = 0.78 + rnd() * 0.65;
      trunkPts.push([px, gy, pz, sc, rnd() * Math.PI * 2]);
      crownPts.push([px, gy + 5.8 * sc, pz, sc, rnd()]);
    }
  }

  const barkMat = new THREE.MeshStandardMaterial({ name: 'GyerimPineBark', color: 0x5c3e2e, roughness: 0.94 });
  const leafMat = new THREE.MeshStandardMaterial({ name: 'GyerimPineLeaf', color: 0xffffff, roughness: 0.88 });

  if (trunkPts.length > 0) {
    const tGeo = new THREE.CylinderGeometry(0.28, 0.48, 6.2, 6);
    tGeo.translate(0, 3.1, 0);
    const tInst = new THREE.InstancedMesh(tGeo, barkMat, trunkPts.length);
    tInst.name = 'GyerimPineTrunks';
    tInst.receiveShadow = true;

    const p1 = new THREE.SphereGeometry(2.8, 9, 6);
    p1.scale(1.15, 0.56, 1.05);
    const p2 = new THREE.SphereGeometry(2.1, 8, 5);
    p2.scale(1.1, 0.52, 1.0);
    p2.translate(1.2, 1.0, 0.8);
    const p3 = new THREE.SphereGeometry(1.9, 8, 5);
    p3.scale(1.0, 0.48, 1.1);
    p3.translate(-1.1, -0.5, -0.9);
    const cGeo = mergeGeometries([p1, p2, p3]);
    cGeo.computeVertexNormals();
    const cInst = new THREE.InstancedMesh(cGeo, leafMat, crownPts.length);
    cInst.name = 'GyerimPineCanopies';
    cInst.castShadow = !LITE;
    cInst.receiveShadow = true;

    const d = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < trunkPts.length; i++) {
      const [px, py, pz, sc, yaw] = trunkPts[i];
      d.position.set(px, py - 0.3, pz);
      d.rotation.set(0.05 * Math.sin(yaw), yaw, 0.04 * Math.cos(yaw));
      d.scale.setScalar(sc);
      d.updateMatrix();
      tInst.setMatrixAt(i, d.matrix);

      const [, cy, , csc, tv] = crownPts[i];
      d.position.set(px, cy, pz);
      d.rotation.set(0, yaw, 0);
      d.scale.setScalar(csc);
      d.updateMatrix();
      cInst.setMatrixAt(i, d.matrix);
      col.setRGB(0.18 + tv * 0.10, 0.32 + (1 - tv) * 0.08, 0.14 + tv * 0.06);
      cInst.setColorAt(i, col);
    }
    tInst.instanceMatrix.needsUpdate = true;
    cInst.instanceMatrix.needsUpdate = true;
    if (cInst.instanceColor) cInst.instanceColor.needsUpdate = true;
    root.add(tInst, cInst);
  }

  function setNight(b) {
    leafMat.color.setHex(0xffffff).lerp(new THREE.Color(0x283236), THREE.MathUtils.smoothstep(b, 0.32, 0.90) * 0.78);
  }
  setNight(0);
  return { root, setNight };
}

// =========================================================================
// 3. 두바이 부르즈 칼리파 & 다운타운 플라자 (은빛 핀 커튼월·부르즈 레이크 호안·분수)
// =========================================================================
function makeDubaiGlassTex() {
  return cachedTex('dubaiGlass', 256, (ctx, S) => {
    ctx.fillStyle = '#6a8296';
    ctx.fillRect(0, 0, S, S);
    for (let j = 0; j < 10; j++) {
      ctx.fillStyle = '#b4c2cd';
      ctx.fillRect(0, (j / 10) * S, S, 2.5);
    }
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = 'rgba(235, 242, 248, 0.65)';
      ctx.fillRect((i / 8) * S, 0, 3, S);
      ctx.fillStyle = '#334d63';
      ctx.fillRect((i / 8) * S + 3, 0, S / 8 - 4, S);
    }
  });
}

export function buildDubaiBurjHero(model) {
  const groundAt = makeRayGroundFinder(model);
  const root = new THREE.Group();
  root.name = 'DubaiBurjHero';
  const dubaiTex = makeDubaiGlassTex();
  const env = envCube();

  // 기존 부르즈 칼리파 유리 재질(거친 흰 선)을 매끈한 알루미늄 세로 핀 + 반사 은빛 커튼월로 교체, 백색 기단도 사암 트라버틴 포디움으로 개선
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (m.name === 'JpGlassCurtain' || m.name === 'JpSkytreeWhite') {
        m.color.setHex(0xc8dae6);
        m.map = dubaiTex;
        m.roughness = 0.14;
        m.metalness = 0.72;
        m.envMap = env;
        m.envMapIntensity = 1.25;
        m.needsUpdate = true;
      } else if (m.name === 'JpGranitePlinth') {
        m.color.setHex(0xc5b296);
        m.map = makeSillaGraniteTex();
        m.roughness = 0.85;
        m.needsUpdate = true;
      }
    }
  });

  const B = {};
  const gz = Math.max(1.0, groundAt(0, 0, 4.0));
  // 부르즈 칼리파 기단 원형 수반 광장 + 분수 호수 산책로 데크 + 유리 아트리움 파빌리온
  const plaza = new THREE.CylinderGeometry(86, 92, 3.2, 32);
  plaza.translate(0, gz + 0.4, 0);
  addPartUV(B, 'travertine', plaza, 0.05);
  addBoxUV(B, 'promenade', 155, 2.2, 24, 55, gz + 0.2, 82, 0.35, 0, 0, 0.05);
  addBoxUV(B, 'glassPav', 58, 18, 28, -65, gz + 9.0, -45, 0.35, 0, 0, 0.05);
  addBoxUV(B, 'glassPav', 48, 26, 30, 82, gz + 13.0, -35, -0.25, 0, 0, 0.05);
  // 두바이 분수(Dubai Fountain) 275m 아크형 분수 노즐·물줄기 리본 @ 호수 내 (40..190, 95..175)
  for (let i = -8; i <= 8; i++) {
    const fx = 65 + i * 15;
    const fz = 135 + Math.sin(i * 0.35) * 18;
    const jetH = 14 + (1 - Math.abs(i) / 9) * 28;
    const jet = new THREE.ConeGeometry(1.6, jetH, 6);
    jet.translate(fx, 1.0 + jetH * 0.5, fz);
    addPartUV(B, 'fountain', jet, 0.1);
  }

  const travMat = new THREE.MeshStandardMaterial({ name: 'DubaiPlazaStone', color: 0xd4c2a3, map: makeSillaGraniteTex(), roughness: 0.84, emissive: 0x926028, emissiveIntensity: 0 });
  const promMat = new THREE.MeshStandardMaterial({ name: 'DubaiBoardwalk', color: 0xa6947a, map: makeSillaGraniteTex(), roughness: 0.86 });
  const pavMat = new THREE.MeshStandardMaterial({ name: 'DubaiGlassPodium', color: 0x7da4bf, map: dubaiTex, roughness: 0.16, metalness: 0.65, envMap: env, envMapIntensity: 1.15, emissive: 0xffe4a0, emissiveIntensity: 0 });
  const fountMat = new THREE.MeshStandardMaterial({ name: 'DubaiFountainJet', color: 0xe0f2fe, roughness: 0.2, transparent: true, opacity: 0.82, emissive: 0xfde68a, emissiveIntensity: 0 });
  flushBucketsUV(root, B, { travertine: travMat, promenade: promMat, glassPav: pavMat, fountain: fountMat }, 'DubaiHero');

  function setNight(b) {
    const lit = THREE.MathUtils.smoothstep(b, 0.25, 0.88);
    travMat.emissiveIntensity = 0.14 * lit;
    pavMat.emissiveIntensity = 0.62 * lit;
    fountMat.emissiveIntensity = 0.95 * lit;
  }
  setNight(0);
  return { root, setNight };
}

// =========================================================================
// 4. 샌프란시스코 금문교 정밀 상판·트러스·수직 행거·해안 교각 보강
// =========================================================================
export function buildGoldenGateHero(model, _hide, cutTriangles = null) {
  const groundAt = makeRayGroundFinder(model);
  if (typeof cutTriangles === 'function') {
    cutTriangles(model, /_(Bldgs|Roofs)\b/, (x, y, z) => groundAt(x, z, -5) < 0.15);
  }
  const root = new THREE.Group();
  root.name = 'GoldenGateHero';
  const bridgeGrp = new THREE.Group();
  const bridgeYaw = Math.atan2(125, 580);
  const spanHalf = Math.hypot(125, 580); // ~593.3m
  bridgeGrp.rotation.y = bridgeYaw;
  root.add(bridgeGrp);

  // 기존 GLB 흰 기단 상자(JpGranitePlinth)와 노면 상판(JpConcreteBrut) 질감·명암 보정
  const graniteTex = makeSillaGraniteTex();
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (m.name === 'JpGranitePlinth') {
        m.color.setHex(0x888176);
        m.map = graniteTex;
        m.roughness = 0.88;
        m.needsUpdate = true;
      } else if (m.name === 'JpConcreteBrut') {
        m.color.setHex(0x4b5058);
        m.roughness = 0.86;
        m.needsUpdate = true;
      }
    }
  });

  const B = {};
  const deckY = 67.2;

  // 남북 주탑 하부 내후성 콘크리트 교각 펜더
  for (const tz of [-spanHalf, spanHalf]) {
    const wx = Math.sin(bridgeYaw) * tz;
    const wz = Math.cos(bridgeYaw) * tz;
    const fz = tz < 0 ? Math.max(0.5, groundAt(wx, wz, 2.0)) : 0.0;
    addBoxUV(B, 'concretePier', 44, Math.max(12, 16 - fz), 28, 0, Math.max(2, fz * 0.5 + 3), tz, 0, 0, 0, 0.06);
  }
  // 2.38km 6차선 아스팔트 상판(GLB 도로 위 살짝 얹힘) + 차선 + 인터내셔널 오렌지 강철 트러스 + 행거 케이블
  addBoxUV(B, 'asphalt', 21.5, 1.2, 2340, 0, deckY + 5.1, 0, 0, 0, 0, 0.05);
  addBoxUV(B, 'laneLine', 0.8, 0.16, 2320, 0, deckY + 5.8, 0, 0, 0, 0, 0.05);
  for (const sx of [-11.8, 11.8]) {
    addBoxUV(B, 'orangeSteel', 1.6, 5.4, 2340, sx, deckY + 1.5, 0, 0, 0, 0, 0.04);
    for (let z = -1080; z <= 1080; z += 40) {
      if (Math.abs(Math.abs(z) - spanHalf) < 28) continue;
      let catY = deckY + 10;
      if (Math.abs(z) <= spanHalf) {
        const u = z / spanHalf;
        catY = (deckY + 7.0) + 150.0 * (u * u);
      } else {
        const u = (Math.abs(z) - spanHalf) / 520;
        catY = 224 * (1 - u) + 74 * u - 32 * u * (1 - u);
      }
      addStrut(B, 'cable', [sx, deckY + 4.8, z], [sx, catY, z], 0.24, 5);
    }
    const prev = {};
    for (let z = -1100; z <= 1100; z += 40) {
      let cy;
      if (Math.abs(z) <= spanHalf) {
        const u = z / spanHalf;
        cy = (deckY + 7.0) + 150.0 * (u * u);
      } else {
        const u = Math.min(1, (Math.abs(z) - spanHalf) / 520);
        cy = 224 * (1 - u) + 74 * u - 32 * u * (1 - u);
      }
      if (prev.z !== undefined) addStrut(B, 'orangeSteel', [sx, prev.y, prev.z], [sx, cy, z], 0.60, 6);
      prev.y = cy; prev.z = z;
    }
  }
  for (let z = -1050; z <= 1050; z += 70) {
    addBoxUV(B, 'lampGlow', 1.2, 0.9, 1.2, 0, deckY + 10.5, z, 0, 0, 0, 0.1);
  }

  const concMat = new THREE.MeshStandardMaterial({ name: 'GoldenGatePier', color: 0x706c65, map: graniteTex, roughness: 0.90 });
  const aspMat = new THREE.MeshStandardMaterial({ name: 'GoldenGateAsphalt', color: 0x26292e, roughness: 0.82 });
  const lineMat = new THREE.MeshStandardMaterial({ name: 'GoldenGateLane', color: 0xe2c06b, roughness: 0.65 });
  const orgMat = new THREE.MeshStandardMaterial({ name: 'GoldenGateOrange', color: 0xc03622, roughness: 0.54, metalness: 0.25, emissive: 0x9a2b16, emissiveIntensity: 0 });
  const cabMat = new THREE.MeshStandardMaterial({ name: 'GoldenGateCable', color: 0x8d4234, roughness: 0.52, metalness: 0.45 });
  const lampMat = new THREE.MeshStandardMaterial({ name: 'GoldenGateLamp', color: 0xffe49e, roughness: 0.3, emissive: 0xffb84d, emissiveIntensity: 0 });
  flushBucketsUV(bridgeGrp, B, { concretePier: concMat, asphalt: aspMat, laneLine: lineMat, orangeSteel: orgMat, cable: cabMat, lampGlow: lampMat }, 'GoldenGateHero');

  function setNight(b) {
    const lit = THREE.MathUtils.smoothstep(b, 0.25, 0.88);
    orgMat.emissiveIntensity = 0.26 * lit;
    lampMat.emissiveIntensity = 1.35 * lit;
  }
  setNight(0);
  return { root, setNight };
}

// =========================================================================
// 5. 타이베이 101 기단 석재 질감 + 비취빛 유리 커튼월 + 사그라다 파밀리아 몬주익 사암 보강
// =========================================================================
export function buildTaipei101Hero(model) {
  const root = new THREE.Group();
  root.name = 'Taipei101Hero';
  const granTex = makeSillaGraniteTex();
  const glassTex = makeDubaiGlassTex();
  const env = envCube();
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (m.name === 'JpGranitePlinth') {
        m.color.setHex(0x9b9284);
        m.map = granTex;
        m.roughness = 0.86;
        m.needsUpdate = true;
      } else if (m.name === 'JpGlassCurtain') {
        m.color.setHex(0x4f9088);
        m.map = glassTex;
        m.roughness = 0.14;
        m.metalness = 0.68;
        m.envMap = env;
        m.envMapIntensity = 1.25;
        m.needsUpdate = true;
      }
    }
  });
  return { root, setNight() {} };
}

export function buildSagradaFamiliaHero(model) {
  const root = new THREE.Group();
  root.name = 'SagradaHero';
  const stoneTex = makeSillaGraniteTex();
  let sandMat = null;
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (m.name === 'SagradaSandstone') {
        m.color.setHex(0xc8a477);
        m.map = stoneTex;
        m.roughness = 0.86;
        m.metalness = 0.04;
        m.emissive.setHex(0x926028);
        sandMat = m;
        m.needsUpdate = true;
      } else if (m.name === 'CityBuildingCyan' || m.name === 'CityBuildingSkyGlass') {
        m.color.setHex(0x9aa3a8);
      }
    }
  });
  function setNight(b) {
    if (sandMat) sandMat.emissiveIntensity = 0.24 * THREE.MathUtils.smoothstep(b, 0.25, 0.88);
  }
  setNight(0);
  return { root, setNight };
}

export function buildHKHarbourHero(model) {
  const root = new THREE.Group();
  root.name = 'HKHarbourHero';
  const glassTex = makeDubaiGlassTex();
  const env = envCube();
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (m.name === 'JpGlassCurtain') {
        m.color.setHex(0x88b4cc);
        m.map = glassTex;
        m.roughness = 0.14;
        m.metalness = 0.65;
        m.envMap = env;
        m.envMapIntensity = 1.25;
        m.needsUpdate = true;
      } else if (m.name === 'JpGranitePlinth') {
        m.color.setHex(0x8d8476);
        m.map = makeSillaGraniteTex();
        m.roughness = 0.88;
        m.needsUpdate = true;
      }
    }
  });
  return { root, setNight() {} };
}

// =========================================================================
// 6. 일본 주요 도시·성곽 공원 & 건물 외관·야간 네온·횡단보도 통합 실사 보강
// =========================================================================
export function buildJapanCityHero(id, model, cutTriangles = null) {
  if (id === 'jp-sapporo-odori' && typeof cutTriangles === 'function') {
    // 오도리 공원 중앙 축(TV탑 하부 포함) 위 잘못 생성된 주차장·주차선·주차차량 제거
    cutTriangles(model, /_(Parking|ParkingLines|Vehicles)\b/, (x, y, z) => x > -520 && x < 480 && z > 2 && z < 82);
  }
  const groundAt = makeRayGroundFinder(model);
  const root = new THREE.Group();
  root.name = `JapanHero_${id}`;
  const glassTex = makeDubaiGlassTex();
  const granTex = makeSillaGraniteTex();
  const env = envCube();

  const makeClockTex = () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#0c131d'; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#334155'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 120);
    g.fillStyle = '#111827'; g.fillRect(16, 16, 224, 96);
    g.fillStyle = '#34d399'; g.font = 'bold 74px monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('12:08', 128, 66);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // 1) 백색·네온 단색 재질 정밀 다듬기 (인터컨티넨탈 돛단배, 코쿤 타워, 풋타운/히카리에 기단, 히로시마 평화박물관, 오사카성 이시가키)
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      const mn = m.name || '';
      if (mn === 'JpGranitePlinth' || mn === 'TowerWhite') {
        m.color.setHex(id === 'jp-osaka-castle' ? 0x7b756b : 0x928a7d);
        m.map = granTex;
        m.roughness = 0.88;
        m.needsUpdate = true;
      } else if ((mn === 'JpWhiteClapboard' && (id === 'jp-yokohama-minato' || id === 'jp-tokyo-shibuya'))
        || (mn === 'JpSkytreeWhite' && (id === 'jp-tokyo-shinjuku' || id === 'jp-yokohama-minato'))
        || (mn === 'JpShikkuiPlaster' && id === 'jp-yokohama-minato')) {
        // 인터컨티넨탈 돛단배·코스모클록·109 곡면 커튼월 실버-펄 외피
        m.color.setHex(mn === 'JpShikkuiPlaster' ? 0xcad6e0 : 0xb8ccd8);
        m.map = glassTex;
        m.roughness = 0.18;
        m.metalness = 0.56;
        m.envMap = env;
        m.envMapIntensity = 1.15;
        m.needsUpdate = true;
      } else if ((mn === 'JpSkytreeIkiCyan' || mn === 'JpSkytreeMiyabiPurple') && id !== 'jp-tokyo-asakusa') {
        m.color.setHex(0x4a6980);
        m.map = glassTex;
        m.roughness = 0.18;
        m.metalness = 0.60;
        m.needsUpdate = true;
      } else if (mn === 'JpConcreteBrut' && (id === 'jp-hiroshima-peace' || id === 'jp-tokyo-shibuya')) {
        m.color.setHex(id === 'jp-tokyo-shibuya' ? 0x7a766e : 0x8c877c);
        m.map = id === 'jp-tokyo-shibuya' ? glassTex : granTex;
        m.roughness = id === 'jp-tokyo-shibuya' ? 0.34 : 0.88;
        m.metalness = id === 'jp-tokyo-shibuya' ? 0.38 : 0.05;
        m.needsUpdate = true;
      }
    }
  });

  // 2) 공원·성곽 구역 지형 버텍스 잔디 녹화 & 나무 군락 (오사카성·히메지성·히로시마 평화공원·시바공원·오도리공원)
  const minParkY = id === 'jp-sapporo-odori' ? -3.5 : 0.8;
  const minTreeY = id === 'jp-sapporo-odori' ? -3.2 : 2.2;
  const paintOvalPark = (cx, cz, rx, rz) => {
    const ter = model.getObjectByName(`${id.replace(/-/g, '_')}_Terrain`) || model.getObjectByName(`ov_${id.replace(/-/g, '_')}_Terrain`);
    const colA = ter?.geometry?.getAttribute('color');
    const posA = ter?.geometry?.getAttribute('position');
    if (!colA || !posA) return;
    let mod = 0;
    for (let i = 0; i < posA.count; i++) {
      const vx = posA.getX(i), vy = posA.getY(i), vz = posA.getZ(i);
      if (vy < minParkY) continue;
      const dO = Math.hypot((vx - cx) / rx, (vz - cz) / rz);
      if (dO < 1.0) {
        const bl = Math.max(0, Math.min(1, (1.0 - dO) * 2.2));
        const lr = colA.getX(i), lg = colA.getY(i), lb = colA.getZ(i);
        colA.setXYZ(i, lr + (0.042 - lr) * bl, lg + (0.105 - lg) * bl, lb + (0.034 - lb) * bl);
        mod++;
      }
    }
    if (mod > 0) colA.needsUpdate = true;
  };

  const groves = [];
  if (id === 'jp-osaka-castle') {
    paintOvalPark(0, 0, 320, 320);
    groves.push({ cx: 0, cz: 0, rx: 280, rz: 280, avoidR: 55, n: 190 });
  } else if (id === 'jp-himeji-castle') {
    paintOvalPark(0, 0, 260, 260);
    groves.push({ cx: 0, cz: 0, rx: 230, rz: 230, avoidR: 48, n: 220 });
  } else if (id === 'jp-hiroshima-peace') {
    paintOvalPark(-85, 110, 125, 195);
    groves.push({ cx: -85, cz: 110, rx: 110, rz: 175, avoidR: 35, n: 160 });
  } else if (id === 'jp-sapporo-odori') {
    paintOvalPark(90, 41, 380, 42);
    groves.push({ cx: 90, cz: 41, rx: 350, rz: 26, avoidR: 18, n: 165 });
  } else if (id === 'tokyo-tower') {
    paintOvalPark(95, 55, 190, 165);
    groves.push({ cx: 95, cz: 55, rx: 175, rz: 150, avoidR: 46, n: 120 });
  }

  const trunkPts = [];
  const crownPts = [];
  let seed = 42;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const g of groves) {
    for (let k = 0; k < g.n; k++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd());
      const px = g.cx + Math.cos(a) * g.rx * r;
      const pz = g.cz + Math.sin(a) * g.rz * r;
      if (Math.hypot(px - g.cx, pz - g.cz) < g.avoidR) continue;
      const gy = groundAt(px, pz, -99);
      if (gy < minTreeY) continue;
      const sc = 0.72 + rnd() * 0.65;
      trunkPts.push([px, gy, pz, sc, rnd() * Math.PI * 2]);
      crownPts.push([px, gy + 5.2 * sc, pz, sc, rnd()]);
    }
  }
  const parkBarkMat = new THREE.MeshStandardMaterial({ name: 'JpParkBark', color: 0x563b2d, roughness: 0.94 });
  const parkLeafMat = new THREE.MeshStandardMaterial({ name: 'JpParkLeaf', color: 0xffffff, roughness: 0.88 });
  if (trunkPts.length > 0) {
    const tG = new THREE.CylinderGeometry(0.24, 0.42, 5.5, 6);
    tG.translate(0, 2.75, 0);
    const tI = new THREE.InstancedMesh(tG, parkBarkMat, trunkPts.length);
    tI.name = `JpParkTrunks_${id}`;
    const c1 = new THREE.SphereGeometry(2.6, 8, 6); c1.scale(1.1, 0.72, 1.0);
    const c2 = new THREE.SphereGeometry(1.9, 7, 5); c2.scale(1.0, 0.75, 1.0); c2.translate(1.0, 0.8, 0.7);
    const cG = mergeGeometries([c1, c2]);
    cG.computeVertexNormals();
    const cI = new THREE.InstancedMesh(cG, parkLeafMat, crownPts.length);
    cI.name = `JpParkLeaves_${id}`;
    cI.castShadow = !LITE;
    cI.receiveShadow = true;
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    const hasSakura = id === 'jp-osaka-castle' || id === 'jp-himeji-castle' || id === 'tokyo-tower';
    for (let i = 0; i < trunkPts.length; i++) {
      const [px, py, pz, sc, yaw] = trunkPts[i];
      d.position.set(px, py - 0.2, pz);
      d.rotation.set(0, yaw, 0);
      d.scale.setScalar(sc);
      d.updateMatrix();
      tI.setMatrixAt(i, d.matrix);
      const [, cy, , csc, tv] = crownPts[i];
      d.position.set(px, cy, pz);
      d.updateMatrix();
      cI.setMatrixAt(i, d.matrix);
      if (hasSakura && tv > 0.78) col.setRGB(0.84, 0.62, 0.68); // 은은한 봄 벚꽃 수종 변주
      else col.setRGB(0.18 + tv * 0.10, 0.34 + (1 - tv) * 0.08, 0.14 + tv * 0.05);
      cI.setColorAt(i, col);
    }
    tI.instanceMatrix.needsUpdate = true;
    cI.instanceMatrix.needsUpdate = true;
    if (cI.instanceColor) cI.instanceColor.needsUpdate = true;
    root.add(tI, cI);
  }

  // 3) 시부야 스크램블 횡단보도(GLB 중심 0,0) + QFront 및 삿포로 오도리공원 잔디·TV탑 디지털 시계
  const B = {};
  const clockTex = id === 'jp-sapporo-odori' ? makeClockTex() : null;
  const deckGlowMat = new THREE.MeshStandardMaterial({
    name: 'JpHeroNeon',
    color: clockTex ? 0xdfffe8 : 0xe2e8f0,
    map: clockTex || glassTex,
    roughness: 0.28,
    emissive: clockTex ? 0x10b981 : 0xffe4a0,
    emissiveMap: clockTex || null,
    emissiveIntensity: clockTex ? 0.55 : 0,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ name: 'JpCrosswalk', color: 0xe2e6ec, roughness: 0.72, emissive: 0x94a3b8, emissiveIntensity: 0 });
  const lawnMat = new THREE.MeshStandardMaterial({ name: 'OdoriParkLawn', color: 0x2f5a2d, roughness: 0.94 });
  if (id === 'jp-tokyo-shibuya') {
    // Scramble 교차로는 (-18..+18, -18..+18) 중앙 광장에 위치 (QFront 전광판은 GLB JpShibuyaNeon 활용)
    const gy = groundAt(0, 0, 14.0) + 0.18;
    for (const [ang, len] of [[0.18, 38], [-1.36, 36], [0.94, 44], [-0.60, 42]]) {
      for (let s = -4; s <= 4; s++) {
        addBoxUV(B, 'stripe', 1.6, 0.14, len, Math.cos(ang) * (s * 3.0), gy, Math.sin(ang) * (s * 3.0), -ang, 0, 0, 0.1);
      }
    }
  } else if (id === 'jp-sapporo-odori') {
    for (let bx = -240; bx <= 360; bx += 72) {
      const ly = groundAt(bx, 41, 14.0);
      if (ly >= -3.5) addBoxUV(B, 'lawn', 64, 0.36, 30, bx, ly + 0.32, 41, 0, 0, 0, 0.04);
    }
    const towerGround = groundAt(440, 41, 14.0);
    if (towerGround >= -3.5) addBoxUV(B, 'lawn', 44, 0.32, 34, 440, towerGround + 0.28, 41, 0, 0, 0, 0.05);
    const gy = groundAt(440, 41, 14.0);
    for (const dir of [-1, 1]) {
      addBoxUV(B, 'neon', 1.6, 5.4, 11.2, 440 + dir * 8.2, gy + 79, 41, 0, 0, 0, 0.1);
      addBoxUV(B, 'neon', 11.2, 5.4, 1.6, 440, gy + 79, 41 + dir * 8.2, 0, 0, 0, 0.1);
    }
    addBoxUV(B, 'deckGlowGlass', 19.6, 9.6, 19.6, 440, gy + 92, 41, 0, 0, 0, 0.06);
  }
  const deckGlassMat = new THREE.MeshStandardMaterial({ name: 'SapporoDeckGlass', color: 0x3b5870, map: glassTex, roughness: 0.14, metalness: 0.6, envMap: env, emissive: 0xffd890, emissiveIntensity: 0 });
  flushBucketsUV(root, B, { stripe: stripeMat, neon: deckGlowMat, deckGlowGlass: deckGlassMat, lawn: lawnMat }, `JapanAccent_${id}`);

  function setNight(b) {
    const lit = THREE.MathUtils.smoothstep(b, 0.25, 0.88);
    parkLeafMat.color.setHex(0xffffff).lerp(new THREE.Color(0x283236), THREE.MathUtils.smoothstep(b, 0.32, 0.90) * 0.78);
    lawnMat.color.setHex(0x2f5a2d).lerp(new THREE.Color(0x132215), THREE.MathUtils.smoothstep(b, 0.32, 0.90) * 0.72);
    deckGlowMat.emissiveIntensity = clockTex ? (0.55 + 0.75 * lit) : (1.05 * lit);
    stripeMat.emissiveIntensity = 0.22 * lit;
    deckGlassMat.emissiveIntensity = 0.85 * lit;
  }
  setNight(0);
  return { root, setNight };
}
