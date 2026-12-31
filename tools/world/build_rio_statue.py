# 구세주 예수상(높이 30m, 팔 벌린 너비 28m)을 거리함수로 조각해 표면 메시로 굽는다.  python build_rio_statue.py out.npz
# 좌표: y 위, +z 앞(동쪽을 봄), +x 상의 왼팔. 발밑 y=0, 정수리 y=30
import sys
import numpy as np

lerp = lambda y, P: np.interp(y, [p[0] for p in P], [p[1] for p in P])
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
smax = lambda a, b, k: -smin(-a, -b, k)
sstep = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ell(x, y, z, c, r):
    p = np.sqrt(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2); return (p - 1) * min(r)
def cap(x, y, z, a, b, r0, r1, sq=1.0):  # 굵기가 변하는 막대, sq<1 이면 앞뒤로 납작
    a, b = np.array(a, float), np.array(b, float); d = b - a
    t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d @ d), 0, 1)
    return np.sqrt((x - a[0] - t * d[0]) ** 2 + (y - a[1] - t * d[1]) ** 2 + ((z - a[2] - t * d[2]) / sq) ** 2) - (r0 + (r1 - r0) * t)
ridge = lambda t: 1 - np.abs(np.sin(t)) ** 0.75  # 골은 둥글고 마루가 선 주름

A = [(0, 3.2), (3, 2.95), (8, 2.65), (14, 2.5), (18, 2.6), (22, 2.85), (24.5, 2.75), (25.6, 2.0), (26.4, 1.05), (30, 0.9)]
B = [(0, 2.6), (3, 2.35), (8, 2.1), (14, 1.95), (18, 1.9), (22, 1.95), (24.5, 1.6), (25.6, 1.2), (26.4, 1.0), (30, 0.9)]

def body(x, y, z):
    a, b = lerp(y, A), lerp(y, B); p = 2.5
    r = (np.abs(x / a) ** p + np.abs(z / b) ** p) ** (1 / p); d = (r - 1) * np.minimum(a, b) * 0.95
    th = np.arctan2(x / a, z / b)
    # 겉옷(망토) 자락: 왼어깨에서 오른쪽 허리를 지나 무릎께로 도는 비스듬한 단
    hem = 9.2 + 2.6 * np.sin(th * 0.9 - 0.5) + 0.35 * np.sin(th * 7)
    over = sstep(y, hem - 0.10, hem + 0.16)
    low = sstep(y, 15, 2)
    d -= (1 - over) * (0.36 * ridge(th * 6.5 + 0.35 * np.sin(y * 0.28)) * (0.55 + 0.45 * low) - 0.12)
    # 망토 앞섶: 왼어깨로 모이는 빗주름
    dx, dy = x - 3.4, 25.5 - y; fan = np.arctan2(-dx, np.maximum(dy, 0.05))
    front = sstep(z, -0.6, 0.5)
    torso = over * sstep(y, 25.4, 22.5)
    d -= torso * front * 0.36 * ridge(fan * 11 + 0.25 * np.sin(y * 0.6)) * sstep(np.hypot(dx, dy), 1.0, 3.5)
    d -= torso * (1 - front) * 0.24 * ridge(th * 5.5)
    d -= over * 0.16
    d = np.maximum(d, np.maximum(-y, y - 26.6))
    # 목선과 가슴의 심장
    d = smin(d, cap(x, y, z, (0, 25.2, 0.05), (0, 27.0, 0.35), 1.12, 0.95), 0.5)
    hrt = np.minimum(ell(x, y, z, (-0.2, 22.75, 1.95), (0.34, 0.36, 0.3)), ell(x, y, z, (0.2, 22.75, 1.95), (0.34, 0.36, 0.3)))
    hrt = smin(hrt, ell(x, y, z, (0, 22.45, 1.95), (0.33, 0.5, 0.3)), 0.12)
    return smin(d, hrt, 0.08)

