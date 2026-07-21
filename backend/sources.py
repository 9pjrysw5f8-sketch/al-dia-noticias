"""
Catálogo de fuentes RSS por categoría.

Cada fuente es un dict:
  name: nombre visible del medio
  url: URL del feed RSS
  bias: (solo para categoría 'politica') una de:
        "izquierda", "centro-izquierda", "centro", "centro-derecha", "derecha"
        Clasificación basada en evaluaciones públicas conocidas
        (estilo AllSides / Media Bias Fact Check / Ad Fontes Media),
        adaptada de forma editorial. Es una guía orientativa, no un
        veredicto absoluto.
  country: país/región de origen (referencia informativa)

CATEGORIES define el orden y las claves usadas en la API/frontend.

IMPORTANTE: cada URL de feed debe aparecer una sola vez en todo este
catálogo. Si el mismo feed se usa en dos categorías, las mismas noticias
aparecen duplicadas en ambas pestañas.
"""

CATEGORIES = [
    {"key": "politica", "label": "Política"},
    {"key": "deportes", "label": "Deportes"},
    {"key": "economia", "label": "Económicas"},
    {"key": "cultura", "label": "Culturales"},
    {"key": "ciencia_tecnologia", "label": "Ciencia y Tecnología"},
    {"key": "sociedad", "label": "Sociales"},
    {"key": "espectaculos", "label": "Espectáculos"},
]

