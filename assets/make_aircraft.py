# -*- coding: utf-8 -*-
"""Generates the generic example aircraft: python make_aircraft.py [output.bin]   (needs numpy)
It is not a copy of a real aircraft. Write your own model in the same format and the engine will draw it.

.bin format: uint32 vertex count, uint32 index count, then per vertex int16 x,y,z (1 unit = 0.04 mm),
int8 normal x,y,z, uint8 part; then uint16 triangle indices. Axes: X forward, Y left, Z up, metres.
Parts: 0 fuselage, 1 wing, 2 horizontal tail, 3 vertical tail, 4 spinner.
Hinge positions are fixed in scene3d.js: aileron x<-0.12 and 0.42<|y|<0.74; elevator x<-0.90; rudder x<-0.90, z>0.06."""
import pathlib, struct, sys
import numpy as np

P, N, K, F = [], [], [], []


def grid(p, part):
    """Splits a p[i,j,3] point grid into triangles and computes normals from the surface."""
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
    # merge normals along the seam, where the first and last columns coincide
    n = n.reshape(a, b, 3)
    if np.allclose(p[:, 0], p[:, -1]):
        n[:, 0] = n[:, -1] = n[:, 0] + n[:, -1]
    n = n.reshape(-1, 3)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    P.append(v); N.append(n); K.append(np.full(len(v), part, np.uint8)); F.append(f + o)


def revolve(x, r, part, dome=lambda x: 0 * x, squash=1.12):
    """Body of revolution around the long axis; dome raises the upper half."""
    t = np.linspace(0, 2 * np.pi, 49)
    y, z = np.cos(t), np.sin(t)
    grid(np.stack([np.repeat(x[:, None], 49, 1), r[:, None] * y, r[:, None] * squash * z + dome(x)[:, None] * np.clip(z, 0, 1) ** 2], 2), part)


def section(thickness, camber, n=36):
    """NACA 4-digit section, starting at the trailing edge and going around (chord = 1)."""
    x = (1 - np.cos(np.linspace(0, np.pi, n))) / 2
    y = 5 * thickness * (.2969 * np.sqrt(x) - .1260 * x - .3516 * x**2 + .2843 * x**3 - .1036 * x**4)
    c = np.where(x < .4, camber / .16 * (.8 * x - x**2), camber / .36 * (.2 + .8 * x - x**2))
    return np.r_[x[::-1], x[1:]], np.r_[(c + y)[::-1], (c - y)[1:]]


def surface(s, lead, trail, thickness, camber, place, part):
    """s: span stations; place(s, x, h) -> point. Tips are rounded and closed."""
    px, ph = section(thickness, camber)
    rows = []
    for k, u in enumerate(s):
        le, te = lead(u), trail(u)
        e = 1.0
        d = abs(s[-1]) - abs(u)
        if d < .03:
            e = np.sqrt(max(0, 1 - (1 - d / .03) ** 2))
        v = le - te
        rows.append(np.array([place(u, le - a * v, h * v * e) for a, h in zip(px, ph)]))
    grid(np.array(rows), part)


mix = lambda a, b, u: a + (b - a) * u
stations = lambda end: np.r_[np.linspace(0, end - .03, 26), end - .03 * (1 - np.sin(np.linspace(0, np.pi / 2, 9)))[1:]]

# fuselage
xs = np.array([.625, .60, .50, .30, .05, -.20, -.50, -.80, -1.00, -1.03])
rs = np.array([.036, .046, .066, .080, .080, .068, .044, .027, .017, .001])
x = np.linspace(.625, -1.03, 150)
r = np.interp(-x, -xs, rs)
for _ in range(6):
    r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
revolve(x, r, 0, dome=lambda x: .040 * np.exp(-((x - .20) / .13) ** 2))
t = np.linspace(0, 1, 16)
revolve(.72 - .10 * t, .036 * np.sqrt(1 - (1 - t) ** 2) + 1e-5, 4, squash=1)

for y in (1, -1):
    surface(stations(.88), lambda u: mix(.150, .060, u / .88), lambda u: -.200, .125, .022,
          lambda u, a, h: (a, y * u, .088 + u * .045 + h), 1)
    surface(stations(.30), lambda u: mix(-.780, -.830, u / .30), lambda u: -.985, .09, 0,
          lambda u, a, h: (a, y * u, .012 + h), 2)
surface(stations(.27), lambda u: mix(-.730, -.850, u / .27), lambda u: mix(-.985, -1.000, u / .27), .09, 0,
      lambda u, a, h: (a, h, .010 + u), 3)

p, n, k, f = np.vstack(P), np.vstack(N), np.concatenate(K), np.vstack(F)
assert len(p) < 65536 and np.abs(p).max() * 25000 < 32767
o = np.zeros(len(p), dtype=[("p", "<i2", 3), ("n", "i1", 3), ("k", "u1")])
o["p"], o["n"], o["k"] = np.round(p * 25000), np.round(n * 127), k
c = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).with_name("aircraft.bin")
c.write_bytes(struct.pack("<II", len(p), f.size) + o.tobytes() + f.astype("<u2").tobytes())
print(c.name, len(p), "vertices,", len(f), "triangles,", c.stat().st_size // 1024, "KB")
