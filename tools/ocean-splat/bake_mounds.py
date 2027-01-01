"""다듬은 산호초 점(pack_splat.py 의 .npz) → 거리별 산호 무더기 모델

쓰는 법: python tools/ocean-splat/bake_mounds.py <reef.npz> <out 폴더> [무더기 번호]
  번호를 주면 그 무더기만 구워 part 파일로 저장(여러 개를 동시에 돌리기 좋음), 'pack' 을 주면 합침

점 → 칸(1.2cm) → 겉껍질 아래를 채움 → 칸 크기를 달리해 4단계 표면 → 다섯 방향에서 그린 사진을 입힘
"""
import gzip
import json
import os
import struct
import sys

import cv2
import numpy as np
from scipy import ndimage as nd

npz, out, only = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else None)
COUNT, R, VOX = 6, 0.95, 0.012
STEPS = (0.018, 0.034, 0.068, 0.13)
TILE = 512
WIDE, LIFT = 2.5, -0.1  # 사진 한 장에 담는 너비와 가운데 높이: 모래에 묻히는 둘레까지 다 들어오게
os.makedirs(out, exist_ok=True)
# 보는 방향 다섯: 위, 그리고 비스듬한(약 40도) 네 방향
DIRS = [np.array([0, 1, 0.0])] + [np.array([np.cos(a) * 0.77, 0.64, np.sin(a) * 0.77]) for a in np.arange(4) * np.pi / 2 + np.pi / 4]
DIRS = [d / np.linalg.norm(d) for d in DIRS]


def frame(d):
    u = np.array([1.0, 0, 0]) if d[1] > 0.99 else np.cross([0, 1, 0], d)
    u /= np.linalg.norm(u)
    return u, np.cross(d, u)


def pick(P, A):
    """봉긋한 산호가 많은 자리 여섯 (서로 조금씩만 겹치게)"""
    cell = 0.1
    k = A > 0.5
    i, j = ((P[k, 0] + 5) / cell).astype(int), ((P[k, 2] + 5) / cell).astype(int)
    top = np.zeros((100, 100))
    np.maximum.at(top, (i, j), P[k, 1])
    seen = np.zeros((100, 100))
    np.add.at(seen, (i, j), 1)
    yy, xx = np.mgrid[-10:11, -10:11]
    disc = (xx * xx + yy * yy) * cell * cell < R * R
    score = nd.convolve(np.minimum(top, 0.6), disc * 1.0) - 2 * nd.convolve((seen < 5) * 1.0, disc * 1.0)
    got = []
    for f in np.argsort(-score, axis=None):
        a, b = np.unravel_index(f, score.shape)
        c = (a * cell - 4.95, b * cell - 4.95)
        if all(np.hypot(c[0] - g[0], c[1] - g[1]) > 1.45 for g in got):
            got.append(c)
        if len(got) == COUNT:
            return got
    return got


