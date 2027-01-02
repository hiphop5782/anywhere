"""Convert MIT mishig/monuments-de-paris eiffel-square.ksplat -> LSPL binary splat (.bin.gz)
aligned in ParisEiffelHero local meters (+Y up, base legs ~44m half-span, height ~330m).
Usage: python tools/landmark-splat/pack_ksplat_eiffel.py <in.ksplat> <out.bin.gz>
"""
import gzip
import os
import struct
import sys
import numpy as np


def pack_lspl(out_path, P, S, Q, RGBA, emit, N):
    n = len(P)
    lo = P.min(0).astype(np.float32)
    span = np.maximum(np.ptp(P, 0), 1e-3).astype(np.float32)
    U = np.clip(np.round((P - lo) / span * 65535.0), 0, 65535).astype('<u2')

    # Morton spatial sort improves gzip ratio dramatically
    code = np.zeros(n, dtype=np.uint64)
    for b in range(10):
        for a in range(3):
            code |= ((U[:, a].astype(np.uint64) >> (6 + b)) & np.uint64(1)) << np.uint64(3 * b + a)
    order = np.argsort(code)
    U, S, Q, RGBA, emit, N = U[order], S[order], Q[order], RGBA[order], emit[order], N[order]

    # Ensure positive scalar w in quaternion for 3-component packing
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

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    comp = gzip.compress(bytes(body), 9, mtime=0)
    with open(out_path, 'wb') as f:
        f.write(comp)
    print(f'Wrote {out_path}: {n} splats, {len(comp)/1e6:.2f} MB, span={span.round(1)}')


def main():
    src_path = sys.argv[1]
    out_path = sys.argv[2]
    buf = open(src_path, 'rb').read()
    n = struct.unpack_from('<I', buf, 16)[0]
    max_sec = struct.unpack_from('<I', buf, 4)[0]
    off = 4096
    bucket_size, bucket_count = struct.unpack_from('<II', buf, off + 8)
    bucket_block_size = struct.unpack_from('<f', buf, off + 16)[0]
    b_storage = struct.unpack_from('<H', buf, off + 20)[0]
    sr = struct.unpack_from('<I', buf, off + 24)[0] or 32767
    full_buckets, part_buckets = struct.unpack_from('<II', buf, off + 32)

    sec_base = 4096 + max_sec * 1024
    part_meta = part_buckets * 4
    buckets_base = sec_base + part_meta
    data_base = sec_base + b_storage * bucket_count + part_meta

    part_lens = np.frombuffer(buf, np.uint32, part_buckets, sec_base)
    buckets = np.frombuffer(buf, np.float32, bucket_count * 3, buckets_base).reshape(-1, 3)
    b_idx = np.empty(n, np.int32)
    full_tot = full_buckets * bucket_size
    b_idx[:full_tot] = np.arange(full_tot) // bucket_size
    cur = full_tot
    for k, plen in enumerate(part_lens):
        b_idx[cur:cur + plen] = full_buckets + k
        cur += plen

    rec = np.frombuffer(buf, np.uint8, n * 24, data_base).reshape(n, 24)
    c_u16 = rec[:, 0:6].view(np.uint16).reshape(n, 3).astype(np.float32)
    sf = (bucket_block_size * 0.5) / sr
    pos = (c_u16 - sr) * sf + buckets[b_idx]
    sc = rec[:, 6:12].view(np.float16).reshape(n, 3).astype(np.float32)
    rot = rec[:, 12:20].view(np.float16).reshape(n, 4).astype(np.float32)
    col = rec[:, 20:24].copy()

    # Rotate 180 deg around X so +Y points UP (from OpenCV -Y up)
    pos[:, 1] = -pos[:, 1]
    pos[:, 2] = -pos[:, 2]
    # Multiply left by q_rx180 = (0, 1, 0, 0): (-x, w, -z, y)
    w, x, y, z = rot[:, 0], rot[:, 1], rot[:, 2], rot[:, 3]
    rot = np.stack([-x, w, -z, y], axis=1)
    norm_q = np.linalg.norm(rot, axis=1, keepdims=True)
    rot = rot / np.maximum(norm_q, 1e-6)

    # Center tower footprint & crop out outer diorama hedges/stone plinth
    r_raw = np.hypot(pos[:, 0], pos[:, 2])
    tower_core = (pos[:, 1] > -0.26) & (pos[:, 1] < 0.45) & (r_raw < 0.165) & (col[:, 3] >= 36)
    cx = float(np.median(pos[tower_core & (pos[:, 1] > 0.0), 0]))
    cz = float(np.median(pos[tower_core & (pos[:, 1] > 0.0), 2]))
    pos[:, 0] -= cx
    pos[:, 2] -= cz

    r_xz = np.hypot(pos[:, 0], pos[:, 2])
    # Keep tower ironwork + immediate four masonry leg plinths above ground floor, trimming hazy outliers
    keep = (pos[:, 1] >= -0.302) & (pos[:, 1] <= 0.45) & (r_xz <= 0.162) & (col[:, 3] >= 68)
    # Trim fuzzy low ground haze just outside the 4 pier pads
    pier_zone = (np.abs(np.abs(pos[:, 0]) - 0.095) < 0.055) & (np.abs(np.abs(pos[:, 2]) - 0.095) < 0.055)
    keep &= ((pos[:, 1] > -0.265) | pier_zone)

    P = pos[keep]
    S = np.clip(sc[keep], 1e-4, 0.03)
    Q = rot[keep]
    RGBA = col[keep]

    # Shift floor to y=0 and normalize height to 330m matching ParisEiffelHero
    y_floor = float(np.percentile(P[:, 1], 0.5))
    y_top = float(np.percentile(P[:, 1], 99.92))
    scale = 330.0 / max(0.1, y_top - y_floor)
    P[:, 1] -= y_floor
    P *= scale
    S *= scale
    S = np.clip(S, 0.04, 1.35)
    P[:, 1] = np.maximum(P[:, 1], 0.0)

    # Restore rich French wrought-iron bronze pigment (prevent daytime highlight washout/bloom)
    rgb = RGBA[:, :3].astype(np.float32) / 255.0
    rgb = np.clip(rgb * 0.68, 0.02, 0.66)
    RGBA[:, :3] = np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)

    # Compute outward cylinder-radial surface normal approximation for crisp sun shading
    nr = np.hypot(P[:, 0], P[:, 2]) + 1e-4
    N = np.stack([P[:, 0] / nr * 0.92, np.full(len(P), 0.39, np.float32), P[:, 2] / nr * 0.92], axis=1)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-5)

    # Warm golden illumination emission at deck bands (55-64m, 113-122m, 275-290m) & warm iron uplight
    emit = np.full(len(P), 0.16, np.float32)
    h = P[:, 1]
    emit[(h > 53) & (h < 65)] = 0.85
    emit[(h > 111) & (h < 123)] = 0.88
    emit[(h > 274) & (h < 330)] = 0.92
    emit[(h < 45) & (h > 6)] = 0.36

    pack_lspl(out_path, P.astype(np.float32), S.astype(np.float32), Q.astype(np.float32), RGBA, emit, N.astype(np.float32))


if __name__ == '__main__':
    main()
