from pathlib import Path

HTML = ["index.html", "europareise-1.html", "europareise-2.html", "europareise-3.html", "europareise-4.html"]

# 1. The shell carries only the id, so the sticky .site-header rules never applied.
for name in HTML:
    p = Path(name)
    s = p.read_text()
    old = '<header id="site-header"></header>'
    assert s.count(old) == 1, name
    p.write_text(s.replace(old, '<header id="site-header" class="site-header"></header>'))

# 2. Route jumps must clear the sticky bar; small text needs AA contrast.
p = Path("css/style.css")
s = p.read_text()
old = ".stop { display: grid; gap: clamp(28px, 4vw, 48px); align-items: start; }"
assert s.count(old) == 1, "stop rule"
s = s.replace(old, ".stop { display: grid; gap: clamp(28px, 4vw, 48px); align-items: start; scroll-margin-top: calc(var(--header-h) + 8px); }")
old = "--ink-3: #8a8178;"
assert s.count(old) == 1, "ink token"
s = s.replace(old, "--ink-3: #746b63;")
p.write_text(s)

# 3. Menu: correct state on open, lock the page behind it, close on Escape.
p = Path("js/app.js")
s = p.read_text()
old = """      btn.addEventListener("click", function () {
        var open = panel.hidden;
        panel.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });"""
new = """      function setMenu(open) {
        panel.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        document.body.style.overflow = open ? "hidden" : "";
      }
      btn.addEventListener("click", function () { setMenu(panel.hidden); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !panel.hidden) { setMenu(false); btn.focus(); }
      });"""
assert s.count(old) == 1, "menu block"
p.write_text(s.replace(old, new))

# 4. Navigation is not motion: wire it before the motion guards.
p = Path("js/modes.js")
s = p.read_text()
old = """  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.gsap) return;
  var ST = window.ScrollTrigger || (window.gsap && window.gsap.ScrollTrigger);
  if (!ST) return;
  var gsap = window.gsap;"""
new = """  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gsap = window.gsap;
  var ST = window.ScrollTrigger || (window.gsap && window.gsap.ScrollTrigger);"""
assert s.count(old) == 1, "motion guards"
s = s.replace(old, new)
old = """    var trip = currentTrip();
    if (!trip) return;"""
new = """    var trip = currentTrip();
    if (!trip || reduce || !gsap || !ST) return;"""
assert s.count(old) == 1, "initTrip guard"
s = s.replace(old, new)
old = 'el.scrollIntoView({ behavior: "smooth", block: "start" });'
new = 'el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });'
assert s.count(old) == 1, "smooth scroll"
p.write_text(s.replace(old, new))

print("patched")
