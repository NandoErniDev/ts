/* Per-trip motion behaviours. Uses GSAP + ScrollTrigger scrub; no-ops for
   reduced motion or when GSAP is unavailable. */
(function () {
  "use strict";
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.gsap) return;
  var ST = window.ScrollTrigger || (window.gsap && window.gsap.ScrollTrigger);
  if (!ST) return;
  var gsap = window.gsap;

  function currentTrip() {
    var id = document.body ? document.body.getAttribute("data-trip") : null;
    if (!id) {
      var m = /([?&])trip=([a-z0-9-]+)/.exec(window.location.search);
      if (m) id = m[2];
    }
    if (!id) return null;
    var trips = (window.TRIPS_DATA && window.TRIPS_DATA.trips) || [];
    return trips.filter(function (t) { return t.id === id; })[0] || null;
  }

  function jumpToCountry(cc) {
    if (!cc) return;
    var trip = currentTrip();
    var stops = (trip && trip.stops) || [];
    for (var j = 0; j < stops.length; j++) {
      if (stops[j].country === cc) {
        var el = document.querySelector('.stop[data-stop-index="' + j + '"]');
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
    }
  }

  function wireRouteItems() {
    var items = document.querySelectorAll(".route-item");
    items.forEach(function (el) {
      el.style.cursor = "pointer";
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "button");
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jumpToCountry(el.getAttribute("data-cc")); }
      });
      el.addEventListener("click", function () {
        jumpToCountry(el.getAttribute("data-cc"));
      });
    });
  }

  function wireMapCircles() {
    var map = document.getElementById("map");
    if (!map) return;
    var circles = map.querySelectorAll("circle");
    circles.forEach(function (c) {
      c.style.cursor = "pointer";
      c.setAttribute("tabindex", "0");
      c.setAttribute("role", "button");
      c.setAttribute("aria-label", "Jump to " + (c.getAttribute("data-cc") || "country"));
      c.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jumpToCountry(c.getAttribute("data-cc")); }
      });
      if (c.getAttribute("data-wired")) return;
      c.setAttribute("data-wired", "1");
      c.addEventListener("click", function () {
        jumpToCountry(c.getAttribute("data-cc"));
      });
    });
  }

  function initExplore() {
    var map = document.getElementById("map");
    if (!map) return;
    var path = map.querySelector("path");
    if (path) {
      gsap.fromTo(path, { opacity: 0 }, {
        opacity: 1, ease: "none",
        scrollTrigger: { trigger: map, start: "top bottom", end: "bottom top", scrub: true }
      });
    }
    map.querySelectorAll("circle").forEach(function (c) {
      gsap.fromTo(c, { opacity: 0, scale: 0.4 }, {
        opacity: 1, scale: 1, ease: "none",
        scrollTrigger: { trigger: map, start: "top bottom", end: "bottom top", scrub: true }
      });
    });
  }

  function scrubImageEffect(selector, fromVars, toVars) {
    document.querySelectorAll(selector).forEach(function (el) {
      var stopEl = el.closest(".stop") || el;
      var vars = {};
      Object.keys(toVars).forEach(function (k) { vars[k] = toVars[k]; });
      vars.ease = "none";
      vars.scrollTrigger = { trigger: stopEl, start: "top bottom", end: "bottom top", scrub: true };
      gsap.fromTo(el, fromVars, vars);
    });
  }

  function initAtmospheric() {
    scrubImageEffect(".stop--frame img, .stop--full .stop-media img", { yPercent: -2 }, { yPercent: 2 });
  }

  function initCinematic() {
    scrubImageEffect(".stop--frame img, .stop--full .stop-media img", { scale: 1.15, xPercent: -0.5, yPercent: -1 }, { scale: 1, xPercent: 0.5, yPercent: 1 });
  }

  function initTrip() {
    wireRouteItems();
    if (document.getElementById("map")) wireMapCircles();
    var trip = currentTrip();
    if (!trip) return;
    if (trip.mode === "explore") {
      initExplore();
    } else if (trip.mode === "atmospheric") {
      initAtmospheric();
    } else if (trip.mode === "cinematic") {
      initCinematic();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTrip);
  } else {
    initTrip();
  }
})();
