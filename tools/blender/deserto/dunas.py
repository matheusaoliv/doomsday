"""Mapa de altura das dunas (PNG 16 bits) para a skill de terreno: perfil assimétrico
(subida longa a barlavento, descida curta a sotavento), cristas tortas por ruído."""
import sys, numpy as np
from PIL import Image
N = 257
y, x = np.mgrid[0:N, 0:N] / (N - 1)
rng = np.random.default_rng(5)
def ruido(f, s):  # ruído de valor suave por interpolação bilinear de uma grade aleatória
    g = rng.random((f + 2, f + 2)); u, v = x * f, y * f; i, j = u.astype(int), v.astype(int); a, b = u - i, v - j
    a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    return s * ((g[j, i] * (1 - a) + g[j, i + 1] * a) * (1 - b) + (g[j + 1, i] * (1 - a) + g[j + 1, i + 1] * a) * b)
w = ruido(3, 1.2) + ruido(7, .35)                       # entorta as cristas
fase = (y * 12 + w) % 1.0                               # vento de "sul" (y): cristas perpendiculares
perfil = np.where(fase < .78, fase / .78, (1 - fase) / .22)
perfil = perfil ** 1.6                                  # crista mais aguda
h = perfil * (.55 + ruido(2, .6)) + ruido(12, .06)
h = (h - h.min()) / (h.max() - h.min())
assert h.shape == (N, N) and 0 <= h.min() and h.max() <= 1
Image.fromarray((h * 65535).astype(np.uint16)).save(sys.argv[1])
print("dunas ok", sys.argv[1])
