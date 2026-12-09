import { EDITION_META, INITIAL_DATA, RSS_FEEDS } from "./data.js";

const STORAGE_KEYS = {
  theme: "pulse-tui-theme",
  liveRss: "pulse-live-rss",
  refreshMinutes: "pulse-refresh-minutes",
  disabledFeeds: "pulse-disabled-feeds"
};

const THEMES = [
  { id: "everforest-dark", label: "everforest dark" },
  { id: "nord-dark", label: "nord dark" },
  { id: "everforest-light", label: "everforest light" }
];

const SPINNER_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

const SECTION_SHORTCUTS = [
  "#frontpage",
  "#ai-desk",
  "#networking",
  "#cybersecurity",
  "#hardware",
  "#greentech",
  "#social-pt",
  "#kids-pt",
  "#sports-benfica"
];

const state = {
  data: structuredClone(INITIAL_DATA),
  searchQuery: "",
  socialFilter: "all",
  aiFilter: "all",
  ptCityFilter: "all",
  kidsAgeFilter: "all",
  liveRss: readStorage(STORAGE_KEYS.liveRss) === "true",
  refreshMinutes: Number(readStorage(STORAGE_KEYS.refreshMinutes) ?? EDITION_META.defaultRefreshMinutes),
  disabledFeeds: new Set(readJsonStorage(STORAGE_KEYS.disabledFeeds, [])),
  lastUpdated: new Date(),
  refreshTimerId: null,
  spinnerTimerId: null,
  syncing: false
};

const els = {
  liveClock: document.getElementById("liveClock"),
  liveDate: document.getElementById("liveDate"),
  weatherSummary: document.getElementById("weatherSummary"),
  refreshBtn: document.getElementById("refreshBtn"),
  syncGlyph: document.getElementById("syncGlyph"),
  refreshLabel: document.getElementById("refreshLabel"),
  cycleThemeBtn: document.getElementById("cycleThemeBtn"),
  footerThemeName: document.getElementById("footerThemeName"),
  syncProgressbar: document.getElementById("syncProgressbar"),
  syncProgressFill: document.getElementById("syncProgressFill"),
  feedFraction: document.getElementById("feedFraction"),
  openSettingsBtn: document.getElementById("openSettingsBtn"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  applySettingsBtn: document.getElementById("applySettingsBtn"),
  settingsDialog: document.getElementById("settingsDialog"),
  searchForm: document.getElementById("searchForm"),
  searchInput: document.getElementById("searchInput"),
  clearSearchBtn: document.getElementById("clearSearchBtn"),
  searchBanner: document.getElementById("searchBanner"),
  searchSummary: document.getElementById("searchSummary"),
  webSearchFallback: document.getElementById("webSearchFallback"),
  lastUpdatedTime: document.getElementById("lastUpdatedTime"),
  feedModeLabel: document.getElementById("feedModeLabel"),
  worldLeadContainer: document.getElementById("worldLeadContainer"),
  worldList: document.getElementById("worldList"),
  portugalLeadContainer: document.getElementById("portugalLeadContainer"),
  portugalList: document.getElementById("portugalList"),
  socialTrendsGrid: document.getElementById("socialTrendsGrid"),
  aiDeskGrid: document.getElementById("aiDeskGrid"),
  aiGeneralList: document.getElementById("aiGeneralList"),
  aiGoogleList: document.getElementById("aiGoogleList"),
  aiReposList: document.getElementById("aiReposList"),
  aiTutorialsList: document.getElementById("aiTutorialsList"),
  ddiPulseBar: document.getElementById("ddiPulseBar"),
  networkingGrid: document.getElementById("networkingGrid"),
  cyberStoriesList: document.getElementById("cyberStoriesList"),
  cveTableBody: document.getElementById("cveTableBody"),
  gadgetsList: document.getElementById("gadgetsList"),
  makerList: document.getElementById("makerList"),
  printingNewsList: document.getElementById("printingNewsList"),
  printingTrendsGrid: document.getElementById("printingTrendsGrid"),
  greenTechGrid: document.getElementById("greenTechGrid"),
  socialPtGrid: document.getElementById("socialPtGrid"),
  kidsPtGrid: document.getElementById("kidsPtGrid"),
  benficaMatchBox: document.getElementById("benficaMatchBox"),
  standingsBody: document.getElementById("standingsBody"),
  benficaNewsList: document.getElementById("benficaNewsList"),
  broaderSportsList: document.getElementById("broaderSportsList"),
  liveRssToggle: document.getElementById("liveRssToggle"),
  refreshIntervalSelect: document.getElementById("refreshIntervalSelect"),
  rssSourcesList: document.getElementById("rssSourcesList")
};

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore restricted storage environments
  }
}