def surface(f, h, org):
    """표면 그물(surface nets): 0.5 를 지나는 칸마다 점 하나"""
    s = f > 0.5
    n = np.array(f.shape) - 1
    corner = [(a, b, c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]
    at = lambda v, o: v[o[0]:o[0] + n[0], o[1]:o[1] + n[1], o[2]:o[2] + n[2]]
    total = sum(at(s, o).astype(int) for o in corner)
    mix = (total > 0) & (total < 8)
    acc, cnt = np.zeros((*n, 3)), np.zeros(n)
    for a in corner:
        for ax in range(3):
            if a[ax]:
                continue
            b = list(a)
            b[ax] = 1
            fa, fb = at(f, a), at(f, b)
            cross = mix & ((fa > 0.5) != (fb > 0.5))
            t = np.where(cross, (0.5 - fa) / np.where(fa == fb, 1, fb - fa), 0)
            for k in range(3):
                acc[..., k] += np.where(cross, a[k] + (t if k == ax else 0), 0)
            cnt += cross
    ids = np.full(tuple(n), -1)
    w = np.argwhere(mix)
    ids[mix] = np.arange(len(w))
    V = (w + acc[mix] / cnt[mix][:, None]) * h + org
    tris = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3
        lo = [slice(None)] * 3
        hi = [slice(None)] * 3
        lo[ax], hi[ax] = slice(0, -1), slice(1, None)
        flip = s[tuple(lo)] != s[tuple(hi)]
        for e in np.argwhere(flip):
            if e[u] == 0 or e[v] == 0 or e[u] >= n[u] or e[v] >= n[v]:
                continue
            q = []
            for du, dv in ((-1, -1), (0, -1), (0, 0), (-1, 0)):
                c = e.copy()
                c[u] += du
                c[v] += dv
                q.append(ids[tuple(c)])
            if min(q) < 0:
                continue
            if not s[tuple(e)]:
                q.reverse()
            tris += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    return V, np.array(tris)


def paint(P, S, A, Q, C, d):
    """점들을 한 방향에서 평행하게 내려다본 그림 (먼 것부터 덧칠)"""
    u, v = frame(d)
    w, x, y, z = Q.T
    M = np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
                  2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], 1).reshape(-1, 3, 3) * S[:, None, :]
    k = TILE / (WIDE * R)
    mu, mv = (u @ M) * k, (v @ M) * k
    xx, yy, xy = (mu * mu).sum(1) + 0.2, (mv * mv).sum(1) + 0.2, (mu * mv).sum(1)
    cx, cy = P @ u * k + TILE / 2, (P - [0, LIFT, 0]) @ v * k + TILE / 2
    det = xx * yy - xy * xy
    img, cov = np.zeros((TILE, TILE, 3)), np.zeros((TILE, TILE))
    for i in np.argsort(P @ d):
        rx, ry = 2.6 * xx[i] ** 0.5, 2.6 * yy[i] ** 0.5
        x0, x1, y0, y1 = max(int(cx[i] - rx), 0), min(int(cx[i] + rx) + 2, TILE), max(int(cy[i] - ry), 0), min(int(cy[i] + ry) + 2, TILE)
        if x0 >= x1 or y0 >= y1:
            continue
        dx, dy = np.arange(x0, x1) + 0.5 - cx[i], (np.arange(y0, y1) + 0.5 - cy[i])[:, None]
        a = A[i] * np.exp(-0.5 * (yy[i] * dx * dx - 2 * xy[i] * dx * dy + xx[i] * dy * dy) / det[i])
        img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - a[..., None]) + C[i] * a[..., None]
        cov[y0:y1, x0:x1] = cov[y0:y1, x0:x1] * (1 - a) + a
    ok = cov > 0.6
    img = img / np.maximum(cov, 0.3)[..., None]
    far, near = nd.distance_transform_edt(~ok, return_indices=True)
    fill = img[near[0], near[1]]
    soft = np.clip((far - 3) / 8, 0, 1)[..., None]  # 사진이 없는 곳: 바로 옆은 이웃 색, 더 멀면 산호 평균색
    return np.clip(fill * (1 - soft) + np.median(img[ok], 0) * soft, 0, 1)


