# -*- coding: utf-8 -*-
"""Genel amaçlı örnek uçak modelini üretir: python ornek_ucak.py [cikti.bin]   (numpy gerekir)
Gerçek bir uçağın kopyası değildir. Kendi modelini aynı biçimde yazarsan motor onu da çizer.

.bin biçimi: uint32 nokta sayısı, uint32 indis sayısı, sonra her nokta için int16 x,y,z (1 birim = 0,04 mm),
int8 normal x,y,z, uint8 parça; ardından uint16 üçgen indisleri. Eksen: X ileri, Y sol, Z yukarı, metre.
Parça: 0 gövde, 1 kanat, 2 yatay kuyruk, 3 dikey kuyruk, 4 burun konisi.
Menteşe yerleri uc3b.js içinde sabittir: kanatçık x<-0,12 ve 0,42<|y|<0,74; elevatör x<-0,90; dümen x<-0,90, z>0,06."""
import pathlib, struct, sys
import numpy as np

P, N, K, F = [], [], [], []


def izgara(p, parca):
    """p[i,j,3] nokta ızgarasını üçgenlere böler, normalleri yüzeyden hesaplar."""
    a, b = p.shape[:2]
    o = sum(len(x) for x in P)
    i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing="ij")
    q = (i * b + j).ravel()
    f = np.concatenate([np.stack([q, q + 1, q + b], 1), np.stack([q + 1, q + b + 1, q + b], 1)])
    v = p.reshape(-1, 3)
    c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    n = np.zeros_like(v)
    for k in range(3):
        np.add.at(n, f[:, k], c)
    # dikiş yerinde (ilk ve son sütun aynı nokta) normalleri birleştir
    n = n.reshape(a, b, 3)
    if np.allclose(p[:, 0], p[:, -1]):
        n[:, 0] = n[:, -1] = n[:, 0] + n[:, -1]
    n = n.reshape(-1, 3)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    P.append(v); N.append(n); K.append(np.full(len(v), parca, np.uint8)); F.append(f + o)


def donel(x, r, parca, kubbe=lambda x: 0 * x, basik=1.12):
    """Boyuna eksen etrafında dönel gövde; kubbe üst yarıyı kabartır."""
    t = np.linspace(0, 2 * np.pi, 49)
    y, z = np.cos(t), np.sin(t)
    izgara(np.stack([np.repeat(x[:, None], 49, 1), r[:, None] * y, r[:, None] * basik * z + kubbe(x)[:, None] * np.clip(z, 0, 1) ** 2], 2), parca)


def profil(kalinlik, kambur, n=36):
    """NACA 4 haneli kesit, firar kenarından başlayıp dolaşır (veter = 1)."""
    x = (1 - np.cos(np.linspace(0, np.pi, n))) / 2
    y = 5 * kalinlik * (.2969 * np.sqrt(x) - .1260 * x - .3516 * x**2 + .2843 * x**3 - .1036 * x**4)
    c = np.where(x < .4, kambur / .16 * (.8 * x - x**2), kambur / .36 * (.2 + .8 * x - x**2))
    return np.r_[x[::-1], x[1:]], np.r_[(c + y)[::-1], (c - y)[1:]]


def yuzey(s, hucum, firar, kalinlik, kambur, yer, parca):
    """s: açıklık istasyonları; yer(s, x, h) -> nokta. Uçlar yuvarlatılıp kapanır."""
    px, ph = profil(kalinlik, kambur)
    sat = []
    for k, u in enumerate(s):
        le, te = hucum(u), firar(u)
        e = 1.0
        d = abs(s[-1]) - abs(u)
        if d < .03:
            e = np.sqrt(max(0, 1 - (1 - d / .03) ** 2))
        v = le - te
        sat.append(np.array([yer(u, le - a * v, h * v * e) for a, h in zip(px, ph)]))
    izgara(np.array(sat), parca)


kar = lambda a, b, u: a + (b - a) * u
uclu = lambda son: np.r_[np.linspace(0, son - .03, 26), son - .03 * (1 - np.sin(np.linspace(0, np.pi / 2, 9)))[1:]]

# gövde
xs = np.array([.625, .60, .50, .30, .05, -.20, -.50, -.80, -1.00, -1.03])
rs = np.array([.036, .046, .066, .080, .080, .068, .044, .027, .017, .001])
x = np.linspace(.625, -1.03, 150)
r = np.interp(-x, -xs, rs)
for _ in range(6):
    r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
donel(x, r, 0, kubbe=lambda x: .040 * np.exp(-((x - .20) / .13) ** 2))
t = np.linspace(0, 1, 16)
donel(.72 - .10 * t, .036 * np.sqrt(1 - (1 - t) ** 2) + 1e-5, 4, basik=1)

for y in (1, -1):
    yuzey(uclu(.88), lambda u: kar(.150, .060, u / .88), lambda u: -.200, .125, .022,
          lambda u, a, h: (a, y * u, .088 + u * .045 + h), 1)
    yuzey(uclu(.30), lambda u: kar(-.780, -.830, u / .30), lambda u: -.985, .09, 0,
          lambda u, a, h: (a, y * u, .012 + h), 2)
yuzey(uclu(.27), lambda u: kar(-.730, -.850, u / .27), lambda u: kar(-.985, -1.000, u / .27), .09, 0,
      lambda u, a, h: (a, h, .010 + u), 3)

p, n, k, f = np.vstack(P), np.vstack(N), np.concatenate(K), np.vstack(F)
assert len(p) < 65536 and np.abs(p).max() * 25000 < 32767
o = np.zeros(len(p), dtype=[("p", "<i2", 3), ("n", "i1", 3), ("k", "u1")])
o["p"], o["n"], o["k"] = np.round(p * 25000), np.round(n * 127), k
c = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).with_name("ornek_ucak.bin")
c.write_bytes(struct.pack("<II", len(p), f.size) + o.tobytes() + f.astype("<u2").tobytes())
print(c.name, len(p), "nokta,", len(f), "üçgen,", c.stat().st_size // 1024, "KB")