SOURCES = {
    # ------------------------------------------------------------------
    # POLÍTICA — cobertura amplia e intencional a lo largo del espectro,
    # EE.UU. y Europa principalmente, con España, Argentina y Colombia.
    # ------------------------------------------------------------------
    "politica": [
        # Izquierda
        {"name": "The Guardian (Politics)", "url": "https://www.theguardian.com/politics/rss", "bias": "izquierda", "country": "UK"},
        {"name": "HuffPost", "url": "https://chaski.huffpost.com/us/auto/vertical/politics", "bias": "izquierda", "country": "EE.UU."},
        {"name": "Mother Jones", "url": "https://www.motherjones.com/politics/feed/", "bias": "izquierda", "country": "EE.UU."},
        {"name": "The Nation", "url": "https://www.thenation.com/subject/politics/feed/", "bias": "izquierda", "country": "EE.UU."},

        # Centro-izquierda
        {"name": "The New York Times (Politics)", "url": "https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml", "bias": "centro-izquierda", "country": "EE.UU."},
        {"name": "The Washington Post (Politics)", "url": "https://feeds.washingtonpost.com/rss/politics", "bias": "centro-izquierda", "country": "EE.UU."},
        {"name": "CNN Politics", "url": "http://rss.cnn.com/rss/cnn_allpolitics.rss", "bias": "centro-izquierda", "country": "EE.UU."},
        {"name": "NPR Politics", "url": "https://feeds.npr.org/1014/rss.xml", "bias": "centro-izquierda", "country": "EE.UU."},
        {"name": "Le Monde (Politique)", "url": "https://www.lemonde.fr/politique/rss_full.xml", "bias": "centro-izquierda", "country": "Francia"},

        # Centro
        {"name": "BBC News (Politics)", "url": "http://feeds.bbci.co.uk/news/politics/rss.xml", "bias": "centro", "country": "UK"},
        {"name": "Politico", "url": "https://www.politico.com/rss/politics08.xml", "bias": "centro", "country": "EE.UU."},
        {"name": "La Vanguardia (Política)", "url": "https://www.lavanguardia.com/rss/politica.xml", "bias": "centro", "country": "España"},
        {"name": "El Tiempo (Política)", "url": "https://www.eltiempo.com/rss/politica.xml", "bias": "centro", "country": "Colombia"},

        # Centro-derecha
        {"name": "The Wall Street Journal (Politics)", "url": "https://feeds.a.dj.com/rss/RSSWSJD.xml", "bias": "centro-derecha", "country": "EE.UU."},
        {"name": "The Hill", "url": "https://thehill.com/homenews/feed/", "bias": "centro-derecha", "country": "EE.UU."},
        {"name": "The Economist (Politics)", "url": "https://www.economist.com/international/rss.xml", "bias": "centro-derecha", "country": "UK"},
        {"name": "El Mundo (España)", "url": "https://e00-elmundo.uecdn.es/rss/espana.xml", "bias": "centro-derecha", "country": "España"},
        {"name": "Clarín (Política)", "url": "https://www.clarin.com/rss/politica/", "bias": "centro-derecha", "country": "Argentina"},

        # Derecha
        {"name": "Fox News Politics", "url": "https://moxie.foxnews.com/google-publisher/politics.xml", "bias": "derecha", "country": "EE.UU."},
        {"name": "New York Post (Politics)", "url": "https://nypost.com/politics/feed/", "bias": "derecha", "country": "EE.UU."},
        {"name": "Washington Examiner", "url": "https://www.washingtonexaminer.com/section/news/rss.xml", "bias": "derecha", "country": "EE.UU."},
        {"name": "Breitbart News", "url": "https://feeds.feedburner.com/breitbart", "bias": "derecha", "country": "EE.UU."},
    ],

    # ------------------------------------------------------------------
    "deportes": [
        {"name": "BBC Sport", "url": "http://feeds.bbci.co.uk/sport/rss.xml"},
        {"name": "BBC Football", "url": "http://feeds.bbci.co.uk/sport/football/rss.xml"},
        {"name": "ESPN", "url": "https://www.espn.com/espn/rss/news"},
        {"name": "ESPN (Soccer)", "url": "https://www.espn.com/espn/rss/soccer/news"},
        {"name": "The Guardian (Sport)", "url": "https://www.theguardian.com/uk/sport/rss"},
        {"name": "The Guardian (Football)", "url": "https://www.theguardian.com/football/rss"},
        {"name": "Marca", "url": "https://e00-marca.uecdn.es/rss/portada.xml"},
        {"name": "AS", "url": "https://as.com/rss/tags/ultimas_noticias.xml"},
        {"name": "Sky Sports", "url": "https://www.skysports.com/rss/12040"},
        {"name": "Clarín (Deportes)", "url": "https://www.clarin.com/rss/deportes/"},
    ],

    # ------------------------------------------------------------------
    "economia": [
        {"name": "CNBC (Economy)", "url": "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=20910258"},
        {"name": "Financial Times (World)", "url": "https://www.ft.com/rss/home"},
        {"name": "Reuters Business (vía Google News)", "url": "https://news.google.com/rss/search?q=when:1d+allinurl:reuters.com/business&hl=en-US&gl=US&ceid=US:en"},
        {"name": "The Economist (Business)", "url": "https://www.economist.com/business/rss.xml"},
        {"name": "Expansión (España)", "url": "https://e00-expansion.uecdn.es/rss/portada.xml"},
        {"name": "BBC Business", "url": "http://feeds.bbci.co.uk/news/business/rss.xml"},
        {"name": "Clarín (Economía)", "url": "https://www.clarin.com/rss/economia/"},
    ],

    # ------------------------------------------------------------------
    "cultura": [
        {"name": "BBC Culture", "url": "http://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml"},
        {"name": "The Guardian (Culture)", "url": "https://www.theguardian.com/culture/rss"},
        {"name": "The New York Times (Arts)", "url": "https://rss.nytimes.com/services/xml/rss/nyt/Arts.xml"},
        {"name": "El País (Cultura)", "url": "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/cultura/portada"},
        {"name": "France 24 (Culture)", "url": "https://www.france24.com/en/culture/rss"},
    ],

    # ------------------------------------------------------------------
    "ciencia_tecnologia": [
        {"name": "BBC Science & Environment", "url": "http://feeds.bbci.co.uk/news/science_and_environment/rss.xml"},
        {"name": "The New York Times (Science)", "url": "https://rss.nytimes.com/services/xml/rss/nyt/Science.xml"},
        {"name": "TechCrunch", "url": "https://techcrunch.com/feed/"},
        {"name": "Ars Technica", "url": "https://feeds.arstechnica.com/arstechnica/index"},
        {"name": "Wired", "url": "https://www.wired.com/feed/rss"},
        {"name": "The Verge", "url": "https://www.theverge.com/rss/index.xml"},
        {"name": "MIT Technology Review", "url": "https://www.technologyreview.com/feed/"},
        {"name": "Xataka (España)", "url": "https://www.xataka.com/index.xml"},
        {"name": "New Scientist", "url": "https://www.newscientist.com/feed/home/"},
    ],

    # ------------------------------------------------------------------
    "sociedad": [
        {"name": "BBC News (UK)", "url": "http://feeds.bbci.co.uk/news/uk/rss.xml"},
        {"name": "The Guardian (Society)", "url": "https://www.theguardian.com/society/rss"},
        {"name": "El País (Sociedad)", "url": "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/sociedad/portada"},
        {"name": "NPR (National)", "url": "https://feeds.npr.org/1003/rss.xml"},
        {"name": "Deutsche Welle (Alemania)", "url": "https://rss.dw.com/rdf/rss-en-ger"},
        {"name": "Clarín (Sociedad)", "url": "https://www.clarin.com/rss/sociedad/"},
    ],

    # ------------------------------------------------------------------
    "espectaculos": [
        {"name": "Variety", "url": "https://variety.com/feed/"},
        {"name": "Rolling Stone", "url": "https://www.rollingstone.com/feed/"},
        {"name": "The Hollywood Reporter", "url": "https://www.hollywoodreporter.com/feed/"},
        {"name": "El País (Gente y Estilo)", "url": "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/gente/portada"},
    ],
}

BIAS_LABELS = {
    "izquierda": "Izquierda",
    "centro-izquierda": "Centro-izquierda",
    "centro": "Centro",
    "centro-derecha": "Centro-derecha",
    "derecha": "Derecha",
}
