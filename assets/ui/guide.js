/* The guide: a small drawn Rojin in the corner who says one line about a project when you point at it,
   focus it, or tap her. She can be put away, and stays away. Under reduced motion she only changes pose.
   Drawing: assets/guide/rojin.webp (3 x 3 poses). Words: guide-lines.js. */
(() => {
  const G = window.RT_GUIDE, RT = window.RT;
  if (!G || !RT) return;
  const root = document.documentElement, { $, $$, reduce, fine } = RT;
  const store = (s) => ({ get(k) { try { return s.getItem(k); } catch (e) { return null; } }, set(k, v) { try { s.setItem(k, v); } catch (e) {} } });
  const keep = store(localStorage), once = store(sessionStorage);
  const src = new URL("../guide/rojin.webp", document.currentScript.src).href;
  const fa = () => root.lang === "fa", small = () => innerWidth < 760;
  const BLINK = 1, WAVE = 2;

  const el = document.createElement("aside");
  el.className = "gd gone"; el.dir = root.dir;
  el.innerHTML = '<div class="gd-b"><div class="gd-t"><b></b><p></p></div><button type="button" class="gd-x"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'
    + '<button type="button" class="gd-btn"><span class="gd-fig"><i></i></span></button>';
  const bub = $(".gd-b", el), txt = $(".gd-t", el), nameEl = $("b", txt), line = $("p", txt), x = $(".gd-x", el), btn = $(".gd-btn", el), fig = $("i", el);
  let pose = 0, now = null, tHide = 0, tHover = 0, tBlink = 0, last = "", off = keep.get("guide") === "off", away = false, missed = null, ySay = 0, tScroll = 0;

  const slugOf = (href) => {
    const u = new URL(href, location); if (u.origin !== location.origin) return "";
    const m = u.pathname.match(/([\w-]+)\.html$/); return m && G.p[m[1]] ? m[1] : "";
  };
  const here = slugOf(location.href);

  const frame = (n) => { fig.style.backgroundPosition = `${(n % 3) * 50}% ${Math.floor(n / 3) * 50}%`; };
  const replay = (c) => { fig.classList.remove("pop", "hey"); if (reduce()) return; void fig.offsetWidth; fig.classList.add(c); };
  const setPose = (n) => { if (n === pose) return; pose = n; frame(n); replay(n === WAVE ? "hey" : "pop"); };
  const label = () => {
    const l = fa() ? 1 : 0; el.dir = root.dir;
    el.setAttribute("aria-label", G.a.guide[l]); x.setAttribute("aria-label", G.a.hide[l]);
    btn.setAttribute("aria-label", off ? G.a.show[l] : G.a.ask[l]);
  };
  function render() {
    const f = fa();
    nameEl.innerHTML = now.name ? now.name[f ? 1 : 0] : ""; nameEl.hidden = !now.name;
    line.innerHTML = now.text[f ? 1 : 0];
    if (f && now.proof) line.dataset.proof = "fa"; else delete line.dataset.proof;
  }
  function hush() { clearTimeout(tHide); el.classList.remove("talk"); now = null; last = ""; tHide = setTimeout(() => { if (!now) setPose(0); }, 260); }
  function say(d, asked) {
    if (off || away) return;
    clearTimeout(tHide); now = d; ySay = scrollY; txt.setAttribute("aria-live", asked ? "polite" : "off"); // only speaks up to a screen reader when asked
    render(); setPose(d.pose); el.classList.remove("tuck"); el.classList.add("talk");
    el.style.setProperty("--gp", d.plate || "var(--plate)"); el.style.setProperty("--go", d.on || "var(--on)");
    tHide = setTimeout(hush, 3600 + d.text[0].length * 50);
  }
  const project = (s) => { const [p, n, nf, t, tf, plate, on, proof] = G.p[s]; return { pose: p, name: [n, nf], text: [t, tf], plate, on, proof }; };
  const util = (k) => { const [p, t, tf] = G.u[k]; return { pose: p, text: [t, tf], proof: 1 }; };

  // step to the other corner when she would cover the very thing being pointed at
  function dodge(r) {
    const w = 540, top = innerHeight - 160, hit = (right) => r.bottom > top && (right ? r.right > innerWidth - w : r.left < w);
    const right = (root.dir === "rtl") === el.classList.contains("other");
    if (!hit(right) || hit(!right)) return false;
    el.classList.add("gone"); setTimeout(() => { el.classList.toggle("other"); void el.offsetWidth; el.classList.remove("gone"); }, reduce() ? 0 : 170);
    return true;
  }
  function about(a) {
    const mail = a.protocol === "mailto:", s = mail ? "mail" : slugOf(a.href);
    if (away) { missed = a; return; } // the hero figure is still on screen: catch up when it has gone
    if (!s || s === last && now) return;
    const r = a.getBoundingClientRect(), moved = !small() && dodge(r);
    if (!reduce()) { const g = btn.getBoundingClientRect(); fig.parentNode.style.setProperty("--lean", (r.left + r.width / 2 < g.left ? -2.5 : 1.5) + "deg"); }
    clearTimeout(tHover); tHover = setTimeout(() => { say(mail ? util("mail") : project(s)); last = s; }, moved && !reduce() ? 190 : 0);
  }

  /* pointing and focusing */
  const target = (e) => e.target.closest && e.target.closest("main a[href], .foot a[href^='mailto']");
  if (fine) document.addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch") return;
    const a = target(e); clearTimeout(tHover); if (a && !off) tHover = setTimeout(() => about(a), 140);
  });
  document.addEventListener("focusin", (e) => { const a = target(e); if (a && !off && a.matches(":focus-visible")) about(a); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && el.classList.contains("talk")) hush(); });

  /* asking her directly: the page's own project first, otherwise whatever is nearest the middle of the screen */
  btn.addEventListener("click", () => {
    if (off) { off = false; keep.set("guide", "on"); el.classList.remove("off"); label(); say(util(fine ? "hi" : "tap"), true); return; }
    // only projects that are properly in view: at least half of the link, or a link that fills half the screen
    const shown = (r) => Math.min(r.bottom, innerHeight) - Math.max(r.top, 64);
    const seen = new Set(), list = $$("main a[href]").map((a) => [slugOf(a.href), a.getBoundingClientRect()])
      .filter(([s, r]) => s && r.height && shown(r) >= Math.min(r.height, innerHeight) / 2 && !seen.has(s) && seen.add(s))
      .map(([s, r]) => [s, Math.hypot(r.left + r.width / 2 - innerWidth / 2, r.top + r.height / 2 - innerHeight / 2)]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
    if (here) list.unshift(here);
    const s = list.length > 1 ? list[(list.indexOf(last) + 1) % list.length] : list[0];
    if (s) { say(project(s), true); last = s; } else say(util(fine ? "hi" : "tap"), true);
  });
  x.addEventListener("click", () => { hush(); off = true; keep.set("guide", "off"); el.classList.add("off"); label(); btn.focus({ preventScroll: true }); });

  if (fine) { // a small hello when you point at her
    btn.addEventListener("pointerenter", () => { if (!now && !off) setPose(8); });
    btn.addEventListener("pointerleave", () => { if (!now) setPose(0); });
  }

  /* small screens: she ducks while you scroll down and looks up again when you scroll back */
  let y0 = scrollY;
  addEventListener("scroll", () => {
    tScroll = performance.now();
    if (now && small() && Math.abs(scrollY - ySay) < 110) { y0 = scrollY; return; } // a small nudge while reading does not send her away
    const d = scrollY - y0; if (Math.abs(d) < 12) return; y0 = scrollY;
    if (!small() || off) { el.classList.remove("tuck"); return; }
    if (now) hush();
    el.classList.toggle("tuck", d > 0);
  }, { passive: true });

  document.addEventListener("rt:lang", () => { label(); if (now) render(); });
  const blink = () => { tBlink = setTimeout(() => { if (pose === 0 && !reduce() && !document.hidden) { frame(BLINK); setTimeout(() => frame(pose), 130); } blink(); }, 2600 + Math.random() * 3600); };

  /* arrives after the page itself has loaded */
  const start = async () => {
    const im = new Image(); im.src = src; try { await im.decode(); } catch (e) { return; }
    fig.style.backgroundImage = `url("${src}")`; frame(0); el.classList.toggle("off", off); label();
    document.body.append(el); document.body.classList.add("has-guide"); void el.offsetWidth; el.classList.remove("gone"); blink();
    const hello = () => {
      const k = "guide:" + (here || "home"); if (off || away || once.get(k)) return;
      if (here && small()) return; // on a phone she waits to be asked
      if (small() && performance.now() - tScroll < 1300) { clearTimeout(tHover); tHover = setTimeout(hello, 500); return; } // and never pops up mid-scroll
      once.set(k, "1");
      setTimeout(() => { if (!now) say(here ? project(here) : util(fine ? "hi" : "tap")); if (here) last = here; }, 900);
    };
    // on the home page the full figure in the hero does the greeting; the small one takes over once that is out of view
    // the figure beside the email address speaks for herself too, so there is never more than one of her
    const stages = [$(".me"), $("[data-me]")].filter(Boolean), on = new Map(); if (!stages.length) return hello();
    const watch = new IntersectionObserver((es) => { es.forEach((e) => on.set(e.target, e.intersectionRatio >= .4)); away = [...on.values()].some(Boolean); if (away) hush(); el.classList.toggle("away", away); if (away) return;
      const m = missed; missed = null; if (m && m.matches(":hover, :focus-visible")) about(m); else hello(); }, { threshold: [0, .4] }); stages.forEach((s) => watch.observe(s));
  };
  const soon = () => (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(start);
  if (document.readyState === "complete") soon(); else addEventListener("load", soon);
})();
