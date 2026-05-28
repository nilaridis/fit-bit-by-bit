// =============================================================
//  items.js — Fit bit by bit · API integration layer
//  Handles: Search, Like button, Popular items on load
// =============================================================

const API = "http://127.0.0.1:5000";

// ── Utility: format large numbers (4821 → "4,821") ──────────
function formatNum(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(".0", "") + "M";
  if (n >= 1_000)     return n.toLocaleString();
  return String(n);
}

// ── Utility: map category → emoji label ─────────────────────
const CAT_EMOJI = {
  stretch:  "🧘 Stretch",
  cardio:   "🏃 Cardio",
  strength: "💪 Strength",
  office:   "🖥️ Office",
  beginner: "🌱 Beginner",
  wellness: "🌿 Wellness",
};

function catLabel(cat) {
  cat = (cat || "").toLowerCase();
  return CAT_EMOJI[cat] || ("✨ " + cat);
}

// ── Utility: pick badge CSS class from category ──────────────
function badgeClass(cat) {
  cat = (cat || "").toLowerCase();
  const map = {
    stretch:  "badge-sky",
    cardio:   "badge-sky",
    strength: "badge-lime",
    beginner: "badge-lime",
    office:   "badge-coral",
    wellness: "badge-coral",
  };
  return map[cat] || "badge-lime";
}

function _capitalize(s) {
  s = s || "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ── Emoji placeholder div ────────────────────────────────────
function _emojiPlaceholder(category) {
  var emojiMap = {
    stretch: "🧘", cardio: "🏃", strength: "💪",
    office: "🖥️", beginner: "🌱", wellness: "🌿",
  };
  var div = document.createElement("div");
  div.className = "exercise-card__img-placeholder";
  div.setAttribute("aria-hidden", "true");
  div.textContent = emojiMap[(category || "").toLowerCase()] || "🏅";
  return div;
}

// =============================================================
//  SHARED — build an <article class="exercise-card"> element
//  opts.showRank  → true on homepage (adds #N badge, no like btn)
//  opts.rankIndex → 1-based rank number
// =============================================================
function buildCard(item, opts) {
  opts = opts || {};
  var showRank  = opts.showRank  || false;
  var rankIndex = opts.rankIndex || 1;

  // outer article
  var article = document.createElement("article");
  article.className = "exercise-card";
  article.setAttribute("role", "listitem");
  article.dataset.id       = item._id;
  article.dataset.category = item.category || "";
  article.dataset.title    = item.name;

  // image wrap
  var imgWrap = document.createElement("div");
  imgWrap.className = "exercise-card__img-wrap";

  if (showRank) {
    var rankBadge = document.createElement("span");
    rankBadge.className = "rank-badge";
    rankBadge.setAttribute("aria-label", "Rank " + rankIndex);
    rankBadge.textContent = "#" + rankIndex;
    imgWrap.appendChild(rankBadge);
  }

  if (item.photo) {
    var img = document.createElement("img");
    img.src     = item.photo;
    img.alt     = item.name;
    img.loading = "lazy";
    img.onerror = function () {
      this.replaceWith(_emojiPlaceholder(item.category));
    };
    imgWrap.appendChild(img);
  } else {
    imgWrap.appendChild(_emojiPlaceholder(item.category));
  }

  if (!showRank) {
    var catPill = document.createElement("span");
    catPill.className   = "cat-pill";
    catPill.textContent = catLabel(item.category);
    imgWrap.appendChild(catPill);
  }

  article.appendChild(imgWrap);

  // card body
  var body = document.createElement("div");
  body.className = "exercise-card__body";

  var badge = document.createElement("span");
  badge.className   = "badge " + badgeClass(item.category);
  badge.textContent = item.difficulty
    ? _capitalize(item.difficulty)
    : _capitalize(item.category);
  body.appendChild(badge);

  var h3 = document.createElement("h3");
  h3.className   = "exercise-card__title";
  h3.textContent = item.name;
  body.appendChild(h3);

  var desc = document.createElement("p");
  desc.className   = "exercise-card__desc";
  desc.textContent = item.short_description || "";
  body.appendChild(desc);

  // footer: likes count + optional like button
  var footer = document.createElement("div");
  footer.className = "exercise-card__footer";

  var likesCount = document.createElement("span");
  likesCount.className = "likes-count";
  likesCount.setAttribute("aria-label", item.likes + " likes");

  var likeNum = document.createElement("span");
  likeNum.className      = "like-number";
  likeNum.dataset.likes  = item.likes;
  likeNum.textContent    = formatNum(item.likes);

  likesCount.appendChild(document.createTextNode("❤️ "));
  likesCount.appendChild(likeNum);
  footer.appendChild(likesCount);

  if (!showRank) {
    var likeBtn = document.createElement("button");
    likeBtn.className = "btn-like";
    likeBtn.setAttribute("aria-label", "Like " + item.name);
    likeBtn.setAttribute("aria-pressed", "false");
    likeBtn.textContent = "🤍 Like";
    // capture item._id in closure
    (function (btn, id) {
      btn.addEventListener("click", function () { handleLike(btn, id); });
    })(likeBtn, item._id);
    footer.appendChild(likeBtn);
  }

  body.appendChild(footer);
  article.appendChild(body);

  return article;
}


// =============================================================
//  INTERACTION 1 — SEARCH  (items.html)
//  GET /search?name=<query>  →  render results into #exercises-grid
// =============================================================
async function fetchAndRenderSearch(query) {
  query = query || "";
  var grid      = document.getElementById("exercises-grid");
  var noResults = document.getElementById("no-results");
  var counter   = document.getElementById("items-count-display");
  if (!grid) return;

  grid.style.opacity = "0.5";

  try {
    var url      = API + "/search?name=" + encodeURIComponent(query);
    var response = await fetch(url);
    if (!response.ok) throw new Error("HTTP " + response.status);

    var items = await response.json();

    // Clear grid
    grid.innerHTML     = "";
    grid.style.opacity = "1";

    if (items.length === 0) {
      if (noResults) noResults.hidden = false;
      if (counter)   counter.textContent = "0";
      return;
    }

    if (noResults) noResults.hidden = true;

    items.forEach(function (item) {
      grid.appendChild(buildCard(item));
    });

    // Apply the active chip filter and sort immediately after render
    applyFilterAndSort();

  } catch (err) {
    grid.style.opacity = "1";
    console.error("[Fit bit by bit] Search error:", err);
    _showToast("⚠️ Could not reach the API. Is the Flask server running?", "error");
  }
}

// ── Wire up search events + chips + sort ─────────────────────
function initSearch() {
  var searchInput = document.getElementById("exercise-search");
  var searchBtn   = document.getElementById("search-submit-btn");
  if (!searchInput) return; // not on items page

  // Debounce helper — 350 ms after last keystroke
  var debounceTimer;
  function doSearch() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      fetchAndRenderSearch(searchInput.value.trim());
    }, 350);
  }

  searchInput.addEventListener("input", doSearch);
  searchInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      clearTimeout(debounceTimer);
      fetchAndRenderSearch(searchInput.value.trim());
    }
  });
  searchBtn.addEventListener("click", function () {
    clearTimeout(debounceTimer);
    fetchAndRenderSearch(searchInput.value.trim());
  });

  // ── Filter chips ─────────────────────────────────────────────
  // Chips work client-side on already-rendered cards (no extra API call).
  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      document.querySelectorAll(".chip").forEach(function (c) {
        c.classList.remove("chip--active");
      });
      chip.classList.add("chip--active");
      applyFilterAndSort();
    });
  });

  // ── Sort select ──────────────────────────────────────────────
  var sortSelect = document.getElementById("sort-select");
  if (sortSelect) {
    sortSelect.addEventListener("change", applyFilterAndSort);
  }

  // Load all items on page init
  fetchAndRenderSearch("");
}

