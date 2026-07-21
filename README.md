# Al Día — agregador de noticias

App web (instalable como PWA) que agrega noticias por RSS en 7 categorías:
política, deportes, económicas, culturales, ciencia y tecnología, sociedad y
espectáculos. En política, cada noticia muestra una etiqueta de **sesgo
político** del medio (izquierda / centro-izquierda / centro / centro-derecha
/ derecha) sin necesidad de abrir la noticia. Cada categoría tiene una
sección "Hoy" y otra "Últimos 7 días" (con la fecha de publicación visible).

## Estructura

```
news-app/
  backend/        FastAPI: fetcher de RSS, caché en memoria, API JSON
    sources.py     catálogo de fuentes RSS y sesgo político (editable aquí)
    fetcher.py      descarga/parseo de feeds
    main.py         endpoints /api/news, /api/categories + sirve el frontend
  frontend/        HTML/CSS/JS puro (sin build step), PWA instalable
  gen_icons.py     genera los iconos de la PWA
  render.yaml      config de despliegue en Render.com
  Dockerfile       config de despliegue en Koyeb.com (u otro host con Docker)
```

## Correr en local

```bash
cd news-app
source venv/bin/activate
cd backend
uvicorn main:app --reload --port 8000
```

Abrir http://localhost:8000

## Desplegar a internet (Render.com, gratis)

1. Sube esta carpeta `news-app` a un repositorio de GitHub (puede ser privado).
2. Entra a https://render.com, crea una cuenta (o inicia sesión con GitHub).
3. "New +" → "Blueprint" → selecciona el repo. Render detecta `render.yaml`
   automáticamente y configura el servicio.
4. Deploy. En unos minutos tendrás una URL tipo
   `https://al-dia-noticias.onrender.com`.

   Alternativa manual sin `render.yaml`: "New +" → "Web Service", selecciona
   el repo, y configura:
   - Build command: `pip install -r backend/requirements.txt`
   - Start command: `cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT`

## Desplegar a internet (Koyeb.com, gratis — alternativa a Render)

1. Sube esta carpeta a un repo de GitHub (ya está hecho si vienes de este
   proyecto: usa el repo existente).
2. Entra a https://www.koyeb.com y regístrate con **"Sign in with GitHub"**
   (evita los códigos de verificación por correo).
3. "Create Web Service" → "GitHub" → selecciona el repo `al-dia-noticias`.
4. Cuando pregunte el método de build, elige **"Dockerfile"** (Koyeb lo
   detecta automáticamente en la raíz del repo). No hace falta tocar nada
   más: el `Dockerfile` ya instala dependencias y arranca el servidor.
5. En "Ports", confirma que el puerto expuesto sea **8000** (así está
   configurado en el `Dockerfile`).
6. Deploy. En unos minutos Koyeb te da una URL pública tipo
   `https://al-dia-noticias-<tu-usuario>.koyeb.app`.

## Instalar en iPad / iPhone / Mac

Una vez tengas la URL pública:

- **iPhone / iPad (Safari):** abre la URL → botón compartir → "Añadir a
  pantalla de inicio". Queda como app instalada, con ícono propio.
- **Mac (Safari):** abre la URL → menú Archivo → "Añadir al Dock" (o
  Compartir → Añadir al Dock, según versión de macOS).

## Editar fuentes o sesgo político

Todo el catálogo de medios está en [`backend/sources.py`](backend/sources.py).
Cada fuente política tiene un campo `bias` (`izquierda`, `centro-izquierda`,
`centro`, `centro-derecha`, `derecha`). Para agregar, quitar o reclasificar un
medio, edita ese archivo y reinicia el servidor (en producción, Render
redepliega solo con cada `git push`).

## Notas técnicas

- Los feeds se cachean en memoria por 15 minutos para no saturar a los
  medios ni volverse lento; el botón ⟳ fuerza una recarga desde el cliente
  (pero respeta la caché del servidor).
- Si un feed RSS falla o cambia de URL, el sistema lo salta sin romper el
  resto (se ve en los logs del servidor como advertencia).
- El plan gratuito de Render "duerme" el servicio tras ~15 min sin tráfico;
  el primer request después de eso tarda unos segundos en despertar.