function readJsonStorage(key, fallback) {
  const raw = readStorage(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function formatMinutesAgo(minutes) {
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${Math.round(minutes)}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function safeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "#";
  } catch {
    return "#";
  }
}

function matchesSearch(...fields) {
  if (!state.searchQuery) return true;
  const q = state.searchQuery.toLowerCase();
  return fields.some((field) => String(field ?? "").toLowerCase().includes(q));
}

function createEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createExternalLink(href, text, className) {
  const link = createEl("a", className, text);
  link.href = safeUrl(href);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

/* ── Theme Engine (Matches Lab Dashboard: everforest-dark | nord-dark | everforest-light) ── */
function getCurrentTheme() {
  const current = document.documentElement.dataset.theme;
  return THEMES.some((t) => t.id === current) ? current : "everforest-dark";
}

function applyTheme(themeId) {
  const match = THEMES.find((t) => t.id === themeId) || THEMES[0];
  document.documentElement.dataset.theme = match.id;
  writeStorage(STORAGE_KEYS.theme, match.id);
  syncThemeUI(match);
}

function syncThemeUI(themeObj) {
  const match = themeObj || THEMES.find((t) => t.id === getCurrentTheme()) || THEMES[0];
  els.cycleThemeBtn.textContent = match.label;
  els.footerThemeName.textContent = match.id;
  const radio = document.querySelector(`input[name="themePreference"][value="${match.id}"]`);
  if (radio) radio.checked = true;
}

function cycleTheme() {
  const currentId = getCurrentTheme();
  const idx = THEMES.findIndex((t) => t.id === currentId);
  const next = THEMES[(idx + 1) % THEMES.length];
  applyTheme(next.id);
}

/* ── Feed Progress Bar & Braille Sync Spinner ──────────────────────────── */
function setProgress(pct, activeCount, totalCount, syncing = false) {
  els.syncProgressFill.style.width = `${pct}%`;
  els.syncProgressFill.classList.toggle("is-syncing", syncing);
  els.syncProgressbar.setAttribute("aria-valuenow", String(Math.round(pct)));
  els.feedFraction.replaceChildren();
  const strong = document.createElement("strong");
  strong.textContent = `${activeCount}/${totalCount}`;
  els.feedFraction.appendChild(strong);
  els.feedFraction.appendChild(document.createTextNode(" feeds"));
}

function startSpinner() {
  if (state.spinnerTimerId) return;
  let frame = 0;
  els.syncGlyph.className = "glyph-active";
  els.syncGlyph.textContent = SPINNER_FRAMES[0];
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return;
  state.spinnerTimerId = setInterval(() => {
    frame = (frame + 1) % SPINNER_FRAMES.length;
    els.syncGlyph.textContent = SPINNER_FRAMES[frame];
  }, 85);
}

function stopSpinner() {
  if (state.spinnerTimerId) {
    clearInterval(state.spinnerTimerId);
    state.spinnerTimerId = null;
  }
  els.syncGlyph.className = "glyph-ok";
  els.syncGlyph.textContent = "✓";
}

/* ── Renderers ─────────────────────────────────────────────────────────── */
function renderLeadStory(container, story) {
  container.replaceChildren();
  if (!matchesSearch(story.title, story.summary, story.source)) return 0;

  const article = createEl("article", "lead-story");

  if (story.image) {
    const imgLink = createExternalLink(story.url, "", "lead-image-wrap");
    const img = document.createElement("img");
    img.src = story.image;
    img.alt = story.imageAlt || story.title;
    img.loading = "eager";
    img.decoding = "async";
    imgLink.appendChild(img);
    article.appendChild(imgLink);
  }

  const body = createEl("div");
  const h = createEl("h3", "lead-headline");
  h.appendChild(createExternalLink(story.url, story.title));
  body.appendChild(h);

  body.appendChild(createEl("p", "story-summary", story.summary));

  const meta = createEl("div", "story-meta");
  meta.appendChild(createEl("span", "source-name", story.source));
  meta.appendChild(createEl("span", "meta-sep", "·"));
  meta.appendChild(createEl("span", "tabular", formatMinutesAgo(story.minutesAgo)));
  body.appendChild(meta);

  article.appendChild(body);
  container.appendChild(article);
  return 1;
}

function renderStoryList(listEl, stories, { showSummary = true, headingTag = "h3" } = {}) {
  listEl.replaceChildren();
  const filtered = stories.filter((s) => matchesSearch(s.title, s.summary, s.source));

  if (filtered.length === 0) {
    listEl.appendChild(createEl("li", "empty-state", "No matching items for the current filter."));
    return 0;
  }

  for (const story of filtered) {
    const li = createEl("li", "tree-item");
    const h = createEl(headingTag, "story-title");
    h.appendChild(createExternalLink(story.url, story.title));
    li.appendChild(h);

    if (showSummary && story.summary) {
      li.appendChild(createEl("p", "story-summary", story.summary));
    }

    const meta = createEl("div", "story-meta");
    meta.appendChild(createEl("span", "source-name", story.source));
    meta.appendChild(createEl("span", "meta-sep", "·"));
    meta.appendChild(createEl("span", "tabular", formatMinutesAgo(story.minutesAgo)));
    li.appendChild(meta);

    listEl.appendChild(li);
  }
  return filtered.length;
}

function renderSocialTrends() {
  els.socialTrendsGrid.replaceChildren();
  const filtered = state.data.socialTrends.filter((item) => {
    const platformMatch = state.socialFilter === "all" || item.platform === state.socialFilter;
    return platformMatch && matchesSearch(item.topic, item.context, item.region, item.platform);
  });

  if (filtered.length === 0) {
    els.socialTrendsGrid.appendChild(createEl("p", "empty-state", "No matching social trends."));
    return 0;
  }

  for (const item of filtered) {
    const entry = createEl("article", "trend-item");
    const head = createEl("div", "trend-head");
    head.appendChild(createExternalLink(item.url, item.topic, "trend-topic"));
    head.appendChild(createEl("span", "trend-volume tabular", item.volume));
    entry.appendChild(head);

    entry.appendChild(createEl("p", "trend-context", item.context));

    const meta = createEl("div", "story-meta");
    meta.appendChild(createEl("span", "trend-platform", item.platform === "x" ? "x.com" : "instagram"));
    meta.appendChild(createEl("span", "meta-sep", "·"));
    meta.appendChild(createEl("span", "", item.region));
    entry.appendChild(meta);

    els.socialTrendsGrid.appendChild(entry);
  }
  return filtered.length;
}

function renderAiDesk() {
  let count = 0;
  count += renderStoryList(els.aiGeneralList, state.data.ai.general, { headingTag: "h4" });
  count += renderStoryList(els.aiGoogleList, state.data.ai.googleAi, { headingTag: "h4" });

  els.aiReposList.replaceChildren();
  const filteredRepos = state.data.ai.toolsAndRepos.filter((r) =>
    matchesSearch(r.name, r.kind, r.summary)
  );
  if (filteredRepos.length === 0) {
    els.aiReposList.appendChild(createEl("li", "empty-state", "No matching repos or tools."));
  } else {
    for (const repo of filteredRepos) {
      const li = createEl("li", "tree-item");
      li.appendChild(createExternalLink(repo.url, repo.name, "repo-name"));
      li.appendChild(createEl("div", "repo-metric tabular", `${repo.kind} · ${repo.metric}`));
      li.appendChild(createEl("p", "story-summary", repo.summary));
      els.aiReposList.appendChild(li);
    }
    count += filteredRepos.length;
  }

  els.aiTutorialsList.replaceChildren();
  const filteredTuts = state.data.ai.tutorials.filter((t) =>
    matchesSearch(t.title, t.source, t.readTime)
  );
  if (filteredTuts.length === 0) {
    els.aiTutorialsList.appendChild(createEl("li", "empty-state", "No matching tutorials."));
  } else {
    for (const tut of filteredTuts) {
      const li = createEl("li", "tree-item");
      const h = createEl("h4", "story-title");
      h.appendChild(createExternalLink(tut.url, tut.title));
      li.appendChild(h);
      const meta = createEl("div", "story-meta");
      meta.appendChild(createEl("span", "source-name", tut.source));
      meta.appendChild(createEl("span", "meta-sep", "·"));
      meta.appendChild(createEl("span", "tabular", tut.readTime));
      li.appendChild(meta);
      els.aiTutorialsList.appendChild(li);
    }
    count += filteredTuts.length;
  }

  const isFiltered = state.aiFilter !== "all";
  els.aiDeskGrid.classList.toggle("is-filtered", isFiltered);
  for (const col of els.aiDeskGrid.querySelectorAll("[data-ai-group]")) {
    const group = col.getAttribute("data-ai-group");
    col.hidden = isFiltered && group !== state.aiFilter;
  }

  return count;
}

function renderNetworking() {
  els.ddiPulseBar.replaceChildren();
  for (const metric of state.data.networking.pulse) {
    const wrap = createEl("div");
    wrap.appendChild(createEl("dt", "", metric.label));
    wrap.appendChild(createEl("dd", "tabular", metric.value));
    els.ddiPulseBar.appendChild(wrap);
  }

  els.networkingGrid.replaceChildren();
  const filtered = state.data.networking.stories.filter((s) =>
    matchesSearch(s.title, s.summary, s.source)
  );
  if (filtered.length === 0) {
    els.networkingGrid.appendChild(createEl("p", "empty-state", "No matching networking stories."));
    return 0;
  }

  for (const story of filtered) {
    const cell = createEl("article", "editorial-cell");
    const h = createEl("h3", "story-title");
    h.appendChild(createExternalLink(story.url, story.title));
    cell.appendChild(h);
    cell.appendChild(createEl("p", "story-summary", story.summary));
    const meta = createEl("div", "story-meta");
    meta.appendChild(createEl("span", "source-name", story.source));
    meta.appendChild(createEl("span", "meta-sep", "·"));
    meta.appendChild(createEl("span", "tabular", formatMinutesAgo(story.minutesAgo)));
    cell.appendChild(meta);
    els.networkingGrid.appendChild(cell);
  }
  return filtered.length;
}

function renderCybersecurity() {
  const count = renderStoryList(els.cyberStoriesList, state.data.cybersecurity.stories);

  els.cveTableBody.replaceChildren();
  const filteredCves = state.data.cybersecurity.advisories.filter((row) =>
    matchesSearch(row.cve, row.product, row.severity, row.status)
  );

  for (const row of filteredCves) {
    const tr = document.createElement("tr");
    tr.appendChild(createEl("td", "tabular", row.cve));
    tr.appendChild(createEl("td", "", row.product));

    const sevTd = document.createElement("td");
    const sevClass =
      row.severity === "Critical"
        ? "sev-cell sev-critical"
        : row.severity === "High"
          ? "sev-cell sev-high"
          : "sev-cell sev-medium";
    sevTd.appendChild(createEl("span", sevClass, row.severity));
    tr.appendChild(sevTd);

    tr.appendChild(createEl("td", "", row.status));
    els.cveTableBody.appendChild(tr);
  }

  return count + filteredCves.length;
}

function renderHardware() {
  let count = 0;
  count += renderStoryList(els.gadgetsList, state.data.hardware.gadgets);
  count += renderStoryList(els.makerList, state.data.hardware.maker);
  count += renderStoryList(els.printingNewsList, state.data.hardware.printing3dNews, { headingTag: "h4" });

  els.printingTrendsGrid.replaceChildren();
  const filteredTrends = state.data.hardware.printing3dInstagram.filter((item) =>
    matchesSearch(item.topic, item.context, "instagram", "3d printing")
  );
  if (filteredTrends.length === 0) {
    els.printingTrendsGrid.appendChild(createEl("p", "empty-state", "No matching 3D printing Instagram trends."));
  } else {
    for (const item of filteredTrends) {
      const entry = createEl("article", "trend-item");
      const head = createEl("div", "trend-head");
      head.appendChild(createExternalLink(item.url, item.topic, "trend-topic"));
      head.appendChild(createEl("span", "trend-volume tabular", item.volume));
      entry.appendChild(head);

      entry.appendChild(createEl("p", "trend-context", item.context));

      const meta = createEl("div", "story-meta");
      meta.appendChild(createEl("span", "trend-platform", "instagram"));
      meta.appendChild(createEl("span", "meta-sep", "·"));
      meta.appendChild(createEl("span", "", "3D printing"));
      entry.appendChild(meta);

      els.printingTrendsGrid.appendChild(entry);
    }
    count += filteredTrends.length;
  }

  return count;
}

function renderGreenTech() {
  els.greenTechGrid.replaceChildren();
  const filtered = state.data.greentech.filter((s) =>
    matchesSearch(s.title, s.summary, s.source)
  );
  if (filtered.length === 0) {
    els.greenTechGrid.appendChild(createEl("p", "empty-state", "No matching green tech stories."));
    return 0;
  }

  for (const story of filtered) {
    const cell = createEl("article", "editorial-cell");
    const h = createEl("h3", "story-title");
    h.appendChild(createExternalLink(story.url, story.title));
    cell.appendChild(h);
    cell.appendChild(createEl("p", "story-summary", story.summary));
    const meta = createEl("div", "story-meta");
    meta.appendChild(createEl("span", "source-name", story.source));
    meta.appendChild(createEl("span", "meta-sep", "·"));
    meta.appendChild(createEl("span", "tabular", formatMinutesAgo(story.minutesAgo)));
    cell.appendChild(meta);
    els.greenTechGrid.appendChild(cell);
  }
  return filtered.length;
}

function renderEventsGrid(container, items, filterFn) {
  container.replaceChildren();
  const filtered = items.filter(
    (item) =>
      filterFn(item) &&
      matchesSearch(item.title, item.city, item.venue, item.note, item.source, item.ageLabel)
  );

  if (filtered.length === 0) {
    container.appendChild(createEl("p", "empty-state", "No matching events for this filter."));
    return 0;
  }

  for (const ev of filtered) {
    const entry = createEl("article", "event-entry");
    const whenText = ev.ageLabel ? `${ev.when} · ${ev.ageLabel}` : ev.when;
    entry.appendChild(createEl("div", "event-when tabular", whenText));

    const h = createEl("h3", "story-title");
    h.appendChild(createExternalLink(ev.url, ev.title));
    entry.appendChild(h);

    entry.appendChild(createEl("p", "story-summary", ev.note));
    entry.appendChild(createEl("div", "event-venue", `${ev.venue} · ${ev.source}`));
    container.appendChild(entry);
  }
  return filtered.length;
}

function renderSportsBenfica() {
  const { lastMatch, nextMatch, standings } = state.data.sports.benficaMatch;

  els.benficaMatchBox.replaceChildren();

  const nextBlock = createEl("div", "match-block");
  nextBlock.appendChild(createEl("div", "match-comp", `Next fixture · ${nextMatch.competition}`));
  nextBlock.appendChild(createEl("p", "match-scoreline", nextMatch.fixture));
  nextBlock.appendChild(createEl("p", "match-detail tabular", `${nextMatch.kickoff} · ${nextMatch.venue}`));
  nextBlock.appendChild(createEl("p", "match-detail", `Broadcast: ${nextMatch.broadcast}`));
  els.benficaMatchBox.appendChild(nextBlock);

  const lastBlock = createEl("div", "match-block");
  lastBlock.appendChild(createEl("div", "match-comp", `Last result · ${lastMatch.competition}`));
  lastBlock.appendChild(
    createEl("p", "match-scoreline tabular", `${lastMatch.home} ${lastMatch.score} ${lastMatch.away}`)
  );
  lastBlock.appendChild(createEl("p", "match-detail", lastMatch.note));
  els.benficaMatchBox.appendChild(lastBlock);

  els.standingsBody.replaceChildren();
  for (const row of standings) {
    const tr = document.createElement("tr");
    if (row.highlight) tr.className = "is-benfica";
    tr.appendChild(createEl("td", "", String(row.pos)));
    tr.appendChild(createEl("td", "", row.club));
    tr.appendChild(createEl("td", "", String(row.played)));
    tr.appendChild(createEl("td", "", row.gd));
    tr.appendChild(createEl("td", "", String(row.pts)));
    els.standingsBody.appendChild(tr);
  }

  let count = 0;
  count += renderStoryList(els.benficaNewsList, state.data.sports.benficaNews, { headingTag: "h4" });
  count += renderStoryList(els.broaderSportsList, state.data.sports.broaderSports, { showSummary: false, headingTag: "h4" });
  return count;
}

function renderAll() {
  let totalMatches = 0;
  totalMatches += renderLeadStory(els.worldLeadContainer, state.data.world.lead);
  totalMatches += renderStoryList(els.worldList, state.data.world.stories);
  totalMatches += renderLeadStory(els.portugalLeadContainer, state.data.portugal.lead);
  totalMatches += renderStoryList(els.portugalList, state.data.portugal.stories);
  totalMatches += renderSocialTrends();
  totalMatches += renderAiDesk();
  totalMatches += renderNetworking();
  totalMatches += renderCybersecurity();
  totalMatches += renderHardware();
  totalMatches += renderGreenTech();
  totalMatches += renderEventsGrid(
    els.socialPtGrid,
    state.data.socialPt,
    (ev) => state.ptCityFilter === "all" || ev.city === state.ptCityFilter
  );
  totalMatches += renderEventsGrid(
    els.kidsPtGrid,
    state.data.kidsPt,
    (ev) => state.kidsAgeFilter === "all" || ev.ageGroup === state.kidsAgeFilter
  );
  totalMatches += renderSportsBenfica();

  if (state.searchQuery) {
    els.searchBanner.hidden = false;
    els.searchSummary.textContent = `filter "${state.searchQuery}" matched ${totalMatches} items across pulse`;
    els.webSearchFallback.href = `https://www.google.com/search?q=${encodeURIComponent(state.searchQuery)}`;
  } else {
    els.searchBanner.hidden = true;
  }
}

function updateClock() {
  const now = new Date();
  const timeFmt = new Intl.DateTimeFormat("pt-PT", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Europe/Lisbon"
  });
  const dateFmt = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Europe/Lisbon"
  });

  els.liveClock.textContent = `${timeFmt.format(now)} WET`;
  els.liveDate.textContent = dateFmt.format(now);
  els.weatherSummary.textContent = `· Lisboa & Global News Desk · ${EDITION_META.weather.tempC}°C ${EDITION_META.weather.condition}`;

  const updatedFmt = new Intl.DateTimeFormat("pt-PT", {
    hour: "2-digit",
    minute: "2-digit"
  });
  els.lastUpdatedTime.textContent = updatedFmt.format(state.lastUpdated);
}

