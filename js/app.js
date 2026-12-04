/* Shared runtime: header, nav, scroll progress, trip rendering, map. */
(function () {
  "use strict";
  var DATA = window.TRIPS_DATA || { trips: [], countries: {} };
  var MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(s) {
    s = String(s == null ? "" : s);
    return s.replace(/[&<>"]|'/g, function (c) { return MAP[c]; });
  }
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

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
      items.push('<li><a href="' + esc(t.id) + '.html" data-trip="' + esc(t.id) + '"' + (t.id === current ? ' aria-current="page"' : "") + '>' + esc(t.title) + '</a></li>');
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
      function setMenu(open) {
        panel.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        document.body.style.overflow = open ? "hidden" : "";
      }
      btn.addEventListener("click", function () { setMenu(panel.hidden); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !panel.hidden) { setMenu(false); btn.focus(); }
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

  /* ---------------- reveal on scroll ---------------- */
  function initReveal() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var els = $$("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- map (schematic, driven by the travel sequence) ---- */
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
    var order = [];
    stops.forEach(function (s) {
      if (order.indexOf(s.country) < 0) order.push(s.country);
    });
    var seq = order.map(function (cc) { return countryPoint(cc); });
    var d = seq.map(function (p, i) {
      return (i ? "L " : "M ") + p.x.toFixed(1) + " " + p.y.toFixed(1);
    }).join(" ");
    var svg = '<svg viewBox="0 0 100 100" role="img" aria-label="Schematic map of the journey route">' +
      '<rect x="0" y="0" width="100" height="100" fill="var(--surface)"/>' +
      order.map(function (cc) {
        return '<polygon points="' + COUNTRY_SHAPES[cc] + '" fill="var(--accent-soft)" stroke="var(--line-strong)" stroke-width="0.4"/>';
      }).join("") +
      '<path d="' + d + '" fill="none" stroke="var(--accent)" stroke-width="0.7" stroke-dasharray="2 1.2" stroke-linecap="round"/>' +
      seq.map(function (p) {
        return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="1.6" fill="var(--accent)"/>';
      }).join("") +
      '</svg>';
    return svg;
  }

  /* ---------------- stop markup ---------------- */
  function stopEyebrow(trip, i, total) {
    var cc = trip.stops[i].country;
    return '<p class="stop-eyebrow">' + esc(flagEmoji(cc)) + " " + esc(countryName(cc)) + " · " + (i + 1) + " / " + total + "</p>";
  }
  function stopCopy(trip, i) {
    var s = trip.stops[i];
    return '<div class="stop-copy">' +
      stopEyebrow(trip, i, trip.stops.length) +
      '<h3 class="stop-title">' + esc(s.name) + "</h3>" +
      '<p class="stop-note">' + esc(s.note || "") + "</p>" +
      "</div>";
  }
  function stopFigure(trip, i) {
    var s = trip.stops[i];
    var p = (s.photos && s.photos[0]) || { file: "01.jpg" };
    return '<figure class="stop-media"><img src="' + imgSrc(trip, s, p) + '" alt="' + esc(s.name) + '" width="1600" height="1067" loading="lazy" decoding="async"></figure>';
  }
  function stopMediaFigure(trip, i) {
    var s = trip.stops[i];
    var p = (s.photos && s.photos[0]) || { file: "01.jpg" };
    return '<div class="stop-media"><img src="' + imgSrc(trip, s, p) + '" alt="' + esc(s.name) + '" width="1600" height="1067" loading="lazy" decoding="async"></div>';
  }
  function layoutFor(trip, i) {
    if (i === trip.featureIndex) return "full";
    switch (trip.mode) {
      case "explore": return i % 2 === 0 ? "split" : "quiet";
      case "atmospheric": return "frame";
      case "cinematic": return "frame";
      case "editorial": return "split";
    }
    return "split";
  }
  function mkStop(trip, i, layout) {
    var cls = "stop";
    if (layout === "full") cls += " stop--full";
    else if (layout === "quiet") cls += " stop--quiet";
    else if (layout === "frame") cls += " stop--frame";
    else cls += " stop--split";
    var media = (layout === "full") ? stopMediaFigure(trip, i) : stopFigure(trip, i);
    return '<section class="' + cls + '" data-stop-index="' + i + '">' +
      media + stopCopy(trip, i) +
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
    var routeItems = countries.map(function (cc) {
      var count = stops.filter(function (s) { return s.country === cc; }).length;
      var label = count + (count === 1 ? " place" : " places");
      return '<li class="route-item" data-cc="' + cc + '"><span class="route-cc">' + esc(flagEmoji(cc)) + " " + esc(countryName(cc)) + '</span><span class="route-count">' + label + '</span></li>';
    }).join("");

    var mapHtml = "";
    if (trip.mode === "explore" || trip.mode === "editorial") {
      mapHtml = '<div class="route-map" id="map"></div>';
    }

    var opener = '<section class="opener" id="opener" data-reveal>' +
      '<div class="opener-media"><img src="' + esc(coverSrc(trip)) + '" alt="' + esc(trip.title) + '" width="1800" height="1200"></div>' +
      '<div class="opener-copy">' +
      '<p class="kicker">Travel journal</p>' +
      '<h1 class="opener-title">' + esc(trip.title) + "</h1>" +
      '<p class="opener-meta"><span class="meta">' + esc(trip.year || "") + (trip.duration ? " · " + esc(trip.duration) : "") + "</span>" +
      '<span class="meta">' + total + (total === 1 ? " place" : " places") + " · " + countries.length + (countries.length === 1 ? " country" : " countries") + "</span></p>" +
      '<p class="lede">' + esc(trip.description || trip.intro || "") + "</p>" +
      '<p class="scroll-hint">Scroll</p>' +
      "</div></section>";

    var route = '<section class="route" id="route" data-reveal>' +
      '<div class="wrap">' +
      '<p class="kicker">The route</p>' +
      '<h2>' + esc(trip.title) + " — the route.</h2>" +
      '<ol class="route-list">' + routeItems + "</ol>" +
      mapHtml +
      "</div></section>";

    var facts = '<dl class="facts">' +
      '<div><dt>Year</dt><dd>' + esc(trip.year || "—") + "</dd></div>" +
      '<div><dt>Duration</dt><dd>' + esc(trip.duration || "—") + "</dd></div>" +
      '<div><dt>Countries</dt><dd>' + countries.length + "</dd></div>" +
      '<div><dt>Places</dt><dd>' + total + "</dd></div>" +
      "</dl>";

    var intro = '<section class="intro" id="intro" data-reveal>' +
      '<div class="wrap">' +
      '<p class="kicker">The journey</p>' +
      '<p class="lede" style="max-width:none">' + esc(trip.intro || trip.description || "") + "</p>" +
      facts +
      "</div></section>";

    var stopsHtml = '<section class="wrap stops" id="stops" data-reveal>' +
      stops.map(function (s, i) { return mkStop(trip, i, layoutFor(trip, i)); }).join("") +
      "</section>";

    var closing = '<section class="closing" data-reveal>' +
      '<div class="wrap">' +
      '<p class="kicker">Until next time</p>' +
      '<p class="closing-line">' + esc(trip.closing || "") + "</p>" +
      "</div></section>";

    var endLinks = '<a class="end-link" href="index.html">All journeys</a>' +
      '<a class="end-link" href="https://naerdev.ch/" target="_blank" rel="noopener">naerdev.ch</a>';
    if (trip.prev) endLinks += '<a class="end-link" href="' + esc(trip.prev.id) + '.html">' + esc(trip.prev.title) + "</a>";
    if (trip.next) endLinks += '<a class="end-link" href="' + esc(trip.next.id) + '.html">' + esc(trip.next.title) + "</a>";

    var page = opener + route + intro + stopsHtml + closing +
      '<section class="end">' +
      '<div class="wrap">' +
      '<p class="kicker">More journeys</p>' +
      '<div class="end-links">' + endLinks + "</div>" +
      "</div></section>";

    return page;
  }

  function initMap(trip) {
    var mapEl = document.getElementById("map");
    if (!mapEl) return;
    mapEl.innerHTML = buildMap(trip);
    var order = [];
    (trip.stops || []).forEach(function (s) { if (order.indexOf(s.country) < 0) order.push(s.country); });
    mapEl.querySelectorAll("circle").forEach(function (c, i) { c.setAttribute("data-cc", order[i]); });
  }

  function currentTripId() {
    if (document.body && document.body.getAttribute("data-trip")) {
      return document.body.getAttribute("data-trip");
    }
    var m = /([?&])trip=([a-z0-9-]+)/.exec(window.location.search);
    if (m) return m[2];
    return null;
  }

  function render() {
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
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
