# Sprites para caminar (48x64): columnas quieto, paso A, paso B; filas abajo, arriba, izquierda, derecha.
# Letras: o contorno, h pelo, s piel, c ropa, p pantalón, e ojo, w claro, m medio, d oscuro.
import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from PIL import Image
import personajes as P

ABAJO = [
 "................",
 "....oooooooo....",
 "...ohhhhhhhho...",
 "..ohhhhhhhhhho..",
 "..ohhhhhhhhhho..",
 "..ohhsssssshho..",
 "..ohsesssseshо..",
 "...osesssseso...",
 "....oossssoo....",
 "...occcccccco...",
 "..occcccccccco..",
 "..osccccccccso..",
 "...occcccccco...",
 "...oppppppppo...",
 "...opppoopppo...",
 "...oooo..oooo...",
]
ARRIBA = [
 "................",
 "....oooooooo....",
 "...ohhhhhhhho...",
 "..ohhhhhhhhhho..",
 "..ohhhhhhhhhho..",
 "..ohhhhhhhhhho..",
 "..ohhhhhhhhhho..",
 "...ohhhhhhhho...",
 "....oossssoo....",
 "...occcccccco...",
 "..occcccccccco..",
 "..osccccccccso..",
 "...occcccccco...",
 "...oppppppppo...",
 "...opppoopppo...",
 "...oooo..oooo...",
]
IZQ = [
 "................",
 ".....ooooooo....",
 "....ohhhhhhho...",
 "...ohhhhhhhhho..",
 "...ohhhhhhhhho..",
 "...osshhhhhhho..",
 "..osesshhhhhho..",
 "..ossssshhhho...",
 "...oossssoo.....",
 "....occcccco....",
 "....occcccco....",
 "....occccsco....",
 "....occcccco....",
 "....oppppppo....",
 "....opppppo.....",
 "....oooooo......",
]
def arreglar(f): return [r.replace('о', 'o') for r in f]   # por si se coló una 'o' cirílica
ABAJO, ARRIBA, IZQ = arreglar(ABAJO), arreglar(ARRIBA), arreglar(IZQ)
# cara de frente más ancha, ojos de 2 pixeles separados del pelo
ABAJO[5] = "..ohssssssssho.."
ABAJO[6] = "..ohsseesseesho."[:16]
ABAJO[6] = "..ohsessssesho.."
ABAJO[6] = list(ABAJO[6]); ABAJO[6][5] = 's'; ABAJO[6][6] = 'e'; ABAJO[6][10] = 's'; ABAJO[6][9] = 'e'; ABAJO[6] = ''.join(ABAJO[6])
ABAJO[7] = "...osseesseso..."
ABAJO[7] = "...ossessesso..."
assert all(len(r) == 16 for r in ABAJO), [len(r) for r in ABAJO]

def paso(base, vista, cual):
    f = [list(r) for r in base]
    if vista in ('abajo', 'arriba'):
        if cual == 'A':
            f[14] = list("...opppoopppo..."); f[15] = list("...oooo..ooo....")
            f[11] = list("..osccccccccco..") ; f[12] = list("...occcccccso...")
        else:
            f[14] = list("...opppoopppo..."); f[15] = list("....ooo..oooo...")
            f[11] = list("..occcccccccso..") ; f[12] = list("...osccccccco...")
    else:
        if cual == 'A':
            f[13] = list("...opppppppo....") ; f[14] = list("..oppo..oppo....") ; f[15] = list("..ooo....ooo....")
            f[11] = list("....occccccso...")
        else:
            f[13] = list("....oppppppo....") ; f[14] = list("...oppoopppo....") ; f[15] = list("...ooo.oooo.....")
            f[11] = list("...socccccco....")
    return f

def espejo(f): return [list(reversed(r)) for r in f]

