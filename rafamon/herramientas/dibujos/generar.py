# Dibuja los retratos de pelea y los sprites para caminar de los personajes y los guarda en public/assets.
# Uso:  python3 herramientas/dibujos/generar.py            (todos)
#       python3 herramientas/dibujos/generar.py pabo cono  (solo esos)
# Los NPCs (benji, rubi) van a public/assets/npcs/ y Rafa a public/assets/jugador/.
# Necesita Pillow (pip install pillow). OJO: sobrescribe retrato.png y mundo.png de esos personajes.
import os, sys
aqui = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, aqui)
import personajes as P
import sprites as S
from retratos import guardar

assets = os.path.join(aqui, '..', '..', 'public', 'assets')
ids = sys.argv[1:] or list(S.DEF) + list(S.NPCS)
for n in ids:
    frames, pal = getattr(P, n)()
    d, carpeta = (S.DEF[n], 'personajes') if n in S.DEF else (S.NPCS[n], 'npcs')
    destino = os.path.join(assets, 'jugador') if n == 'rafa' else os.path.join(assets, carpeta, n)
    os.makedirs(destino, exist_ok=True)
    guardar(os.path.join(destino, 'retrato.png'), frames, pal)
    fr, base = S.armar(d['c'], d.get('r', ()), S.especial_de(d))
    S.imagen(fr, base, pal).save(os.path.join(destino, 'mundo.png'))
    print('✔', n)