// ── applyFilterAndSort ────────────────────────────────────────
// Runs entirely on cards already in the DOM — no extra API call.
// Called after: chip click, sort-select change, and after every
// fetchAndRenderSearch() completes.
function applyFilterAndSort() {
  var grid         = document.getElementById("exercises-grid");
  var noResults    = document.getElementById("no-results");
  var counter      = document.getElementById("items-count-display");
  var sortSelect   = document.getElementById("sort-select");
  var activeChip   = document.querySelector(".chip--active");
  var activeFilter = (activeChip && activeChip.dataset.filter) ? activeChip.dataset.filter : "all";
  var sortMode     = (sortSelect && sortSelect.value) ? sortSelect.value : "popular";

  if (!grid) return;

  var allCards = Array.from(grid.querySelectorAll(".exercise-card"));

  // 1. Show / hide cards based on active chip
  var visible = 0;
  allCards.forEach(function (card) {
    var cat  = card.dataset.category || "";
    var show = (activeFilter === "all") || (cat === activeFilter);
    card.style.display = show ? "" : "none";
    if (show) visible++;
  });

  if (noResults) noResults.hidden = visible > 0;
  if (counter)   counter.textContent = visible;

  // 2. Re-order visible cards by chosen sort mode
  var visibleCards = allCards.filter(function (c) {
    return c.style.display !== "none";
  });

  visibleCards.sort(function (a, b) {
    if (sortMode === "popular") {
      var la = parseInt((a.querySelector(".like-number") && a.querySelector(".like-number").dataset.likes) || "0", 10);
      var lb = parseInt((b.querySelector(".like-number") && b.querySelector(".like-number").dataset.likes) || "0", 10);
      return lb - la;   // descending by likes
    }
    if (sortMode === "az") {
      var ta = (a.dataset.title || "").toLowerCase();
      var tb = (b.dataset.title || "").toLowerCase();
      return ta.localeCompare(tb);   // A → Z
    }
    // "newest" — preserve API insertion order (no-op)
    return 0;
  });

  // Re-append in sorted order (DOM move, no clone needed)
  visibleCards.forEach(function (card) { grid.appendChild(card); });
}


