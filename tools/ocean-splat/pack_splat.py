"""산호초 가우시안 스플랫(.ply) → 바다에 얹을 작은 묶음(.bin.gz)

쓰는 법: python -I tools/ocean-splat/pack_splat.py <lod2.ply> <out.bin.gz>
원본: Soneva Coral Reef Time-Series Photogrammetry (Soneva CSM · Wildflow), CC BY 4.0
      https://huggingface.co/datasets/wildflow/soneva-corals  (maldives_soneva_ootbm_20251007/splats/ply/lod2.ply)

바꾼 점: 위쪽을 +Y 로 돌림, 비탈을 펴서 바닥 높이를 0 으로 맞춤, 떠다니는 점·흐린 점 제거,
        가장자리를 옅게, 보는 방향에 따른 색 변화(SH 1~3차) 버림, 
        색 얼룩·바늘 모양 점을 부드럽게 하고, 물빛이 덜 끼게 보정.

파일: 'SPL1', u32 n, u32 grid, f32 half, f32 lo[3], f32 span[3], u8 height[grid*grid](1 = 2cm, 255 = 산호초 밖)
      이어서 묶음별로 u16 x·y·z, u8 크기 3, u8 rgb, u8 투명도, u8 회전 xyz (w >= 0)
"""
import gzip
import site
import struct
import sys

sys.path.append(site.getusersitepackages())
import numpy as np

src, out = sys.argv[1:3]
raw = open(src, 'rb').read()
at = raw.index(b'end_header\n') + 11
head = raw[:at].decode().split('\n')
n = [int(l.split()[2]) for l in head if l.startswith('element vertex')][0]
v = np.frombuffer(raw, np.dtype([(l.split()[2], '<f4') for l in head if l.startswith('property')]), n, at)
col = lambda *k: np.stack([v[i] for i in k], 1).astype('f8')

P = col('x', 'y', 'z')
S = np.exp(col('scale_0', 'scale_1', 'scale_2'))
A = 1 / (1 + np.exp(-v['opacity'].astype('f8')))
Q = col('rot_0', 'rot_1', 'rot_2', 'rot_3')
Q /= np.linalg.norm(Q, axis=1, keepdims=True)
C = 0.5 + 0.28209479 * col('f_dc_0', 'f_dc_1', 'f_dc_2')

# z 위 → y 위: (x, y, z) → (x, z, -y), 회전은 x축 -90도를 앞에 곱함
P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
h = np.sqrt(0.5)
w, x, y, z = Q.T
Q = np.stack([h * (w + x), h * (x - w), h * (y + z), h * (z - y)], 1)

keep = (A > 0.06) & (S.max(1) < 0.16)
P, S, A, Q, C = P[keep], S[keep], A[keep], Q[keep], C[keep]
mid = (np.percentile(P[:, [0, 2]], 1, 0) + np.percentile(P[:, [0, 2]], 99, 0)) / 2
P[:, 0] -= mid[0]
P[:, 2] -= mid[1]

# 비탈 펴기: 0.5m 칸마다 낮은 쪽 높이에 완만한 면(2차식)을 맞춰 뺌
ci = np.floor(P[:, 0] / 0.5).astype(int)
cj = np.floor(P[:, 2] / 0.5).astype(int)
rows = []
for key in set(zip(ci, cj)):
    m = (ci == key[0]) & (cj == key[1]) & (A > 0.5)
    if m.sum() > 150:
        rows.append((key[0] * 0.5 + 0.25, key[1] * 0.5 + 0.25, np.percentile(P[m, 1], 12)))
rows = np.array(rows)
terms = lambda a, b: np.stack([np.ones_like(a), a, b, a * a, a * b, b * b], 1)
good = np.ones(len(rows), bool)
for _ in range(4):
    k = np.linalg.lstsq(terms(*rows[good, :2].T), rows[good, 2], rcond=None)[0]
    good = np.abs(rows[:, 2] - terms(*rows[:, :2].T) @ k) < 0.3
P[:, 1] -= terms(P[:, 0], P[:, 2]) @ k

# 산호초 높이 칸: 부딪힘(다이버·물고기)과 가장자리 옅게 하기에 씀
G, HALF = 48, 4.8
cell = 2 * HALF / G
gi = np.clip(((P[:, 0] + HALF) / cell).astype(int), 0, G - 1)
gj = np.clip(((P[:, 2] + HALF) / cell).astype(int), 0, G - 1)
flat = gj * G + gi
solid = (A > 0.5) & (P[:, 1] > -0.5) & (P[:, 1] < 2)
cnt = np.bincount(flat[solid], minlength=G * G)
inside = cnt > 12
top = np.zeros(G * G)
for c in np.nonzero(inside)[0]:
    top[c] = np.percentile(P[solid & (flat == c), 1], 96)