def bake(k, d):
    P, S, A, Q, C = (d[n] for n in 'PSAQC')
    c = pick(P, A)[k]
    P = P - [c[0], 0, c[1]]
    r = np.hypot(P[:, 0], P[:, 2]) / R
    m = (r < 1.12) & (S.max(1) < 0.06)
    P, S, A, Q, C, r = P[m].copy(), S[m], A[m], Q[m], C[m], r[m]
    e = np.maximum(0, r - 0.4) / 0.6
    P[:, 1] -= 0.04 + 0.45 * e * e  # 둘레는 모래에 묻음 (ocean-splat-worker.js 의 작은 무더기와 같은 모양)
    # 칸에 담기: 점마다 자기 모양대로 여러 번 찍음
    rng = np.random.default_rng(k)
    w, x, y, z = Q.T
    M = np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
                  2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], 1).reshape(-1, 3, 3)
    org = np.array([-1.15, -0.45, -1.15])
    dim = np.ceil(np.array([2.3, 1.45, 2.3]) / VOX).astype(int)
    occ = np.zeros(dim)
    good = A > 0.35
    for _ in range(14):
        g = rng.normal(size=(good.sum(), 3)) * S[good] * 1.1
        i = np.floor((P[good] + np.einsum('nij,nj->ni', M[good], g) - org) / VOX).astype(int)
        ok = ((i >= 0) & (i < dim)).all(1)
        np.add.at(occ, tuple(i[ok].T), A[good][ok])
    shell = nd.gaussian_filter(occ, 0.8) > 1.2
    lab, cnt = nd.label(shell, np.ones((3, 3, 3)))
    size = np.bincount(lab.ravel())
    shell &= size[lab] > 400  # 떠 있는 부스러기
    shell[:, : int(0.2 / VOX)] = True  # 땅속은 다 채움
    # 겉껍질 아래를 채워 속 빈 껍데기가 안 되게 (사진에 안 찍힌 밑면은 어차피 모래와 맞닿음)
    solid = np.flip(np.maximum.accumulate(np.flip(nd.binary_closing(shell, iterations=2) | shell, 1), 1), 1).astype('f4')
    tiles = [paint(P, S, A, Q, C, v) for v in DIRS]
    sheet = np.zeros((TILE * 2, TILE * 3, 3))
    for n, t in enumerate(tiles):
        sheet[n // 3 * TILE:(n // 3 + 1) * TILE, n % 3 * TILE:(n % 3 + 1) * TILE] = t
    cv2.imwrite(f'{out}/mound{k}.webp', (sheet[..., ::-1] * 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 82])
    lods, info = [], []
    for h in STEPS:
        g = nd.gaussian_filter(solid, max(0.7, h / VOX * 0.42))
        ax = [np.arange(0, (dim[a] - 1) * VOX, h) / VOX for a in range(3)]
        f = nd.map_coordinates(g, np.meshgrid(*ax, indexing='ij'), order=1)
        V, T = surface(f, h, org + VOX / 2)
        mid = V[T].mean(1)
        keep = (V[T][:, :, 1].max(1) > -0.06) & (np.hypot(mid[:, 0], mid[:, 2]) < R * 1.1)
        T, mid = T[keep], mid[keep]
        N = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        score = np.zeros((len(T), 5))
        for n, v in enumerate(DIRS):
            hid = np.zeros(len(T), bool)
            for s in np.arange(2.5 * VOX + h * 0.6, 0.9, VOX):
                i = np.floor((mid + N * h * 0.4 + v * s - org) / VOX).astype(int)
                ok = ((i >= 0) & (i < dim)).all(1)
                hid[ok] |= solid[tuple(i[ok].T)] > 0.5
            score[:, n] = N @ v - hid * 1.5 + (0.08 if n == 0 else 0)
        # 옆 삼각형과 같은 방향을 고르게 부드럽게 (이음매 줄이기)
        for _ in range(3):
            acc, c2 = np.zeros((len(V), 5)), np.zeros(len(V))
            for a in range(3):
                np.add.at(acc, T[:, a], score)
                np.add.at(c2, T[:, a], 1)
            score = 0.5 * score + 0.5 * (acc / np.maximum(c2, 1)[:, None])[T].mean(1)
        view = score.argmax(1)
        key, inv = np.unique(T.ravel() * 5 + np.repeat(view, 3), return_inverse=True)
        Vn, vw = V[key // 5], key % 5
        uv = np.zeros((len(Vn), 2))
        for n, v in enumerate(DIRS):
            a, b = frame(v)
            s = vw == n
            px = np.stack([Vn[s] @ a, (Vn[s] - [0, LIFT, 0]) @ b], 1) / (WIDE * R) + 0.5
            px = np.clip(px, 0.004, 0.996)
            uv[s] = (px + [n % 3, n // 3]) / [3, 2]
        lods.append((Vn, uv, inv.astype('u4')))
        info.append(len(T))
    hi = np.zeros((16, 16))
    V = lods[0][0]
    i = np.clip(((V[:, [0, 2]] / (2 * R) + 0.5) * 16).astype(int), 0, 15)
    np.maximum.at(hi, (i[:, 1], i[:, 0]), V[:, 1])
    np.savez(f'{out}/part{k}.npz', hi=hi, **{f'{n}{i}': a for i, l in enumerate(lods) for n, a in zip('vti', l)})
    print(k, 'center', np.round(c, 2), 'tris', info, 'top', hi.max().round(2), flush=True)


def pack():
    meta, blob = {'r': R, 'mounds': []}, b''
    for k in range(COUNT):
        with np.load(f'{out}/part{k}.npz') as z:
            d = dict(z)
        m = {'top': [round(float(x), 2) for x in d['hi'].ravel()], 'lods': []}
        for i in range(len(STEPS)):
            v = np.round(d[f'v{i}'] * 20000).astype('<i2')  # 0.05mm 단위, ±1.6m
            t = np.round(d[f't{i}'] * 65535).astype('<u2')
            ix = d[f'i{i}'].astype('<u4')
            m['lods'].append([len(blob), len(v), len(ix)])
            v4 = np.zeros((len(v), 4), '<i2')
            v4[:, :3] = v
            blob += v4.tobytes() + t.tobytes() + ix.tobytes()
        meta['mounds'].append(m)
        os.remove(f'{out}/part{k}.npz')
    j = json.dumps(meta, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    open(f'{out}/mounds.bin.gz', 'wb').write(gzip.compress(struct.pack('<4sI', b'MND1', len(j)) + j + blob, 9, mtime=0))
    print('mounds.bin.gz', os.path.getsize(f'{out}/mounds.bin.gz') // 1024, 'KB', [os.path.getsize(f'{out}/mound{k}.webp') // 1024 for k in range(COUNT)], 'KB')


if only == 'pack':
    pack()
else:
    bake(int(only), np.load(npz))
