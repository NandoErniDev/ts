/* Shared runtime: header, nav, scroll progress, trip rendering, maps,
   reveal choreography, chapter rail and the hub's scroll motion. */
(function () {
  "use strict";
  var DATA = window.TRIPS_DATA || { trips: [], countries: {} };
  var MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var root = document.documentElement;

  function esc(s) {
    s = String(s == null ? "" : s);
    return s.replace(/[&<>"]|'/g, function (c) { return MAP[c]; });
  }
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  /* Layout position, ignoring reveal transforms that shift the visual box. */
  function documentTop(el) {
    var y = 0;
    while (el) { y += el.offsetTop; el = el.offsetParent; }
    return y;
  }

  function tripById(id) {
    return (DATA.trips || []).filter(function (t) { return t.id === id; })[0] || null;
  }
  function countryName(cc) { return (DATA.countries || {})[cc] || cc; }
  function flagEmoji(cc) {
    if (!/^[A-Z]{2}$/.test(cc || "")) return "";
    return String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1));
  }
  function imgSrc(trip, stop, photo) {
    return "images/travel/" + trip.id + "/" + (stop.folder || "") + "/" + (photo ? photo.file : "01.jpg");
  }
  function coverSrc(trip) { return "images/travel/" + trip.id + "/" + (trip.cover || "cover.jpg"); }

  /* ---------------- header + nav ---------------- */
  function buildHeader() {
    var header = document.getElementById("site-header");
    if (!header) return;
    var trips = DATA.trips || [];
    var current = currentTripId();
    var items = ['<li><a href="index.html"' + (current ? "" : ' aria-current="page"') + '>Journeys</a></li>'];
    trips.forEach(function (t) {
      items.push('<li><a href="' + esc(t.id) + '.html"' + (t.id === current ? ' aria-current="page"' : "") + '>' + esc(t.title) + '</a></li>');
    });
    items.push('<li><a href="https://naerdev.ch/" target="_blank" rel="noopener">naerdev.ch</a></li>');
    var html = '<div class="bar">' +
      '<a class="wordmark" href="index.html">Travel<small>Scrolltelling</small></a>' +
      '<nav class="nav" aria-label="Primary"><ul>' + items.join("") + '</ul></nav>' +
      '<button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="menu-panel">Menu<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>' +
      '</div>';
    header.innerHTML = html;
    var btn = document.getElementById("menu-btn");
    var panel = document.getElementById("menu-panel");
    if (btn && panel) {
      var mainEl = document.getElementById("main");
      function setMenu(open) {
        panel.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        document.body.style.overflow = open ? "hidden" : "";
        if (mainEl && "inert" in mainEl) mainEl.inert = open;
        if (open) {
          var firstLink = panel.querySelector("a[href]");
          if (firstLink) firstLink.focus();
        }
      }
      btn.addEventListener("click", function () { setMenu(panel.hidden); });
      document.addEventListener("keydown", function (e) {
        if (panel.hidden) return;
        if (e.key === "Escape") { setMenu(false); btn.focus(); return; }
        if (e.key !== "Tab") return;
        var focusables = [btn].concat(Array.prototype.slice.call(panel.querySelectorAll("a[href]")));
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
      /* Never leave the page locked behind a menu whose trigger vanished. */
      window.addEventListener("resize", function () {
        if (!panel.hidden && window.innerWidth > 900) {
          setMenu(false);
          var firstNav = header.querySelector(".nav a");
          if (firstNav) firstNav.focus();
        }
      });
    }
  }

  function initHeader() {
    var header = document.getElementById("site-header");
    if (header) {
      function onScroll() {
        header.classList.toggle("is-scrolled", window.scrollY > 8);
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
    var bar = document.getElementById("progress-bar");
    if (bar) {
      function progress() {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
      }
      window.addEventListener("scroll", progress, { passive: true });
      window.addEventListener("resize", progress);
      progress();
    }
  }

  /* ---------------- one-shot observers ---------------- */
  function observeOnce(els, onEnter, options) {
    if (!("IntersectionObserver" in window)) {
      els.forEach(onEnter);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        onEnter(e.target);
      });
    }, options || {});
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- reveal on scroll ---------------- */
  function initReveal() {
    var els = $$("[data-reveal]");
    if (!els.length) return;
    if (reduce) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    observeOnce(els, function (el) {
      var kind = el.getAttribute("data-reveal");
      /* Show the mat at once; fade the bitmap in when it is available. */
      if (kind === "mask" || kind === "wipe") {
        var img = el.querySelector("img");
        if (img && !img.complete) {
          img.style.opacity = "0";
          img.addEventListener("load", function () { img.style.opacity = ""; }, { once: true });
          img.addEventListener("error", function () { img.style.opacity = "0"; }, { once: true });
        }
      }
      el.classList.add("is-in");
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
  }

  /* ---------------- word-by-word statement reveal ---------------- */
  function initWordReveal() {
    if (reduce) return;
    var lines = $$("[data-split-words]");
    if (!lines.length) return;
    lines.forEach(function (el) {
      if (el.getAttribute("data-split") === "1") return;
      el.setAttribute("data-split", "1");
      var words = el.textContent.replace(/\s+/g, " ").trim().split(" ");
      el.textContent = "";
      words.forEach(function (w, i) {
        var outer = document.createElement("span");
        outer.className = "word";
        var inner = document.createElement("span");
        inner.className = "word-in";
        inner.textContent = w;
        inner.style.transitionDelay = Math.min(i * 34, 520) + "ms";
        outer.appendChild(inner);
        el.appendChild(outer);
        if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
      });
    });
    observeOnce(lines, function (el) { el.classList.add("is-in"); }, { threshold: 0.2, rootMargin: "0px 0px -10% 0px" });
  }

  /* ---------------- facts count-up ---------------- */
  function initCounters() {
    var els = $$("[data-count]");
    if (!els.length) return;
    var animate = !reduce && ("IntersectionObserver" in window);
    els.forEach(function (el) {
      var target = parseInt(el.getAttribute("data-count"), 10) || 0;
      el.setAttribute("aria-label", String(target));
      if (animate) el.textContent = "0";
    });
    if (!animate) return;
    observeOnce(els, function (el) {
      var target = parseInt(el.getAttribute("data-count"), 10) || 0;
      var start = null;
      function step(ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / 900);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    }, { threshold: 0.8 });
  }

  /* ---------------- chapter rail ---------------- */
  function initChapterRail() {
    var rail = $(".chapter-rail");
    if (!rail) return;
    var btns = $$(".chapter-rail .rail-btn");
    var targets = btns.map(function (b) { return document.getElementById(b.getAttribute("data-target")); });
    var opener = $(".opener");
    var current = -1;
    function setActive(i) {
      if (i === current) return;
      current = i;
      btns.forEach(function (b, bi) {
        if (bi === i) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
      });
    }
    function update() {
      var mark = window.scrollY + window.innerHeight * 0.42;
      var idx = 0;
      targets.forEach(function (el, i) {
        if (!el) return;
        if (el.getBoundingClientRect().top + window.scrollY <= mark) idx = i;
      });
      setActive(idx);
      rail.classList.toggle("is-visible", !opener || window.scrollY > opener.offsetHeight * 0.55);
    }
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { ticking = false; update(); });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () {
        var el = targets[i];
        if (!el) return;
        var offset = (parseInt(getComputedStyle(root).getPropertyValue("--header-h"), 10) || 56) + 18;
        window.scrollTo({ top: Math.max(0, documentTop(el) - offset), behavior: reduce ? "auto" : "smooth" });
      });
    });
    update();
  }

  /* ---------------- map ---------------- */
  var COUNTRY_SHAPES = {
    FR: "20,55 32,52 38,60 30,68 18,64",
    LU: "40,50 45,48 50,52 46,58",
    BE: "44,50 58,48 62,58 52,64",
    NL: "58,48 78,46 82,58 66,64",
    DE: "58,58 80,56 84,70 64,74",
    AT: "30,40 40,38 44,48 34,56",
    IT: "40,38 55,34 60,46 44,56",
    ES: "55,34 72,32 76,44 58,50",
    CZ: "50,58 64,56 68,66 52,72",
    SK: "56,66 68,64 72,74 58,78",
    HU: "60,64 74,62 78,72 62,78",
    SI: "68,72 84,70 86,80 70,84",
    HR: "66,74 80,72 82,84 66,86"
  };
  function countryPoint(cc) {
    var pts = (COUNTRY_SHAPES[cc] || "").split(" ").map(function (p) {
      var a = p.split(",");
      return [parseFloat(a[0]), parseFloat(a[1])];
    });
    if (!pts.length) return { x: 50, y: 50 };
    var x = pts.reduce(function (s, p) { return s + p[0]; }, 0) / pts.length;
    var y = pts.reduce(function (s, p) { return s + p[1]; }, 0) / pts.length;
    return { x: x, y: y };
  }
  function buildMap(trip) {
    var stops = trip.stops || [];
    /* The path follows the chapter runs (so a return to a country shows as a
       loop); country shapes and dots stay unique per country. */
    var runOrder = [];
    stops.forEach(function (s) {
      if (runOrder[runOrder.length - 1] !== s.country) runOrder.push(s.country);
    });
    var nodeOrder = [];
    runOrder.forEach(function (cc) { if (nodeOrder.indexOf(cc) < 0) nodeOrder.push(cc); });
    var seq = runOrder.map(function (cc) { return countryPoint(cc); });
    var d = seq.map(function (p, i) {
      return (i ? "L " : "M ") + p.x.toFixed(1) + " " + p.y.toFixed(1);
    }).join(" ");
    var svg = '<svg viewBox="0 26 100 64" role="group" aria-label="Schematic map of the journey route">' +
      '<rect x="0" y="26" width="100" height="64" fill="var(--surface)"/>' +
      nodeOrder.map(function (cc) {
        return '<polygon points="' + COUNTRY_SHAPES[cc] + '" fill="var(--accent-soft)" stroke="var(--line-strong)" stroke-width="0.4"/>';
      }).join("") +
      '<path d="' + d + '" fill="none" stroke="var(--accent)" stroke-width="0.7" stroke-dasharray="2 1.2" stroke-linecap="round"/>' +
      nodeOrder.map(function (cc) {
        var p = countryPoint(cc);
        return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="1.6" fill="var(--accent)" data-cc="' + cc + '"/>';
      }).join("") +
      '</svg>';
    return svg;
  }

  /* ---------------- stop markup ---------------- */
  function stopCopy(trip, i) {
    var s = trip.stops[i];
    return '<div class="stop-copy" data-reveal="stagger">' +
      '<p class="stop-eyebrow">' + esc(flagEmoji(s.country)) + " " + esc(countryName(s.country)) + " · " + (i + 1) + " / " + trip.stops.length + '</p>' +
      '<h3 class="stop-title">' + esc(s.name) + "</h3>" +
      '<p class="stop-note">' + esc(s.note || "") + "</p>" +
      "</div>";
  }
  function layoutFor(trip, i) {
    if (i === trip.featureIndex) return "full";
    switch (trip.mode) {
      case "explore":
        if (i % 7 === 3) return "postcard";
        if (i % 5 === 2) return "quiet";
        return "split";
      case "atmospheric":
        return i % 6 === 4 ? "wide" : "frame";
      case "cinematic":
        return i % 5 === 3 ? "wide" : "frame";
      case "editorial":
        if (i % 6 === 3) return "postcard";
        if (i % 10 === 8) return "quiet";
        return "split";
    }
    return "split";
  }
  function mediaReveal(trip, layout) {
    if (layout === "quiet") return "scale";
    if (trip.mode === "editorial" && (layout === "split" || layout === "postcard")) return "wipe";
    return "mask";
  }
  function mkStop(trip, i, layout) {
    var s = trip.stops[i];
    var p = (s.photos && s.photos[0]) || { file: "01.jpg" };
    var cls = "stop stop--" + layout;
    if (layout === "split" && i % 2 === 1) cls += " stop--flip";
    if (layout === "frame" && i % 3 === 1) cls += " stop--offset";
    return '<section class="' + cls + '" id="stop-' + i + '" data-stop-index="' + i + '">' +
      '<div class="stop-media' + (p.orientation === "portrait" ? " is-portrait" : "") + '" data-reveal="' + mediaReveal(trip, layout) + '">' +
      '<img src="' + imgSrc(trip, s, p) + '" alt="' + esc(s.name) + '" width="1600" height="1067" loading="lazy" decoding="async">' +
      "</div>" +
      stopCopy(trip, i) +
      "</section>";
  }

  /* ---------------- rendering ---------------- */
  function renderTripPage(trip) {
    var tripsAll = (DATA.trips || []);
    var idx = tripsAll.indexOf(trip);
    if (idx > 0 && !trip.prev) trip.prev = tripsAll[idx - 1];
    if (idx >= 0 && idx < tripsAll.length - 1 && !trip.next) trip.next = tripsAll[idx + 1];
    var stops = trip.stops || [];
    var total = stops.length;
    var countries = [];
    stops.forEach(function (s) {
      if (countries.indexOf(s.country) < 0) countries.push(s.country);
    });

    /* Chapters follow contiguous runs, so a country that returns later in the
       route opens a fresh chapter instead of mislabelling the stops after it. */
    var chapters = [];
    stops.forEach(function (s, i) {
      var last = chapters[chapters.length - 1];
      if (!last || last.cc !== s.country) chapters.push({ cc: s.country, count: 1, first: i });
      else last.count++;
    });
    var chapterHtml = chapters.map(function (c, ci) {
      return '<section class="chapter" id="chapter-' + ci + '" data-reveal="chapter">' +
        '<div class="chapter-head"><span>Part ' + pad2(ci + 1) + '</span><span>' + c.count + (c.count === 1 ? " place" : " places") + '</span></div>' +
        '<h2 class="chapter-name"><span class="chapter-name-in">' + esc(countryName(c.cc)) + '</span></h2>' +
        "</section>";
    });

    var routeItems = countries.map(function (cc) {
      var count = stops.filter(function (s) { return s.country === cc; }).length;
      var label = count + (count === 1 ? " place" : " places");
      return '<li class="route-item" data-cc="' + cc + '"><span class="route-cc">' + esc(flagEmoji(cc)) + " " + esc(countryName(cc)) + '</span><span class="route-count">' + label + '</span></li>';
    }).join("");

    var mapHtml = "";
    if (trip.mode === "explore" || trip.mode === "editorial") {
      mapHtml = '<div class="route-map" id="map" data-reveal="fade"></div>';
    }

    var opener = '<section class="opener" id="opener">' +
      '<div class="opener-media"><img src="' + esc(coverSrc(trip)) + '" alt="' + esc(trip.title) + '" width="1800" height="1200"></div>' +
      '<div class="opener-copy">' +
      '<p class="kicker">Travel journal</p>' +
      '<h1 class="opener-title">' + esc(trip.title) + "</h1>" +
      '<p class="opener-meta"><span class="meta">' + esc(trip.year || "") + (trip.duration ? " · " + esc(trip.duration) : "") + "</span>" +
      '<span class="meta">' + total + (total === 1 ? " place" : " places") + " · " + countries.length + (countries.length === 1 ? " country" : " countries") + "</span></p>" +
      '<p class="lede">' + esc(trip.description || trip.intro || "") + "</p>" +
      '<p class="scroll-hint">Scroll</p>' +
      "</div></section>";

    var route = '<section class="route" id="route">' +
      '<div class="wrap">' +
      '<div class="route-head" data-reveal="stagger">' +
      '<p class="kicker">The route</p>' +
      '<h2>' + esc(trip.title) + " — the route.</h2>" +
      "</div>" +
      '<ol class="route-list" data-reveal="stagger">' + routeItems + "</ol>" +
      mapHtml +
      "</div></section>";

    var facts = '<dl class="facts">' +
      '<div><dt>Year</dt><dd>' + esc(trip.year || "—") + "</dd></div>" +
      '<div><dt>Duration</dt><dd>' + esc(trip.duration || "—") + "</dd></div>" +
      '<div><dt>Countries</dt><dd data-count="' + countries.length + '">' + countries.length + "</dd></div>" +
      '<div><dt>Places</dt><dd data-count="' + total + '">' + total + "</dd></div>" +
      "</dl>";

    var intro = '<section class="intro" id="intro">' +
      '<div class="wrap" data-reveal="stagger">' +
      '<p class="kicker">The journey</p>' +
      '<p class="lede">' + esc(trip.intro || trip.description || "") + "</p>" +
      facts +
      "</div></section>";

    var parts = [];
    var chapterIdx = 0;
    stops.forEach(function (s, i) {
      if (chapters[chapterIdx] && chapters[chapterIdx].first === i) {
        parts.push(chapterHtml[chapterIdx]);
        chapterIdx++;
      }
      parts.push(mkStop(trip, i, layoutFor(trip, i)));
    });
    var stopsHtml = '<section class="wrap stops" id="stops">' + parts.join("") + "</section>";

    var closing = '<section class="closing">' +
      '<div class="wrap">' +
      '<p class="kicker" data-reveal="fade">Until next time</p>' +
      '<p class="closing-line" data-split-words>' + esc(trip.closing || "") + "</p>" +
      "</div></section>";

    var endLinks = '<a class="end-link" href="index.html">All journeys</a>' +
      '<a class="end-link" href="https://naerdev.ch/" target="_blank" rel="noopener">naerdev.ch</a>';
    if (trip.prev) endLinks += '<a class="end-link" href="' + esc(trip.prev.id) + '.html">' + esc(trip.prev.title) + "</a>";
    if (trip.next) endLinks += '<a class="end-link" href="' + esc(trip.next.id) + '.html">' + esc(trip.next.title) + "</a>";

    var end = '<section class="end">' +
      '<div class="wrap" data-reveal="stagger">' +
      '<p class="kicker">More journeys</p>' +
      '<div class="end-links">' + endLinks + "</div>" +
      "</div></section>";

    var rail = '<nav class="chapter-rail" aria-label="Chapters">' + chapters.map(function (c, ci) {
      return '<button type="button" class="rail-btn" data-target="chapter-' + ci + '" aria-label="' + esc(countryName(c.cc)) + ", part " + (ci + 1) + " of " + chapters.length + '">' +
        '<span class="rail-label" aria-hidden="true">' + esc(countryName(c.cc)) + '</span><span class="rail-dot" aria-hidden="true"></span></button>';
    }).join("") + "</nav>";

    return opener + rail + route + intro + stopsHtml + closing + end;
  }

  function initMap(trip) {
    var mapEl = document.getElementById("map");
    if (!mapEl) return;
    mapEl.innerHTML = buildMap(trip);
  }

  function currentTripId() {
    if (document.body && document.body.getAttribute("data-trip")) {
      return document.body.getAttribute("data-trip");
    }
    var m = /([?&])trip=([a-z0-9-]+)/.exec(window.location.search);
    if (m) return m[2];
    return null;
  }

  /* ---------------- hub scroll motion ---------------- */
  function initHubMotion() {
    var hero = $(".hub-hero");
    if (!hero || reduce) return;
    var imgs = $$(".hub-hero-media img");
    if (!imgs.length) return;
    var copy = hero.querySelector(".hub-hero-inner");
    var ticking = false;
    function frame() {
      ticking = false;
      var h = hero.offsetHeight || 1;
      var p = Math.min(1, Math.max(0, window.scrollY / h));
      for (var i = 0; i < imgs.length; i++) {
        var dir = i % 2 === 0 ? 1 : -1;
        imgs[i].style.transform = "translate3d(0," + (dir * p * 26).toFixed(2) + "px,0) scale(1.1)";
      }
      if (copy) {
        copy.style.transform = "translate3d(0," + (-p * 24).toFixed(2) + "px,0)";
        copy.style.opacity = (1 - p * 0.5).toFixed(3);
      }
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(frame);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    frame();
  }

  /* Exact viewport width without the scrollbar, for edge-to-edge spreads. */
  function initViewportVar() {
    function set() {
      var sbw = Math.max(0, window.innerWidth - root.clientWidth);
      root.style.setProperty("--sbw", sbw + "px");
    }
    set();
    window.addEventListener("resize", set);
    window.addEventListener("load", set);
  }

  function render() {
    root.classList.add("js");
    buildHeader();
    initHeader();
    var id = currentTripId();
    if (id) {
      var trip = tripById(id);
      if (trip) {
        var main = document.getElementById("main");
        if (main) main.innerHTML = renderTripPage(trip);
        if (trip.mode === "explore" || trip.mode === "editorial") initMap(trip);
      }
    }
    initReveal();
    initWordReveal();
    initCounters();
    initChapterRail();
    initHubMotion();
    initViewportVar();
    root.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
