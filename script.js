(() => {
  "use strict";

  const API_URL = "https://www.gamerpower.com/api/giveaways";
  const CACHE_KEY = "fgh_giveaways_cache_v1";
  const CACHE_TTL = 30 * 60 * 1000;
  const THEME_KEY = "fgh_theme";
  const RETRO_KEY = "fgh_retro";
  const DAILY_FEATURED_KEY = "fgh_daily_featured_v1";
  const MYSTERY_KEY = "fgh_mystery_v1";
  const QUEST_KEY = "fgh_quests_v1";
  const ACH_KEY = "fgh_achievements_v1";

  const REDUCED_MOTION = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const els = {
    themeColor: $("#themeColor"),
    particles: $("#particles"),
    searchForm: $("#searchForm"),
    searchInput: $("#searchInput"),
    themeToggle: $("#themeToggle"),
    menuBtn: $("#menuBtn"),
    mobileNav: $("#mobileNav"),
    scrollProgress: $("#scrollProgress"),
    heroSlides: $("#heroSlides"),
    heroPrev: $("#heroPrev"),
    heroDots: $("#heroDots"),
    heroPause: $("#heroPause"),
    heroNext: $("#heroNext"),
    heroProgressBar: $(".hero-progress > span"),
    dailyDateBadge: $("#dailyDateBadge"),
    reasonsMount: $("#reasonsMount"),
    statRow: $("#statRow"),
    hiddenGemMount: $("#hiddenGemMount"),
    luckyMount: $("#luckyMount"),
    expiringTabs: $("#expiringTabs"),
    expiringHeatmap: $("#expiringHeatmap"),
    expiringMount: $("#expiringMount"),
    weeklyBestMount: $("#weeklyBestMount"),
    newWeekCount: $("#newWeekCount"),
    newWeekMount: $("#newWeekMount"),
    featuredMount: $("#featuredMount"),
    surpriseBtn: $("#surpriseBtn"),
    newsMount: $("#newsMount"),
    top5Mount: $("#top5Mount"),
    trendPrev: $("#trendPrev"),
    trendTrack: $("#trendTrack"),
    trendNext: $("#trendNext"),
    categoryMount: $("#categoryMount"),
    feedStatus: $("#feedStatus"),
    filterPlatform: $("#filterPlatform"),
    filterType: $("#filterType"),
    filterEnd: $("#filterEnd"),
    filterSort: $("#filterSort"),
    resetBtn: $("#resetBtn"),
    resultCount: $("#resultCount"),
    grid: $("#grid"),
    hotMount: $("#hotMount"),
    radarMount: $("#radarMount"),
    mysteryMount: $("#mysteryMount"),
    wheel: $("#wheel"),
    spinBtn: $("#spinBtn"),
    wheelResult: $("#wheelResult"),
    questMount: $("#questMount"),
    achMount: $("#achMount"),
    surpriseFab: $("#surpriseFab"),
    modal: $("#modal"),
    modalClose: $("#modalClose"),
    modalBody: $("#modalBody"),
    toasts: $("#toasts"),
    confetti: $("#confetti"),
    secret: $("#secret"),
    secretClose: $("#secretClose"),
    loader: $("#loader")
  };

  const state = {
    items: [],
    byId: new Map(),
    heroItems: [],
    heroIndex: 0,
    heroPaused: false,
    heroTimer: null,
    expiringWindow: "all",
    dailyPicks: {
      hiddenGem: null,
      lucky: null,
      newPick: null,
      endingPick: null
    },
    wheelItems: [],
    wheelAngle: 0,
    wheelSpinning: false,
    mysteryItem: null,
    mysteryRevealed: false,
    lastFocused: null,
    fromCache: false,
    fetchedAt: Date.now(),
    filters: {
      search: "",
      platform: "all",
      type: "all",
      end: "all",
      sort: "hot"
    },
    quests: null,
    achievements: null
  };

  const QUEST_DEFS = [
    { id: "inspect", label: "Inspect 3 giveaways", target: 3 },
    { id: "filter", label: "Search or filter the board", target: 1 },
    { id: "spin", label: "Spin the lucky wheel", target: 1 },
    { id: "mystery", label: "Reveal today's mystery drop", target: 1 }
  ];

  const ACH_DEFS = [
    {
      id: "first_blood",
      title: "First Sighting",
      desc: "Inspect your first giveaway card.",
      icon: "🎯",
      hidden: false
    },
    {
      id: "window_shopper",
      title: "Vault Explorer",
      desc: "Inspect 5 different giveaways.",
      icon: "🧭",
      hidden: false
    },
    {
      id: "wheel_spinner",
      title: "Wheel Spinner",
      desc: "Let the lucky wheel pick a game.",
      icon: "🎡",
      hidden: false
    },
    {
      id: "mystery_unsealed",
      title: "Mystery Unsealed",
      desc: "Flip and reveal today's sealed drop.",
      icon: "🎁",
      hidden: false
    },
    {
      id: "quest_master",
      title: "Daily Sweeper",
      desc: "Complete every daily quest in one day.",
      icon: "🏆",
      hidden: false
    },
    {
      id: "konami_legend",
      title: "Konami Legend",
      desc: "Enter the classic code on your keyboard.",
      icon: "🕹️",
      hidden: true
    }
  ];

  const CATEGORY_META = [
    {
      key: "PC",
      cls: "cat-pc",
      subtitle: "Desktop & DRM-free",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>`
    },
    {
      key: "Steam",
      cls: "cat-steam",
      subtitle: "Valve storefront",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="14.5" cy="8.5" r="3.5"/><circle cx="7.5" cy="15.5" r="2.5"/><path d="M11.6 10.7 9 13.7M3 12l3.5 1.8"/></svg>`
    },
    {
      key: "Epic Games",
      cls: "cat-epic",
      subtitle: "Weekly vault drops",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h14v11l-7 5-7-5V4z"/><path d="M9 9h6M9 12h4"/></svg>`
    },
    {
      key: "Xbox",
      cls: "cat-xbox",
      subtitle: "Series X|S & One",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M6.5 6.8c3 2 8 7.2 11 10.4M17.5 6.8c-3 2-8 7.2-11 10.4"/></svg>`
    },
    {
      key: "PlayStation",
      cls: "cat-playstation",
      subtitle: "PS5 & PS4 drops",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4v16M12 4c4 0 6 1.8 6 4.4S16 12 12 12"/><path d="M4 17l5-2m11 2-5-2"/></svg>`
    }
  ];

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    try {
      const parsed = new URL(String(url || ""));
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
    } catch (_) {}
    return "https://www.gamerpower.com";
  }

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function weekKey() {
    const d = new Date();
    const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = utc.getUTCDay() || 7;
    utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
    return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
  }

  function dayNumberSeed(keyStr = todayKey(), salt = "") {
    const str = `${keyStr}:${salt}`;
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pickSeededFromPool(pool, keyStr, salt, excludeIds = new Set()) {
    if (!pool.length) return null;
    const filtered = pool.filter((g) => !excludeIds.has(g.id));
    const candidates = filtered.length ? filtered : pool;
    const idx = dayNumberSeed(keyStr, salt) % candidates.length;
    return candidates[idx];
  }

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function parseDateMs(str) {
    if (!str || str === "N/A") return null;
    const normalized = String(str).trim().replace(" ", "T");
    const ms = Date.parse(normalized);
    if (!Number.isNaN(ms)) return ms;
    const fallback = Date.parse(str);
    return Number.isNaN(fallback) ? null : fallback;
  }

  function parseWorth(worth) {
    if (!worth || worth === "N/A") return 0;
    const num = parseFloat(String(worth).replace(/[^0-9.]/g, ""));
    return Number.isFinite(num) ? num : 0;
  }

  function formatWorth(worthVal, rawWorth) {
    if (worthVal > 0) return `$${worthVal.toFixed(2).replace(/\.00$/, "")}`;
    if (rawWorth && rawWorth !== "N/A") return rawWorth;
    return "Free";
  }

  function normalizePlatforms(raw) {
    if (!raw) return ["PC"];
    return String(raw)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function platformClass(name) {
    const low = name.toLowerCase();
    if (low.includes("steam")) return "plat-steam";
    if (low.includes("epic")) return "plat-epic";
    if (low.includes("xbox")) return "plat-xbox";
    if (low.includes("playstation") || low.includes("ps4") || low.includes("ps5")) {
      return "plat-playstation";
    }
    return "";
  }

  function matchesCategory(item, cat) {
    const lowCat = cat.toLowerCase();
    return item.platformsList.some((p) => {
      const low = p.toLowerCase();
      if (lowCat === "playstation") return low.includes("playstation") || low.includes("ps4") || low.includes("ps5");
      if (lowCat === "epic games") return low.includes("epic");
      return low.includes(lowCat);
    });
  }

  function formatDuration(ms) {
    if (ms === null || ms === undefined) return "Open-ended";
    if (ms <= 0) return "Ended";
    const mins = Math.floor(ms / 60000);
    const hours = Math.floor(ms / 3600000);
    const days = Math.floor(ms / 86400000);
    if (days >= 2) return `${days}d left`;
    if (hours >= 24) return `1d ${hours % 24}h left`;
    if (hours >= 1) return `${hours}h ${mins % 60}m left`;
    return `${Math.max(1, mins)}m left`;
  }

  function formatUsers(n) {
    const val = Number(n) || 0;
    if (val >= 1000) return `${(val / 1000).toFixed(1).replace(/\.0$/, "")}k`;
    return String(val);
  }

  function processGiveaways(rawList) {
    const now = Date.now();
    const active = (Array.isArray(rawList) ? rawList : []).filter((item) => {
      if (!item || !item.title) return false;
      if (item.status && String(item.status).toLowerCase() !== "active") return false;
      const endMs = parseDateMs(item.end_date);
      if (endMs !== null && endMs < now - 3600000) return false;
      return true;
    });

    const prelim = active.map((raw) => {
      const worthVal = parseWorth(raw.worth);
      const platformsList = normalizePlatforms(raw.platforms);
      const publishedMs = parseDateMs(raw.published_date) ?? now - 7 * 86400000;
      const endMs = parseDateMs(raw.end_date);
      const ageDays = Math.max(0, (now - publishedMs) / 86400000);
      const freshness = Math.max(0, Math.min(100, (1 - ageDays / 21) * 100));
      const msLeft = endMs !== null ? Math.max(0, endMs - now) : null;
      const daysLeft = msLeft !== null ? msLeft / 86400000 : null;
      const urgency =
        daysLeft === null
          ? 3
          : daysLeft <= 14
            ? ((14 - daysLeft) / 14) * 25
            : 2;
      const hotScore = Math.round((worthVal + platformsList.length + urgency) * 10) / 10;
      const users = Number(raw.users) || 0;

      return {
        id: String(raw.id),
        title: String(raw.title).trim(),
        worthRaw: raw.worth || "N/A",
        worthVal,
        worthLabel: formatWorth(worthVal, raw.worth),
        thumbnail: safeUrl(raw.image || raw.thumbnail || ""),
        image: safeUrl(raw.image || raw.thumbnail || ""),
        description: String(raw.description || "Claim this limited-time offer while supplies last.").trim(),
        instructions: String(raw.instructions || "Open the offer page and sign in to claim it to your account.").trim(),
        openUrl: safeUrl(raw.open_giveaway_url || raw.open_giveaway || raw.gamerpower_url),
        type: String(raw.type || "Game").trim(),
        platformsRaw: raw.platforms || "PC",
        platformsList,
        publishedMs,
        endMs,
        msLeft,
        daysLeft,
        ageDays,
        freshness,
        users,
        isNew: ageDays <= 2.5,
        hotScore,
        rating: 0,
        trendScore: 0
      };
    });

    const maxWorth = Math.max(1, ...prelim.map((g) => g.worthVal));
    const maxPlats = Math.max(1, ...prelim.map((g) => g.platformsList.length));
    const maxUsers = Math.max(1, ...prelim.map((g) => g.users));

    prelim.forEach((item) => {
      const worthNorm = (item.worthVal / maxWorth) * 100;
      const platNorm = (item.platformsList.length / maxPlats) * 100;
      item.rating = Math.max(
        1,
        Math.min(100, Math.round(worthNorm * 0.5 + item.freshness * 0.3 + platNorm * 0.2))
      );
      const userNorm = (item.users / maxUsers) * 100;
      item.trendScore = Math.round(userNorm * 0.65 + item.freshness * 0.35);
    });

    return prelim;
  }

  function renderPlatforms(list, limit = 4) {
    const slice = list.slice(0, limit);
    const extra = list.length - slice.length;
    return `
      <div class="plats">
        ${slice
          .map((p) => `<span class="plat ${platformClass(p)}">${escapeHtml(p)}</span>`)
          .join("")}
        ${extra > 0 ? `<span class="plat">+${extra}</span>` : ""}
      </div>
    `;
  }

  function renderThumb(item, extraHtml = "") {
    return `
      <div class="thumb">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy">
        <span class="worth-pill">${escapeHtml(item.worthLabel)}</span>
        ${extraHtml}
      </div>
    `;
  }

  function attachImageFallbacks(root = document) {
    $$("img", root).forEach((img) => {
      if (img.dataset.boundFallback) return;
      img.dataset.boundFallback = "1";

      const evaluateFraming = () => {
        const box = img.closest(".thumb, .hero-media");
        if (!box || !img.naturalWidth || !img.naturalHeight) return;
        if (window.innerWidth < 900) {
          box.classList.remove("is-contained");
          return;
        }
        const natRatio = img.naturalWidth / img.naturalHeight;
        const boxRatio =
          box.clientWidth && box.clientHeight ? box.clientWidth / box.clientHeight : 460 / 215;
        const mismatch = Math.abs(natRatio - boxRatio) > 0.28;
        box.classList.toggle("is-contained", mismatch);
        if (mismatch) {
          const cleanSrc = safeUrl(img.currentSrc || img.src).replace(/"/g, "%22");
          box.style.setProperty("--thumb-bg", `url("${cleanSrc}")`);
        }
      };

      img.addEventListener("load", evaluateFraming);
      if (img.complete && img.naturalWidth) {
        evaluateFraming();
      }

      img.addEventListener("error", () => {
        const box = img.closest(".thumb, .hero-media");
        if (box) {
          box.classList.add("is-fallback");
        } else {
          img.style.opacity = "0";
        }
      });
    });
  }

  function syncThemeMeta() {
    if (!els.themeColor) return;
    const isRetro = document.documentElement.classList.contains("retro");
    const theme = document.documentElement.getAttribute("data-theme") || "light";
    if (isRetro) {
      els.themeColor.setAttribute("content", "#120816");
    } else {
      els.themeColor.setAttribute("content", theme === "dark" ? "#0B0D1C" : "#F7F8FC");
    }
    if (els.themeToggle) {
      const dark = theme === "dark";
      els.themeToggle.setAttribute("aria-pressed", String(dark));
      els.themeToggle.setAttribute("aria-label", dark ? "Activate light mode" : "Activate dark mode");
    }
  }

  function applyTheme(nextTheme) {
    const commit = () => {
      document.documentElement.setAttribute("data-theme", nextTheme);
      try {
        localStorage.setItem(THEME_KEY, nextTheme);
      } catch (_) {}
      syncThemeMeta();
      if (state.wheelItems.length) drawWheel(state.wheelAngle);
    };

    if (document.startViewTransition && !REDUCED_MOTION()) {
      document.startViewTransition(commit);
    } else {
      commit();
    }
  }

  function toggleRetroMode(force) {
    const next =
      typeof force === "boolean"
        ? force
        : !document.documentElement.classList.contains("retro");
    document.documentElement.classList.toggle("retro", next);
    try {
      localStorage.setItem(RETRO_KEY, next ? "1" : "0");
    } catch (_) {}
    syncThemeMeta();
    if (state.wheelItems.length) drawWheel(state.wheelAngle);
    showToast(next ? "CRT Retro Mode enabled" : "Modern mode restored");
  }

  function showToast(message, isAchievement = false) {
    if (!els.toasts) return;
    const toast = document.createElement("div");
    toast.className = `toast${isAchievement ? " toast-ach" : ""}`;
    toast.innerHTML = isAchievement
      ? `<span>Achievement Unlocked</span><strong>${escapeHtml(message)}</strong>`
      : `<strong>${escapeHtml(message)}</strong>`;
    els.toasts.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("is-out");
      setTimeout(() => toast.remove(), 320);
    }, 3600);
  }

  function fireConfetti(count = 70) {
    if (!els.confetti || REDUCED_MOTION()) return;
    const canvas = els.confetti;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#5B5BF7", "#7C3AED", "#FBBF24", "#22D3EE", "#F472B6", "#34D399"];
    const pieces = Array.from({ length: count }, () => ({
      x: canvas.width * (0.25 + Math.random() * 0.5),
      y: canvas.height * 0.25,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 12 - 3,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    }));

    let rafId = null;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.38;
        p.vx *= 0.99;
        p.rot += p.vr;
        p.life -= 0.013;
        if (p.life > 0 && p.y < canvas.height + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        }
      }
      if (alive) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (rafId) cancelAnimationFrame(rafId);
      }
    }
    tick();
  }

  function initParticles() {
    if (!els.particles || REDUCED_MOTION()) return;
    const canvas = els.particles;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const dots = Array.from({ length: 28 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      hue: Math.random() > 0.7 ? "251, 191, 36" : "91, 91, 247"
    }));

    window.addEventListener("resize", () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });

    function loop() {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0) d.x = w;
        if (d.x > w) d.x = 0;
        if (d.y < 0) d.y = h;
        if (d.y > h) d.y = 0;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${d.hue}, 0.24)`;
        ctx.fill();
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  function loadQuests() {
    const today = todayKey();
    const saved = readStorage(QUEST_KEY, null);
    if (saved && saved.date === today && saved.progress) {
      return saved;
    }
    const fresh = {
      date: today,
      inspectedIds: [],
      progress: { inspect: 0, filter: 0, spin: 0, mystery: 0 }
    };
    writeStorage(QUEST_KEY, fresh);
    return fresh;
  }

  function loadAchievements() {
    const saved = readStorage(ACH_KEY, null);
    if (saved && typeof saved === "object" && saved.unlocked) {
      return saved;
    }
    const fresh = { unlocked: {}, inspectedIds: [] };
    writeStorage(ACH_KEY, fresh);
    return fresh;
  }

  function unlockAchievement(id) {
    if (!state.achievements) state.achievements = loadAchievements();
    if (state.achievements.unlocked[id]) return;
    const def = ACH_DEFS.find((a) => a.id === id);
    if (!def) return;
    state.achievements.unlocked[id] = new Date().toISOString();
    writeStorage(ACH_KEY, state.achievements);
    renderAchievements();
    showToast(`${def.icon} ${def.title}`, true);
    fireConfetti(60);
  }

  function advanceQuest(questId, uniqueKey = null) {
    if (!state.quests) state.quests = loadQuests();
    const def = QUEST_DEFS.find((q) => q.id === questId);
    if (!def) return;

    if (questId === "inspect" && uniqueKey) {
      if (!state.quests.inspectedIds.includes(uniqueKey)) {
        state.quests.inspectedIds.push(uniqueKey);
      }
      state.quests.progress.inspect = Math.min(def.target, state.quests.inspectedIds.length);
    } else {
      state.quests.progress[questId] = Math.min(
        def.target,
        (state.quests.progress[questId] || 0) + 1
      );
    }

    writeStorage(QUEST_KEY, state.quests);
    renderQuests();

    const allDone = QUEST_DEFS.every(
      (q) => (state.quests.progress[q.id] || 0) >= q.target
    );
    if (allDone) {
      unlockAchievement("quest_master");
    }
  }

  function recordInspect(itemId) {
    if (!state.achievements) state.achievements = loadAchievements();
    if (!state.achievements.inspectedIds.includes(itemId)) {
      state.achievements.inspectedIds.push(itemId);
      writeStorage(ACH_KEY, state.achievements);
    }
    unlockAchievement("first_blood");
    if (state.achievements.inspectedIds.length >= 5) {
      unlockAchievement("window_shopper");
    }
    advanceQuest("inspect", itemId);
  }

  function renderQuests() {
    if (!els.questMount) return;
    const qState = state.quests || loadQuests();
    const allDone = QUEST_DEFS.every((q) => (qState.progress[q.id] || 0) >= q.target);

    els.questMount.innerHTML = `
      ${QUEST_DEFS.map((q) => {
        const val = Math.min(q.target, qState.progress[q.id] || 0);
        const pct = Math.round((val / q.target) * 100);
        const done = val >= q.target;
        return `
          <div class="quest${done ? " is-done" : ""}">
            <div class="quest-top">
              <span>${done ? "✓ " : ""}${escapeHtml(q.label)}</span>
              <span>${val} / ${q.target}</span>
            </div>
            <div class="bar"><span style="width:${pct}%"></span></div>
          </div>
        `;
      }).join("")}
      ${
        allDone
          ? `<p class="quest-banner">All daily quests complete. Your streak resets at midnight.</p>`
          : ""
      }
    `;
  }

  function renderAchievements() {
    if (!els.achMount) return;
    const aState = state.achievements || loadAchievements();
    els.achMount.innerHTML = ACH_DEFS.map((a) => {
      const unlockedAt = aState.unlocked[a.id];
      const isOn = Boolean(unlockedAt);
      const isHiddenLocked = a.hidden && !isOn;
      return `
        <li class="ach ${isOn ? "is-on" : "is-off"}">
          <span class="ach-medal" aria-hidden="true">${isOn ? a.icon : "🔒"}</span>
          <div>
            <strong>${escapeHtml(isHiddenLocked ? "Hidden Achievement" : a.title)}</strong>
            <p>${escapeHtml(isHiddenLocked ? "Keep exploring the hub to uncover this secret." : a.desc)}</p>
            <small>${isOn ? "Unlocked" : "Locked"}</small>
          </div>
        </li>
      `;
    }).join("");
  }

  function computeDailyCurations() {
    const today = todayKey();
    const items = state.items;
    if (!items.length) return;

    const byRating = [...items].sort((a, b) => b.rating - a.rating || b.worthVal - a.worthVal);
    const byWorth = [...items].sort((a, b) => b.worthVal - a.worthVal || b.rating - a.rating);
    const byNewest = [...items].sort((a, b) => b.publishedMs - a.publishedMs);
    const byClaims = [...items].sort((a, b) => b.users - a.users || b.rating - a.rating);
    const timedSoon = items.filter((g) => g.msLeft !== null).sort((a, b) => a.msLeft - b.msLeft);

    const gemCandidatesRaw = byRating.slice(5);
    const gemFullGames = gemCandidatesRaw.filter(
      (g) => g.type.toLowerCase() === "game" || g.worthVal > 0
    );
    const gemPool = gemFullGames.length ? gemFullGames : gemCandidatesRaw.length ? gemCandidatesRaw : items;
    const hiddenGem = pickSeededFromPool(gemPool, today, "hidden-gem");

    const used = new Set(hiddenGem ? [hiddenGem.id] : []);
    const luckyItem = pickSeededFromPool(items, today, "lucky-discovery", used);
    if (luckyItem) used.add(luckyItem.id);

    const newPick = pickSeededFromPool(byNewest.slice(0, 6), today, "daily-new", used) || byNewest[0];
    if (newPick) used.add(newPick.id);

    const endingPool = timedSoon.length ? timedSoon.slice(0, 6) : byRating.slice(0, 6);
    const endingPick = pickSeededFromPool(endingPool, today, "daily-ending", used) || endingPool[0];

    state.dailyPicks = {
      hiddenGem,
      lucky: luckyItem,
      newPick,
      endingPick
    };

    const heroUsed = new Set();
    const slots = [];
    const pushHero = (pool, role, salt) => {
      const pick = pickSeededFromPool(pool, today, salt, heroUsed) || pickSeededFromPool(items, today, salt, heroUsed);
      if (pick) {
        heroUsed.add(pick.id);
        slots.push({ item: pick, role });
      }
    };

    pushHero(byWorth.slice(0, 6), "Highest Value", "hero-value");
    pushHero(byNewest.slice(0, 6), "Newest Drop", "hero-new");
    pushHero(byClaims.slice(0, 6), "Most Claimed", "hero-claimed");
    if (hiddenGem && !heroUsed.has(hiddenGem.id)) {
      heroUsed.add(hiddenGem.id);
      slots.push({ item: hiddenGem, role: "Hidden Gem" });
    } else {
      pushHero(gemPool, "Hidden Gem", "hero-gem");
    }

    const offset = slots.length ? dayNumberSeed(today, "hero-order") % slots.length : 0;
    state.heroItems = slots.slice(offset).concat(slots.slice(0, offset));
    state.heroIndex = 0;
  }

  function renderHero() {
    if (!els.heroSlides || !state.heroItems.length) return;
    const entry = state.heroItems[state.heroIndex] || state.heroItems[0];
    const item = entry.item || entry;
    const role = entry.role || "Featured";
    const timeText = item.msLeft !== null ? formatDuration(item.msLeft) : "Active now";
    const statusParts = [role, "Free Now"];
    if (item.worthVal > 0) statusParts.push(`${item.worthLabel} Value`);
    statusParts.push(timeText);
    const statusText = statusParts.join(" · ");

    els.heroSlides.innerHTML = `
      <article class="hero-slide">
        <div class="hero-bg" style="background-image:url('${escapeHtml(item.image)}')"></div>
        <div class="hero-scrim"></div>
        <div class="wrap hero-stage">
          <div class="hero-copy">
            <p class="hero-status"><span class="status-dot" aria-hidden="true"></span><span>${escapeHtml(statusText)}</span></p>
            <h2 class="hero-title">${escapeHtml(item.title)}</h2>
            <p class="hero-desc">${escapeHtml(item.description)}</p>
            <div class="hero-actions">
              <a class="btn btn-primary" href="${escapeHtml(item.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Free</a>
              <button class="btn btn-ghost" type="button" data-open-id="${escapeHtml(item.id)}">Details</button>
            </div>
          </div>
          <button class="hero-media" type="button" data-open-id="${escapeHtml(item.id)}" aria-label="View details for ${escapeHtml(item.title)}">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="eager">
          </button>
        </div>
      </article>
    `;
    attachImageFallbacks(els.heroSlides);

    if (els.heroDots) {
      els.heroDots.innerHTML = state.heroItems
        .map(
          (slide, idx) => `
          <button
            class="dot${idx === state.heroIndex ? " is-on" : ""}"
            type="button"
            data-hero-dot="${idx}"
            aria-label="Go to slide ${idx + 1}: ${escapeHtml((slide.item || slide).title)}"
          ></button>`
        )
        .join("");
    }

    restartHeroProgress();
  }

  function renderReasons() {
    if (!els.reasonsMount || !state.items.length) return;
    if (els.dailyDateBadge) {
      els.dailyDateBadge.textContent = new Date().toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric"
      });
    }

    const { newPick, hiddenGem, endingPick, lucky } = state.dailyPicks;
    const cards = [
      newPick && {
        tag: "New Giveaway",
        tagCls: "",
        hook: newPick.ageDays <= 1 ? "Dropped within 24 hours" : `Added ${Math.max(1, Math.round(newPick.ageDays))}d ago`,
        item: newPick
      },
      hiddenGem && {
        tag: "Hidden Gem",
        tagCls: "is-gold",
        hook: `Daily pick · ${hiddenGem.worthLabel} value`,
        item: hiddenGem
      },
      endingPick && {
        tag: "Ending Soon",
        tagCls: "is-urgent",
        hook: endingPick.msLeft !== null ? formatDuration(endingPick.msLeft) : "Limited window",
        item: endingPick
      },
      lucky && {
        tag: "Lucky Discovery",
        tagCls: "",
        hook: `${lucky.platformsList.slice(0, 2).join(", ")} · ${lucky.type}`,
        item: lucky
      }
    ].filter(Boolean);

    els.reasonsMount.innerHTML = cards
      .map(
        (c) => `
        <button class="reason-card" type="button" data-open-id="${escapeHtml(c.item.id)}">
          ${renderThumb(c.item)}
          <div class="reason-body">
            <span class="reason-tag ${c.tagCls}">${escapeHtml(c.tag)}</span>
            <h3>${escapeHtml(c.item.title)}</h3>
            <p>${escapeHtml(c.hook)}</p>
          </div>
        </button>`
      )
      .join("");
    attachImageFallbacks(els.reasonsMount);
  }

  function buildLuckyReason(item) {
    if (!item) return "";
    const seed = dayNumberSeed(todayKey(), `reason:${item.id}`) % 3;
    if (item.msLeft !== null && item.daysLeft <= 5) {
      return `Closing in ${formatDuration(item.msLeft)} with ${item.worthLabel} listed value — easy to miss before it expires.`;
    }
    if (seed === 0 && item.worthVal > 0) {
      return `Delivers ${item.worthLabel} in value across ${item.platformsList.slice(0, 2).join(" & ")} with a ${item.rating}/100 score.`;
    }
    if (seed === 1) {
      return `Selected for today's rotation as an underrated ${item.type.toLowerCase()} offer with steady player interest (${formatUsers(item.users)} claims).`;
    }
    return `Fresh daily recommendation from the live ${item.platformsList[0] || "PC"} board so you see beyond the usual top ranks.`;
  }

  function renderDiscovery() {
    const { hiddenGem, lucky } = state.dailyPicks;
    if (els.hiddenGemMount && hiddenGem) {
      const gemNote =
        hiddenGem.worthVal > 0
          ? `Worth ${hiddenGem.worthLabel} with only ${formatUsers(hiddenGem.users)} claims so far — rotated daily by date.`
          : `Under-the-radar ${hiddenGem.type.toLowerCase()} drop across ${hiddenGem.platformsList.slice(0, 2).join(", ")} — rotated daily by date.`;
      els.hiddenGemMount.innerHTML = `
        <article class="discovery-card">
          ${renderThumb(hiddenGem)}
          <div class="discovery-body">
            <span class="discovery-badge is-gem">🎯 Hidden Gem of the Day</span>
            <h3>${escapeHtml(hiddenGem.title)}</h3>
            <p class="desc">${escapeHtml(hiddenGem.description)}</p>
            <div class="pick-reason">
              <strong>Today's Gem Note</strong>
              <span>${escapeHtml(gemNote)}</span>
            </div>
            <div class="hero-actions">
              <a class="btn btn-primary" href="${escapeHtml(hiddenGem.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Free</a>
              <button class="btn btn-ghost" type="button" data-open-id="${escapeHtml(hiddenGem.id)}">Details</button>
            </div>
          </div>
        </article>
      `;
      attachImageFallbacks(els.hiddenGemMount);
    }

    if (els.luckyMount && lucky) {
      els.luckyMount.innerHTML = `
        <article class="discovery-card">
          ${renderThumb(lucky)}
          <div class="discovery-body">
            <span class="discovery-badge">🎲 Lucky Discovery</span>
            <h3>${escapeHtml(lucky.title)}</h3>
            <p class="desc">${escapeHtml(lucky.description)}</p>
            <div class="pick-reason">
              <strong>Why we picked this game</strong>
              <span>${escapeHtml(buildLuckyReason(lucky))}</span>
            </div>
            <div class="hero-actions">
              <a class="btn btn-primary" href="${escapeHtml(lucky.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Free</a>
              <button class="btn btn-ghost" type="button" data-open-id="${escapeHtml(lucky.id)}">Details</button>
            </div>
          </div>
        </article>
      `;
      attachImageFallbacks(els.luckyMount);
    }
  }

  function renderExpiringHeatmap(timed) {
    if (!els.expiringHeatmap) return;
    const now = Date.now();
    const buckets = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now + i * 86400000);
      const label = i === 0 ? "Today" : d.toLocaleDateString(undefined, { weekday: "short" });
      return { day: i, label, count: 0 };
    });

    timed.forEach((g) => {
      const idx = Math.min(6, Math.max(0, Math.floor((g.msLeft || 0) / 86400000)));
      buckets[idx].count += 1;
    });

    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    const hasTimed = timed.length > 0;
    const peakBucket = buckets.reduce((best, b) => (b.count > best.count ? b : best), buckets[0]);
    const activeLimit = state.expiringWindow === "24h" ? 0 : state.expiringWindow === "3d" ? 2 : 6;

    const pts = buckets.map((b, i) => {
      const x = (i + 0.5) * 100;
      const ratio = hasTimed ? b.count / maxCount : 0;
      const y = 36 - ratio * 26;
      return { x, y, ...b };
    });

    let linePath = `M ${pts[0].x} ${pts[0].y.toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const midX = ((prev.x + curr.x) / 2).toFixed(2);
      linePath += ` C ${midX} ${prev.y.toFixed(2)}, ${midX} ${curr.y.toFixed(2)}, ${curr.x} ${curr.y.toFixed(2)}`;
    }
    const areaPath = `${linePath} L ${pts[pts.length - 1].x} 42 L ${pts[0].x} 42 Z`;

    const summaryText = hasTimed
      ? `${timed.length} ending in 7d · Peak ${peakBucket.label} (${peakBucket.count})`
      : "No expirations scheduled in the next 7 days";

    els.expiringHeatmap.innerHTML = `
      <div class="exp-heat-head">
        <div>
          <span class="exp-heat-title">7-Day Expiration Intensity</span>
          <span class="exp-heat-summary"> · ${escapeHtml(summaryText)}</span>
        </div>
        <div class="exp-heat-legend" aria-hidden="true">
          <span>Low</span>
          <span class="exp-legend-swatches">
            <i class="heat-0"></i><i class="heat-1"></i><i class="heat-2"></i><i class="heat-3"></i><i class="heat-4"></i>
          </span>
          <span>Peak</span>
        </div>
      </div>
      <div class="exp-spark-wrap" aria-hidden="true">
        <svg class="exp-spark-svg" viewBox="0 0 700 44" preserveAspectRatio="none">
          <defs>
            <linearGradient id="expSparkGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#f59e0b"/>
              <stop offset="55%" stop-color="#ea580c"/>
              <stop offset="100%" stop-color="#dc2626"/>
            </linearGradient>
            <linearGradient id="expSparkFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#dc2626" stop-opacity="0.24"/>
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.02"/>
            </linearGradient>
          </defs>
          <path class="exp-spark-area" d="${areaPath}"/>
          <path class="exp-spark-line" d="${linePath}"/>
        </svg>
        ${pts
          .map((p, i) => {
            const isPeak = hasTimed && p.count > 0 && p.count === maxCount;
            const dotCls = isPeak ? "is-peak" : p.count > 0 ? "is-active" : "";
            const leftPct = (((i + 0.5) / 7) * 100).toFixed(4);
            const topPct = ((p.y / 44) * 100).toFixed(4);
            return `<span class="exp-spark-dot ${dotCls}" style="left:${leftPct}%;top:${topPct}%"></span>`;
          })
          .join("")}
      </div>
      <div class="exp-heat-grid">
        ${buckets
          .map((b) => {
            const level = !hasTimed || b.count === 0 ? 0 : Math.min(4, Math.ceil((b.count / maxCount) * 4));
            const winTarget = b.day === 0 ? "24h" : b.day <= 2 ? "3d" : "7d";
            const dimmed = b.day > activeLimit ? " is-dimmed" : "";
            const todayCls = b.day === 0 ? " is-today" : "";
            const unit = b.count === 1 ? "giveaway" : "giveaways";
            return `
              <button
                class="exp-heat-cell heat-${level}${dimmed}${todayCls}"
                type="button"
                data-urg-tab="${winTarget}"
                title="${escapeHtml(`${b.label}: ${b.count} ${unit} ending`)}"
                aria-label="${escapeHtml(`${b.label}: ${b.count} ${unit} ending`)}"
              >
                <span class="exp-heat-tile">${b.count}</span>
                <span class="exp-heat-day">${escapeHtml(b.label)}</span>
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function renderExpiring() {
    if (!els.expiringMount) return;
    const timed = state.items
      .filter((g) => g.msLeft !== null && g.daysLeft <= 7)
      .sort((a, b) => a.msLeft - b.msLeft);

    const w24 = timed.filter((g) => g.daysLeft <= 1);
    const w3d = timed.filter((g) => g.daysLeft <= 3);
    const w7d = timed;

    const tabs = [
      { key: "all", label: `All (${timed.length})` },
      { key: "24h", label: `24 Hours (${w24.length})` },
      { key: "3d", label: `3 Days (${w3d.length})` },
      { key: "7d", label: `7 Days (${w7d.length})` }
    ];

    if (els.expiringTabs) {
      els.expiringTabs.innerHTML = tabs
        .map(
          (t) => `
          <button
            class="urg-tab${state.expiringWindow === t.key ? " is-active" : ""}"
            type="button"
            role="tab"
            aria-selected="${state.expiringWindow === t.key}"
            data-urg-tab="${t.key}"
          >${escapeHtml(t.label)}</button>`
        )
        .join("");
    }

    renderExpiringHeatmap(timed);

    let list = timed;
    if (state.expiringWindow === "24h") list = w24;
    else if (state.expiringWindow === "3d") list = w3d;
    else if (state.expiringWindow === "7d") list = w7d;

    if (!list.length) {
      els.expiringMount.innerHTML = `
        <div class="empty">
          <h3>No giveaways expiring in this window</h3>
          <p class="muted">Switch time windows above or check Countdown Radar below for longer timers.</p>
        </div>
      `;
      return;
    }

    els.expiringMount.innerHTML = list
      .slice(0, 8)
      .map((item) => {
        const tierCls = item.daysLeft <= 1 ? "is-24h" : item.daysLeft <= 3 ? "is-3d" : "is-7d";
        return `
          <article class="expiring-card ${tierCls}" data-open-id="${escapeHtml(item.id)}">
            ${renderThumb(item, `<span class="countdown-badge ${tierCls}">⏱ ${escapeHtml(formatDuration(item.msLeft))}</span>`)}
            <div class="g-body">
              ${renderPlatforms(item.platformsList, 2)}
              <h3><button class="title-btn" type="button" data-open-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</button></h3>
              <p class="desc">${escapeHtml(item.description)}</p>
              <a class="btn btn-primary" href="${escapeHtml(item.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Before Lock</a>
            </div>
          </article>
        `;
      })
      .join("");
    attachImageFallbacks(els.expiringMount);
  }

  function renderWeeklyBest() {
    if (!els.weeklyBestMount || !state.items.length) return;
    const wk = weekKey();
    const used = new Set();
    const ranked = [...state.items].sort((a, b) => b.rating - a.rating || b.worthVal - a.worthVal);

    const pickCategory = (matcher, cls, label, salt, fallbackPool = ranked) => {
      const matches = ranked.filter((g) => !used.has(g.id) && matcher(g));
      const pool = matches.length ? matches.slice(0, 4) : fallbackPool.filter((g) => !used.has(g.id)).slice(0, 5);
      const item = pickSeededFromPool(pool.length ? pool : ranked, wk, salt, used) || ranked[0];
      if (item) used.add(item.id);
      return item ? { item, cls, label } : null;
    };

    const byWorth = [...state.items].sort((a, b) => b.worthVal - a.worthVal || b.rating - a.rating);
    const deals = [
      pickCategory((g) => g.worthVal > 0, "is-value", "Best Value", "week-value", byWorth),
      pickCategory(
        (g) => /\b(rpg|role-playing|action rpg|jrpg|dungeon|fantasy|dragon|wizard|quest)\b/i.test(`${g.title} ${g.description}`),
        "is-rpg",
        "Best RPG",
        "week-rpg"
      ),
      pickCategory(
        (g) => /\b(mmorpg|mmo|multiplayer|online|warframe|warships|tanks|star trek|guild|co-op)\b/i.test(`${g.title} ${g.description}`),
        "is-mmo",
        "Best MMORPG",
        "week-mmo"
      ),
      pickCategory(
        (g) => /\b(indie|itch\.io|indiegala|pixel|roguelike|platformer|puzzle|metroidvania|retro)\b/i.test(`${g.title} ${g.description} ${g.platformsRaw}`),
        "is-indie",
        "Best Indie",
        "week-indie"
      )
    ].filter(Boolean);

    els.weeklyBestMount.innerHTML = deals
      .map(
        ({ item, cls, label }) => `
        <article class="weekly-card" data-open-id="${escapeHtml(item.id)}">
          ${renderThumb(item, `<span class="deal-tag ${cls}">${escapeHtml(label)}</span>`)}
          <div class="g-body">
            ${renderPlatforms(item.platformsList, 2)}
            <h3><button class="title-btn" type="button" data-open-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</button></h3>
            <p class="desc">${escapeHtml(item.description)}</p>
            <a class="btn btn-primary" href="${escapeHtml(item.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Free</a>
          </div>
        </article>
      `
      )
      .join("");
    attachImageFallbacks(els.weeklyBestMount);
  }

  function renderNewThisWeek() {
    if (!els.newWeekMount) return;
    const recent = state.items
      .filter((g) => g.ageDays <= 7)
      .sort((a, b) => b.publishedMs - a.publishedMs);

    if (els.newWeekCount) {
      els.newWeekCount.textContent = `${recent.length} ${recent.length === 1 ? "drop" : "drops"} in 7d`;
    }

    if (!recent.length) {
      els.newWeekMount.innerHTML = `
        <div class="empty">
          <h3>No major additions this week.</h3>
          <p class="muted">Explore Today's Hidden Gem or the Full Board while new drops arrive.</p>
        </div>
      `;
      return;
    }

    els.newWeekMount.innerHTML = recent
      .slice(0, 8)
      .map((item, idx) => {
        const ageLabel = item.ageDays < 1 ? "Added Today" : `${Math.floor(item.ageDays)}d ago`;
        return `
          <article class="g-card" style="--i:${Math.min(idx, 8)}" data-open-id="${escapeHtml(item.id)}">
            ${renderThumb(item, `<span class="new-pill">${escapeHtml(ageLabel)}</span>`)}
            <div class="g-body">
              ${renderPlatforms(item.platformsList, 2)}
              <h3><button class="title-btn" type="button" data-open-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</button></h3>
              <p class="desc">${escapeHtml(item.description)}</p>
              <a class="btn btn-primary" href="${escapeHtml(item.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Free</a>
            </div>
          </article>
        `;
      })
      .join("");
    attachImageFallbacks(els.newWeekMount);
  }

  function restartHeroProgress() {
    if (!els.heroProgressBar) return;
    els.heroProgressBar.classList.remove("is-run");
    void els.heroProgressBar.offsetWidth;
    if (!state.heroPaused && state.heroItems.length > 1) {
      els.heroProgressBar.classList.add("is-run");
    }
  }

  function scheduleHeroAutoplay() {
    clearInterval(state.heroTimer);
    if (state.heroPaused || state.heroItems.length <= 1) return;
    state.heroTimer = setInterval(() => {
      goHero(state.heroIndex + 1);
    }, 5000);
  }

  function goHero(nextIndex) {
    if (!state.heroItems.length) return;
    const len = state.heroItems.length;
    state.heroIndex = ((nextIndex % len) + len) % len;
    renderHero();
    scheduleHeroAutoplay();
  }

  function toggleHeroPause() {
    state.heroPaused = !state.heroPaused;
    if (els.heroPause) {
      els.heroPause.setAttribute("aria-pressed", String(state.heroPaused));
      els.heroPause.textContent = state.heroPaused ? "Play" : "Pause";
    }
    restartHeroProgress();
    scheduleHeroAutoplay();
  }

  function renderStats() {
    if (!els.statRow) return;
    const total = state.items.length;
    const totalWorth = state.items.reduce((sum, g) => sum + g.worthVal, 0);
    const fullGames = state.items.filter((g) => g.type.toLowerCase() === "game").length;
    const endingSoon = state.items.filter((g) => g.daysLeft !== null && g.daysLeft <= 7).length;

    els.statRow.innerHTML = `
      <div class="stats">
        <div class="stat">
          <b>${total}</b>
          <span>Live giveaways</span>
        </div>
        <div class="stat">
          <b>$${Math.round(totalWorth).toLocaleString()}</b>
          <span>Total listed worth</span>
        </div>
        <div class="stat">
          <b>${fullGames}</b>
          <span>Full game drops</span>
        </div>
        <div class="stat">
          <b>${endingSoon}</b>
          <span>Ending within 7 days</span>
        </div>
      </div>
    `;
  }

  function pickDailyFeatured() {
    const today = todayKey();
    const saved = readStorage(DAILY_FEATURED_KEY, null);
    if (saved && saved.date === today && state.byId.has(String(saved.id))) {
      return state.byId.get(String(saved.id));
    }
    const ranked = [...state.items].sort((a, b) => b.rating - a.rating || b.worthVal - a.worthVal);
    const pick = ranked[0] || state.items[0];
    if (pick) {
      writeStorage(DAILY_FEATURED_KEY, { date: today, id: pick.id });
    }
    return pick;
  }

  function renderFeatured() {
    if (!els.featuredMount) return;
    const item = pickDailyFeatured();
    if (!item) return;
    const timeText = item.msLeft !== null ? formatDuration(item.msLeft) : "Active offer";

    els.featuredMount.innerHTML = `
      <article class="feature">
        <div class="feature-copy">
          <span class="badge-rec">Featured Until Midnight</span>
          <h3>${escapeHtml(item.title)}</h3>
          <p class="muted">${escapeHtml(item.description)}</p>
          ${renderPlatforms(item.platformsList, 5)}
          <div class="chip-row">
            <span class="chip chip-gold">Worth ${escapeHtml(item.worthLabel)}</span>
            <span class="chip">Rating ${item.rating}/100</span>
            <span class="chip">${escapeHtml(timeText)}</span>
          </div>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(item.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Free</a>
            <button class="btn btn-ghost" type="button" data-open-id="${escapeHtml(item.id)}">Inspect Offer</button>
          </div>
        </div>
        ${renderThumb(item)}
      </article>
    `;
    attachImageFallbacks(els.featuredMount);
  }

  function renderNews() {
    if (!els.newsMount || !state.items.length) return;
    const totalWorth = Math.round(state.items.reduce((s, g) => s + g.worthVal, 0));
    const bestAllRound = [...state.items].sort((a, b) => b.rating - a.rating).slice(0, 3);
    const highestWorth = [...state.items]
      .sort((a, b) => b.worthVal - a.worthVal || b.rating - a.rating)
      .slice(0, 3);
    const closingSoon = [...state.items]
      .filter((g) => g.msLeft !== null)
      .sort((a, b) => a.msLeft - b.msLeft)
      .slice(0, 3);

    const topGame = bestAllRound[0];
    const leadText = `Today's board tracks ${state.items.length} active giveaways worth $${totalWorth.toLocaleString()} combined. ${
      topGame ? `${topGame.title} leads the overall rating at ${topGame.rating}/100` : ""
    }${
      closingSoon[0]
        ? `, while ${closingSoon[0].title} is closing fastest (${formatDuration(closingSoon[0].msLeft)}).`
        : "."
    }`;

    const renderList = (list, labelFn) => {
      if (!list.length) return `<p class="muted">No timed expirations on the board right now.</p>`;
      return `
        <ul class="news-list">
          ${list
            .map(
              (g) => `
              <li>
                <button type="button" data-open-id="${escapeHtml(g.id)}">
                  <strong>${escapeHtml(g.title)}</strong>
                  <span>${escapeHtml(labelFn(g))}</span>
                </button>
              </li>`
            )
            .join("")}
        </ul>
      `;
    };

    els.newsMount.innerHTML = `
      <div class="news-grid">
        <div class="news-lead">
          <p>${escapeHtml(leadText)}</p>
        </div>
        <article class="news-card">
          <h3>Best All-Round</h3>
          ${renderList(bestAllRound, (g) => `${g.rating}/100`)}
        </article>
        <article class="news-card">
          <h3>Highest Listed Price</h3>
          ${renderList(highestWorth, (g) => g.worthLabel)}
        </article>
        <article class="news-card">
          <h3>Running Out of Time</h3>
          ${renderList(closingSoon, (g) => formatDuration(g.msLeft))}
        </article>
      </div>
    `;
  }

  function renderTop5() {
    if (!els.top5Mount) return;
    const top5 = [...state.items]
      .sort((a, b) => b.rating - a.rating || b.worthVal - a.worthVal)
      .slice(0, 5);

    els.top5Mount.innerHTML = top5
      .map((item, idx) => {
        const rank = idx + 1;
        const rankCls = ` r${rank}`;
        return `
          <article class="rank-card${idx === 0 ? " is-lead" : ""}" data-open-id="${escapeHtml(item.id)}" tabindex="0">
            ${renderThumb(item, `<span class="badge-rank${rankCls}">#${rank}</span>`)}
            <div class="rank-body">
              <div class="rank-top">
                <h3>${escapeHtml(item.title)}</h3>
                <div class="rating" style="--p:${item.rating}" title="Rating ${item.rating} out of 100">
                  <strong>${item.rating}</strong>
                </div>
              </div>
              ${renderPlatforms(item.platformsList, 3)}
              <p class="desc">${escapeHtml(item.description)}</p>
            </div>
          </article>
        `;
      })
      .join("");

    attachImageFallbacks(els.top5Mount);
  }

  function renderTrending() {
    if (!els.trendTrack) return;
    const trending = [...state.items]
      .sort((a, b) => b.trendScore - a.trendScore || b.users - a.users)
      .slice(0, 12);

    els.trendTrack.innerHTML = trending
      .map(
        (item) => `
        <article class="trend-card" data-open-id="${escapeHtml(item.id)}" tabindex="0">
          ${renderThumb(item, item.isNew ? `<span class="new-pill">New</span>` : "")}
          <div class="trend-body">
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(formatUsers(item.users))} claims · ${escapeHtml(item.type)}</p>
            ${renderPlatforms(item.platformsList, 3)}
          </div>
        </article>
      `
      )
      .join("");

    attachImageFallbacks(els.trendTrack);
  }

  function renderCategories() {
    if (!els.categoryMount) return;
    els.categoryMount.innerHTML = CATEGORY_META.map((cat) => {
      const count = state.items.filter((g) => matchesCategory(g, cat.key)).length;
      return `
        <button class="cat ${cat.cls}" type="button" data-cat-platform="${escapeHtml(cat.key)}">
          <span class="cat-icon" aria-hidden="true">${cat.icon}</span>
          <span>
            <strong>${escapeHtml(cat.key)}</strong>
            <small>${count} live ${count === 1 ? "offer" : "offers"}</small>
            <em>${escapeHtml(cat.subtitle)}</em>
          </span>
        </button>
      `;
    }).join("");
  }

  function populateFilterOptions() {
    if (els.filterPlatform) {
      const platSet = new Set();
      state.items.forEach((g) => g.platformsList.forEach((p) => platSet.add(p)));
      const sorted = Array.from(platSet).sort((a, b) => a.localeCompare(b));
      const prev = els.filterPlatform.value;
      els.filterPlatform.innerHTML =
        `<option value="all">All platforms</option>` +
        sorted.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join("");
      if (sorted.includes(prev)) els.filterPlatform.value = prev;
    }

    if (els.filterType) {
      const typeSet = new Set(state.items.map((g) => g.type));
      const sorted = Array.from(typeSet).sort((a, b) => a.localeCompare(b));
      const prev = els.filterType.value;
      els.filterType.innerHTML =
        `<option value="all">All types</option>` +
        sorted.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("");
      if (sorted.includes(prev)) els.filterType.value = prev;
    }
  }

  function getFilteredItems() {
    const { search, platform, type, end, sort } = state.filters;
    const q = search.trim().toLowerCase();

    const filtered = state.items.filter((item) => {
      if (q) {
        const hay = `${item.title} ${item.platformsRaw} ${item.type} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (platform !== "all") {
        const lowP = platform.toLowerCase();
        const hit =
          matchesCategory(item, platform) ||
          item.platformsList.some((p) => p.toLowerCase().includes(lowP));
        if (!hit) return false;
      }
      if (type !== "all" && item.type.toLowerCase() !== type.toLowerCase()) {
        return false;
      }
      if (end !== "all") {
        if (end === "none") {
          if (item.daysLeft !== null) return false;
        } else if (end === "today") {
          if (item.daysLeft === null || item.daysLeft > 1) return false;
        } else {
          const maxDays = Number(end);
          if (item.daysLeft === null || item.daysLeft > maxDays) return false;
        }
      }
      return true;
    });

    filtered.sort((a, b) => {
      switch (sort) {
        case "rating":
          return b.rating - a.rating || b.worthVal - a.worthVal;
        case "worth":
          return b.worthVal - a.worthVal || b.rating - a.rating;
        case "ending":
          if (a.msLeft === null && b.msLeft === null) return b.hotScore - a.hotScore;
          if (a.msLeft === null) return 1;
          if (b.msLeft === null) return -1;
          return a.msLeft - b.msLeft;
        case "new":
          return b.publishedMs - a.publishedMs;
        case "hot":
        default:
          return b.hotScore - a.hotScore || b.rating - a.rating;
      }
    });

    return filtered;
  }

  function renderFeedStatus() {
    if (!els.feedStatus) return;
    const timeStr = new Date(state.fetchedAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
    const sourceLabel = state.fromCache ? `Cached · ${timeStr}` : `Live · ${timeStr}`;
    els.feedStatus.innerHTML = `${escapeHtml(sourceLabel)} <button id="refreshBtn" class="btn btn-ghost" type="button">Refresh</button>`;
  }

  function renderGrid() {
    if (!els.grid) return;
    const list = getFilteredItems();

    if (els.resultCount) {
      els.resultCount.textContent = `Showing ${list.length} of ${state.items.length} giveaways`;
    }

    if (!list.length) {
      els.grid.innerHTML = `
        <div class="empty">
          <h3>No matching giveaways</h3>
          <p class="muted">No active drops matched your search or filters.</p>
          <button class="btn btn-primary" type="button" data-action="reset">Reset filters</button>
        </div>
      `;
      return;
    }

    els.grid.innerHTML = list
      .map((item, idx) => {
        const isUrgent = item.daysLeft !== null && item.daysLeft <= 2;
        const endsLabel = item.msLeft !== null ? formatDuration(item.msLeft) : "Open-ended";
        return `
          <article class="g-card" style="--i:${Math.min(idx, 16)}" data-open-id="${escapeHtml(item.id)}">
            ${renderThumb(item, item.isNew ? `<span class="new-pill">New</span>` : "")}
            <div class="g-body">
              ${renderPlatforms(item.platformsList, 3)}
              <h3>
                <button class="title-btn" type="button" data-open-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</button>
              </h3>
              <p class="desc">${escapeHtml(item.description)}</p>
              <dl class="meta">
                <div>
                  <dt>Worth</dt>
                  <dd>${escapeHtml(item.worthLabel)}</dd>
                </div>
                <div>
                  <dt>Claims</dt>
                  <dd>${escapeHtml(formatUsers(item.users))}</dd>
                </div>
                <div class="wide">
                  <dt>Ends</dt>
                  <dd class="${isUrgent ? "is-hot" : ""}">${escapeHtml(endsLabel)}</dd>
                </div>
              </dl>
              <a class="btn btn-primary" href="${escapeHtml(item.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Giveaway</a>
            </div>
          </article>
        `;
      })
      .join("");

    attachImageFallbacks(els.grid);
    syncCategoryActive();
  }

  function syncCategoryActive() {
    if (!els.categoryMount) return;
    const activePlat = (state.filters.platform || "all").toLowerCase();
    $$("[data-cat-platform]", els.categoryMount).forEach((btn) => {
      const key = (btn.dataset.catPlatform || "").toLowerCase();
      const isMatch = activePlat !== "all" && (activePlat === key || activePlat.includes(key) || (key === "epic games" && activePlat.includes("epic")));
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-pressed", String(isMatch));
    });
  }

  function resetFilters() {
    state.filters = { search: "", platform: "all", type: "all", end: "all", sort: "hot" };
    if (els.searchInput) els.searchInput.value = "";
    if (els.filterPlatform) els.filterPlatform.value = "all";
    if (els.filterType) els.filterType.value = "all";
    if (els.filterEnd) els.filterEnd.value = "all";
    if (els.filterSort) els.filterSort.value = "hot";
    renderGrid();
  }

  function renderHotScore() {
    if (!els.hotMount) return;
    const top10 = [...state.items]
      .sort((a, b) => b.hotScore - a.hotScore || b.worthVal - a.worthVal)
      .slice(0, 10);

    els.hotMount.innerHTML = `
      <div class="hot-list">
        ${top10
          .map(
            (item, idx) => `
            <button class="hot-row" type="button" data-open-id="${escapeHtml(item.id)}">
              <span class="idx">${idx + 1}</span>
              <img src="${escapeHtml(item.image)}" alt="" loading="lazy">
              <span>
                <strong>${escapeHtml(item.title)}</strong>
                <small>${escapeHtml(item.platformsList.slice(0, 2).join(", "))} · ${escapeHtml(item.worthLabel)}</small>
              </span>
              <strong class="score">${item.hotScore.toFixed(1).replace(/\.0$/, "")}</strong>
            </button>`
          )
          .join("")}
      </div>
    `;
    attachImageFallbacks(els.hotMount);
  }

  function renderRadar() {
    if (!els.radarMount) return;
    const timed = state.items
      .filter((g) => g.msLeft !== null)
      .sort((a, b) => a.msLeft - b.msLeft)
      .slice(0, 6);

    if (!timed.length) {
      els.radarMount.innerHTML = `<div class="radar-card"><p class="muted">No expiring countdowns reported right now.</p></div>`;
      return;
    }

    els.radarMount.innerHTML = timed
      .map((item) => {
        const d = item.daysLeft ?? 14;
        let tone = "is-green";
        let label = "STEADY";
        if (d <= 2) {
          tone = "is-red";
          label = "URGENT";
        } else if (d <= 7) {
          tone = "is-orange";
          label = "CLOSING";
        }
        const heatPct = Math.max(12, Math.min(100, Math.round((1 - Math.min(d, 14) / 14) * 100)));
        return `
          <button class="radar-card" type="button" data-open-id="${escapeHtml(item.id)}">
            <div class="radar-top">
              <img src="${escapeHtml(item.image)}" alt="" loading="lazy">
              <div>
                <span class="heat ${tone}">${label}</span>
                <strong>${escapeHtml(item.title)}</strong>
              </div>
              <em>${escapeHtml(formatDuration(item.msLeft))}</em>
            </div>
            <div class="meter ${tone}">
              <span style="width:${heatPct}%"></span>
            </div>
          </button>
        `;
      })
      .join("");
    attachImageFallbacks(els.radarMount);
  }

  function pickMysteryItem() {
    const today = todayKey();
    const saved = readStorage(MYSTERY_KEY, null);
    if (saved && saved.date === today && state.byId.has(String(saved.id))) {
      state.mysteryRevealed = Boolean(saved.revealed);
      return state.byId.get(String(saved.id));
    }

    const ranked = [...state.items].sort((a, b) => b.rating - a.rating);
    const pool = ranked.slice(5);
    const source = pool.length ? pool : ranked;
    const pick = source[Math.floor(Math.random() * source.length)] || state.items[0];
    state.mysteryRevealed = false;
    if (pick) {
      writeStorage(MYSTERY_KEY, { date: today, id: pick.id, revealed: false });
    }
    return pick;
  }

  function spawnMysterySparks(container) {
    if (!container || REDUCED_MOTION()) return;
    const rect = container.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    for (let i = 0; i < 16; i++) {
      const spark = document.createElement("span");
      spark.className = "burst-spark";
      const angle = (Math.PI * 2 * i) / 16;
      const dist = 80 + Math.random() * 90;
      spark.style.left = `${cx}px`;
      spark.style.top = `${cy}px`;
      spark.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      spark.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
      document.body.appendChild(spark);
      setTimeout(() => spark.remove(), 820);
    }
  }

  function renderMystery() {
    if (!els.mysteryMount) return;
    const item = pickMysteryItem();
    state.mysteryItem = item;
    if (!item) return;

    els.mysteryMount.innerHTML = `
      <div class="flip-scene${state.mysteryRevealed ? " is-flipped" : ""}" id="mysteryScene">
        <div class="flip-inner">
          <div class="flip-face flip-front">
            <p class="gift" aria-hidden="true">🎁</p>
            <h3>Sealed Daily Drop</h3>
            <p class="muted">Picked from outside today's top 5. Flip the card to reveal what is inside.</p>
            <button id="mysteryRevealBtn" class="btn btn-gold" type="button">Reveal Mystery Game</button>
          </div>
          <div class="flip-face flip-back">
            ${renderThumb(item)}
            <div class="flip-copy">
              ${renderPlatforms(item.platformsList, 3)}
              <h3>${escapeHtml(item.title)}</h3>
              <p class="desc">${escapeHtml(item.description)}</p>
              <div class="hero-actions">
                <a class="btn btn-primary" href="${escapeHtml(item.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Now</a>
                <button class="btn btn-ghost" type="button" data-open-id="${escapeHtml(item.id)}">Details</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    attachImageFallbacks(els.mysteryMount);

    const revealBtn = $("#mysteryRevealBtn");
    if (revealBtn) {
      revealBtn.addEventListener("click", () => {
        const scene = $("#mysteryScene");
        if (!scene || state.mysteryRevealed) return;
        state.mysteryRevealed = true;
        scene.classList.add("is-flipped", "is-burst");
        writeStorage(MYSTERY_KEY, { date: todayKey(), id: item.id, revealed: true });
        spawnMysterySparks(scene);
        fireConfetti(55);
        advanceQuest("mystery");
        unlockAchievement("mystery_unsealed");
        showToast(`Mystery revealed: ${item.title}`);
      });
    }
  }

  function buildWheelItems() {
    const pool = [...state.items].sort((a, b) => b.hotScore - a.hotScore);
    const chosen = [];
    const step = Math.max(1, Math.floor(pool.length / 8));
    for (let i = 0; i < pool.length && chosen.length < 8; i += step) {
      chosen.push(pool[i]);
    }
    for (const item of pool) {
      if (chosen.length >= 8) break;
      if (!chosen.includes(item)) chosen.push(item);
    }
    state.wheelItems = chosen;
    if (els.spinBtn) {
      els.spinBtn.disabled = chosen.length === 0;
    }
    drawWheel(state.wheelAngle);
  }

  function drawWheel(rotation = 0) {
    const canvas = els.wheel;
    if (!canvas || !state.wheelItems.length) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(cx, cy) - 18;
    const count = state.wheelItems.length;
    const slice = (Math.PI * 2) / count;
    const isRetro = document.documentElement.classList.contains("retro");

    const palette = isRetro
      ? ["#ff2bd6", "#22d3ee", "#7c3aed", "#e7ff4d", "#ff2bd6", "#22d3ee", "#7c3aed", "#e7ff4d"]
      : ["#5B5BF7", "#7C3AED", "#FBBF24", "#4338CA", "#6D28D9", "#F59E0B", "#4F46E5", "#9333EA"];

    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < count; i++) {
      const start = rotation + i * slice;
      const end = start + slice;
      const bg = palette[i % palette.length];
      const lightBg = bg === "#FBBF24" || bg === "#F59E0B" || bg === "#e7ff4d" || bg === "#22d3ee";

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + slice / 2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = lightBg ? "#111827" : "#ffffff";
      ctx.font = "700 20px Outfit, sans-serif";
      const label = state.wheelItems[i].title;
      const clipped = label.length > 17 ? `${label.slice(0, 16)}…` : label;
      ctx.fillText(clipped, radius - 22, 0);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = "#111827";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#FBBF24";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 18px Sora, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SPIN", cx, cy);
  }

  function spinWheel() {
    if (state.wheelSpinning || !state.wheelItems.length) return;
    state.wheelSpinning = true;
    if (els.spinBtn) els.spinBtn.disabled = true;

    const count = state.wheelItems.length;
    const slice = (Math.PI * 2) / count;
    const winnerIndex = Math.floor(Math.random() * count);
    const pointerAngle = -Math.PI / 2;
    const targetMod = pointerAngle - (winnerIndex + 0.5) * slice;
    const currentMod = ((state.wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const desiredMod = ((targetMod % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let delta = desiredMod - currentMod;
    if (delta <= 0) delta += Math.PI * 2;

    const totalRotation = Math.PI * 2 * 5 + delta;
    const startAngle = state.wheelAngle;
    const duration = REDUCED_MOTION() ? 200 : 4000;
    const startTime = performance.now();

    function finishSpin() {
      state.wheelAngle = startAngle + totalRotation;
      drawWheel(state.wheelAngle);
      state.wheelSpinning = false;
      if (els.spinBtn) els.spinBtn.disabled = false;

      const picked = state.wheelItems[winnerIndex];
      if (picked && els.wheelResult) {
        els.wheelResult.innerHTML = `
          <div class="spin-result">
            <img src="${escapeHtml(picked.image)}" alt="${escapeHtml(picked.title)}">
            <div>
              <strong>${escapeHtml(picked.title)}</strong>
              <p class="muted">${escapeHtml(picked.platformsList.slice(0, 2).join(", "))} · ${escapeHtml(picked.worthLabel)}</p>
              <div class="hero-actions">
                <a class="btn btn-primary" href="${escapeHtml(picked.openUrl)}" target="_blank" rel="noopener noreferrer">Claim</a>
                <button class="btn btn-ghost" type="button" data-open-id="${escapeHtml(picked.id)}">Details</button>
              </div>
            </div>
          </div>
        `;
        attachImageFallbacks(els.wheelResult);
      }
      fireConfetti(65);
      advanceQuest("spin");
      unlockAchievement("wheel_spinner");
      if (picked) showToast(`Wheel landed on ${picked.title}`);
    }

    function frame(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      state.wheelAngle = startAngle + totalRotation * eased;
      drawWheel(state.wheelAngle);
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        finishSpin();
      }
    }

    requestAnimationFrame(frame);
  }

  function openModal(item, reasonText = "") {
    if (!item || !els.modal || !els.modalBody) return;
    state.lastFocused = document.activeElement;
    recordInspect(item.id);

    const endsText = item.msLeft !== null ? formatDuration(item.msLeft) : "No set end date";

    els.modalBody.innerHTML = `
      <div class="modal-layout">
        ${renderThumb(item)}
        <div class="modal-copy">
          ${reasonText ? `<p class="reason">${escapeHtml(reasonText)}</p>` : ""}
          ${renderPlatforms(item.platformsList, 5)}
          <h2 id="modalTitle">${escapeHtml(item.title)}</h2>
          <p class="muted">${escapeHtml(item.description)}</p>
          <dl class="meta">
            <div>
              <dt>Listed Worth</dt>
              <dd>${escapeHtml(item.worthLabel)}</dd>
            </div>
            <div>
              <dt>Rating / Hot</dt>
              <dd>${item.rating}/100 · ${item.hotScore.toFixed(1).replace(/\.0$/, "")}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>${escapeHtml(item.type)}</dd>
            </div>
            <div>
              <dt>Ends</dt>
              <dd>${escapeHtml(endsText)}</dd>
            </div>
          </dl>
          <div>
            <p class="eyebrow">Claim Instructions</p>
            <p class="instructions">${escapeHtml(item.instructions)}</p>
          </div>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(item.openUrl)}" target="_blank" rel="noopener noreferrer">Claim Giveaway</a>
            <button class="btn btn-ghost" type="button" data-share-url="${escapeHtml(item.openUrl)}">Copy Link</button>
          </div>
        </div>
      </div>
    `;
    attachImageFallbacks(els.modalBody);

    els.modal.hidden = false;
    document.body.classList.add("modal-open");
    if (els.modalClose) els.modalClose.focus();
  }

  function closeModal() {
    if (!els.modal || els.modal.hidden) return;
    els.modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (state.lastFocused && typeof state.lastFocused.focus === "function") {
      state.lastFocused.focus();
    }
  }

  function handleSurpriseMe() {
    if (!state.items.length) return;
    const pool = [...state.items].sort((a, b) => b.hotScore - a.hotScore).slice(0, 20);
    const pick = pool[Math.floor(Math.random() * pool.length)] || state.items[0];
    const reasons = [
      `Random high-value pick: ${pick.worthLabel} listed value and ${pick.rating}/100 rating.`,
      `Quick recommendation from today's live board across ${pick.platformsList.join(", ")}.`,
      `Hot Score ${pick.hotScore.toFixed(1).replace(/\.0$/, "")} — a strong pick worth checking before it rotates out.`
    ];
    const reason = reasons[Math.floor(Math.random() * reasons.length)];
    openModal(pick, reason);
    fireConfetti(45);
  }

  function initScrollUI() {
    const updateProgress = () => {
      if (!els.scrollProgress) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      els.scrollProgress.style.transform = `scaleX(${ratio})`;
    };

    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
  }

  function syncEmptySections() {
    const pairs = [
      [els.reasonsMount, "#reasons"],
      [els.weeklyBestMount, "#weeklyBest"],
      [els.featuredMount, "#featured"],
      [els.newsMount, "#highlights"],
      [els.top5Mount, "#top5"],
      [els.trendTrack, "#trending"],
      [els.categoryMount, "#categories"],
      [els.grid, "#giveaways"]
    ];
    pairs.forEach(([mount, secSel]) => {
      const sec = $(secSel);
      if (!sec || !mount) return;
      sec.classList.toggle("is-empty", mount.children.length === 0);
    });
  }

  function initKonami() {
    const sequence = [
      "ArrowUp",
      "ArrowUp",
      "ArrowDown",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowLeft",
      "ArrowRight",
      "KeyB",
      "KeyA"
    ];
    let pos = 0;

    document.addEventListener("keydown", (e) => {
      const code = e.code || e.key;
      if (code === sequence[pos] || (pos >= 8 && e.key.toLowerCase() === (pos === 8 ? "b" : "a"))) {
        pos += 1;
        if (pos === sequence.length) {
          pos = 0;
          unlockAchievement("konami_legend");
          toggleRetroMode();
          fireConfetti(90);
          if (els.secret) {
            els.secret.hidden = false;
            if (els.secretClose) els.secretClose.focus();
          }
        }
      } else {
        pos = code === sequence[0] ? 1 : 0;
      }
    });
  }

  async function fetchFromApi() {
    const endpoints = [
      API_URL,
      `https://api.allorigins.win/raw?url=${encodeURIComponent(API_URL)}`,
      `https://corsproxy.io/?${encodeURIComponent(API_URL)}`
    ];

    let lastErr = null;
    for (const url of endpoints) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!Array.isArray(json) || !json.length) {
          throw new Error("Empty giveaway feed");
        }
        return json;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("Unable to reach GamerPower API");
  }

  function showFatalError(err) {
    if (!els.loader) return;
    els.loader.hidden = false;
    const card = $(".loader-card", els.loader);
    if (!card) return;
    card.innerHTML = `
      <div class="fatal">
        <p class="eyebrow">Feed unavailable</p>
        <h2>Couldn't load live giveaways</h2>
        <p class="muted">${escapeHtml(err?.message || "Network request failed.")}</p>
        <button id="retryFetchBtn" class="btn btn-primary" type="button">Try Again</button>
      </div>
    `;
    const retry = $("#retryFetchBtn", card);
    if (retry) {
      retry.addEventListener("click", () => {
        card.innerHTML = `
          <div class="spinner"></div>
          <p>Loading live giveaways…</p>
          <div class="loader-skeletons" aria-hidden="true">
            <span></span><span></span><span></span>
          </div>
        `;
        bootstrapData(true);
      });
    }
  }

  function renderAll() {
    computeDailyCurations();

    renderHero();
    scheduleHeroAutoplay();
    renderReasons();
    renderStats();
    renderDiscovery();
    renderExpiring();
    renderWeeklyBest();
    renderNewThisWeek();
    renderFeatured();
    renderNews();
    renderTop5();
    renderTrending();
    renderCategories();
    populateFilterOptions();
    renderFeedStatus();
    renderGrid();
    renderHotScore();
    renderRadar();
    renderMystery();
    buildWheelItems();
    renderQuests();
    renderAchievements();
    syncEmptySections();
  }

  async function bootstrapData(forceRefresh = false) {
    try {
      let raw = null;
      let fromCache = false;
      let fetchedAt = Date.now();

      if (!forceRefresh) {
        const cached = readStorage(CACHE_KEY, null);
        if (
          cached &&
          Array.isArray(cached.data) &&
          cached.data.length &&
          Date.now() - cached.timestamp < CACHE_TTL
        ) {
          raw = cached.data;
          fromCache = true;
          fetchedAt = cached.timestamp;
        }
      }

      if (!raw) {
        raw = await fetchFromApi();
        fetchedAt = Date.now();
        writeStorage(CACHE_KEY, { timestamp: fetchedAt, data: raw });
      }

      const processed = processGiveaways(raw);
      if (!processed.length) {
        throw new Error("No active giveaways found");
      }

      state.items = processed;
      state.byId = new Map(processed.map((g) => [g.id, g]));
      state.fromCache = fromCache;
      state.fetchedAt = fetchedAt;

      renderAll();

      if (els.loader) els.loader.hidden = true;
      document.body.classList.remove("is-booting");
      if (forceRefresh) {
        showToast(`Loaded ${processed.length} live giveaways`);
      }
    } catch (err) {
      const stale = readStorage(CACHE_KEY, null);
      if (stale && Array.isArray(stale.data) && stale.data.length) {
        const processed = processGiveaways(stale.data);
        if (processed.length) {
          state.items = processed;
          state.byId = new Map(processed.map((g) => [g.id, g]));
          state.fromCache = true;
          state.fetchedAt = stale.timestamp || Date.now();
          renderAll();
          if (els.loader) els.loader.hidden = true;
          document.body.classList.remove("is-booting");
          showToast("Live fetch failed — showing cached board");
          return;
        }
      }
      showFatalError(err);
    }
  }

  function bindEvents() {
    if (els.themeToggle) {
      els.themeToggle.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") || "light";
        applyTheme(current === "dark" ? "light" : "dark");
      });
    }

    if (els.menuBtn && els.mobileNav) {
      els.menuBtn.addEventListener("click", () => {
        const isOpen = !els.mobileNav.hidden;
        els.mobileNav.hidden = isOpen;
        els.menuBtn.setAttribute("aria-expanded", String(!isOpen));
        els.menuBtn.setAttribute("aria-label", isOpen ? "Open menu" : "Close menu");
      });

      els.mobileNav.addEventListener("click", (e) => {
        if (e.target.closest("a")) {
          els.mobileNav.hidden = true;
          els.menuBtn.setAttribute("aria-expanded", "false");
          els.menuBtn.setAttribute("aria-label", "Open menu");
        }
      });
    }

    if (els.heroPrev) els.heroPrev.addEventListener("click", () => goHero(state.heroIndex - 1));
    if (els.heroNext) els.heroNext.addEventListener("click", () => goHero(state.heroIndex + 1));
    if (els.heroPause) els.heroPause.addEventListener("click", toggleHeroPause);
    if (els.heroDots) {
      els.heroDots.addEventListener("click", (e) => {
        const dot = e.target.closest("[data-hero-dot]");
        if (dot) goHero(Number(dot.dataset.heroDot));
      });
    }

    if (els.trendPrev && els.trendTrack) {
      els.trendPrev.addEventListener("click", () => {
        const step = Math.max(360, Math.round(els.trendTrack.clientWidth * 0.75));
        els.trendTrack.scrollBy({ left: -step, behavior: "smooth" });
      });
    }
    if (els.trendNext && els.trendTrack) {
      els.trendNext.addEventListener("click", () => {
        const step = Math.max(360, Math.round(els.trendTrack.clientWidth * 0.75));
        els.trendTrack.scrollBy({ left: step, behavior: "smooth" });
      });
    }

    if (els.searchForm) {
      els.searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const section = $("#giveaways");
        if (section) section.scrollIntoView({ behavior: "smooth" });
      });
    }

    if (els.searchInput) {
      els.searchInput.addEventListener("input", (e) => {
        state.filters.search = e.target.value;
        renderGrid();
        if (e.target.value.trim()) advanceQuest("filter");
      });
    }

    const bindSelect = (el, key) => {
      if (!el) return;
      el.addEventListener("change", (e) => {
        state.filters[key] = e.target.value;
        renderGrid();
        advanceQuest("filter");
      });
    };

    bindSelect(els.filterPlatform, "platform");
    bindSelect(els.filterType, "type");
    bindSelect(els.filterEnd, "end");
    bindSelect(els.filterSort, "sort");

    if (els.spinBtn) {
      els.spinBtn.addEventListener("click", spinWheel);
    }

    if (els.secretClose && els.secret) {
      els.secretClose.addEventListener("click", () => {
        els.secret.hidden = true;
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (els.modal && !els.modal.hidden) closeModal();
        if (els.secret && !els.secret.hidden) els.secret.hidden = true;
      }
      if (
        e.key === "Enter" &&
        e.target.matches(".rank-card[data-open-id], .trend-card[data-open-id]")
      ) {
        const item = state.byId.get(e.target.dataset.openId);
        if (item) openModal(item);
      }
    });

    document.addEventListener("click", (e) => {
      const target = e.target;

      if (target.closest("[data-close]")) {
        closeModal();
        return;
      }

      const surpriseTrigger = target.closest('[data-action="surprise"]');
      if (surpriseTrigger) {
        handleSurpriseMe();
        return;
      }

      const resetTrigger = target.closest('[data-action="reset"]');
      if (resetTrigger) {
        resetFilters();
        return;
      }

      if (target.closest("#refreshBtn")) {
        const btn = $("#refreshBtn");
        if (btn) btn.classList.add("is-busy");
        bootstrapData(true);
        return;
      }

      const urgTab = target.closest("[data-urg-tab]");
      if (urgTab) {
        state.expiringWindow = urgTab.dataset.urgTab || "all";
        renderExpiring();
        return;
      }

      const shareBtn = target.closest("[data-share-url]");
      if (shareBtn) {
        const url = shareBtn.dataset.shareUrl;
        if (navigator.clipboard && url) {
          navigator.clipboard.writeText(url).then(
            () => showToast("Giveaway link copied"),
            () => showToast("Copy unavailable in this browser")
          );
        }
        return;
      }

      const catBtn = target.closest("[data-cat-platform]");
      if (catBtn) {
        const plat = catBtn.dataset.catPlatform;
        const alreadyActive = catBtn.classList.contains("is-active");
        if (alreadyActive) {
          state.filters.platform = "all";
          if (els.filterPlatform) els.filterPlatform.value = "all";
        } else {
          state.filters.platform = plat;
          if (els.filterPlatform) {
            const matchedOpt = Array.from(els.filterPlatform.options).find((o) =>
              o.value.toLowerCase().includes(plat.toLowerCase())
            );
            if (matchedOpt) {
              els.filterPlatform.value = matchedOpt.value;
              state.filters.platform = matchedOpt.value;
            }
          }
        }
        renderGrid();
        advanceQuest("filter");
        const section = $("#giveaways");
        if (section) section.scrollIntoView({ behavior: "smooth" });
        return;
      }

      if (target.closest("a")) {
        return;
      }

      const opener = target.closest("[data-open-id]");
      if (opener) {
        const item = state.byId.get(opener.dataset.openId);
        if (item) openModal(item);
      }
    });
  }

  function init() {
    state.quests = loadQuests();
    state.achievements = loadAchievements();
    syncThemeMeta();
    initParticles();
    initScrollUI();
    initKonami();
    bindEvents();
    renderQuests();
    renderAchievements();
    bootstrapData(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