/* ── Live RSS Sync via public RSS-to-JSON bridge with graceful fallback ── */
function stripHtml(raw) {
  const tmp = document.createElement("div");
  tmp.innerHTML = raw || "";
  return (tmp.textContent || "").replace(/\s+/g, " ").trim().slice(0, 170);
}

function minutesSincePubDate(pubDateStr) {
  const parsed = Date.parse(pubDateStr);
  if (Number.isNaN(parsed)) return 15;
  return Math.max(1, Math.round((Date.now() - parsed) / 60000));
}

async function fetchSingleFeed(feed) {
  const endpoint = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) return null;
    const json = await res.json();
    if (json.status !== "ok" || !Array.isArray(json.items)) return null;
    return json.items.slice(0, 4).map((item) => ({
      title: item.title || "Untitled story",
      summary: stripHtml(item.description),
      source: feed.name,
      minutesAgo: minutesSincePubDate(item.pubDate),
      url: item.link || feed.url
    }));
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function refreshFeeds() {
  if (state.syncing) return;
  state.syncing = true;
  els.refreshBtn.disabled = true;
  const activeFeeds = RSS_FEEDS.filter((f) => !state.disabledFeeds.has(f.id));
  const totalCount = RSS_FEEDS.length;

  startSpinner();
  els.refreshLabel.textContent = "syncing";
  setProgress(24, 0, totalCount, true);

  if (!state.liveRss) {
    await new Promise((r) => setTimeout(r, 240));
    state.lastUpdated = new Date();
    els.feedModeLabel.textContent = "curated snapshot";
    setProgress((activeFeeds.length / totalCount) * 100, activeFeeds.length, totalCount, false);
    updateClock();
    renderAll();
    stopSpinner();
    els.refreshLabel.textContent = "synced";
    els.refreshBtn.disabled = false;
    state.syncing = false;
    return;
  }

  let completed = 0;
  const results = await Promise.all(
    activeFeeds.map(async (feed) => {
      const items = await fetchSingleFeed(feed);
      completed += 1;
      const pct = Math.max(24, Math.round((completed / Math.max(1, activeFeeds.length)) * 100));
      setProgress(pct, completed, totalCount, true);
      return { feed, items };
    })
  );

  let liveCount = 0;
  const freshData = structuredClone(INITIAL_DATA);

  for (const { feed, items } of results) {
    if (!items || items.length === 0) continue;
    liveCount += items.length;
    if (feed.section === "world") {
      freshData.world.stories = [...items, ...freshData.world.stories].slice(0, 6);
    } else if (feed.section === "portugal") {
      freshData.portugal.stories = [...items, ...freshData.portugal.stories].slice(0, 6);
    } else if (feed.section === "ai") {
      if (feed.id === "google-ai") {
        freshData.ai.googleAi = items.slice(0, 4);
      } else {
        freshData.ai.general = items.slice(0, 4);
      }
    } else if (feed.section === "networking") {
      freshData.networking.stories = [...items, ...freshData.networking.stories].slice(0, 6);
    } else if (feed.section === "cybersecurity") {
      freshData.cybersecurity.stories = [...items, ...freshData.cybersecurity.stories].slice(0, 5);
    } else if (feed.section === "hardware") {
      freshData.hardware.maker = [...items, ...freshData.hardware.maker].slice(0, 5);
    } else if (feed.section === "printing3d") {
      freshData.hardware.printing3dNews = [...items, ...freshData.hardware.printing3dNews].slice(0, 4);
    } else if (feed.section === "greentech") {
      freshData.greentech = [...items, ...freshData.greentech].slice(0, 4);
    } else if (feed.section === "sports") {
      freshData.sports.benficaNews = [...items, ...freshData.sports.benficaNews].slice(0, 5);
    }
  }

  state.data = freshData;
  state.lastUpdated = new Date();
  els.feedModeLabel.textContent =
    liveCount > 0 ? `live rss (${liveCount} items)` : "curated snapshot (offline fallback)";

  setProgress((activeFeeds.length / totalCount) * 100, activeFeeds.length, totalCount, false);
  updateClock();
  renderAll();
  stopSpinner();
  els.refreshLabel.textContent = "synced";
  els.refreshBtn.disabled = false;
  state.syncing = false;
}

