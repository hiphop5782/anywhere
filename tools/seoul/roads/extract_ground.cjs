// 서울 청크 GLB 에서 지형·도로·다리·건물 삼각형만 뽑아 바이너리로 저장 (도로망 굽기/검사용)
// node tools/seoul/roads/extract_ground.cjs <outDir>   (FILES='^kr-busan' 처럼 정규식을 주면 다른 도시도 뽑음)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const MODELS = path.join(ROOT, 'src/assets/models');
const Draco = require(path.join(ROOT, 'src/assets/draco/draco_decoder.js'));
const out = process.argv[2];
if (!out) throw new Error('usage: extract_ground.cjs <outDir>');
fs.mkdirSync(out, { recursive: true });
const KINDS = [['terrain', /Terrain/], ['roads', /(Roads|^Road.*)$/], ['bridges', /Bridges/], ['bldgs', /(Bldgs|Buildings)/], ['water', /Water/], ['granite', /Landmarks/]];
(async () => {
  const D = await Draco({ wasmBinary: fs.readFileSync(path.join(ROOT, 'src/assets/draco/draco_decoder.wasm')) });
  const files = fs.readdirSync(MODELS).filter((f) => (process.env.FILES ? new RegExp(process.env.FILES) : /^(city-|namsan-|seoul-tower|seoul-hanriver-bridges)/).test(f) && f.endsWith('.glb'));
  const man = {};
  for (const f of files) {
    const b = fs.readFileSync(path.join(MODELS, f));
    const jl = b.readUInt32LE(12);
    const j = JSON.parse(b.toString('utf8', 20, 20 + jl));
    const bin = 20 + jl + 8;
    const id = f.replace('.glb', '');
    man[id] = {};
    for (const n of j.nodes) {
      if (n.mesh === undefined) continue;
      const k = KINDS.find(([, re]) => re.test(n.name));
      if (!k) continue;
      if (n.translation || n.rotation || n.scale || n.matrix) { console.log('xform', id, n.name); continue; }
      for (const p of j.meshes[n.mesh].primitives) {
        const mat = j.materials[p.material]?.name || '';
        if (k[0] === 'bridges' && id !== 'seoul-hanriver-bridges' && mat !== 'BridgeDeck') continue;
        if (id === 'seoul-hanriver-bridges' && !/Asphalt|Concrete|Marking/.test(mat)) continue;
        const ext = p.extensions?.KHR_draco_mesh_compression;
        if (!ext) { console.log('nodraco', id, n.name); continue; }
        const bv = j.bufferViews[ext.bufferView];
        const off = bin + (bv.byteOffset || 0);
        const data = new Int8Array(b.buffer, b.byteOffset + off, bv.byteLength);
        const dec = new D.Decoder(), mesh = new D.Mesh();
        const st = dec.DecodeArrayToMesh(data, data.length, mesh);
        if (!st.ok()) throw new Error(st.error_msg());
        const nf = mesh.num_faces(), np = mesh.num_points();
        const ptr = D._malloc(nf * 12);
        dec.GetTrianglesUInt32Array(mesh, nf * 12, ptr);
        const idx = new Uint32Array(D.HEAPU8.buffer, ptr, nf * 3).slice();
        D._free(ptr);
        const at = dec.GetAttributeByUniqueId(mesh, ext.attributes.POSITION);
        const pp = D._malloc(np * 12);
        dec.GetAttributeDataArrayForAllPoints(mesh, at, D.DT_FLOAT32, np * 12, pp);
        const P = new Float32Array(D.HEAPU8.buffer, pp, np * 3).slice();
        D._free(pp);
        const tri = new Float32Array(nf * 9);
        for (let i = 0; i < nf * 3; i++) tri.set(P.subarray(idx[i] * 3, idx[i] * 3 + 3), i * 3);
        const key = id === 'seoul-hanriver-bridges' ? mat : k[0];
        if (k[0] === 'granite') { (man[id].landmarks ||= []).push(tri); if (mat !== 'GraniteLight') { D.destroy(mesh); D.destroy(dec); continue; } }
        (man[id][key] ||= []).push(tri);
        D.destroy(mesh); D.destroy(dec);
      }
    }
    for (const [k, arr] of Object.entries(man[id])) {
      const buf = Buffer.concat(arr.map((t) => Buffer.from(t.buffer, t.byteOffset, t.byteLength)));
      fs.writeFileSync(path.join(out, `${id}.${k}.f32`), buf);
      man[id][k] = buf.length / 36;
    }
  }
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(man, null, 1));
  console.log(files.length, 'files');
})();
