"""Blender 5.0 offline hero statue Gaussian Splat baker -> LSPL (.bin.gz)
Loads plaza-admiral.glb / plaza-king.glb + carved granite pedestals matching Ov_YiSunsin / Ov_Sejong
local coords, computes 16-ray BVHTree Ambient Occlusion + patina/granite grain, samples tight
tangential anisotropic elliptical Gaussian discs, and writes LSPL compressed .bin.gz files.

Usage: blender -b --factory-startup -P tools/landmark-splat/bake_statues.py
"""
import gzip
import math
import os
import struct
import sys
from pathlib import Path

import bpy
import bmesh
import numpy as np
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / 'src/assets/models'
OUT_DIR = ROOT / 'src/assets/splats/landmarks'


def pack_lspl(out_path, P, S, Q, RGBA, emit, N):
    n = len(P)
    lo = P.min(0).astype(np.float32)
    span = np.maximum(np.ptp(P, 0), 1e-3).astype(np.float32)
    U = np.clip(np.round((P - lo) / span * 65535.0), 0, 65535).astype('<u2')

    code = np.zeros(n, dtype=np.uint64)
    for b in range(10):
        for a in range(3):
            code |= ((U[:, a].astype(np.uint64) >> (6 + b)) & np.uint64(1)) << np.uint64(3 * b + a)
    order = np.argsort(code)
    U, S, Q, RGBA, emit, N = U[order], S[order], Q[order], RGBA[order], emit[order], N[order]

    flip = Q[:, 0] < 0
    Q[flip] *= -1.0

    u8 = lambda arr: np.clip(np.round(arr), 0, 255).astype(np.uint8)
    s_enc = u8((np.log(np.clip(S, 2e-4, 4.5)) + 8.5) / 10.0 * 255.0)
    q_enc = u8((Q[:, 1:4] * 0.5 + 0.5) * 255.0)
    n_enc = u8((N * 0.5 + 0.5) * 255.0)
    e_enc = u8(emit * 255.0)

    header = struct.pack('<4sII6f', b'LSPL', n, 1, *lo.tolist(), *span.tolist())
    body = bytearray(header)
    for col in range(3):
        body.extend(U[:, col].tobytes())
    for col in range(3):
        body.extend(s_enc[:, col].tobytes())
    for col in range(3):
        body.extend(q_enc[:, col].tobytes())
    for col in range(4):
        body.extend(RGBA[:, col].tobytes())
    body.extend(e_enc.tobytes())
    for col in range(3):
        body.extend(n_enc[:, col].tobytes())

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    comp = gzip.compress(bytes(body), 9, mtime=0)
    with open(out_path, 'wb') as f:
        f.write(comp)
    print(f'Wrote {out_path}: {n} splats, {len(comp)/1e6:.2f} MB, span={span.round(2)}')


def add_box(bm, w, h, d, cx, cy, cz, mat_idx):
    # Work in Three.js space (+Y up) -> convert to Blender (+Z up) via (x, -z, y)
    res = bmesh.ops.create_cube(bm, size=1.0)
    for v in res['verts']:
        tx = v.co.x * w + cx
        ty = v.co.y * h + cy
        tz = v.co.z * d + cz
        v.co.x, v.co.y, v.co.z = tx, -tz, ty
    for v in res['verts']:
        for f in v.link_faces:
            f.material_index = mat_idx