def modificar(f, vista, rasgos):
    """Rasgos: pelo largo, chino, mechas, lentes, gorro, orejas, falda, moño, kipa…"""
    def put(y, x, ch):
        if 0 <= y < 16 and 0 <= x < 16: f[y][x] = ch
    der = vista == 'derecha'
    X = (lambda x: 15 - x) if der else (lambda x: x)
    if 'largo' in rasgos:
        if vista in ('abajo', 'arriba'):
            for y in range(5, 10):
                put(y, 2, 'h'); put(y, 13, 'h'); put(y, 1, 'o'); put(y, 14, 'o')
                if vista == 'arriba':
                    for x in range(3, 13): put(y, x, 'h')
            put(10, 2, 'o'); put(10, 13, 'o')
        else:
            for y in range(5, 10): put(y, X(10), 'h'); put(y, X(11), 'h'); put(y, X(12), 'o')
    if 'chino' in rasgos:
        for x in range(3, 13, 2): put(0, x, 'o')
        for x in (2, 13): put(1, x, 'o')
        for x in range(4, 12): put(1, x, 'h')
        put(2, 2, 'h'); put(2, 13, 'h'); put(2, 1, 'o'); put(2, 14, 'o')
    if 'mechas' in rasgos:
        for x in range(3, 13, 2): put(0, x, 'm'); put(1, x, 'm')
    if 'fleco' in rasgos and vista == 'abajo':
        for x in range(4, 12): put(5, x, 'h')
    if 'lentes' in rasgos:
        if vista == 'abajo':
            for x in (3, 5, 6, 7, 8, 9, 10, 12): put(6, x, 'o')
            put(6, 4, 'w'); put(6, 11, 'w')
        elif vista in ('izquierda', 'derecha'):
            put(6, X(2), 'o'); put(6, X(3), 'w'); put(6, X(4), 'o'); put(6, X(5), 'o')
    if 'kipa' in rasgos and vista != 'izquierda' and vista != 'derecha':
        for x in range(6, 11): put(1, x, 'w')
        for x in range(5, 12): put(0, x, 'o')
    if 'kipa' in rasgos and vista in ('izquierda', 'derecha'):
        for x in range(6, 11): put(1, X(x), 'w'); put(0, X(x), 'o')
    if 'orejas' in rasgos:
        for x in (3, 12): put(0, x, 'w'); put(1, x, 'w')
        for x in (2, 4, 11, 13): put(0, x, 'o')
        put(0, 3, 'd'); put(0, 12, 'd')
    if 'chullo' in rasgos:
        for y in range(0, 5):
            for x in range(16):
                if f[y][x] == 'h': f[y][x] = 'm'
        for x in range(3, 13, 2): put(3, x, 'w')
        put(0, 7, 'w'); put(0, 8, 'w')
        if vista == 'abajo':
            for y in (5, 6, 7): put(y, 2, 'm'); put(y, 13, 'm')
            put(8, 2, 'o'); put(8, 13, 'o')
    if 'falda' in rasgos:
        for x in range(16):
            if f[13][x] == 'p': f[13][x] = 'c'
            if f[14][x] == 'p': f[14][x] = 's'
        if vista != 'arriba':
            for x in range(6, 10):
                for y in (10, 11, 12):
                    if f[y][x] == 'c': f[y][x] = 'w'
    if 'mono' in rasgos and vista == 'abajo':
        put(9, 6, 'm'); put(9, 7, 'o'); put(9, 8, 'o'); put(9, 9, 'm')
    if 'audifonos' in rasgos and vista == 'abajo':
        put(9, 4, 'd'); put(9, 11, 'd')
    return f

def armar(colores, rasgos=(), especial=None):
    """colores: dict letra -> índice (1 oscuro, 2 medio, 3 claro)."""
    base = {'o': 1, 'e': 1, 'd': 1, 'w': 3, 'm': 2}
    base.update(colores)
    frames = []
    for vista in ('abajo', 'arriba', 'izquierda', 'derecha'):
        fila = []
        for cual in ('Q', 'A', 'B'):
            if especial:
                f = especial(vista, cual)
            else:
                b = {'abajo': ABAJO, 'arriba': ARRIBA, 'izquierda': IZQ, 'derecha': IZQ}[vista]
                f = [list(r) for r in b] if cual == 'Q' else paso(b, vista, cual)
                if vista == 'derecha': f = espejo(f)
                f = modificar(f, vista, rasgos)
            fila.append(f)
        frames.append(fila)
    return frames, base

def imagen(frames, base, pal):
    cs = [(0, 0, 0, 0)] + [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for c in pal]
    im = Image.new('RGBA', (48, 64))
    for fy, fila in enumerate(frames):
        for fx, f in enumerate(fila):
            for y, r in enumerate(f):
                for x, ch in enumerate(r):
                    if ch in base: im.putpixel((fx * 16 + x, fy * 16 + y), cs[base[ch]])
    return im

# ---------------------------------------------------------------- cuerpos especiales
def bob(f, cual):   # brinquitos: en el paso A sube 1 pixel
    if cual != 'A': return [list(r) for r in f]
    return [list(r) for r in f[1:]] + [list('.' * 16)]

