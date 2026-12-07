import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from retratos import *

def humano(ropa=2, cuello='redondo', peinado_n='peinado', pelo_c=1, brillo=2, ojos_t='normal', cejas_t='normal', boca_t='neutra',
           ancho=21, lentes_t=None, grueso=False, antes=None, despues=None, sombra=2, cara=None, extender=0):
    g = G()
    if antes: antes(g)
    cuerpo(g, ropa, cuello, ancho)
    cabeza(g, sombra=sombra)
    ojos(g, tipo=ojos_t); cejas(g, tipo=cejas_t); nariz(g, c=sombra or 1); boca(g, tipo=boca_t)
    if cara: cara(g)
    if peinado_n: peinado(g, peinado_n, pelo_c, brillo, extender)
    if lentes_t: lentes(g, tipo=lentes_t, grueso=grueso)
    if despues: despues(g)
    g.contorno()
    return g

# ---------------------------------------------------------------- personas
def el_tico():
    return [humano(ropa=1, peinado_n='largo_raya', ojos_t='medio', boca_t='neutra', cejas_t='normal', extender=10)], ['#201818', '#a87050', '#f0c8a0']

def el_peruano():
    def bigote(g):
        for x in range(CX - 3, CX + 4, 2): g.px(x, 31, 1)
    def chullo(g):
        # gorro tejido peruano: copa, orejeras con trenzas y pompón
        g.elipse(CX, 15, 15, 12, 2, lambda x, y: y < 16)
        g.rect(CX - 15, 14, CX + 15, 17, 2)
        for lado in (-1, 1):   # orejeras
            g.poli([(CX + lado * 15, 15), (CX + lado * 10, 15), (CX + lado * 11, 30), (CX + lado * 14, 30)], 2)
            g.linea(CX + lado * 12.5, 30, CX + lado * 12.5, 40, 1)          # trenza
            g.elipse(CX + lado * 12.5, 41, 1.6, 1.6, 2)                      # borla
        g.elipse(CX, 3, 3, 3, 3)                                             # pompón
        for x in range(CX - 14, CX + 15, 4):                                 # grecas
            g.px(x, 9, 3); g.px(x + 1, 8, 3); g.px(x + 2, 9, 3)
            g.px(x, 13, 1); g.px(x + 2, 13, 1)
        g.linea(CX - 15, 16, CX + 15, 16, 3)
        for y in range(18, 30, 3):
            g.px(CX - 13, y, 3); g.px(CX + 12, y, 3)
    return [humano(ropa=2, peinado_n='largo_raya', ojos_t='medio', boca_t='neutra', extender=6, sombra=None,
                   cara=lambda g: (bigote(g),), despues=chullo)], ['#201818', '#c04838', '#e0b088']

def romiikun():
    def extra(g): audifonos(g)
    return [humano(ropa=1, peinado_n='largo_raya', ojos_t='serio', cejas_t='enojado', boca_t='neutra', lentes_t='rect', ancho=24, despues=extra, extender=12)], ['#181820', '#a87050', '#d8a880']

def gonshalom():
    def kipa(g):
        g.elipse(CX + 4, 7, 7.5, 3.6, 3, lambda x, y: y < 8); g.linea(CX - 3, 6, CX + 11, 6, 2); g.linea(CX - 3, 7, CX + 11, 7, 1)
    return [humano(ropa=2, cuello='sudadera', peinado_n='peinado', ojos_t='medio', cejas_t='arriba', boca_t='picara', lentes_t='rect', despues=kipa, sombra=None)], ['#282028', '#8890a8', '#f0d0b0']

def mr_camaron():
    def mono(g):
        g.poli([(CX - 7, 40), (CX - 1, 43), (CX - 7, 47)], 2); g.poli([(CX + 7, 40), (CX + 1, 43), (CX + 7, 47)], 2); g.rect(CX - 1, 42, CX + 1, 44, 2)
    return [humano(ropa=3, cuello='sudadera', peinado_n='melena_fleco', boca_t='puchero', lentes_t='redondos', grueso=True, despues=mono, sombra=None)], ['#201818', '#d83020', '#f8e0d0']

