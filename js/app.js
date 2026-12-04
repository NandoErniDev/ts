/* Shared runtime: header, nav, scroll progress, trip rendering, map. */
(function () {
  "use strict";
  var DATA = window.TRIPS_DATA || { trips: [], countries: {} };
  var MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(s) {
    s = String(s == null ? "" : s);
    return s.replace(/[&<>"]|'/g, function (c) { return MAP[c]; });
  }
  function $(sel) { return document.querySelector=(sel); }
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
    var items = ['<li><a href="index.html">Journeys</a></li>'];
    trips.forEach(function (t) {
      items.push('<li><a href="' + esc(t.id) + '.html" data-trip="' + esc(t.id) + '">' + esc(t.title) + '</a></li>');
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
      btn.addEventListener("click", function () {
        var open = panel.hidden;
        panel.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "false" : "true");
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
    }, { threshold: 0.15 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- map (schematic, driven by the travel sequence) ---- */
  var COUNTRY_SHAPES = {
    FˆŒŒMHÌ‹LˆÎŒÌN‹ˆNˆLKLLˆ‹N‹ˆ‘NˆLNŒ‹NL‹‹ˆ“ˆNÎˆ‹N‹‹ˆNˆNNMˆÌÍ‹ˆUˆŒÌÎÍMˆ‹ˆˆÎMKÍŒˆMˆ‹ˆTÎˆMKÍÌ‹ÌˆÍ‹NL‹ˆÖˆLNMˆˆL‹Ìˆ‹ˆÒÎˆM‹ˆÌ‹ÍÎ‹ˆNˆŒÍŒˆÎÌˆŒ‹Î‹ˆÒNˆÌˆÌ‹Ì‹ˆˆ‹ÍÌˆ‹‹ˆ‚ˆNÂˆ[˜İ[ÛˆÛİ[TÚ[
ØÊHÂˆ˜\ˆÈH
ÓÕS•–WÔÒTTÖØØ×HˆŠKœÜ]
ˆŠK›X\
[˜İ[Ûˆ

HÂˆ˜\ˆHHœÜ]
‹ŠNÂˆ™]\›ˆÜ\œÙQ›Ø]
VÌJK\œÙQ›Ø]
VÌWJWNÂˆJNÂˆYˆ
\Ë›[™İ
H™]\›ˆÈˆLNˆLNÂˆ˜\ˆHËœ™YXÙJ[˜İ[Ûˆ
Ë
HÈ™]\›ˆÈ
ÈÌNÈK
HÈË›[™İÂˆ˜\ˆHHËœ™YXÙJ[˜İ[Ûˆ
Ë
HÈ™]\›ˆÈ
ÈÌWNÈK
HÈË›[™İÂˆ™]\›ˆÈˆNˆHNÂˆBˆ[˜İ[ÛˆZ[X\
š\
HÂˆ˜\ˆİÜÈHš\œİÜÈ×NÂˆ˜\ˆÜ™\ˆH×NÂˆİÜË™›Ü‘XXÚ
[˜İ[Ûˆ
ÊHÂˆYˆ
Ü™\‹š[™^ÙŠË˜Ûİ[JH
HÜ™\‹œ\Ú
Ë˜Ûİ[JNÂˆJNÂˆ˜\ˆÙ\HHÜ™\‹›X\
[˜İ[Ûˆ
ØÊHÈ™]\›ˆÛİ[TÚ[
ØÊNÈJNÂˆ˜\ˆHÙ\K›X\
[˜İ[Ûˆ
JHÂˆ™]\›ˆ
HÈ“ˆˆ“HŠH
ÈÑš^Y
JH
Èˆˆ
ÈKÑš^Y
JNÂˆJKš›Ú[ŠˆŠNÂˆ˜\ˆİ™ÈH	Ïİ™ÈšY]Ğ›ŞHŒLLˆ›ÛOHš[YÈˆ\šXK[X™[H”ØÚ[X]XÈX\ÙˆH›İ\›™^H›İ]H‰È
Âˆ	Ï™XİHŒˆOHŒˆÚYHŒLˆZYÚHŒLˆš[H˜\ŠK\İ\™˜XÙJH‹Ï‰È
ÂˆÜ™\‹›X\
[˜İ[Ûˆ
ØÊHÂˆ™]\›ˆ	ÏÛYÛÛˆÚ[ÏH‰È
ÈÓÕS•–WÔÒTTÖØØ×H
È	Èˆš[H˜\ŠKXXØÙ[\ÛÙ
Hˆİ›ÚÙOH˜\ŠK[[™K\İ›Û™ÊHˆİ›ÚÙK]ÚYHŒ‹Ï‰ÎÂˆJKš›Ú[ŠˆŠH
Âˆ	Ï]H‰È
È
È	Èˆš[H››Û™Hˆİ›ÚÙOH˜\ŠKXXØÙ[
Hˆİ›ÚÙK]ÚYHŒÈˆİ›ÚÙKY\Ú\œ˜^OHŒˆKŒˆˆİ›ÚÙK[[™XØ\Hœ›İ[™‹Ï‰È
ÂˆÙ\K›X\
[˜İ[Ûˆ

HÂˆ™]\›ˆ	ÏÚ\˜ÛHŞH‰È
ÈÑš^Y
JH
È	ÈˆŞOH‰È
ÈKÑš^Y
JH
È	ÈˆHŒKˆˆš[H˜\ŠKXXØÙ[
H‹Ï‰ÎÂˆJKš›Ú[ŠˆŠH
Âˆ	ÏÜİ™Ë	ÎÂˆ™]\›ˆİ™ÎÂˆB‚ˆÊˆKKKKKKKKKKKKKKKHİÜX\šİ\KKKKKKKKKKKKKKKH
‹Âˆ[˜İ[ÛˆİÜ^YXœ›İÊš\Kİ[
HÂˆ˜\ˆØÈHš\œİÜÖÚWK˜Ûİ[NÂˆ™]\›ˆ	ÏÛ\ÜÏHœİÜY^YXœ›İÈ‰È
È\ØÊ›YÑ[[ÚšJØÊJH
Èˆˆ
È\ØÊÛİ[S˜[YJØÊJH
Èˆ0­Èˆ
È
H
ÈJH
ÈˆÈˆ
Èİ[
ÈÜˆÂˆBˆ[˜İ[ÛˆİÜÛÜJš\JHÂˆ˜\ˆÈHš\œİÜÖÚWNÂˆ™]\›ˆ	Ï]ˆÛ\ÜÏHœİÜXÛÜH‰È
ÂˆİÜ^YXœ›İÊš\Kš\œİÜË›[™İ
H
Âˆ	ÏÈÛ\ÜÏHœİÜ]]H‰È
È\ØÊË›˜[YJH
ÈÚÏˆˆ
Âˆ	ÏÛ\ÜÏHœİÜ[›İH‰È
È\ØÊË››İHˆŠH
ÈÜˆˆ
ÂˆÙ]ˆÂˆBˆ[˜İ[ÛˆİÜšYİ\™Jš\JHÂˆ˜\ˆÈHš\œİÜÖÚWNÂˆ˜\ˆH
ËœİÜÈ	‰ˆËœİÜÖÌJHÈš[NˆŒKšœÈˆNÂˆ™]\›ˆ	ÏšYİ\™HÛ\ÜÏHœİÜ[YYXH[YÈÜ˜ÏH‰È
È[YÔÜ˜Êš\Ë
H
È	Èˆ[H‰È
È\ØÊË›˜[YJH
È	ÈˆÚYHŒMŒˆZYÚHŒLÈˆØY[™ÏH›^HˆXÛÙ[™ÏH˜\Ş[˜ÈÙšYİ\™O‰ÎÂˆBˆ[˜İ[ÛˆİÜYYXQšYİ\™Jš\JHÂˆ˜\ˆÈHš\œİÜÖÚWNÂˆ˜\ˆH
ËœİÜÈ	‰ˆËœİÜÖÌJHÈš[NˆŒKšœÈˆNÂˆ™]\›ˆ	Ï]ˆÛ\ÜÏHœİÜ[YYXH[YÈÜ˜ÏH‰È
È[YÔÜ˜Êš\Ë
H
È	Èˆ[H‰È
È\ØÊË›˜[YJH
È	ÈˆÚYHŒMŒˆZYÚHŒLÈˆØY[™ÏH›^HˆXÛÙ[™ÏH˜\Ş[˜ÈÙ]‰ÎÂˆBˆ[˜İ[Ûˆ^[İ]›ÜŠš\JHÂˆYˆ
HOOHš\™™X]\™R[™^
H™]\›ˆ™[ÂˆİÚ]Ú
š\›[ÙJHÂˆØ\ÙH™^Ü™Hˆ™]\›ˆH	HˆOOHÈœÜ]ˆˆœ]ZY]ÂˆØ\ÙH˜][ÜÜ\šXÈˆ™]\›ˆ™œ˜[YHÂˆØ\ÙH˜Ú[™[X]XÈˆ™]\›ˆ™œ˜[YHÂˆØ\ÙH™Y]ÜšX[ˆ™]\›ˆœÜ]ÂˆBˆ™]\›ˆœÜ]ÂˆBˆ[˜İ[ÛˆZÔİÜ
š\K^[İ]
HÂˆ˜\ˆÛÈHœİÜÂˆYˆ
^[İ]OOH™[ŠHÛÈ
ÏHˆİÜKY[Âˆ[ÙHYˆ
^[İ]OOHœ]ZY]ŠHÛÈ
ÏHˆİÜK\]ZY]Âˆ[ÙHYˆ
^[İ]OOH™œ˜[YHŠHÛÈ
ÏHˆİÜKYœ˜[YHÂˆ[ÙHÛÈ
ÏHˆİÜK\Ü]Âˆ˜\ˆYYXHH
^[İ]OOH™[ŠHÈİÜYYXQšYİ\™Jš\JHˆİÜšYİ\™Jš\JNÂˆ™]\›ˆ	ÏÙXİ[ÛˆÛ\ÜÏH‰È
ÈÛÈ
È	Èˆ]K\İÜZ[™^H‰È
ÈH
È	È‰È
ÂˆYYXH
ÈİÜÛÜJš\JH
ÂˆÜÙXİ[ÛˆÂˆB‚ˆÊˆKKKKKKKKKKKKKKKH™[™\š[™ÈKKKKKKKKKKKKKKKH
‹Âˆ[˜İ[Ûˆ™[™\•š\YÙJš\
HÂˆ˜\ˆš\Ğ[H
UKš\È×JNÂˆ˜\ˆYHš\Ğ[š[™^ÙŠš\
NÂˆYˆ
Yˆ	‰ˆ]š\œ™]ŠHš\œ™]ˆHš\Ğ[ÚYHWNÂˆYˆ
YH	‰ˆYš\Ğ[›[™İHH	‰ˆ]š\›™^
Hš\›™^Hš\Ğ[ÚY
ÈWNÂˆ˜\ˆİÜÈHš\œİÜÈ×NÂˆ˜\ˆİ[HİÜË›[™İÂˆ˜\ˆÛİ[šY\ÈH×NÂˆİÜË™›Ü‘XXÚ
[˜İ[Ûˆ
ÊHÂˆYˆ
Ûİ[šY\Ëš[™^ÙŠË˜Ûİ[JH
HÛİ[šY\Ëœ\Ú
Ë˜Ûİ[JNÂˆJNÂˆ˜\ˆ›İ]R][\ÈHÛİ[šY\Ë›X\
[˜İ[Ûˆ
ØÊHÂˆ˜\ˆÛİ[HİÜË™š[\Š[˜İ[Ûˆ
ÊHÈ™]\›ˆË˜Ûİ[HOOHØÎÈJK›[™İÂˆ˜\ˆX™[HÛİ[
È
Ûİ[OOHHÈˆXÙHˆˆˆXÙ\ÈŠNÂˆ™]\›ˆ	ÏHÛ\ÜÏHœ›İ]KZ][Hˆ]KXØÏH‰È
ÈØÈ
È	ÈÜ[ˆÛ\ÜÏHœ›İ]KXØÈ‰È
È\ØÊ›YÑ[[ÚšJØÊJH
Èˆˆ
È\ØÊÛİ[S˜[YJØÊJH
È	ÏÜÜ[Ü[ˆÛ\ÜÏHœ›İ]KXÛİ[‰È
ÈX™[
È	ÏÜÜ[ÛO‰ÎÂˆJKš›Ú[ŠˆŠNÂ‚ˆ˜\ˆX\[HˆÂˆYˆ
š\›[ÙHOOH™^Ü™Hˆš\›[ÙHOOH™Y]ÜšX[ŠHÂˆX\[H	Ï]ˆÛ\ÜÏHœ›İ]K[X\ˆYH›X\Ù]‰ÎÂˆB‚ˆ˜\ˆÜ[™\ˆH	ÏÙXİ[ÛˆÛ\ÜÏH›Ü[™\ˆˆYH›Ü[™\ˆˆ]K\™]™X[‰È
Âˆ	Ï]ˆÛ\ÜÏH›Ü[™\‹[YYXH[YÈÜ˜ÏH‰È
È\ØÊÛİ™\”Ü˜Êš\
JH
È	Èˆ[H‰È
È\ØÊš\]JH
È	ÈˆÚYHŒNˆZYÚHŒLŒÙ]‰È
Âˆ	Ï]ˆÛ\ÜÏH›Ü[™\‹XÛÜH‰È
Âˆ	ÏÛ\ÜÏHšÚXÚÙ\ˆ•˜]™[›İ\›˜[Ü‰È
Âˆ	ÏHÛ\ÜÏH›Ü[™\‹]]H‰È
È\ØÊš\]JH
ÈÚOˆˆ
Âˆ	ÏÛ\ÜÏH›Ü[™\‹[Y]HÜ[ˆÛ\ÜÏH›Y]H‰È
È\ØÊš\YX\ˆˆŠH
È
š\™\˜][ÛˆÈˆ0­Èˆ
È\ØÊš\™\˜][ÛŠHˆˆŠH
ÈÜÜ[ˆˆ
Âˆ	ÏÜ[ˆÛ\ÜÏH›Y]H‰È
Èİ[
È
İ[OOHHÈˆXÙHˆˆˆXÙ\ÈŠH
Èˆ0­Èˆ
ÈÛİ[šY\Ë›[™İ
È
Ûİ[šY\Ë›[™İOOHHÈˆÛİ[HˆˆˆÛİ[šY\ÈŠH
ÈÜÜ[Üˆˆ
Âˆ	ÏÛ\ÜÏH›YH‰È
È\ØÊš\™\ØÜš\[Ûˆš\š[›ÈˆŠH
ÈÜˆˆ
Âˆ	ÏÛ\ÜÏHœØÜ›ÛZ[”ØÜ›ÛÜ‰È
ÂˆÙ]ÜÙXİ[ÛˆÂ‚ˆ˜\ˆ›İ]HH	ÏÙXİ[ÛˆÛ\ÜÏHœ›İ]HˆYHœ›İ]Hˆ]K\™]™X[‰È
Âˆ	Ï]ˆÛ\ÜÏHÜ˜\‰È
Âˆ	ÏÛ\ÜÏHšÚXÚÙ\ˆ•H›İ]OÜ‰È
Âˆ	Ï‘œ›ÛH[ØXÙHÈHÙXKÚ‰È
Âˆ	ÏÛÛ\ÜÏHœ›İ]K[\İ‰È
È›İ]R][\È
ÈÛÛˆˆ
ÂˆX\[
ÂˆÙ]ÜÙXİ[ÛˆÂ‚ˆ˜\ˆ˜XİÈH	ÏÛ\ÜÏH™˜XİÈ‰È
Âˆ	Ï]–YX\Ù‰È
È\ØÊš\YX\ˆ¸ %ŠH
ÈÙÙ]ˆˆ
Âˆ	Ï]‘\˜][ÛÙ‰È
È\ØÊš\™\˜][Ûˆ¸ %ŠH
ÈÙÙ]ˆˆ
Âˆ	Ï]Ûİ[šY\ÏÙ‰È
ÈÛİ[šY\Ë›[™İ
ÈÙÙ]ˆˆ
Âˆ	Ï]”XÙ\ÏÙ‰È
Èİ[
ÈÙÙ]ˆˆ
ÂˆÙˆÂ‚ˆ˜\ˆ[›ÈH	ÏÙXİ[ÛˆÛ\ÜÏHš[›ÈˆYHš[›Èˆ]K\™]™X[‰È
Âˆ	Ï]ˆÛ\ÜÏHÜ˜\‰È
Âˆ	ÏÛ\ÜÏHšÚXÚÙ\ˆ•H›İ\›™^OÜ‰È
Âˆ	ÏÛ\ÜÏH›YHˆİ[OH›X^]ÚY››Û™H‰È
È\ØÊš\š[›Èš\™\ØÜš\[ÛˆˆŠH
ÈÜˆˆ
Âˆ˜XİÈ
ÂˆÙ]ÜÙXİ[ÛˆÂ‚ˆ˜\ˆİÜÒ[H	ÏÙXİ[ÛˆÛ\ÜÏHœİÜÈˆYHœİÜÈˆ]K\™]™X[‰È
ÂˆİÜË›X\
[˜İ[Ûˆ
ËJHÈ™]\›ˆZÔİÜ
š\K^[İ]›ÜŠš\JJNÈJKš›Ú[ŠˆŠH
ÂˆÜÙXİ[ÛˆÂ‚ˆ˜\ˆÛÜÚ[™ÈH	ÏÙXİ[ÛˆÛ\ÜÏH˜ÛÜÚ[™Èˆ]K\™]™X[‰È
Âˆ	Ï]ˆÛ\ÜÏHÜ˜\‰È
Âˆ	ÏÛ\ÜÏHšÚXÚÙ\ˆ•[[™^[YOÜ‰È
Âˆ	ÏÛ\ÜÏH˜ÛÜÚ[™Ë[[™H‰È
È\ØÊš\˜ÛÜÚ[™ÈˆŠH
ÈÜˆˆ
ÂˆÙ]ÜÙXİ[ÛˆÂ‚ˆ˜\ˆ[™[šÜÈH	ÏHÛ\ÜÏH™[™[[šÈˆ™YHš[™^š[[›İ\›™^\ÏØO‰È
Âˆ	ÏHÛ\ÜÏH™[™[[šÈˆ™YHšÎ‹ËÛ˜Y\™]‹˜ÚÈˆ\™Ù]H—Ø›[šÈˆ™[H››ÛÜ[™\ˆ›˜Y\™]‹˜ÚØO‰ÎÂˆYˆ
š\œ™]ŠH[™[šÜÈ
ÏH	ÏHÛ\ÜÏH™[™[[šÈˆ™YH‰È
È\ØÊš\œ™]‹šY
H
È	Ëš[‰È
È\ØÊš\œ™]‹]JH
ÈØOˆÂˆYˆ
š\›™^
H[™[šÜÈ
ÏH	ÏHÛ\ÜÏH™[™[[šÈˆ™YH‰È
È\ØÊš\›™^šY
H
È	Ëš[‰È
È\ØÊš\›™^]JH
ÈØOˆÂ‚ˆ˜\ˆYÙHHÜ[™\ˆ
È›İ]H
È[›È
ÈİÜÒ[
ÈÛÜÚ[™È
Âˆ	ÏÙXİ[ÛˆÛ\ÜÏH™[™‰È
Âˆ	Ï]ˆÛ\ÜÏHÜ˜\‰È
Âˆ	ÏÛ\ÜÏHšÚXÚÙ\ˆ“[Ü™H›İ\›™^\ÏÜ‰È
Âˆ	Ï]ˆÛ\ÜÏH™[™[[šÜÈ‰È
È[™[šÜÈ
ÈÙ]ˆˆ
ÂˆÙ]ÜÙXİ[ÛˆÂ‚ˆ™]\›ˆYÙNÂˆB‚ˆ[˜İ[Ûˆ[š]X\
š\
HÂˆ˜\ˆX\[HØİ[Y[™Ù][[Y[RY
›X\ŠNÂˆYˆ
[X\[
H™]\›ÂˆX\[š[›™\’SHZ[X\
š\
NÂˆ˜\ˆÜ™\ˆH×NÂˆ
š\œİÜÈ×JK™›Ü‘XXÚ
[˜İ[Ûˆ
ÊHÈYˆ
Ü™\‹š[™^ÙŠË˜Ûİ[JH
HÜ™\‹œ\Ú
Ë˜Ûİ[JNÈJNÂˆX\[œ]Y\TÙ[XİÜ[
˜Ú\˜ÛHŠK™›Ü‘XXÚ
[˜İ[Ûˆ
ËJHÈËœÙ]]šX]J™]KXØÈ‹Ü™\–ÚWJNÈJNÂˆB‚ˆ[˜İ[Ûˆİ\œ™[š\Y

HÂˆYˆ
Øİ[Y[˜›ÙH	‰ˆØİ[Y[˜›ÙK™Ù]]šX]J™]K]š\ŠJHÂˆ™]\›ˆØİ[Y[˜›ÙK™Ù]]šX]J™]K]š\ŠNÂˆBˆ˜\ˆHHÊÏÉ—J]š\JØK^ŒNKWJÊKË™^XÊÚ[™İË›ØØ][Û‹œÙX\˜Ú
NÂˆYˆ
JH™]\›ˆVÌ—NÂˆ™]\›ˆ[ÂˆB‚ˆ[˜İ[Ûˆ™[™\Š
HÂˆZ[XY\Š
NÂˆ[š]XY\Š
NÂˆ[š]™]™X[

NÂˆ˜\ˆYHİ\œ™[š\Y

NÂˆYˆ
Y
HÂˆ˜\ˆš\Hš\RY
Y
NÂˆYˆ
š\
HÂˆ˜\ˆXZ[ˆHØİ[Y[™Ù][[Y[RY
›XZ[ˆŠNÂˆYˆ
XZ[ŠHXZ[‹š[›™\’SH™[™\•š\YÙJš\
NÂˆYˆ
š\›[ÙHOOH™^Ü™Hˆš\›[ÙHOOH™Y]ÜšX[ŠH[š]X\
š\
NÂˆBˆBˆB‚ˆYˆ
Øİ[Y[œ™XYTİ]HOOH›ØY[™ÈŠHÂˆØİ[Y[˜Y]™[\İ[™\Š‘ÓPÛÛ[ØYY‹™[™\ŠNÂˆH[ÙHÂˆ™[™\Š
NÂˆBŸJJ
NÂ