function scheduleAutoRefresh() {
  if (state.refreshTimerId) {
    clearInterval(state.refreshTimerId);
    state.refreshTimerId = null;
  }
  if (state.refreshMinutes > 0) {
    state.refreshTimerId = setInterval(() => {
      if (!document.hidden) {
        refreshFeeds();
      }
    }, state.refreshMinutes * 60 * 1000);
  }
}

/* ── Settings Dialog (Light-Dismiss + Safari Fallback) ─────────────────── */
function renderSourcesChecklist() {
  els.rssSourcesList.replaceChildren();
  for (const feed of RSS_FEEDS) {
    const li = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = feed.id;
    checkbox.checked = !state.disabledFeeds.has(feed.id);
    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(feed.name));
    li.appendChild(label);
    els.rssSourcesList.appendChild(li);
  }
}

function setupSettingsDialog() {
  const dialog = els.settingsDialog;

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        dialog.close();
      }
    });
  }

  els.openSettingsBtn.addEventListener("click", () => {
    syncThemeUI();
    els.liveRssToggle.checked = state.liveRss;
    els.refreshIntervalSelect.value = String(state.refreshMinutes);
    renderSourcesChecklist();
    dialog.showModal();
  });

  els.closeSettingsBtn.addEventListener("click", () => dialog.close());

  document.querySelectorAll('input[name="themePreference"]').forEach((input) => {
    input.addEventListener("change", (e) => {
      applyTheme(e.target.value);
    });
  });

  els.applySettingsBtn.addEventListener("click", () => {
    state.liveRss = els.liveRssToggle.checked;
    writeStorage(STORAGE_KEYS.liveRss, String(state.liveRss));

    state.refreshMinutes = Number(els.refreshIntervalSelect.value);
    writeStorage(STORAGE_KEYS.refreshMinutes, String(state.refreshMinutes));

    const disabled = [];
    for (const cb of els.rssSourcesList.querySelectorAll('input[type="checkbox"]')) {
      if (!cb.checked) disabled.push(cb.value);
    }
    state.disabledFeeds = new Set(disabled);
    writeStorage(STORAGE_KEYS.disabledFeeds, JSON.stringify(disabled));

    scheduleAutoRefresh();
    dialog.close();
    refreshFeeds();
  });

  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEYS.theme && event.newValue) {
      applyTheme(event.newValue);
    }
  });
}