def pabo():
    return [humano(ropa=2, peinado_n='peinado', boca_t='sonrisa', ojos_t='feliz', lentes_t='redondos', sombra=None)], ['#281818', '#f098a0', '#f0c8a0']

def cono():
    def extra(g): audifonos(g)
    return [humano(ropa=1, peinado_n='melena_fleco', ojos_t='medio', boca_t='puchero', lentes_t='rect', grueso=True, despues=extra)], ['#101818', '#b07050', '#e8c0a0']

def chichon():
    def chichon_(g):   # el chichón de su nombre, en la frente
        g.elipse(CX + 3, 14, 4.6, 4, 1); g.elipse(CX + 3, 14.3, 3.6, 3, 3); g.px(CX + 2, 13, 2); g.px(CX + 4, 15, 2)
    def playera(g):
        for x in range(CX - 8, CX + 9, 3): g.rect(x, 49, x + 1, 50, 3)
    return [humano(ropa=2, peinado_n='chino', brillo=1, ojos_t='medio', boca_t='neutra', lentes_t='redondos', sombra=None, despues=lambda g: (chichon_(g), playera(g)))], ['#281810', '#e8a020', '#f8d0a8']

def el_esmeraldas_cara():
    return humano(ropa=2, peinado_n='chino', ojos_t='normal', boca_t='sonrisa')

def la_negra():
    def collar(g): g.elipse(CX, 46, 2, 2, 1); g.px(CX, 46, 3)
    def labios(g): g.rect(CX - 2, 33, CX + 2, 34, 2)
    return [humano(ropa=2, cuello='v', peinado_n='rizos_largos', extender=8, ojos_t='medio', cejas_t='arriba', boca_t='neutra', cara=labios, despues=collar, sombra=None)], ['#201010', '#a83048', '#e8b898']