// =============================================================
//  INTERACTION 2 — LIKE BUTTON  (items.html)
//  POST /like?id=<mongo_id>   Content-Type: application/json
// =============================================================
async function handleLike(btn, itemId) {
  var isLiked = btn.getAttribute("aria-pressed") === "true";

  if (isLiked) {
    // Toggle off (un-like — local only, API only increments)
    btn.setAttribute("aria-pressed", "false");
    btn.classList.remove("liked");
    btn.textContent = "🤍 Like";
    _adjustLikeCount(btn, -1);
    return;
  }

  // Optimistic increment
  btn.setAttribute("aria-pressed", "true");
  btn.classList.add("liked");
  btn.textContent = "❤️ Liked!";
  _adjustLikeCount(btn, +1);

  btn.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }],
    { duration: 320, easing: "cubic-bezier(0.34,1.56,0.64,1)" }
  );

  try {
    var response = await fetch(API + "/like?id=" + encodeURIComponent(itemId), {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) throw new Error("HTTP " + response.status);

    var updated = await response.json();

    // Sync counter with the authoritative DB value
    var card    = btn.closest(".exercise-card");
    var likeNum = card && card.querySelector(".like-number");
    if (likeNum) {
      likeNum.dataset.likes = updated.likes;
      likeNum.textContent   = formatNum(updated.likes);
    }

  } catch (err) {
    // Roll back
    btn.setAttribute("aria-pressed", "false");
    btn.classList.remove("liked");
    btn.textContent = "🤍 Like";
    _adjustLikeCount(btn, -1);
    console.error("[Fit bit by bit] Like error:", err);
    _showToast("⚠️ Could not save your like. Is the Flask server running?", "error");
  }
}

function _adjustLikeCount(btn, delta) {
  var card    = btn.closest(".exercise-card");
  var likeNum = card && card.querySelector(".like-number");
  if (!likeNum) return;
  var current = parseInt(likeNum.dataset.likes || "0", 10);
  likeNum.dataset.likes = current + delta;
  likeNum.textContent   = formatNum(current + delta);
}


// =============================================================
//  INTERACTION 3 — POPULAR ITEMS  (homepage.html)
//  GET /popular  →  render top-5 into #popular-items-grid
// =============================================================
async function loadPopular() {
  var grid = document.getElementById("popular-items-grid");
  if (!grid) return;

  try {
    var response = await fetch(API + "/popular");
    if (!response.ok) throw new Error("HTTP " + response.status);

    var items = await response.json();

    grid.innerHTML = "";

    items.forEach(function (item, index) {
      var card = buildCard(item, { showRank: true, rankIndex: index + 1 });
      card.id  = "popular-item-" + (index + 1);
      grid.appendChild(card);
    });

  } catch (err) {
    console.error("[Fit bit by bit] Popular fetch error:", err);
    _showToast("⚠️ Live data unavailable — showing cached results.", "error");
  }
}


// =============================================================
//  TOAST NOTIFICATION
// =============================================================
function _showToast(message, type) {
  type = type || "info";

  var container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    Object.assign(container.style, {
      position: "fixed", bottom: "1.5rem", right: "1.5rem",
      display: "flex", flexDirection: "column", gap: "0.5rem",
      zIndex: "9999", pointerEvents: "none",
    });
    document.body.appendChild(container);
  }

  var toast = document.createElement("div");
  toast.setAttribute("role", "alert");
  toast.setAttribute("aria-live", "assertive");
  Object.assign(toast.style, {
    background:    type === "error" ? "rgba(255,107,107,0.15)" : "rgba(200,241,53,0.15)",
    border:        "1px solid " + (type === "error" ? "#ff6b6b" : "#c8f135"),
    color:         "#f0f0f5",
    padding:       "0.7rem 1.2rem",
    borderRadius:  "10px",
    fontFamily:    "Nunito, sans-serif",
    fontSize:      "0.85rem",
    fontWeight:    "700",
    backdropFilter:"blur(10px)",
    boxShadow:     "0 4px 20px rgba(0,0,0,0.4)",
    animation:     "fadeUp 0.3s ease both",
    pointerEvents: "none",
  });
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(function () {
    toast.style.opacity    = "0";
    toast.style.transition = "opacity 0.3s ease";
    setTimeout(function () { toast.remove(); }, 300);
  }, 4000);
}


// =============================================================
//  BOOT — detect page and initialise
// =============================================================
document.addEventListener("DOMContentLoaded", function () {
  var onItemsPage = !!document.getElementById("exercises-grid");
  var onHomePage  = !!document.getElementById("popular-items-grid");

  if (onItemsPage) {
    initSearch();   // wires search + chips + sort, then loads all items
  }

  if (onHomePage) {
    loadPopular();  // fetches top-5 and replaces placeholder cards
  }
});