# 가장자리까지 거리
cx = (np.arange(G) + 0.5) * cell - HALF
gx, gz = np.meshgrid(cx, cx)
outside = np.stack([gx.ravel()[~inside], gz.ravel()[~inside]], 1)
edge = np.full(len(P), 9.0)
for s in range(0, len(P), 4000):
    d = P[s:s + 4000, None, [0, 2]] - outside[None]
    edge[s:s + 4000] = np.sqrt((d * d).sum(2).min(1))
fade = np.clip((edge - 0.12) / 0.65, 0, 1)
fade = fade * fade * (3 - 2 * fade)
noise = np.random.default_rng(1).random(len(P))
keep = inside[flat] & (P[:, 1] < top[flat] + 0.12) & (P[:, 1] > -0.45) & (fade > noise * 0.8) & ((fade > 0.98) | (S.max(1) < 0.032))
P, S, A, Q, C, fade = P[keep], S[keep], A[keep] * np.minimum(1, fade[keep] * 1.5), Q[keep], C[keep], fade[keep]
P[:, 1] -= (1 - fade) * 0.15

# 무지갯빛 지우기: 이웃한 점끼리 서로 반대 색으로 상쇄하던 것을 밝기는 그대로 두고 색기만 이웃 평균으로 (칸을 어긋나게 세 번)
lum = C.mean(1, keepdims=True)
chroma = C - lum
weight = A * S.max(1) * np.sort(S, 1)[:, 1]
soft = np.zeros_like(C)
for step, size in enumerate((0.03, 0.04, 0.05)):
    g = np.floor(P / size + step * 0.37).astype('i8')
    _, inv = np.unique(g[:, 0] * 4000037 + g[:, 1] * 2003 + g[:, 2], return_inverse=True)
    tot = np.bincount(inv, weight)
    for a in range(3):
        soft[:, a] += (np.bincount(inv, chroma[:, a] * weight) / tot)[inv] / 3
before = chroma.std()
C = np.clip(lum, 0.02, 0.98) + soft * 1.1 + np.clip(chroma - soft, -0.02, 0.02)

# 붓자국 줄이기: 바늘처럼 긴 점은 길이를 줄이고 폭을 조금 키움
order = np.argsort(S, 1)
r = np.arange(len(S))
long, midw = S[r, order[:, 2]], S[r, order[:, 1]]
over = np.maximum(long / (midw * 2.6), 1)
S[r, order[:, 2]] = long / over ** 0.75
S[r, order[:, 1]] = midw * over ** 0.25

# 물빛 보정: 산호 사이 바닥(밝은 모래)을 우리 바다 모래색에 맞춤
lum = C.mean(1)
sand = (P[:, 1] < 0.08) & (lum > np.percentile(lum, 60)) & (lum < 0.95)
gain = np.median(C[sand], 0)
gain = gain.mean() / gain * np.array([1.04, 1.01, 0.95])
C = np.clip(C * gain, 0, 1)
print(f'chroma std {before:.3f} -> {(C - C.mean(1, keepdims=True)).std():.3f}')

if len(sys.argv) > 3:  # 다듬은 점을 그대로 저장 (bake_mounds.py 가 씀)
    np.savez(sys.argv[3], P=P, S=S, A=A, Q=Q, C=C)

# 가까운 것끼리 이어 놓으면 압축이 잘 됨 (모턴 순서)
lo, span = P.min(0), np.ptp(P, 0)
U = np.round((P - lo) / span * 65535).astype('<u2')
code = np.zeros(len(P), 'u8')
for b in range(10):
    for a in range(3):
        code |= ((U[:, a].astype('u8') >> (6 + b)) & 1) << np.uint64(3 * b + a)
o = np.argsort(code)
U, S, A, Q, C = U[o], S[o], A[o], Q[o], C[o]
Q[Q[:, 0] < 0] *= -1
u8 = lambda a: np.clip(np.round(a), 0, 255).astype('u1')
hgt = np.where(inside, np.clip(np.round(top / 0.02), 0, 254), 255).astype('u1')
body = struct.pack('<4sII7f', b'SPL1', len(P), G, HALF, *lo, *span) + hgt.tobytes()
for plane in (U, u8((np.log(S) + 9) / 9 * 255), u8(C * 255), u8(A * 255)[:, None], u8((Q[:, 1:] * 0.5 + 0.5) * 255)):
    for a in range(plane.shape[1]):
        body += plane[:, a].tobytes()
open(out, 'wb').write(gzip.compress(body, 9, mtime=0))
print(f'{n} -> {len(P)} splats, {len(open(out, "rb").read()) / 1e6:.2f} MB, span {span.round(2)}, lo {lo.round(2)}, gain {gain.round(2)}, top max {top.max():.2f}')