def marina():
    def chal(g):   # camisa a cuadros abierta + gafete
        for y in range(46, 56, 2):
            for x in list(range(CX - 20, CX - 7, 2)) + list(range(CX + 8, CX + 21, 2)): g.px(x + (y // 2) % 2, y, 3)
        g.linea(CX - 3, 42, CX - 1, 50, 1); g.rect(CX - 2, 50, CX + 1, 54, 3)
    return [humano(ropa=1, cuello='v', peinado_n='largo_raya', pelo_c=2, brillo=3, extender=4, ojos_t='feliz', boca_t='dientes', despues=chal, sombra=None)], ['#302028', '#d8b058', '#f8d8c0']

def huevito_cubano():
    return [humano(ropa=1, cuello='polo', peinado_n='mechas', pelo_c=1, brillo=2, ojos_t='medio', boca_t='neutra', sombra=None)], ['#201820', '#e8d888', '#d8a070']

def gonz_tsundere():
    def orejas(g):   # diadema con orejas de panda
        for lado in (-1, 1):
            cx = CX + lado * 11
            g.elipse(cx, 6, 5, 5, 3); g.elipse(cx + lado, 5, 2.5, 2.5, 1)
    def vestido(g):   # cuello de olanes de maid
        for x in range(CX - 18, CX + 19, 4): g.elipse(x, 44, 2.6, 2.2, 3)
        g.rect(CX - 1, 44, CX + 1, 47, 1); g.poli([(CX - 5, 44), (CX, 46), (CX - 5, 48)], 1); g.poli([(CX + 5, 44), (CX, 46), (CX + 5, 48)], 1)
        audifonos(g)
    f1 = humano(ropa=1, cuello='redondo', peinado_n='gonz', ojos_t='feliz', boca_t='picara', antes=orejas, despues=vestido)
    def enojado(g):
        g.mapa(39, 8, ['#.#', '.#.', '#.#'], {'#': 1})
    f2 = humano(ropa=1, cuello='redondo', peinado_n='gonz', ojos_t='enojado', cejas_t='enojado', boca_t='grito', antes=orejas, despues=lambda g: (vestido(g), enojado(g)))
    return [f1, f2], ['#181018', '#c08060', '#f8e8e0']

# ---------------------------------------------------------------- cuerpos especiales
def cara_chica(g, cx, cy, ojos_t='normal', boca_t='neutra', cejas_t='normal', sep=4):
    """Cara sin cabeza (para pegarla en una zanahoria, esmeralda o camarón)."""
    for lado in (-1, 1):
        x = cx + lado * sep - (1 if lado < 0 else 0)
        if ojos_t == 'normal': g.rect(x, cy, x + 1, cy + 2, 1)
        elif ojos_t == 'medio': g.rect(x, cy + 1, x + 1, cy + 2, 1); g.linea(x - 1, cy, x + 2, cy, 1)
        elif ojos_t == 'feliz': g.px(x - 1, cy + 1, 1); g.px(x, cy, 1); g.px(x + 1, cy, 1); g.px(x + 2, cy + 1, 1)
        if cejas_t == 'normal': g.linea(x - 1, cy - 3, x + 2, cy - 3, 1)
        if cejas_t == 'serio': g.linea(x - 1, cy - 2, x + 2, cy - 2, 1)
    g.px(cx, cy + 4, 1); g.px(cx + 1, cy + 5, 1)
    if boca_t == 'neutra': g.linea(cx - 2, cy + 8, cx + 2, cy + 8, 1)
    if boca_t == 'sonrisa': g.linea(cx - 3, cy + 7, cx - 2, cy + 8, 1); g.linea(cx - 2, cy + 8, cx + 2, cy + 8, 1); g.linea(cx + 2, cy + 8, cx + 3, cy + 7, 1)
    if boca_t == 'dientes': g.rect(cx - 4, cy + 7, cx + 4, cy + 10, 1); g.rect(cx - 3, cy + 7, cx + 3, cy + 8, 3)

def el_zanahorio():
    g = G()
    # hojas
    for dx, h in ((-6, 12), (0, 16), (6, 12), (-3, 14), (3, 14)):
        g.poli([(CX + dx - 2.5, 16), (CX + dx + 2.5, 16), (CX + dx * 1.4, 16 - h)], 2)
        g.linea(CX + dx * 0.4, 15, CX + dx * 1.3, 16 - h + 2, 1)
    # cuerpo de zanahoria (punta abajo)
    g.poli([(CX - 15, 18), (CX + 15, 18), (CX + 12, 32), (CX + 4, 52), (CX, 55), (CX - 4, 52), (CX - 12, 32)], 3)
    g.elipse(CX, 19, 15, 6, 3)
    for y, x0, x1 in ((34, -11, -6), (40, 5, 9), (45, -6, -3), (29, 8, 12)): g.linea(CX + x0, y, CX + x1, y, 1)
    for y in range(18, 55):
        xs = [x for x in range(W) if g.p[y][x] == 3]
        if xs:
            for x in range(max(xs) - 2, max(xs) + 1): g.px(x, y, 2)
    # el pelo chino pelirrojo encima
    for a in range(200, 345, 18):
        import math as m
        r = m.radians(a); g.elipse(CX + 14 * m.cos(r), 20 + 7 * m.sin(r), 3.2, 3.2, 2)
    g.elipse(CX, 15, 12, 3, 2)
    cara_chica(g, CX, 24, ojos_t='medio', cejas_t='serio', boca_t='neutra')
    for x, y in ((22, 28), (24, 29), (33, 28), (35, 29)): g.px(x, y, 2)
    g.contorno()
    return [g], ['#382010', '#e06820', '#f8b070']

def el_esmeraldas():
    """Solo su cara (cabeza con el pelo chino) sobre un cuerpo de esmeralda."""
    g = G()
    # cuerpo: esmeralda tallada (corona + pabellón en punta); la cabeza va directo encima
    g.poli([(CX - 13, 35), (CX + 13, 35), (CX + 23, 43), (CX - 23, 43)], 2)          # corona
    g.poli([(CX - 23, 43), (CX + 23, 43), (CX, 56)], 2)                               # pabellón
    g.linea(CX - 23, 43, CX + 23, 43, 1)
    for x0, x1 in ((CX - 13, CX - 16), (CX + 13, CX + 16), (CX - 4, CX - 7), (CX + 4, CX + 7)): g.linea(x0, 35, x1, 43, 1)
    for x0 in (CX - 16, CX - 7, CX + 7, CX + 16): g.linea(x0, 43, CX, 56, 1)
    g.linea(CX - 18, 41, CX - 15, 38, 3); g.linea(CX - 2, 38, CX + 2, 38, 3); g.linea(CX - 12, 46, CX - 9, 49, 3); g.px(CX + 9, 46, 3)      # brillos
    cabeza(g, sombra=None)
    ojos(g, tipo='normal'); cejas(g); nariz(g, c=1); boca(g, tipo='sonrisa')
    peinado(g, 'chino', 1, 2)
    g.contorno()
    return [g], ['#103820', '#38b060', '#f0d8b8']

def rubi():
    """El Esmeraldas en versión humana: pelo chino y sudadera beige (NPC del CCM)."""
    def sudadera(g):   # capucha detrás del cuello y cordones
        g.linea(CX - 9, 42, CX - 6, 47, 1); g.linea(CX + 9, 42, CX + 6, 47, 1)
        g.linea(CX - 2, 44, CX - 2, 50, 1); g.linea(CX + 2, 44, CX + 2, 50, 1)
        g.linea(CX - 14, 53, CX + 14, 53, 1)
    return [humano(ropa=2, cuello='redondo', peinado_n='chino', ojos_t='normal', boca_t='sonrisa', sombra=None, despues=sudadera)], ['#201818', '#c0a070', '#f0d0b0']

def rafa():
    """El protagonista: pelo corto oscuro peinado de lado, cejas gruesas, sudadera café con cordones."""
    def sudadera(g):
        g.linea(CX - 9, 42, CX - 6, 47, 1); g.linea(CX + 9, 42, CX + 6, 47, 1)
        g.linea(CX - 3, 45, CX - 3, 53, 1); g.linea(CX + 3, 45, CX + 3, 53, 1)
        g.px(CX - 3, 54, 3); g.px(CX + 3, 54, 3)
    def frente(g):   # pelo más lleno que baja a la frente, peinado un poco de lado, y cejas gruesas
        g.elipse(CX, 13, 13, 5.5, 1, lambda x, y: y <= 15 - (x - CX) // 6)
        for x in range(CX - 12, CX - 9): g.px(x, 17, 1); g.px(x, 18, 1)
        for x in range(CX + 10, CX + 13): g.px(x, 17, 1); g.px(x, 18, 1)
        cejas(g, cy=22, tipo='normal', grosor=2)
    return [humano(ropa=2, cuello='redondo', peinado_n='peinado', ojos_t='normal', cejas_t=None, boca_t='neutra', sombra=None, cara=frente, despues=sudadera)], ['#201410', '#7a4a28', '#ecc4a0']

def benji():
    """Profe de física: rapado, lentes sesenteros, sombra de barba, audífonos al cuello."""
    def rapado(g):   # sombra del pelo rapado arriba de la cabeza
        for y in range(10, 18):
            for x in range(W):
                if g.p[y][x] == 3 and x % 2 == 0 and y % 2 == 0 and ((x - CX) / 12.5) ** 2 + ((y - 22) / 12) ** 2 <= 1: g.px(x, y, 2)
    def barba(g):    # sombra de barba en la mandíbula
        for y in range(29, 38):
            for x in range(W):
                if g.p[y][x] == 3 and (x + y) % 2 == 0 and y % 2 == 1 and (abs(x - CX) > 5 or y >= 34): g.px(x, y, 2)
    def sesenteros(g):   # armazón grueso arriba (browline) y delgado abajo
        cy = 26
        for lado in (-1, 1):
            x = CX + lado * 5
            g.rect(x - 4, cy - 3, x + 4, cy - 2, 1)
            g.linea(x - 4, cy - 1, x - 3, cy + 2, 1); g.linea(x + 4, cy - 1, x + 3, cy + 2, 1); g.linea(x - 2, cy + 3, x + 2, cy + 3, 1)
        g.linea(CX - 1, cy - 2, CX + 1, cy - 2, 1)
        g.linea(CX - 9, cy - 2, CX - 12, cy - 2, 1); g.linea(CX + 9, cy - 2, CX + 12, cy - 2, 1)
    def cuello(g):
        audifonos(g)
    return [humano(ropa=2, cuello='polo', peinado_n=None, ojos_t='serio', cejas_t='normal', boca_t='sonrisa', sombra=None,
                   cara=lambda g: (rapado(g), barba(g)), despues=lambda g: (sesenteros(g), cuello(g)))], ['#201410', '#6a4a40', '#d0a070']

def el_camaron():
    g = G()
    import math as m
    # cuerpo curvo de camarón (segmentos en arco)
    for i, a in enumerate(range(-20, 200, 22)):
        r = m.radians(a); x = CX + 3 + 16 * m.cos(r); y = 30 + 18 * m.sin(r)
        g.elipse(x, y, 9 - i * 0.55, 8 - i * 0.5, 3 if i % 2 == 0 else 2)
    # cola
    g.poli([(CX - 14, 30), (CX - 24, 22), (CX - 22, 34)], 2); g.poli([(CX - 14, 30), (CX - 25, 32), (CX - 18, 40)], 2)
    # cabeza grande arriba a la derecha con la cara
    g.elipse(CX + 9, 22, 13, 13, 3)
    # antenas y bigotes
    g.linea(CX + 14, 10, CX + 22, 1, 1); g.linea(CX + 18, 12, CX + 27, 5, 1)
    # patitas
    for k in range(4): g.linea(CX - 4 + k * 5, 45, CX - 6 + k * 5, 51, 1)
    # pelo corto oscuro
    g.elipse(CX + 9, 12, 11, 4.5, 1, lambda x, y: y < 14)
    cara_chica(g, CX + 9, 19, ojos_t='feliz', boca_t='dientes')
    g.contorno()
    return [g], ['#401818', '#f07858', '#f8d0b0']

def pucio():
    g = G()
    # perro blanco esponjoso (samoyedo), de frente
    import math as m
    for a in range(0, 360, 20):
        r = m.radians(a); g.elipse(CX + 19 * m.cos(r), 42 + 12 * m.sin(r), 5, 5, 3)   # pecho esponjoso
    g.elipse(CX, 44, 20, 12, 3)
    # orejas
    g.poli([(CX - 15, 18), (CX - 13, 2), (CX - 4, 12)], 3); g.poli([(CX + 15, 18), (CX + 13, 2), (CX + 4, 12)], 3)
    g.poli([(CX - 13, 14), (CX - 12, 6), (CX - 7, 12)], 2); g.poli([(CX + 13, 14), (CX + 12, 6), (CX + 7, 12)], 2)
    # cabeza esponjosa
    for a in range(0, 360, 24):
        r = m.radians(a); g.elipse(CX + 15 * m.cos(r), 24 + 13 * m.sin(r), 4, 4, 3)
    g.elipse(CX, 24, 15, 13, 3)
    # hocico
    g.elipse(CX, 31, 7, 5, 3)
    g.elipse(CX, 28, 2.6, 2, 1)                  # nariz
    g.linea(CX, 30, CX, 32, 1); g.linea(CX - 3, 33, CX, 32, 1); g.linea(CX, 32, CX + 3, 33, 1)
    g.rect(CX - 1, 34, CX + 1, 36, 2)            # lengua
    g.rect(CX - 7, 20, CX - 5, 22, 1); g.rect(CX + 5, 20, CX + 7, 22, 1)   # ojos
    g.px(CX - 6, 20, 3); g.px(CX + 6, 20, 3)
    # sombras del pelaje
    for x, y in ((CX - 13, 30), (CX - 14, 32), (CX + 13, 30), (CX + 14, 32), (CX - 10, 46), (CX + 10, 46), (CX - 4, 50), (CX + 4, 50), (CX, 41)):
        g.px(x, y, 2); g.px(x + 1, y + 1, 2)
    g.contorno()
    return [g], ['#383030', '#b8b0a8', '#f8f8f8']

TODOS = ['el_zanahorio', 'el_esmeraldas', 'el_camaron', 'pucio', 'gonz_tsundere', 'gonshalom', 'chichon', 'el_tico', 'la_negra', 'el_peruano', 'romiikun', 'marina', 'huevito_cubano', 'pabo', 'cono', 'mr_camaron']
if __name__ == '__main__':
    for n in sys.argv[1:] or TODOS:
        frames, pal = globals()[n]()
        guardar(f'out_{n}.png', frames, pal)