def sleeve(x, y, z):
    s = np.abs(x); t = np.clip((s - 1.6) / 9.6, 0, 1)
    top = 25.45 - 0.55 * t; bot = 20.3 + 1.75 * t ** 0.8 + 0.10 * np.sin(s * 1.5) * (1 - t)      # 어깨에서 소맷부리까지
    yc, hh = (top + bot) / 2, (top - bot) / 2; hz = 1.3 - 0.35 * t - 0.45 * sstep(y, yc, bot) * (1 - 0.5 * t)
    q = 2.6; r = (np.abs((y - yc) / hh) ** q + np.abs((z + 0.05) / hz) ** q) ** (1 / q); d = (r - 1) * np.minimum(hh, hz) * 0.9
    # 어깨에서 소맷부리 아래로 퍼지는 주름
    fan = np.arctan2(25.8 - y, s - 0.2 + 1e-6)
    d -= 0.22 * ridge(fan * 15) * sstep(s, 2.2, 4.2) * sstep(y, top - 0.1, top - 1.4) * (0.22 + 0.78 * sstep(y, bot + 0.1, bot + 1.5))
    d = smax(d, s - 11.25 - 0.12 * np.sin(y * 3), 0.10)
    hole = (np.abs((y - yc) / (hh - 0.28)) ** q + np.abs((z + 0.05) / np.maximum(hz - 0.26, 0.2)) ** q) ** (1 / q)
    d = smax(d, -np.maximum((hole - 1) * 0.7, 9.9 - s), 0.06)                                  # 소매 속
    return d

def hands(x, y, z):
    s = np.abs(x); y0 = 23.75
    d = cap(s, y, z, (8.6, 23.9, 0.0), (11.5, y0, 0.05), 0.82, 0.60, 0.85)
    d = smin(d, ell(s, y, z, (12.15, y0, 0.08), (0.95, 0.72, 0.36)), 0.25)
    for k, (dy, L) in enumerate([(0.50, 1.22), (0.18, 1.42), (-0.16, 1.34), (-0.48, 1.02)]):  # 손가락, 손바닥은 앞
        d = smin(d, cap(s, y, z, (12.65, y0 + dy, 0.08), (12.58 + L, y0 + dy * 1.12 - 0.03, 0.20), 0.195, 0.135), 0.07)
    d = smin(d, cap(s, y, z, (11.95, y0 + 0.45, 0.18), (12.75, y0 + 1.12, 0.34), 0.23, 0.15), 0.14)
    return d

def head(x, y, z):
    # 고개를 앞으로 살짝 숙임(14°)
    c = np.array([0, 27.0, 0.3]); a = np.radians(14); Y, Z = y - c[1], z - c[2]
    v, w = Y * np.cos(a) + Z * np.sin(a), -Y * np.sin(a) + Z * np.cos(a); u = x; s = np.abs(u)
    d = ell(u, v, w, (0, 1.72, 0.0), (1.06, 1.32, 1.24))                                       # 머리통
    d = smin(d, ell(u, v, w, (0, 0.92, 0.40), (0.80, 1.05, 0.80)), 0.30)                       # 얼굴 아래쪽
    d = smin(d, ell(s, v, w, (0.50, 1.18, 0.78), (0.30, 0.26, 0.24)), 0.22)                    # 광대
    d = smax(d, -ell(s, v, w, (0.42, 1.55, 1.36), (0.33, 0.19, 0.27)), 0.14)                   # 눈구멍
    d = smin(d, ell(s, v, w, (0.42, 1.52, 1.04), (0.24, 0.125, 0.13)), 0.05)                   # 감은 듯한 눈두덩
    d = smin(d, cap(s, v, w, (0.10, 1.76, 1.18), (0.74, 1.72, 0.88), 0.085, 0.06), 0.12)       # 눈썹뼈
    d = smin(d, cap(u, v, w, (0, 1.72, 1.17), (0, 1.12, 1.42), 0.10, 0.155), 0.10)             # 콧대
    d = smin(d, ell(s, v, w, (0.13, 1.08, 1.30), (0.11, 0.09, 0.12)), 0.06)
    d = smin(d, cap(s, v, w, (0.05, 0.90, 1.27), (0.44, 0.70, 1.02), 0.105, 0.07), 0.07)       # 콧수염
    d = smin(d, ell(u, v, w, (0, 0.735, 1.18), (0.24, 0.065, 0.12)), 0.04)                     # 입술
    beard = ell(u, v, w, (0, 0.22, 0.72), (0.70, 0.80, 0.60)) - 0.055 * ridge(u * 9 + 0.5 * np.sin(v * 5)) * sstep(v, 0.75, 0.3)
    d = smin(d, beard, 0.14)
    # 가운데 가르마, 어깨까지 물결치며 내려오는 머리칼
    wv = 0.07 * np.sin(v * 4.2 + 0.6)
    hair = ell(u, v, w, (0, 1.88, -0.20), (1.26, 1.32, 1.34))
    fall = cap(s, v, w, (0.98, 1.5, -0.10), (1.02, -0.85, -0.10), 0.40, 0.36, 1.45)
    back = ell(u, v, w, (0, 0.25, -0.70), (1.28, 1.9, 0.66))
    hair = smin(smin(hair, fall + wv, 0.28), back, 0.35)
    hair -= 0.075 * ridge(np.arctan2(s, 0.9 + np.maximum(v - 1.2, 0) * 0.7 - w * 0.35) * 15 + 0.5 * np.sin(v * 3)) - 0.02
    face = np.maximum(ell(u, v, w, (0, 1.12, 1.15), (0.84, 1.18, 0.95)), -9)                    # 얼굴 앞은 비움
    hair = smax(hair, -face, 0.10)
    return smin(d, hair, 0.05)