def add_frustum4(bm, half_bot, half_top, h, cy, mat_idx):
    zb, zt = cy - h * 0.5, cy + h * 0.5
    vb = [bm.verts.new((sx * half_bot, -(sz * half_bot), zb)) for sx, sz in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    vt = [bm.verts.new((sx * half_top, -(sz * half_top), zt)) for sx, sz in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    for i in range(4):
        ni = (i + 1) % 4
        f = bm.faces.new((vb[i], vb[ni], vt[ni], vt[i]))
        f.material_index = mat_idx
    bm.faces.new(vt).material_index = mat_idx
    bm.faces.new(vb[::-1]).material_index = mat_idx


def build_yi_pedestal(palette):
    bm = bmesh.new()
    # Granite & dark granite & bronze relief panels matching buildYiSunsinStatue() 0..9.55m
    add_box(bm, 6.2, 0.45, 6.2, 0, 0.22, 0, 0)
    add_box(bm, 5.6, 0.45, 5.6, 0, 0.67, 0, 1)
    add_box(bm, 5.1, 0.50, 5.1, 0, 1.15, 0, 0)
    add_frustum4(bm, 2.2, 1.95, 6.6, 1.4 + 3.3, 0)
    for f_i in range(4):
        ang = f_i * math.pi * 0.5
        px, pz = math.sin(ang) * 2.13, math.cos(ang) * 2.13
        w = 2.6 if f_i % 2 == 0 else 0.14
        d = 0.14 if f_i % 2 == 0 else 2.6
        add_box(bm, w, 2.0, d, px, 3.1, pz, 2)
        pw = 1.8 if f_i % 2 == 0 else 0.12
        pd = 0.12 if f_i % 2 == 0 else 1.8
        add_box(bm, pw, 2.3, pd, math.sin(ang) * 2.04, 6.1, math.cos(ang) * 2.04, 1)
    add_frustum4(bm, 1.95, 2.25, 0.35, 8.17, 0)
    add_frustum4(bm, 2.25, 2.30, 0.30, 8.50, 1)
    add_frustum4(bm, 2.30, 2.05, 0.35, 8.82, 0)
    add_frustum4(bm, 1.85, 1.85, 0.55, 9.27, 0)

    me = bpy.data.meshes.new('YiPedestal')
    bm.to_mesh(me)
    bm.free()
    for rgb, emit in palette:
        m = bpy.data.materials.new('PedMat')
        m.diffuse_color = (rgb[0], rgb[1], rgb[2], emit)
        me.materials.append(m)
    obj = bpy.data.objects.new('YiPedestal', me)
    bpy.context.collection.objects.link(obj)
    return obj


def build_sejong_pedestal(palette):
    bm = bmesh.new()
    # Matching buildSejongStatue() 0..4.2m wide Joseon stepped pedestal + relief + plaque
    add_box(bm, 14.6, 0.45, 13.8, 0, 0.22, 0, 0)
    add_box(bm, 13.2, 0.45, 12.4, 0, 0.67, 0, 1)
    add_box(bm, 11.2, 2.50, 9.8, 0, 2.15, 0, 0)
    add_box(bm, 4.4, 1.35, 0.14, 0, 2.2, 4.94, 3)  # gold nameplate
    for s in (-1, 1):
        add_box(bm, 0.14, 1.6, 6.8, s * 5.63, 2.15, 0, 2)
    add_box(bm, 8.2, 1.6, 0.14, 0, 2.15, -4.94, 2)
    add_box(bm, 11.8, 0.40, 10.4, 0, 3.60, 0, 1)
    add_box(bm, 10.8, 0.40, 9.4, 0, 4.00, 0, 0)

    me = bpy.data.meshes.new('SejongPedestal')
    bm.to_mesh(me)
    bm.free()
    for rgb, emit in palette:
        m = bpy.data.materials.new('PedMat')
        m.diffuse_color = (rgb[0], rgb[1], rgb[2], emit)
        me.materials.append(m)
    obj = bpy.data.objects.new('SejongPedestal', me)
    bpy.context.collection.objects.link(obj)
    return obj


def sample_scene_to_splats(target_splats, seed, night_emit_scale=0.55):
    rng = np.random.default_rng(seed)
    depsgraph = bpy.context.evaluated_depsgraph_get()

    tris_v0, tris_v1, tris_v2, tris_n, tris_rgb, tris_emit, tris_area = [], [], [], [], [], [], []
    all_verts_bvh = []
    all_polys_bvh = []

    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        eval_obj = obj.evaluated_get(depsgraph)
        me = eval_obj.to_mesh()
        me.calc_loop_triangles()
        mw = obj.matrix_world
        base_v = len(all_verts_bvh)
        for v in me.vertices:
            w_co = mw @ v.co
            all_verts_bvh.append(w_co)

        mats = me.materials
        for tri in me.loop_triangles:
            i0, i1, i2 = tri.vertices[0], tri.vertices[1], tri.vertices[2]
            p0, p1, p2 = all_verts_bvh[base_v + i0], all_verts_bvh[base_v + i1], all_verts_bvh[base_v + i2]
            e1 = p1 - p0
            e2 = p2 - p0
            cr = e1.cross(e2)
            area = cr.length * 0.5
            if area < 1e-8:
                continue
            nrm = cr.normalized()
            all_polys_bvh.append((base_v + i0, base_v + i1, base_v + i2))

            # Color + emit lookup (linear -> sRGB approx for crisp shader playback)
            rgb = [0.55, 0.55, 0.52]
            emit_val = night_emit_scale
            if mats and tri.material_index < len(mats) and mats[tri.material_index]:
                mat = mats[tri.material_index]
                c = mat.diffuse_color
                # GLTF imports linear sRGB; convert linear->sRGB cleanly
                rgb = [max(0.0, min(1.0, c[k] ** (1.0 / 2.2))) for k in range(3)]
                if len(c) > 3 and c[3] < 0.99:
                    emit_val = float(c[3])
            tris_v0.append((p0.x, p0.y, p0.z))
            tris_v1.append((p1.x, p1.y, p1.z))
            tris_v2.append((p2.x, p2.y, p2.z))
            tris_n.append((nrm.x, nrm.y, nrm.z))
            tris_rgb.append(rgb)
            tris_emit.append(emit_val)
            tris_area.append(area)
        eval_obj.to_mesh_clear()

    bvh = BVHTree.FromPolygons(all_verts_bvh, all_polys_bvh, all_triangles=False)
    areas = np.array(tris_area, dtype=np.float64)
    total_area = areas.sum()
    probs = areas / total_area
    idx = rng.choice(len(areas), size=target_splats, p=probs)

    v0 = np.array(tris_v0, dtype=np.float32)[idx]
    v1 = np.array(tris_v1, dtype=np.float32)[idx]
    v2 = np.array(tris_v2, dtype=np.float32)[idx]
    nrm_b = np.array(tris_n, dtype=np.float32)[idx]
    col_b = np.array(tris_rgb, dtype=np.float32)[idx]
    emit_b = np.array(tris_emit, dtype=np.float32)[idx]

    r1 = np.sqrt(rng.random(target_splats, dtype=np.float32))[:, None]
    r2 = rng.random(target_splats, dtype=np.float32)[:, None]
    pos_b = (1.0 - r1) * v0 + r1 * (1.0 - r2) * v1 + r1 * r2 * v2

    # 12-direction hemisphere raycast AO via fast Blender BVHTree
    dirs = []
    phi_golden = math.pi * (3.0 - math.sqrt(5.0))
    for k in range(12):
        zz = 0.15 + 0.80 * (k / 11.0)
        rr = math.sqrt(max(0.0, 1.0 - zz * zz))
        th = phi_golden * k
        dirs.append((math.cos(th) * rr, math.sin(th) * rr, zz))

    ao = np.ones(target_splats, dtype=np.float32)
    for s_i in range(target_splats):
        p = Vector(pos_b[s_i])
        n = Vector(nrm_b[s_i])
        u = n.orthogonal().normalized()
        v = n.cross(u).normalized()
        occ = 0
        orig = p + n * 0.018
        for dx, dy, dz in dirs:
            rd = u * dx + v * dy + n * dz
            hit = bvh.ray_cast(orig, rd, 2.2)
            if hit[0] is not None:
                occ += 1
        ao[s_i] = 0.34 + 0.66 * (1.0 - occ / 12.0)

    # Convert Blender (+Z up) -> Three.js (+Y up): (x, y, z) -> (x, z, -y)
    P = np.stack([pos_b[:, 0], pos_b[:, 2], -pos_b[:, 1]], axis=1).astype(np.float32)
    N = np.stack([nrm_b[:, 0], nrm_b[:, 2], -nrm_b[:, 1]], axis=1).astype(np.float32)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-5)

    # Build orthonormal tangent quaternion aligned with surface normal N
    Q = np.zeros((target_splats, 4), dtype=np.float32)
    for i in range(target_splats):
        nv = Vector(N[i])
        ref = Vector((0, 1, 0)) if abs(nv.y) < 0.9 else Vector((1, 0, 0))
        tv = nv.cross(ref).normalized()
        bv = nv.cross(tv).normalized()
        # Rotation matrix columns = (tv, bv, nv)
        from mathutils import Matrix
        rm = Matrix((
            (tv.x, bv.x, nv.x),
            (tv.y, bv.y, nv.y),
            (tv.z, bv.z, nv.z),
        ))
        q = rm.to_quaternion()
        Q[i] = (q.w, q.x, q.y, q.z)

    # Spacing-adaptive crisp uniform tangent disc (area-weighted sampling already equalizes spatial density)
    avg_spacing = math.sqrt(total_area / target_splats)
    sig_t = np.full(target_splats, min(0.095, max(0.022, avg_spacing * 0.88)), dtype=np.float32)
    sig_n = sig_t * 0.14
    S = np.stack([sig_t, sig_t * rng.uniform(0.9, 1.1, target_splats), sig_n], axis=1).astype(np.float32)

    # Micro patina/stone grain modulation + AO shading
    grain = 1.0 + rng.normal(0.0, 0.055, (target_splats, 1)).astype(np.float32)
    shade = ao[:, None] * grain
    rgb_out = np.clip(col_b * shade, 0.02, 1.0)
    RGBA = np.empty((target_splats, 4), dtype=np.uint8)
    RGBA[:, :3] = np.clip(np.round(rgb_out * 255.0), 0, 255).astype(np.uint8)
    RGBA[:, 3] = 246

    return P, S, Q, RGBA, emit_b.astype(np.float32), N


def bake_one(glb_name, y_off, z_off, fig_scale, ped_fn, ped_pal, out_name, n_splats, seed):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(MODELS / glb_name))
    # GLB imported with export_yup=True has Blender root rotated; shift statue figure cleanly into Ov_* local frame
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH' and obj.parent is None:
            pass
    # Put all imported root objects under a parent Empty placed in Blender (+Z up -> Three.js (0, y_off, z_off))
    rig = bpy.data.objects.new('StatueRig', None)
    bpy.context.collection.objects.link(rig)
    for obj in list(bpy.context.scene.objects):
        if obj is not rig and obj.parent is None:
            obj.parent = rig
    rig.scale = (fig_scale, fig_scale, fig_scale)
    # Three.js (0, y_off, z_off) == Blender (0, -z_off, y_off)
    rig.location = (0.0, -z_off, y_off)

    ped_fn(ped_pal)
    bpy.context.view_layer.update()

    P, S, Q, RGBA, emit, N = sample_scene_to_splats(n_splats, seed)
    pack_lspl(OUT_DIR / out_name, P, S, Q, RGBA, emit, N)


def main():
    bake_one(
        'plaza-admiral.glb', 9.55, 0.0, 1.08,
        build_yi_pedestal,
        [
            ((0.84, 0.82, 0.78), 0.36),  # granite
            ((0.63, 0.61, 0.57), 0.36),  # graniteDark
            ((0.35, 0.43, 0.37), 0.55),  # bronze relief
        ],
        'seoul-yi-sunsin.bin.gz',
        78000,
        101,
    )
    bake_one(
        'plaza-king.glb', 4.20, -0.40, 1.27,
        build_sejong_pedestal,
        [
            ((0.81, 0.78, 0.72), 0.36),  # warm granite
            ((0.56, 0.53, 0.49), 0.36),  # grey granite
            ((0.76, 0.64, 0.38), 0.58),  # relief
            ((0.85, 0.71, 0.42), 0.78),  # front gold plaque
        ],
        'seoul-sejong.bin.gz',
        78000,
        202,
    )


if __name__ == '__main__':
    main()
