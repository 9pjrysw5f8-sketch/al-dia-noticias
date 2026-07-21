(() => {
  "use strict";

  const catTabsEl = document.getElementById("cat-tabs");
  const rangeTabsEl = document.getElementById("range-tabs");
  const biasNoteEl = document.getElementById("bias-note");

  const sectionToday = document.querySelector('.section[data-range="today"]');
  const sectionWeek = document.querySelector('.section[data-range="week"]');
  const sectionSearch = document.getElementById("search-section");

  const listTodayEl = document.getElementById("list-today");
  const listWeekEl = document.getElementById("list-week");
  const listSearchEl = document.getElementById("list-search");

  const emptyTodayEl = document.getElementById("empty-today");
  const emptyWeekEl = document.getElementById("empty-week");
  const emptySearchEl = document.getElementById("empty-search");
  const searchSummaryEl = document.getElementById("search-summary");

  const searchInputEl = document.getElementById("search-input");
  const searchClearEl = document.getElementById("search-clear");

  const loadingEl = document.getElementById("loading");
  const errorEl = document.getElementById("error-banner");
  const refreshBtn = document.getElementById("refresh-btn");

  const TZ_OFFSET = -new Date().getTimezoneOffset(); // minutos al este de UTC
  const STORAGE_KEY = "aldia:lastCategory";
  const SEARCH_DEBOUNCE_MS = 400;
  const MIN_SEARCH_LEN = 2;

  let categories = [];
  let categoryLabelByKey = {};
  let activeCategory = null;
  let activeRange = "today"; // "today" | "week"
  let searchQuery = "";
  let loadToken = 0;
  let searchToken = 0;
  let searchDebounceTimer = null;

  const PLACEHOLDER_EMOJI = {
    politica: "🏛️",
    deportes: "🏅",
    economia: "📈",
    cultura: "🎭",
    ciencia_tecnologia: "🔬",
    sociedad: "🧑‍🤝‍🧑",
    espectaculos: "🎬",
  };

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
    setTimeout(() => { errorEl.hidden = true; }, 5000);
  }

  function formatDateLabel(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    const today = new Date();
    const diffDays = Math.round((stripTime(today) - stripTime(d)) / 86400000);
    if (diffDays === 0) return "Hoy";
    if (diffDays === 1) return "Ayer";
    const opts = { day: "numeric", month: "short" };
    return d.toLocaleDateString("es-ES", opts);
  }

  function stripTime(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildTagsRow(article, { includeDate = false, includeCategory = false } = {}) {
    const tags = [];
    if (includeCategory) {
      const label = categoryLabelByKey[article.category] || article.category;
      tags.push(`<span class="tag tag-category">${escapeHtml(label)}</span>`);
    }
    tags.push(`<span class="tag tag-source">${escapeHtml(article.source)}</span>`);
    if (includeDate) {
      tags.push(`<span class="tag tag-date">${escapeHtml(formatDateLabel(article.published))}</span>`);
    }
    if (article.bias_label) {
      tags.push(
        `<span class="tag tag-bias ${escapeHtml(article.bias)}">${escapeHtml(article.bias_label)}</span>`
      );
    }
    return `<div class="tags">${tags.join("")}</div>`;
  }

  function renderList(el, articles, opts) {
    el.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (const a of articles) {
      const li = document.createElement("li");
      const emoji = PLACEHOLDER_EMOJI[a.category] || "📰";
      const thumbHtml = a.thumbnail
        ? `<img class="news-thumb" src="${escapeHtml(a.thumbnail)}" alt="" loading="lazy" onerror="this.outerHTML='<div class=&quot;news-thumb placeholder&quot;>${emoji}</div>'" />`
        : `<div class="news-thumb placeholder">${emoji}</div>`;

      li.innerHTML = `
        <a class="news-item" href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer">
          <div class="news-row">
            ${thumbHtml}
            <div class="news-body">
              <p class="news-title">${escapeHtml(a.title)}</p>
              ${buildTagsRow(a, opts)}
            </div>
          </div>
        </a>`;
      frag.appendChild(li);
    }
    el.appendChild(frag);
  }

  async function fetchJson(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function fetchNews(category, range) {
    return fetchJson(`/api/news?category=${encodeURIComponent(category)}&range=${range}&tz_offset=${TZ_OFFSET}`);
  }

  function fetchSearch(query) {
    return fetchJson(`/api/search?q=${encodeURIComponent(query)}&tz_offset=${TZ_OFFSET}`);
  }

  // ---- Vista: qué sección se muestra (hoy / semana / resultados de búsqueda) ----
  function updateViewVisibility() {
    const inSearch = searchQuery.length >= MIN_SEARCH_LEN;

    sectionSearch.hidden = !inSearch;
    sectionToday.hidden = inSearch || activeRange !== "today";
    sectionWeek.hidden = inSearch || activeRange !== "week";

    rangeTabsEl.classList.toggle("disabled", inSearch);
    biasNoteEl.hidden = inSearch || activeCategory !== "politica";
  }

  function setRange(range) {
    activeRange = range;
    for (const btn of rangeTabsEl.querySelectorAll(".range-tab")) {
      btn.classList.toggle("active", btn.dataset.range === range);
    }
    updateViewVisibility();
  }

  // ---- Categorías ----
  function highlightActiveTab() {
    for (const btn of catTabsEl.querySelectorAll(".cat-tab")) {
      btn.classList.toggle("active", btn.dataset.key === activeCategory);
    }
  }

  function buildTabs() {
    catTabsEl.innerHTML = "";
    for (const cat of categories) {
      const btn = document.createElement("button");
      btn.className = "cat-tab";
      btn.type = "button";
      btn.dataset.key = cat.key;
      btn.textContent = cat.label;
      btn.addEventListener("click", () => {
        if (searchQuery) clearSearch();
        loadCategory(cat.key);
      });
      catTabsEl.appendChild(btn);
    }
  }

  async function loadCategory(category) {
    const myToken = ++loadToken;
    activeCategory = category;
    localStorage.setItem(STORAGE_KEY, category);
    highlightActiveTab();
    updateViewVisibility();

    loadingEl.hidden = false;
    emptyTodayEl.hidden = true;
    emptyWeekEl.hidden = true;
    listTodayEl.innerHTML = "";
    listWeekEl.innerHTML = "";

    try {
      const [today, week] = await Promise.all([
        fetchNews(category, "today"),
        fetchNews(category, "week"),
      ]);
      if (myToken !== loadToken) return; // otra carga ya en curso

      renderList(listTodayEl, today.articles, {});
      renderList(listWeekEl, week.articles, { includeDate: true });
      emptyTodayEl.hidden = today.articles.length > 0;
      emptyWeekEl.hidden = week.articles.length > 0;
    } catch (err) {
      console.error(err);
      showError("No se pudieron cargar las noticias. Intenta actualizar.");
    } finally {
      if (myToken === loadToken) loadingEl.hidden = true;
    }
  }

  // ---- Búsqueda ----
  async function doSearch(query) {
    const myToken = ++searchToken;
    searchQuery = query;
    updateViewVisibility();
    loadingEl.hidden = false;
    emptySearchEl.hidden = true;
    searchSummaryEl.textContent = `Buscando "${query}"…`;

    try {
      const data = await fetchSearch(query);
      if (myToken !== searchToken) return;
      renderList(listSearchEl, data.articles, { includeDate: true, includeCategory: true });
      emptySearchEl.hidden = data.articles.length > 0;
      searchSummaryEl.textContent = data.articles.length
        ? `${data.articles.length} resultado(s) para "${query}" (últimos 7 días, todas las categorías)`
        : `Sin resultados para "${query}"`;
    } catch (err) {
      console.error(err);
      showError("No se pudo completar la búsqueda.");
    } finally {
      if (myToken === searchToken) loadingEl.hidden = true;
    }
  }

  function clearSearch() {
    searchToken++; // invalida búsquedas en curso
    searchQuery = "";
    searchInputEl.value = "";
    searchClearEl.hidden = true;
    updateViewVisibility();
  }

  searchInputEl.addEventListener("input", () => {
    const value = searchInputEl.value.trim();
    searchClearEl.hidden = value.length === 0;
    clearTimeout(searchDebounceTimer);

    if (value.length < MIN_SEARCH_LEN) {
      if (searchQuery) { searchQuery = ""; updateViewVisibility(); }
      return;
    }
    searchDebounceTimer = setTimeout(() => doSearch(value), SEARCH_DEBOUNCE_MS);
  });

  searchInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const value = searchInputEl.value.trim();
      clearTimeout(searchDebounceTimer);
      if (value.length >= MIN_SEARCH_LEN) doSearch(value);
    } else if (e.key === "Escape") {
      clearSearch();
    }
  });

  searchClearEl.addEventListener("click", () => {
    clearSearch();
    searchInputEl.focus();
  });

  for (const btn of rangeTabsEl.querySelectorAll(".range-tab")) {
    btn.addEventListener("click", () => {
      if (searchQuery) clearSearch();
      setRange(btn.dataset.range);
    });
  }

  async function init() {
    try {
      categories = await fetchJson("/api/categories");
      categoryLabelByKey = Object.fromEntries(categories.map((c) => [c.key, c.label]));
    } catch (err) {
      showError("No se pudo conectar con el servidor.");
      return;
    }
    buildTabs();

    const saved = localStorage.getItem(STORAGE_KEY);
    const startCategory = categories.some((c) => c.key === saved) ? saved : "politica";
    loadCategory(startCategory);
  }

  refreshBtn.addEventListener("click", () => {
    refreshBtn.classList.add("spinning");
    const task = searchQuery ? doSearch(searchQuery) : loadCategory(activeCategory);
    task.finally(() => {
      setTimeout(() => refreshBtn.classList.remove("spinning"), 400);
    });
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  init();
})();
