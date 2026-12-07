/* Per-trip motion behaviours. Uses GSAP + ScrollTrigger scrub; no-ops for
   reduced motion or when GSAP is unavailable. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gsap = window.gsap;
  var ST = window.ScrollTrigger || (window.gsap && window.gsap.ScrollTrigger);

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

  function documentTop(el) {
    var y = 0;
    while (el) { y += el.offsetTop; el = el.offsetParent; }
    return y;
  }

  function jumpToCountry(cc) {
    if (!cc) return;
    var trip = currentTrip();
    var stops = (trip && trip.stops) || [];
    for (var j = 0; j < stops.length; j++) {
      if (stops[j].country === cc) {
        var el = document.querySelector('.stop[data-stop-index="' + j + '"]');
        if (el) {
          var offset = (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 56) + 8;
          window.scrollTo({ top: Math.max(0, documentTop(el) - offset), behavior: reduce ? "auto" : "smooth" });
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
    var names = (window.TRIPS_DATA && window.TRIPS_DATA.countries) || {};
    circles.forEach(function (c) {
      var cc = c.getAttribute("data-cc");
      c.style.cursor = "pointer";
      c.setAttribute("tabindex", "0");
      c.setAttribute("role", "button");
      c.setAttribute("aria-label", "Jump to " + (names[cc] || cc || "country"));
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

  /* Link route rows and map points: hovering or focusing one lights the other. */
  function wireRouteMapLinks() {
    var map = document.getElementById("map");
    if (!map) return;
    document.querySelectorAll(".route-item").forEach(function (item) {
      var cc = item.getAttribute("data-cc");
      var circle = map.querySelector('circle[data-cc="' + cc + '"]');
      function on() {
        if (circle) circle.setAttribute("r", "2.6");
        item.classList.add("is-hot");
      }
      function off() {
        if (circle) circle.setAttribute("r", "1.6");
        item.classList.remove("is-hot");
      }
      item.addEventListener("mouseenter", on);
      item.addEventListener("mouseleave", off);
      item.addEventListener("focus", on);
      item.addEventListener("blur", off);
    });
  }

  function initHero() {
    var opener = document.querySelector(".opener");
    if (!opener) return;
    var media = opener.querySelector(".opener-media img");
    var copy = opener.querySelector(".opener-copy");
    if (media) {
      gsap.fromTo(media, { scale: 1, yPercent: 0 }, {
        scale: 1.14, yPercent: 6, ease: "none",
        scrollTrigger: { trigger: opener, start: "top top", end: "bottom top", scrub: true }
      });
    }
    if (copy) {
      gsap.to(copy, {
        y: -70, opacity: 0.2, ease: "none",
        scrollTrigger: { trigger: opener, start: "35% top", end: "bottom top", scrub: true }
      });
    }
    var tl = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.95 }, delay: 0.08 });
    var kicker = opener.querySelector(".kicker");
    var title = opener.querySelector(".opener-title");
    var meta = opener.querySelector(".opener-meta");
    var lede = opener.querySelector(".lede");
    var hint = opener.querySelector(".scroll-hint");
    if (kicker) tl.from(kicker, { y: 14, opacity: 0 }, 0);
    if (title) tl.from(title, { y: 40, opacity: 0 }, 0.08);
    if (meta) tl.from(meta, { y: 14, opacity: 0 }, 0.24);
    if (lede) tl.from(lede, { y: 16, opacity: 0 }, 0.32);
    if (hint) tl.from(hint, { opacity: 0 }, 0.5);
  }

  function initChapterMotion() {
    var amount = window.innerWidth < 720 ? 1.2 : 2.4;
    document.querySelectorAll(".chapter").forEach(function (ch) {
      var inner = ch.querySelector(".chapter-name-in");
      if (!inner) return;
      gsap.fromTo(inner, { xPercent: -amount }, {
        xPercent: amount, ease: "none",
        scrollTrigger: { trigger: ch, start: "top bottom", end: "bottom top", scrub: true }
      });
    });
  }

  function initStopMotion(trip) {
    var factor = window.innerWidth < 720 ? 0.5 : 1;
    var stops = document.querySelectorAll(".stop");
    stops.forEach(function (stop) {
      var img = stop.querySelector(".stop-media img");
      if (!img) return;
      var trigger = { trigger: stop, start: "top bottom", end: "bottom top", scrub: true };
      var vars = { ease: "none", scrollTrigger: trigger };
      if (trip.mode === "cinematic") {
        gsap.fromTo(img, { scale: 1.18, yPercent: -2.5 * factor }, Object.assign({ scale: 1.07, yPercent: 2.5 * factor }, vars));
      } else if (trip.mode === "atmospheric") {
        gsap.fromTo(img, { scale: 1.12, yPercent: -2 * factor }, Object.assign({ scale: 1.05, yPercent: 2 * factor }, vars));
      } else if (trip.mode === "editorial") {
        gsap.fromTo(img, { scale: 1.1, yPercent: -2.5 * factor }, Object.assign({ scale: 1.06, yPercent: 2.5 * factor }, vars));
      } else {
        gsap.fromTo(img, { scale: 1.08, yPercent: -2 * factor }, Object.assign({ scale: 1.08, yPercent: 2 * factor }, vars));
      }
    });
  }

  function initRouteMotion() {
    var map = document.getElementById("map");
    if (!map) return;
    var path = map.querySelector("path");
    if (path && path.getTotalLength) {
      var len = path.getTotalLength();
      gsap.set(path, { strokeDasharray: len + " " + len, strokeDashoffset: len });
      gsap.to(path, {
        strokeDashoffset: 0, ease: "none",
        scrollTrigger: { trigger: map, start: "top 82%", end: "bottom 55%", scrub: true }
      });
    }
    var circles = map.querySelectorAll("circle");
    if (circles.length) {
      gsap.from(circles, {
        attr: { r: 0 }, opacity: 0, stagger: 0.07, duration: 0.5, ease: "power2.out",
        scrollTrigger: { trigger: map, start: "top 80%", once: true }
      });
    }
  }

  function initTrip() {
    wireRouteItems();
    if (document.getElementById("map")) {
      wireMapCircles();
      wireRouteMapLinks();
    }
    var trip = currentTrip();
    if (!trip || reduce || !gsap || !ST) return;
    if (typeof gsap.registerPlugin === "function") gsap.registerPlugin(ST);
    if (typeof ST.config === "function") ST.config({ ignoreMobileResize: true });
    initHero();
    initChapterMotion();
    initStopMotion(trip);
    initRouteMotion();
    window.addEventListener("load", function () { ST.refresh(); });
    ST.refresh();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTrip);
  } else {
    initTrip();
  }
})();