function setupInteractions() {
  els.cycleThemeBtn.addEventListener("click", cycleTheme);

  document.querySelectorAll('input[name="socialFilter"]').forEach((radio) => {
    radio.addEventListener("change", (e) => {
      state.socialFilter = e.target.value;
      renderSocialTrends();
    });
  });

  document.querySelectorAll('input[name="aiFilter"]').forEach((radio) => {
    radio.addEventListener("change", (e) => {
      state.aiFilter = e.target.value;
      renderAiDesk();
    });
  });

  document.querySelectorAll('input[name="ptCityFilter"]').forEach((radio) => {
    radio.addEventListener("change", (e) => {
      state.ptCityFilter = e.target.value;
      renderEventsGrid(
        els.socialPtGrid,
        state.data.socialPt,
        (ev) => state.ptCityFilter === "all" || ev.city === state.ptCityFilter
      );
    });
  });

  document.querySelectorAll('input[name="kidsAgeFilter"]').forEach((radio) => {
    radio.addEventListener("change", (e) => {
      state.kidsAgeFilter = e.target.value;
      renderEventsGrid(
        els.kidsPtGrid,
        state.data.kidsPt,
        (ev) => state.kidsAgeFilter === "all" || ev.ageGroup === state.kidsAgeFilter
      );
    });
  });

  els.searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value.trim();
    els.clearSearchBtn.hidden = state.searchQuery.length === 0;
    renderAll();
  });

  els.searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      els.searchInput.value = "";
      state.searchQuery = "";
      els.clearSearchBtn.hidden = true;
      renderAll();
      els.searchInput.blur();
    }
  });

  els.clearSearchBtn.addEventListener("click", () => {
    els.searchInput.value = "";
    state.searchQuery = "";
    els.clearSearchBtn.hidden = true;
    renderAll();
    els.searchInput.focus();
  });

  els.searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = els.searchInput.value.trim();
    if (q) {
      window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, "_blank", "noopener,noreferrer");
    }
  });

  els.refreshBtn.addEventListener("click", refreshFeeds);

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || els.settingsDialog.open) {
      return;
    }
    if (e.key === "/") {
      e.preventDefault();
      els.searchInput.focus();
    } else if (e.key === "t" || e.key === "T") {
      cycleTheme();
    } else if (e.key === "r" || e.key === "R") {
      refreshFeeds();
    } else if (e.key === "s" || e.key === "S") {
      els.openSettingsBtn.click();
    } else if (e.key >= "1" && e.key <= "9") {
      const target = document.querySelector(SECTION_SHORTCUTS[Number(e.key) - 1]);
      if (target) target.scrollIntoView({ behavior: "smooth" });
    }
  });
}

function setupScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll(".tui-tablist a"));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if (!("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const id = `#${entry.target.id}`;
          for (const link of navLinks) {
            link.setAttribute("aria-current", link.getAttribute("href") === id ? "true" : "false");
          }
        }
      }
    },
    { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
  );

  sections.forEach((sec) => observer.observe(sec));
}

function init() {
  syncThemeUI();
  updateClock();
  setInterval(updateClock, 1000);
  const activeCount = RSS_FEEDS.filter((f) => !state.disabledFeeds.has(f.id)).length;
  setProgress((activeCount / RSS_FEEDS.length) * 100, activeCount, RSS_FEEDS.length, false);
  renderAll();
  setupInteractions();
  setupSettingsDialog();
  setupScrollSpy();
  scheduleAutoRefresh();
  els.feedModeLabel.textContent = state.liveRss ? "live rss enabled" : "curated snapshot";
  if (state.liveRss) {
    refreshFeeds();
  }
}

init();
