# Dibuja los retratos de pelea y los sprites para caminar de los personajes y los guarda en public/assets.
# Uso:  python3 herramientas/dibujos/generar.py            (todos)
#       python3 herramientas/dibujos/generar.py pabo cono  (solo esos)
# Necesita Pillow (pip install pillow). OJO: sobrescribe retrato.png y mundo.png de esos personajes.
import os, sys
aqui = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, aqui)
import personajes as P
import sprites as S
from retratos import guardar

destino = os.path.join(aqui, '..', '..', 'public', 'assets', 'personajes')
ids = sys.argv[1:] or list(S.DEF)
for n in ids:
    frames, pal = getattr(P, n)()
    os.makedirs(os.path.join(destino, n), exist_ok=True)
    guardar(os.path.join(destino, n, 'retrato.png'), frames, pal)
    d = S.DEF[n]
    fr, base = S.armar(d['c'], d.get('r', ()), S.de_tabla(d['e']) if 'e' in d else None)
    S.imagen(fr, base, pal).save(os.path.join(destino, n, 'mundo.png'))
    print('✔', n)
