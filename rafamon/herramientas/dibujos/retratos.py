# Retratos de pelea dibujados (56x56, 3 colores + transparente), pose estándar tipo Pokémon.
# Índices: 0 transparente, 1 oscuro, 2 medio, 3 claro.
from PIL import Image
import math, json, sys
W = H = 56

class G:
    def __init__(s): s.p = [[0] * W for _ in range(H)]
    def px(s, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < W and 0 <= y < H: s.p[y][x] = c
    def get(s, x, y): return s.p[y][x] if 0 <= x < W and 0 <= y < H else 0
    def elipse(s, cx, cy, rx, ry, c, solo=None):
        for y in range(H):
            for x in range(W):
                if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1 and (solo is None or solo(x, y)): s.p[y][x] = c
    def rect(s, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.px(x, y, c)
    def poli(s, pts, c):
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        for y in range(int(min(ys)), int(max(ys)) + 1):
            for x in range(int(min(xs)), int(max(xs)) + 1):
                inside = False; j = len(pts) - 1
                for i in range(len(pts)):
                    xi, yi = pts[i]; xj, yj = pts[j]
                    if (yi > y + .5) != (yj > y + .5) and x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi: inside = not inside
                    j = i
                if inside: s.px(x, y, c)
    def linea(s, x0, y0, x1, y1, c):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n + 1):
            t = i / max(1, n); s.px(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, c)
    def mapa(s, x0, y0, filas, cols):
        for j, f in enumerate(filas):
            for i, ch in enumerate(f):
                if ch in cols: s.px(x0 + i, y0 + j, cols[ch])
    def contorno(s):
        q = [r[:] for r in s.p]
        for y in range(H):
            for x in range(W):
                if s.p[y][x] and any(s.get(x + dx, y + dy) == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): q[y][x] = 1
        s.p = q
    def img(s, pal):
        im = Image.new('RGBA', (W, H))
        cs = [(0, 0, 0, 0)] + [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for c in pal]
        for y in range(H):
            for x in range(W): im.putpixel((x, y), cs[s.p[y][x]])
        return im

# ------------------------------------------------------------ piezas
CX = 28
def cuerpo(g, ropa=2, cuello='redondo', ancho=21):
    g.poli([(CX - ancho, 56), (CX - ancho + 2, 47), (CX - 10, 42), (CX + 10, 42), (CX + ancho - 2, 47), (CX + ancho, 56)], ropa)
    g.rect(CX - 4, 36, CX + 4, 44, 3)               # cuello (piel)
    if cuello == 'redondo': g.elipse(CX, 42, 5.5, 3.2, 3, lambda x, y: y >= 42)
    if cuello == 'v': g.poli([(CX - 5, 42), (CX + 5, 42), (CX, 49)], 3)
    if cuello == 'polo':
        g.poli([(CX - 6, 41), (CX, 46), (CX - 4, 48), (CX - 8, 44)], ropa); g.poli([(CX + 6, 41), (CX, 46), (CX + 4, 48), (CX + 8, 44)], ropa)
        g.linea(CX - 6, 41, CX - 1, 46, 1); g.linea(CX + 6, 41, CX + 1, 46, 1); g.linea(CX, 46, CX, 55, 1)
    if cuello == 'sudadera':
        g.elipse(CX, 42, 8, 4.5, ropa, lambda x, y: y >= 41); g.linea(CX - 8, 43, CX - 3, 47, 1); g.linea(CX + 8, 43, CX + 3, 47, 1)
        g.linea(CX - 2, 46, CX - 2, 52, 1); g.linea(CX + 2, 46, CX + 2, 52, 1)

def cabeza(g, rx=12.5, ry=12, cy=22, sombra=2, orejas=True, barbilla=15):
    """Cráneo + mandíbula que se angosta a la barbilla. sombra: índice para sombrear (None = sin sombra)."""
    if orejas:
        g.elipse(CX - rx + .5, cy + 4, 2.6, 3.6, 3); g.elipse(CX + rx - .5, cy + 4, 2.6, 3.6, 3)
        if sombra: g.px(CX - rx + .5, cy + 4, sombra); g.px(CX + rx - .5, cy + 4, sombra)
    g.elipse(CX, cy, rx, ry, 3)
    g.poli([(CX - rx, cy), (CX - rx + 1, cy + 8), (CX - 5, cy + barbilla), (CX + 5, cy + barbilla), (CX + rx - 1, cy + 8), (CX + rx, cy)], 3)
    if sombra:
        for y in range(cy, cy + barbilla + 1):
            fila = [x for x in range(W) if g.p[y][x] == 3 and abs(x - CX) < rx + 1]
            if fila:
                d = max(fila)
                for x in range(d - (1 if y < cy + 9 else 2), d + 1): g.px(x, y, sombra)
        for x in range(CX - 3, CX + 4): g.px(x, cy + barbilla + 1, sombra)   # sombra bajo la barbilla (cuello)

def ojos(g, cy=25, tipo='normal', sep=5):
    for lado in (-1, 1):
        x = CX + lado * sep - (1 if lado < 0 else 0)
        if tipo == 'normal': g.rect(x, cy, x + 1, cy + 3, 1); g.px(x + (1 if lado < 0 else 0), cy, 3)
        elif tipo == 'medio': g.rect(x, cy + 1, x + 1, cy + 3, 1); g.linea(x - 1, cy + 1, x + 2, cy + 1, 1)      # párpados caídos
        elif tipo == 'feliz': g.px(x - 1, cy + 1, 1); g.px(x, cy, 1); g.px(x + 1, cy, 1); g.px(x + 2, cy + 1, 1)
        elif tipo == 'serio': g.rect(x, cy + 1, x + 1, cy + 2, 1)
        elif tipo == 'enojado': g.rect(x, cy + 1, x + 1, cy + 2, 1)

def cejas(g, cy=22, tipo='normal', sep=5, grosor=1):
    for lado in (-1, 1):
        x = CX + lado * sep
        if tipo == 'normal': g.linea(x - 2, cy, x + 2, cy, 1)
        elif tipo == 'arriba': g.linea(x - 2, cy, x + 2, cy - 1 if lado < 0 else cy, 1) if lado < 0 else g.linea(x - 2, cy - 1, x + 2, cy, 1)
        elif tipo == 'enojado': g.linea(x - 2 * lado, cy - 1, x + 2 * lado, cy + 1, 1)
        elif tipo == 'triste': g.linea(x - 2 * lado, cy + 1, x + 2 * lado, cy - 1, 1)
        if grosor > 1: g.linea(x - 2, cy - 1, x + 2, cy - 1, 1)

def nariz(g, cy=30, c=2): g.px(CX + 1, cy - 2, c); g.px(CX + 1, cy - 1, c); g.px(CX, cy, c); g.px(CX + 1, cy, c)

def boca(g, cy=33, tipo='neutra'):
    if tipo == 'neutra': g.linea(CX - 2, cy, CX + 2, cy, 1)
    elif tipo == 'sonrisa': g.linea(CX - 3, cy - 1, CX - 2, cy, 1); g.linea(CX - 2, cy, CX + 2, cy, 1); g.linea(CX + 2, cy, CX + 3, cy - 1, 1)
    elif tipo == 'dientes': g.rect(CX - 3, cy - 1, CX + 3, cy + 1, 1); g.rect(CX - 2, cy - 1, CX + 2, cy, 3)
    elif tipo == 'picara': g.linea(CX - 3, cy, CX + 1, cy, 1); g.px(CX + 2, cy - 1, 1); g.px(CX + 3, cy - 2, 1)
    elif tipo == 'puchero': g.linea(CX - 2, cy, CX + 2, cy, 1); g.px(CX - 3, cy + 1, 1); g.px(CX + 3, cy + 1, 1)
    elif tipo == 'labios': g.rect(CX - 3, cy - 1, CX + 3, cy, 2); g.linea(CX - 3, cy, CX + 3, cy, 1)
    elif tipo == 'grito': g.elipse(CX, cy, 3, 2.2, 1)

def lentes(g, cy=26, tipo='redondos', sep=5, grueso=False):
    for lado in (-1, 1):
        x = CX + lado * sep
        if tipo == 'redondos':
            for a in range(0, 360, 12):
                g.px(x + 3.4 * math.cos(math.radians(a)) - .3, cy + 3 * math.sin(math.radians(a)), 1)
            if grueso:
                for a in range(0, 360, 12): g.px(x + 3.9 * math.cos(math.radians(a)) - .3, cy + 3.5 * math.sin(math.radians(a)), 1)
        else:
            g.linea(x - 3, cy - 2, x + 3, cy - 2, 1); g.linea(x - 3, cy + 2, x + 3, cy + 2, 1)
            g.linea(x - 3, cy - 2, x - 3, cy + 2, 1); g.linea(x + 3, cy - 2, x + 3, cy + 2, 1)
            if grueso: g.linea(x - 3, cy - 3, x + 3, cy - 3, 1)
    g.linea(CX - 1, cy - 1, CX + 1, cy - 1, 1)
    g.linea(CX - sep - 4, cy - 1, CX - 11, cy - 1, 1); g.linea(CX + sep + 4, cy - 1, CX + 11, cy - 1, 1)

def pecas(g, puntos=((22, 30), (24, 31), (33, 30), (35, 31), (23, 32), (34, 32))):
    for x, y in puntos: g.px(x, y, 2)

def audifonos(g, cuello=True):
    for lado in (-1, 1):
        x = CX + lado * 8
        g.elipse(x, 41, 2.8, 3.4, 1); g.px(x - lado, 40, 2); g.px(x - lado, 41, 2)
    g.linea(CX - 6, 44, CX + 6, 44, 1)

# ------------------------------------------------------------ peinados (se dibujan después de la cabeza)
def pelo(g, estilo, c=1, cy=22, rx=12.5, ry=12, brillo=None):
    top = cy - ry
    if estilo in ('corto', 'peinado', 'fleco', 'largo', 'melena', 'mechas', 'chino', 'rizado_grande', 'desordenado', 'bob', 'rizos_largos', 'lacio_raya'):
        # casquete
        g.elipse(CX, cy - 1, rx + 1.5, ry + 0.5, c, lambda x, y: y < cy - 4 or (y < cy + 1 and abs(x - CX) > rx - 2))
    if estilo == 'corto':
        g.poli([(CX - 11, cy - 4), (CX + 11, cy - 4), (CX + 8, cy - 7), (CX - 6, cy - 7)], c)
    if estilo == 'peinado':   # de lado, frente despejada
        g.poli([(CX - 12, cy - 3), (CX - 4, cy - 10), (CX + 13, cy - 6), (CX + 12, cy - 2), (CX + 4, cy - 6), (CX - 9, cy - 4)], c)
    if estilo == 'fleco':
        for i in range(-10, 11, 3): g.poli([(CX + i - 2, cy - 7), (CX + i + 2, cy - 7), (CX + i + 1, cy - 2 + (i % 2)), (CX + i - 1, cy - 2)], c)
    if estilo in ('largo', 'lacio_raya', 'melena', 'bob'):
        largo = {'largo': 13, 'lacio_raya': 10, 'melena': 7, 'bob': 6}[estilo]
        for lado in (-1, 1):
            g.poli([(CX + lado * (rx - 4), cy - 6), (CX + lado * (rx + 2.5), cy - 2), (CX + lado * (rx + 3), cy + largo), (CX + lado * (rx - 1), cy + largo - 2), (CX + lado * (rx - 2.5), cy + 2)], c)
        # raya en medio: dos cortinas
        g.poli([(CX - 1, cy - 11), (CX - 9, cy - 5), (CX - 11, cy + 2), (CX - 8, cy - 3), (CX - 2, cy - 8)], c)
        g.poli([(CX + 1, cy - 11), (CX + 9, cy - 5), (CX + 11, cy + 2), (CX + 8, cy - 3), (CX + 2, cy - 8)], c)
        g.elipse(CX, cy - 1, rx + 1.5, ry + .5, c, lambda x, y: y < cy - 6)
    if estilo in ('chino', 'rizado_grande', 'rizos_largos', 'desordenado'):
        rad = {'chino': 3.2, 'rizado_grande': 4.2, 'rizos_largos': 3.6, 'desordenado': 2.6}[estilo]
        pts = []
        alto = {'chino': 3, 'rizado_grande': 6, 'rizos_largos': 4, 'desordenado': 2}[estilo]
        for a in range(185, 360, 14):
            r = math.radians(a); pts.append((CX + (rx + 1) * math.cos(r), cy - 2 + (ry + alto) * math.sin(r)))
        for x, y in pts: g.elipse(x, y, rad, rad, c)
        g.elipse(CX, cy - 3, rx + 2, ry + alto - 1, c, lambda x, y: y < cy - 5)
        if estilo == 'rizos_largos':
            for lado in (-1, 1):
                for k in range(0, 24, 4): g.elipse(CX + lado * (rx + 2 + (k % 8) / 4), cy - 2 + k, 3.2, 3, c)
        # mechones sobre la frente
        for i in (-6, -1, 4): g.elipse(CX + i, cy - 7, 2.6, 2.4, c)
    if estilo == 'mechas':   # puntas paradas
        for i in range(-12, 13, 3):
            g.poli([(CX + i - 2, cy - 8), (CX + i + 2, cy - 8), (CX + i + .5, cy - 17 - (i * 7 % 3))], c)
        g.elipse(CX, cy - 1, rx + 1, ry, c, lambda x, y: y < cy - 6)
        for i in range(-10, 11, 4): g.poli([(CX + i - 2, cy - 7), (CX + i + 2, cy - 7), (CX + i, cy - 3)], c)
    if brillo:
        for x, y in brillo: g.px(x, y, 2 if c == 1 else 3)

def guardar(nombre, frames, pal):
    im = Image.new('RGBA', (56 * len(frames), 56))
    for i, g in enumerate(frames): im.paste(g.img(pal), (56 * i, 0))
    im.save(nombre)
    return im

from peinados import PEINADOS
def peinado(g, nombre, c=1, brillo=2, extender=0):
    x0, y0, filas = PEINADOS[nombre]
    if extender:   # pelo más largo: repite las filas de los lados (antes de las 4 últimas) y termina igual
        filas = filas[:-4] + [filas[-5]] * extender + filas[-4:]
    g.mapa(x0, y0, filas, {'#': c, '+': brillo})
    # rellenar huecos entre el pelo y la cabeza (el pelo queda detrás)
    for j in range(len(filas)):
        y = y0 + j
        xs = [x for x in range(W) if g.get(x, y)]
        if not xs: continue
        for x in range(min(xs), max(xs) + 1):
            if g.get(x, y) == 0: g.px(x, y, c)
