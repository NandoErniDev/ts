/* Per-trip motion behaviours. Uses GSAP + ScrollTrigger scrub; no-ops for
   reduced motion or when GSAP is unavailable. */
(function () {
  "use strict";
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.gsap) return;
  var ST = window.ScrollTrigger || (window.gsap && window.gsap.ScrollTrigger);
  if (!ST) return;
  var gsap = window.gsap;

  function jumpToCountry(cc) {
    if (!cc) return;
    var trips = (window.TRIPS_DATA && window.TRIPS_DATA.trips) || [];
    for (var i = 0; i < trips.length; i++) {
      var t = trips[i];
      var stops = t.stops || [];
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
  }

  function wireRouteItems() {
    var items = document.querySelectorAll(".route-item");
    items.forEach(function (el) {
      el.style.cursor = "pointer";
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
      gsap.set(path, { opacity: 0 });
      var pt = gsap.to(path, { opacity: 1, duration: 1, ease: "none" });
      ST.create(pt, { scrub: true, trigger: map, start: "top bottom", end: "bottom top" });
    }
    var circles = map.querySelectorAll("circle");
    circles.forEach(function (c) {
      gsap.set(c, { opacity: 0, scale: 0.4 });
      var ct = gsap.to(c, { opacity: 1, scale: 1, duration: 1, ease: "none" });
      ST.create(ct, { scrub: true, trigger: map, start: "top bottom", end: "bottom top" });
    });
    wireMapCircles();
  }

  function scrubImageEffect(selector, startVars, endVars) {
    var els = document.querySelectorAll(selector);
    els.forEach(function (el) {
      gsap.set(el, startVars);
      var t = gsap.to(el, endVars, { duration: 1, ease: "none" });
      var stopEl = el.closest(".stop");
      ST.create(t, { scrub: true, trigger: stopEl, start: "top top", end: "bottom bottom" });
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
    var map = document.getElementById("map");
    if (map) wireMapCircles();
    var tripId = document.body ? document.body.getAttribute("data-trip") : null;
    if (!tripId && window.TRIPS_DATA) {
      var m = /([?&])trip=([a-z0-9-]+)/.exec(window.location.search);
      if (m) tripId = m[2];
    }
    if (!tripId || !window.TRIPS_DATA) return;
    var trips = window.TRIPS_DATA.trips || [];
    var trip = trips.filter(function (t) { return t.id === tripId; })[0];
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
