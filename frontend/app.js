(() => {
  "use strict";

  const catTabsEl = document.getElementById("cat-tabs");
  const listTodayEl = document.getElementById("list-today");
  const listWeekEl = document.getElementById("list-week");
  const emptyTodayEl = document.getElementById("empty-today");
  const emptyWeekEl = document.getElementById("empty-week");
  const loadingEl = document.getElementById("loading");
  const errorEl = document.getElementById("error-banner");
  const refreshBtn = document.getElementById("refresh-btn");

  const TZ_OFFSET = -new Date().getTimezoneOffset(); // minutos al este de UTC
  const STORAGE_KEY = "aldia:lastCategory";

  let categories = [];
  let activeCategory = null;
  let loadToken = 0;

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
    if (diffDays === 1) return "Ayer";
    const opts = { day: "numeric", month: "short" };
    return d.toLocaleDateString("es-ES", opts);
  }

  function stripTime(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }

  function buildTagsRow(article, includeDate) {
    const tags = [];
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

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderList(el, articles, includeDate) {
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
              ${buildTagsRow(a, includeDate)}
            </div>
          </div>
        </a>`;
      frag.appendChild(li);
    }
    el.appendChild(frag);
  }

  async function fetchNews(category, range) {
    const url = `/api/news?category=${encodeURIComponent(category)}&range=${range}&tz_offset=${TZ_OFFSET}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function loadCategory(category) {
    const myToken = ++loadToken;
    activeCategory = category;
    localStorage.setItem(STORAGE_KEY, category);
    highlightActiveTab();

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

      renderList(listTodayEl, today.articles, false);
      renderList(listWeekEl, week.articles, true);
      emptyTodayEl.hidden = today.articles.length > 0;
      emptyWeekEl.hidden = week.articles.length > 0;
    } catch (err) {
      console.error(err);
      showError("No se pudieron cargar las noticias. Intenta actualizar.");
    } finally {
      if (myToken === loadToken) loadingEl.hidden = true;
    }
  }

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
      btn.addEventListener("click", () => loadCategory(cat.key));
      catTabsEl.appendChild(btn);
    }
  }

  async function init() {
    try {
      const res = await fetch("/api/categories");
      categories = await res.json();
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
    loadCategory(activeCategory).finally(() => {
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