ZANAHORIA = {
 'abajo': ["....w.w..w.....", "...wmwmwwmw.....", "....mmmmmm......", "...oooooooooo...", "..occcccccccco..", "..ocehcccceccо..", "..occcccccccco..", "..occcocccccco..", "...occcccccco...", "...occcccocco...", "....occcccco....", "....occcccco....", ".....occcco.....", ".....occcco.....", "......occo......", ".......oo......."],
 'arriba': ["....w.w..w.....", "...wmwmwwmw.....", "....mmmmmm......", "...oooooooooo...", "..occcccccccco..", "..occcccccccco..", "..occcocccccco..", "..occcccccccco..", "...occcccccco...", "...occcccocco...", "....occcccco....", "....occcccco....", ".....occcco.....", ".....occcco.....", "......occo......", ".......oo......."],
 'izquierda': [".......w.w......", "......wmwmw.....", "......mmmm......", "....ooooooooo...", "...occcccccccо..", "...oeccccccccо..", "...occcccccco...", "...occcoccccо...", "....occccccо....", "....occccocо....", ".....occccco....", ".....occcco.....", "......occco.....", "......occo......", ".......oo.......", "................"],
}
ESMERALDA = {
 'abajo': ["................", "....oooooooo....", "...ommmmmmmmo...", "..omwhhhhhhwmo..", "..omhhhhhhhhmo..", "..omsssssssmmo..", "..omseessessmo..", "..omsssssssmmo..", "..omsssoosssmo..", "..omsssssssmmo..", "...omwmmmmmmo...", "....ommmmmmo....", ".....ommmmo.....", "......ommo......", ".......oo.......", "................"],
 'arriba': ["................", "....oooooooo....", "...ommmmmmmmo...", "..omwmmmmmmwmo..", "..ommmmmmmmmmo..", "..ommmmwmmmmmo..", "..ommmmmmmmmmo..", "..ommmmmmmmmmo..", "..ommmmmmmmmmo..", "..ommmmmmmmwmo..", "...ommmmmmmmo...", "....ommmmmmo....", ".....ommmmo.....", "......ommo......", ".......oo.......", "................"],
 'izquierda': ["................", ".....ooooooo....", "....ommmmmmmo...", "...omhhhhhwmmo..", "...omhhhhhmmmo..", "...osssmmmmmmo..", "...oessmmmmmmo..", "...osssmmmmmmo..", "...osoommmmmmo..", "...osssmmmmmmo..", "....ommmmmmmo...", ".....ommmmmo....", "......ommmo.....", ".......omo......", "........o.......", "................"],
}
CAMARON = {
 'abajo': ["...o......o.....", "....o....o......", ".....oooooo.....", "....ohhhhhho....", "...osssssssso...", "...osessssesо...", "...ossoooosso...", "...osssssssso...", "....ommmmmmo....", "...owmmmmmmwo...", "...ommmmmmmmo...", "...owmmmmmmwo...", "....ommmmmmo....", "....owmmmmwo....", ".....oo..oo.....", "................"],
 'arriba': ["...o......o.....", "....o....o......", ".....oooooo.....", "....ohhhhhho....", "...ohhhhhhhho...", "...ommmmmmmmo...", "...omwmmmmwmo...", "...ommmmmmmmo...", "....ommmmmmo....", "...owmmmmmmwo...", "...ommmmmmmmo...", "...owmmmmmmwo...", "....ommmmmmo....", "...omm.oo.mmo...", "...oo......oo...", "................"],
 'izquierda': ["o...............", ".o..............", "..ooooo.........", ".ohhhhho........", "ossssssso.......", "oesssssso.ooo...", "osooosssoommmo..", "ossssssomwmmwmo.", ".osssssommmmmmo.", "..ooooommwmmwmo.", "....ommmmmmmmmo.", "....ommwmmwmmo..", ".....ommmmmmo.oo", "......oooooo.omo", "..............o.", "................"],
}
PERRO = {
 'abajo': ["................", "..oo........oo..", ".owwo......owwo.", ".owwwooooooowwo.", ".owwwwwwwwwwwwo.", "owwwewwwwewwwwo.", "owwwwwwwwwwwwwo.", "owwwwwoowwwwwwo.", ".owwwwmmwwwwwo..", "..owwwwwwwwwwo..", ".owwwwwwwwwwwwo.", ".owwwwwwwwwwwwo.", "..owwwwwwwwwwo..", "..owwo....owwo..", "..ooo......ooo..", "................"],
 'arriba': ["................", "..oo........oo..", ".owwo......owwo.", ".owwwooooooowwo.", ".owwwwwwwwwwwwo.", "owwwwwwwwwwwwwo.", "owwwwwwwwwwwwwo.", "owwwwwwwwwwwwwo.", ".owwwwwwwwwwwo..", "..owwwwwwwwwwo..", ".owwwwwwwwwwwwo.", ".owwwwwwwwwwwwo.", "..owwwwmwwwwwo..", "..owwo.mm.owwo..", "..ooo..m...ooo..", "................"],
 'izquierda': ["................", "..oo............", ".owwo...........", ".owwwoooo.......", "owwwwwwwwo......", "wewwwwwwwwo.....", "owwwwwwwwwo..oo.", "oowwwwwwwwwoowwo", ".omwwwwwwwwwwwwo", "..owwwwwwwwwwwo.", "...owwwwwwwwwwo.", "...owwwwwwwwwo..", "...owwoowwoowwo.", "...owo.owo.owo..", "...oo..oo..oo...", "................"],
}
GEMA = {
 'abajo': ["...ommmmmmmmo...", "..owmommmmommo..", "..oooooooooooo..", "...owmommommo...", "....ommmmmmo....", ".....ommmmo.....", "......oooo......"],
 'izquierda': ["....ommmmmmo....", "...owmommommo...", "...oooooooooo...", "....owommmmo....", ".....ommmmo.....", "......ommo......", ".......oo......."],
}
def cabeza_en_gema(vista, cual):
    """Cabeza normal (pelo chino) y de los hombros para abajo una esmeralda que da brinquitos."""
    b = {'abajo': ABAJO, 'arriba': ARRIBA, 'izquierda': IZQ, 'derecha': IZQ}[vista]
    f = [list(r) for r in b]
    if vista == 'derecha': f = espejo(f)
    f = modificar(f, vista, ('chino',))
    gema = GEMA['abajo' if vista in ('abajo', 'arriba') else 'izquierda']
    if vista == 'derecha': gema = [r[::-1] for r in gema]
    for k, r in enumerate(gema): f[9 + k] = list(r)
    return bob([''.join(r) for r in f], cual)

