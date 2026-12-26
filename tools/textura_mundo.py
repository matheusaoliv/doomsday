"""Textura própria do Battleworld (equiretangular 2:1) a partir de data/dominios.json.
Cada domínio = região de Voronoi esférica em volta do seu ponto; mar entre as regiões (ruído); costuras brilhantes.
Saída: assets/img/battleworld/mundo-cor.png (cor), mundo-id.png (id do domínio no canal R, para o toque no mapa).
Rodar:  python3 tools/textura_mundo.py [largura]
"""
import json, math, os, sys
import numpy as np
from PIL import Image

W = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
H = W // 2
doms = [d for d in json.load(open("data/dominios.json"))["dominios"] if d.get("numero_no_mapa")]
pts, ids, cols = [], [], []
for d in doms:
    p = d["posicao"]
    if d["numero_no_mapa"] == 41: continue          # o Escudo é desenhado como muralha, não como região
    for lat, lon in [(p["lat"], p["lon"])] + [tuple(q) for q in p.get("extra", [])]:
        pts.append((lat, lon)); ids.append(d["numero_no_mapa"]); cols.append(d["cor"])

def xyz(lat, lon):
    la, lo = np.radians(lat), np.radians(lon)
    return np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], -1)

lat = np.linspace(90, -90, H)[:, None] * np.ones((1, W)); lon = np.linspace(-180, 180, W)[None, :] * np.ones((H, 1))
P = xyz(lat, lon)

def vnoise(Q, seed, n=64):
    """Ruído de valor 3D numa grade aleatória com interpolação suave (sem listras)."""
    g = np.random.default_rng(seed).random((n, n, n))
    Q = (Q * 0.5 + 0.5) * (n - 2); i = np.floor(Q).astype(int); f = Q - i; f = f * f * (3 - 2 * f)
    v = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                v = v + w * g[i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz]
    return v

def noise(P, f, seed):  # fbm: 4 oitavas, de -1 a 1
    v, a, t = 0, 1, 0
    for o in range(4):
        v = v + a * vnoise(P * min(.95, f * 2 ** o / 40), seed + o); t += a; a /= 2
    return (v / t - .5) * 2

warp = P + 0.08 * np.stack([noise(P, 3, s) for s in (1, 2, 3)], -1)      # bordas tortas, não retas
# mares onde o mapa oficial (2014) tem mar: pontos de "domínio 0" (pixels da mesma cópia 1284x722)
import importlib.util as _u
_sp = _u.spec_from_file_location("dom", "tools/dominios.py"); MAPA_LATLON = None
def _ll(px, py):
    yn = max(-.98, min(.98, (348 - py) / 320)); xn = (px - 660) / 555
    return math.degrees(math.asin(yn)), max(-179, min(179, xn / math.sqrt(1 - yn * yn) * 180))
MARES = [(330, 150), (470, 140), (820, 160), (960, 160), (560, 170), (730, 260), (745, 340), (770, 400), (230, 420),
         (330, 450), (400, 500), (180, 470), (470, 520), (560, 545), (880, 545), (790, 560), (760, 630), (1100, 180)]
for q in MARES:
    pts.append(_ll(*q)); ids.append(0); cols.append("#000000")
C = xyz(np.array([p[0] for p in pts]), np.array([p[1] for p in pts]))
dots = warp @ C.T                                                          # maior = mais perto
order = np.argsort(-dots, axis=-1)
best, second = np.take_along_axis(dots, order[..., :1], -1)[..., 0], np.take_along_axis(dots, order[..., 1:2], -1)[..., 0]
own = np.array(ids)[order[..., 0]]
seam = np.clip(1 - (best - second) / 0.012, 0, 1)                           # 1 na divisa entre dois domínios
seam[(np.array(ids)[order[..., 1]] == own) | (np.array(ids)[order[..., 1]] == 0)] = 0                                 # mesmo domínio dos dois lados (borda do mapa)
# mar: longe do centro do domínio + ruído; o Escudo (41) é muralha, nunca mar
dist = np.degrees(np.arccos(np.clip(best, -1, 1)))
sea = (own == 0) | (dist + noise(P, 4, 9) * 10 > 24)
# o Escudo: faixa fina e torta no sul, de oeste a leste (como no mapa oficial), com o 41 no mapa de ids
wall = (np.abs(lat - (-47 + 2.5 * noise(P, 2, 77))) < 0.9) & (np.abs(lon) < 160)
own = np.where(wall, 41, own); sea = sea & ~wall; seam = np.where(wall, 0, seam)

hexrgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
import colorsys
pal = {}
for i, c in zip(ids, cols):
    if i == 0: continue
    base = np.array(colorsys.hsv_to_rgb((i * 0.618034) % 1, .55, .85)) * 255
    pal[i] = base if c in ("#8aa39a",) else base * .45 + hexrgb(c) * .55
img = np.zeros((H, W, 3))
for i, c in pal.items():
    m = (own == i) & ~wall
    tex = 0.75 + 0.35 * noise(P, 9 + i % 5, 100 + i)[m, None]              # relevo próprio de cada peça
    img[m] = c * tex
img[sea] = np.array([12, 40, 52]) * (0.8 + 0.3 * noise(P, 6, 7))[sea, None]
glow = np.array([45, 255, 138])
land = (~sea)[..., None]
img = np.where(land, img * (1 - seam[..., None] * 0.9) + glow * seam[..., None] * 0.9, img)
shield = wall
img[shield] = np.array([212, 174, 91]) * (0.8 + 0.3 * noise(P, 20, 41))[shield, None]
os.makedirs("assets/img/battleworld", exist_ok=True)
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save("assets/img/battleworld/mundo-cor.png", optimize=True)
idimg = np.where(sea, 0, own).astype(np.uint8)
Image.fromarray(idimg).save("assets/img/battleworld/mundo-id.png", optimize=True)
assert set(np.unique(idimg)) - {0} <= set(ids) | {41} and 41 in idimg and len(set(np.unique(idimg)) - {0}) >= 38, "domínio sumiu da textura"
print("ok", W, "x", H, "domínios visíveis:", len(set(np.unique(idimg)) - {0}))