def mesh(f, lo, hi, h):  # 서피스 넷: 부호가 바뀌는 칸마다 꼭짓점 하나, 바뀌는 모서리마다 네모 하나
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]
    D = np.stack([f(*np.meshgrid(ax[0][i:i + 1], ax[1], ax[2], indexing='ij'))[0] for i in range(len(ax[0]))]).astype(np.float32)
    n = np.array(D.shape) - 1; I = D < 0; c = np.zeros(n, int); acc = np.zeros((*n, 3)); cnt = np.zeros(n)
    corner = lambda G, o: G[o[0]:o[0] + n[0], o[1]:o[1] + n[1], o[2]:o[2] + n[2]]
    O = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    for a in O:
        for q in range(3):
            if a[q]: continue
            b = list(a); b[q] = 1; da, db = corner(D, a), corner(D, b); m = corner(I, a) != corner(I, b)
            t = np.where(m, da / np.where(m, da - db, 1), 0); p = np.stack([np.full(n, float(v)) for v in a], -1); p[..., q] += t
            acc += p * m[..., None]; cnt += m
    on = cnt > 0; idx = -np.ones(n, int); idx[on] = np.arange(on.sum()); at = np.argwhere(on)
    V = (at + acc[on] / cnt[on][:, None]) * h + np.array([a[0] for a in ax]); Q = []
    for q in range(3):
        u, v = (q + 1) % 3, (q + 2) % 3; s0 = [slice(1, n[i]) for i in range(3)]; s0[q] = slice(0, n[q]); s1 = list(s0); s1[q] = slice(1, n[q] + 1)
        A0, A1 = I[tuple(s0)], I[tuple(s1)]
        for flip, m in ((False, A0 & ~A1), (True, ~A0 & A1)):
            e = np.argwhere(m); e += np.array([1 if i != q else 0 for i in range(3)])
            def g(du, dv):
                w = e.copy(); w[:, u] -= du; w[:, v] -= dv; return idx[w[:, 0], w[:, 1], w[:, 2]]
            f4 = np.stack([g(1, 1), g(0, 1), g(0, 0), g(1, 0)], 1); Q.append(f4[:, ::-1] if flip else f4)
    Q = np.concatenate(Q); Q = Q[(Q >= 0).all(1)]
    # 법선은 거리함수 기울기
    e = h * 0.35; N = np.stack([f(V[:, 0] + e * (i == 0), V[:, 1] + e * (i == 1), V[:, 2] + e * (i == 2)) - f(V[:, 0] - e * (i == 0), V[:, 1] - e * (i == 1), V[:, 2] - e * (i == 2)) for i in range(3)], 1)
    return V, Q, N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)

trunk = lambda x, y, z: smin(body(x, y, z), sleeve(x, y, z), 0.45)
if __name__ == '__main__':
    out = {}
    for name, f, lo, hi, h in [('body', trunk, (-11.6, -0.4, -3.2), (11.6, 27.2, 3.4), 0.19), ('head', head, (-2.1, 25.4, -2.2), (2.1, 30.6, 2.5), 0.075),
                               ('handL', hands, (10.2, 22.4, -1.1), (14.5, 25.4, 1.2), 0.085), ('handR', hands, (-14.5, 22.4, -1.1), (-10.2, 25.4, 1.2), 0.085)]:
        V, Q, N = mesh(f, lo, hi, h); out[name + 'V'], out[name + 'Q'], out[name + 'N'] = V, Q, N
        print(name, len(V), 'verts', len(Q), 'quads', V.min(0).round(2), V.max(0).round(2))
    np.savez(sys.argv[1], **out)