def de_tabla(t):
    def f(vista, cual):
        if vista == 'derecha': base = [list(reversed(r.ljust(16, '.')[:16])) for r in t['izquierda']]
        else: base = [list(r.ljust(16, '.')[:16]) for r in t[vista]]
        base = [[('o' if ch == 'о' else ch) for ch in r] for r in base]
        return bob(base, cual)
    return f

# ---------------------------------------------------------------- reparto (colores de cada retrato)
H, M, L = 1, 2, 3
DEF = {
 'gonz_tsundere': dict(c=dict(h=H, s=L, c=H, p=H), r=('orejas', 'falda', 'audifonos')),
 'el_zanahorio':  dict(c=dict(h=M, s=L, c=M), e=ZANAHORIA),
 'chichon':       dict(c=dict(h=H, s=L, c=M, p=H), r=('chino', 'lentes')),
 'mr_camaron':    dict(c=dict(h=H, s=L, c=L, p=H), r=('fleco', 'lentes', 'mono')),
 'el_tico':       dict(c=dict(h=H, s=L, c=H, p=M), r=('largo',)),
 'romiikun':      dict(c=dict(h=H, s=L, c=H, p=M), r=('largo', 'lentes', 'audifonos')),
 'marina':        dict(c=dict(h=M, s=L, c=H, p=H), r=('largo',)),
 'pabo':          dict(c=dict(h=H, s=L, c=M, p=H), r=('lentes',)),
 'pucio':         dict(c=dict(), e=PERRO),
 'gonshalom':     dict(c=dict(h=H, s=L, c=M, p=H), r=('kipa', 'lentes')),
 'la_negra':      dict(c=dict(h=H, s=L, c=M, p=H), r=('chino', 'largo')),
 'cono':          dict(c=dict(h=H, s=L, c=H, p=M), r=('fleco', 'lentes', 'audifonos')),
 'el_esmeraldas': dict(c=dict(h=H, s=L), f=cabeza_en_gema),
 'el_camaron':    dict(c=dict(h=H, s=L), e=CAMARON),
 'huevito_cubano':dict(c=dict(h=H, s=L, c=H, p=M), r=('mechas',)),
 'el_peruano':    dict(c=dict(h=H, s=L, c=M, p=H), r=('largo', 'chullo')),
}
# NPCs que dan misiones (se guardan en public/assets/npcs/<id>/)
NPCS = {
 'rafa':          dict(c=dict(h=H, s=L, c=M, p=H), r=()),
 'benji':         dict(c=dict(h=L, s=L, c=M, p=H), r=('lentes', 'audifonos')),
 'rubi':          dict(c=dict(h=H, s=L, c=M, p=H), r=('chino',)),
}
def especial_de(d):
    return d.get('f') or (de_tabla(d['e']) if 'e' in d else None)

if __name__ == '__main__':
    salida = sys.argv[1] if len(sys.argv) > 1 else '.'
    import os
    for n, d in DEF.items():
        _, pal = getattr(P, n)()
        frames, base = armar(d['c'], d.get('r', ()), especial_de(d))
        im = imagen(frames, base, pal)
        im.save(os.path.join(salida, f'mundo_{n}.png'))
