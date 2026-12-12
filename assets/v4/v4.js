/* Rojin Tohidi, portfolio v4: shared behaviour.
   Language, cursor, reveals, magnetic buttons, the reactive hero name, the Peek mark's eyes,
   floating previews, counters and the Urmia clock. No dependencies. */
(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const mqReduce = matchMedia("(prefers-reduced-motion: reduce)");
  const reduce = () => mqReduce.matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  window.RT = { $, $$, reduce, lerp, fine };

  /* ---------- split text into words (for masked reveals) ---------- */
  function split(el) {
    if (!el.dataset.raw) el.dataset.raw = el.innerHTML;
    const tmp = document.createElement("div");
    tmp.innerHTML = el.dataset.raw;
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "w";
            const s = document.createElement("span"); s.textContent = part; s.style.setProperty("--i", i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(tmp);
    el.innerHTML = tmp.innerHTML;
  }

  /* ---------- language ---------- */
  // only pages with a language toggle are translated; elsewhere data-fa belongs to demos
  // elements that already carry their own data-en are demo content with their own switch (Jonbesh)
  const i18n = $("[data-lang-toggle]") ? $$("[data-fa]").filter((el) => el.dataset.en === undefined) : [];
  const enHTML = new WeakMap(); // English kept in memory, so no data-en attribute clashes with demos
  i18n.forEach((el) => enHTML.set(el, el.innerHTML));
  function setLang(lang) {
    root.lang = lang; root.dir = lang === "fa" ? "rtl" : "ltr";
    i18n.forEach((el) => {
      const html = lang === "fa" ? el.dataset.fa : enHTML.get(el);
      if (el.classList.contains("split")) { el.dataset.raw = html; split(el); }
      else el.innerHTML = html;
    });
    $$(".nav a").forEach((a) => { a.dataset.label = a.textContent.trim(); });
    $$("[data-fa-label]").forEach((el) => {
      if (el.dataset.enLabel === undefined) el.dataset.enLabel = el.getAttribute("aria-label") || "";
      el.setAttribute("aria-label", lang === "fa" ? el.dataset.faLabel : el.dataset.enLabel);
    });
    $$("[data-lang-toggle]").forEach((b) => { b.textContent = lang === "fa" ? "EN" : "فا"; b.setAttribute("aria-label", lang === "fa" ? "Switch to English" : "تغییر به فارسی"); });
    store.set("lang", lang);
    latinLtr(lang === "fa");
    document.dispatchEvent(new CustomEvent("rt:lang", { detail: lang }));
  }
  // On the Persian page, English-only text (names, code, artwork copy) still reads left to right,
  // so its punctuation, arrows and numbers stay where they belong. Layout boxes are not flipped:
  // flex/grid containers are walked into, never re-directed, and text keeps its alignment.
  const ltrSkip = "script, style, [dir], [lang], [data-fa], .demo-ui, .mi-stage";
  function latinLtr(on) {
    $$("[data-ltr-auto]").forEach((el) => { el.style.direction = el.style.unicodeBidi = el.style.textAlign = ""; el.removeAttribute("data-ltr-auto"); });
    if (!on) return;
    const marks = [];
    const walk = (el) => {
      for (const c of el.children) {
        if (c.matches(ltrSkip)) continue;
        const t = c.textContent;
        const la = (t.match(/[A-Za-z]/g) || []).length, ar = (t.match(/[؀-ۿ]/g) || []).length;
        if (!la) continue;
        const cs = getComputedStyle(c);
        if (cs.display === "none") continue;
        // mostly Persian, or a layout box: look inside instead
        if (la <= ar * 3 || /flex|grid|table/.test(cs.display) && c.children.length) { walk(c); continue; }
        marks.push([c, cs.display.startsWith("inline") ? "" : cs.textAlign]);
      }
    };
    walk(document.body);
    marks.forEach(([c, align]) => {
      c.style.direction = "ltr"; c.style.unicodeBidi = "isolate"; c.setAttribute("data-ltr-auto", "");
      if (align === "start") c.style.textAlign = "right"; else if (align === "end") c.style.textAlign = "left";
    });
  }
  $$("[data-lang-toggle]").forEach((b) => b.addEventListener("click", () => setLang(root.lang === "fa" ? "en" : "fa")));
  $$(".nav a").forEach((a) => { if (!a.querySelector("span")) a.innerHTML = `<span>${a.innerHTML}</span>`; a.dataset.label = a.textContent.trim(); });
  // nav items carry data-fa on the inner span so the hover label swaps too
  $$(".split").forEach(split);
  if (store.get("lang") === "fa" && i18n.length) setLang("fa");
  else $$("[data-lang-toggle]").forEach((b) => { b.textContent = "فا"; });

  // pages without translations stay English and left-to-right
  if (!i18n.length) { root.lang = "en"; root.dir = "ltr"; }

  /* ---------- light / dark theme ---------- */
  const mqLight = matchMedia("(prefers-color-scheme: light)");
  const metaTheme = $('meta[name="theme-color"]');
  function setTheme(t, animate) {
    if (animate && !reduce()) { root.classList.add("theme-anim"); setTimeout(() => root.classList.remove("theme-anim"), 500); }
    root.dataset.theme = t;
    if (metaTheme) metaTheme.content = t === "light" ? "#f3f0e9" : "#0d0d0c";
    $$(".theme-btn").forEach((b) => b.setAttribute("aria-label", t === "light" ? "Switch to dark mode" : "Switch to light mode"));
  }
  const hdrWrap = $(".hdr .wrap");
  if (hdrWrap) {
    const tb = document.createElement("button");
    tb.type = "button"; tb.className = "hdr-btn theme-btn";
    tb.innerHTML = '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg><svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
    hdrWrap.insertBefore(tb, $("[data-lang-toggle]", hdrWrap) || $(".menu-btn", hdrWrap));
    tb.addEventListener("click", () => { const t = root.dataset.theme === "light" ? "dark" : "light"; store.set("theme", t); setTheme(t, true); });
  }
  setTheme(store.get("theme") || (mqLight.matches ? "light" : "dark"));
  mqLight.addEventListener("change", (e) => { if (!store.get("theme")) setTheme(e.matches ? "light" : "dark", true); });

  /* ---------- mobile menu ---------- */
  const menuBtn = $(".menu-btn"), nav = $(".nav");
  if (menuBtn && nav) menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  // close it after picking a link, and on Escape
  const closeMenu = () => { if (!nav.classList.contains("open")) return; nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); };
  if (menuBtn && nav) {
    $$("a", nav).forEach((a) => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { closeMenu(); menuBtn.focus(); } });
  }

  /* ---------- reveals ---------- */
  $$(".draw").forEach((svg) => $$("path, line, polyline, circle.s", svg).forEach((p, i) => { p.setAttribute("pathLength", "1"); if (!p.style.getPropertyValue("--i")) p.style.setProperty("--i", i); }));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); e.target.dispatchEvent(new Event("rt:in")); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
  $$(".rv, .split, .mask-img, .draw, [data-in]").forEach((el) => io.observe(el));

  /* ---------- counters ---------- */
  $$("[data-count]").forEach((el) => {
    const to = +el.dataset.count, suf = el.dataset.suffix || "";
    const fa = () => root.lang === "fa";
    const fmt = (n) => (fa() ? n.toLocaleString("fa-IR") : String(n)) + suf;
    el.textContent = fmt(reduce() ? to : 0);
    el.addEventListener("rt:in", () => {
      if (reduce()) return;
      const t0 = performance.now(), dur = 1400;
      const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 4)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    el.setAttribute("data-in", ""); io.observe(el);
    document.addEventListener("rt:lang", () => { el.textContent = fmt(to); });
  });

  /* ---------- scroll progress + timeline ---------- */
  const prog = $(".progress"), tl = $(".tl");
  const tlItems = tl ? $$("li", tl) : [];
  let ticking = false;
  function onScroll() {
    ticking = false;
    const h = document.documentElement.scrollHeight - innerHeight;
    if (prog) prog.style.setProperty("--p", h > 0 ? scrollY / h : 0);
    if (tl) {
      const r = tl.getBoundingClientRect();
      const k = Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height));
      tl.style.setProperty("--tl", k);
      tlItems.forEach((li) => li.classList.toggle("on", li.getBoundingClientRect().top < innerHeight * 0.7));
    }
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- pointer: cursor, magnetic, reactive name, eyes, float preview ---------- */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, active: false };
  addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; }, { passive: true });

  let cur, ring, ringLabel;
  if (fine && !reduce()) {
    root.classList.add("has-cursor");
    cur = document.createElement("div"); cur.className = "cur";
    ring = document.createElement("div"); ring.className = "cur-ring"; ring.innerHTML = "<b></b>";
    ringLabel = ring.firstChild;
    document.body.append(cur, ring);
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[data-cursor]");
      if (t) { ringLabel.textContent = t.dataset.cursor; ring.classList.add("big"); }
      else ring.classList.remove("big");
    });
    addEventListener("pointerdown", () => ring.classList.add("press"));
    addEventListener("pointerup", () => ring.classList.remove("press"));
    document.addEventListener("pointerleave", () => { cur.style.opacity = ring.style.opacity = 0; });
    document.addEventListener("pointerenter", () => { cur.style.opacity = ring.style.opacity = 1; });
  }

  const mags = fine ? $$(".mag") : [];
  const ring2 = { x: mouse.x, y: mouse.y };

  // hero name: each letter's weight and width react to the pointer's distance
  const nameChars = $$(".hero-name .lt");
  // Peek eyes
  const peek = $(".peek");
  const pupils = peek ? $$(".pupil", peek) : [];
  const pupilHome = pupils.map((p) => ({ x: +p.getAttribute("cx"), y: +p.getAttribute("cy") }));
  if (peek && !reduce()) {
    const blink = () => { peek.classList.remove("blink"); void peek.getBoundingClientRect(); peek.classList.add("blink"); setTimeout(blink, 2200 + Math.random() * 3800); };
    setTimeout(blink, 1800);
    const wrap = peek.closest(".peek-wrap");
    if (wrap) { setTimeout(() => wrap.classList.add("say"), 2400); setTimeout(() => wrap.classList.remove("say"), 5600); }
  }

  // floating preview for the index list
  const fpv = $(".float-pv");
  const fp = { x: 0, y: 0, vx: 0 };
  if (fpv && fine) {
    $$("[data-pv]").forEach((a) => {
      a.addEventListener("pointerenter", () => {
        const src = a.dataset.pv;
        fpv.innerHTML = /\.mp4$/.test(src) ? `<video src="${src}" muted loop playsinline autoplay></video>` : `<img src="${src}" alt="">`;
        fpv.classList.add("on");
      });
      a.addEventListener("pointerleave", () => fpv.classList.remove("on"));
    });
  }

  function frame() {
    if (cur) {
      cur.style.transform = `translate(${mouse.x}px, ${mouse.y}px)`;
      ring2.x = lerp(ring2.x, mouse.x, 0.18); ring2.y = lerp(ring2.y, mouse.y, 0.18);
      ring.style.transform = `translate(${ring2.x}px, ${ring2.y}px)`;
    }
    mags.forEach((m) => {
      const r = m.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = mouse.x - cx, dy = mouse.y - cy, d = Math.hypot(dx, dy), R = Math.max(r.width, r.height) * 0.9;
      const k = d < R ? 1 - d / R : 0;
      m.style.transform = `translate(${dx * k * 0.35}px, ${dy * k * 0.35}px)`;
    });
    if (nameChars.length && mouse.active && !reduce()) {
      nameChars.forEach((c) => {
        const r = c.getBoundingClientRect();
        const d = Math.hypot(mouse.x - (r.left + r.width / 2), mouse.y - (r.top + r.height / 2));
        const k = Math.max(0, 1 - d / 420);
        c.style.setProperty("--w", Math.round(lerp(720, 200, k * k)));
        c.style.setProperty("--wd", Math.round(lerp(100, 75, k)));
      });
    }
    if (pupils.length) {
      const r = peek.getBoundingClientRect();
      const s = r.width / peek.viewBox.baseVal.width;
      pupils.forEach((p, i) => {
        const h = pupilHome[i];
        const ex = r.left + h.x * s, ey = r.top + h.y * s;
        const a = Math.atan2(mouse.y - ey, mouse.x - ex);
        const d = Math.min(1, Math.hypot(mouse.x - ex, mouse.y - ey) / 300);
        const tx = h.x + Math.cos(a) * 26 * d, ty = h.y + Math.sin(a) * 22 * d;
        p.setAttribute("cx", lerp(+p.getAttribute("cx"), tx, 0.2).toFixed(2));
        p.setAttribute("cy", lerp(+p.getAttribute("cy"), ty, 0.2).toFixed(2));
      });
    }
    if (fpv && fpv.classList.contains("on")) {
      const nx = lerp(fp.x, mouse.x, 0.14);
      fp.vx = nx - fp.x; fp.x = nx; fp.y = lerp(fp.y, mouse.y, 0.14);
      fpv.style.left = fp.x + "px"; fpv.style.top = fp.y + "px";
    } else if (fpv) { fp.x = mouse.x; fp.y = mouse.y; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- rotating word in the hero ---------- */
  $$(".rot").forEach((rot) => {
    let i = 0;
    const items = () => $$("span", rot);
    const first = () => { const l = items(); l[0] && l[0].classList.add("on"); };
    first();
    document.addEventListener("rt:lang", () => { i = 0; first(); });
    if (reduce()) return;
    setInterval(() => {
      const list = items(); if (list.length < 2) return;
      const a = list[i % list.length]; i = (i + 1) % list.length; const b = list[i];
      a.classList.remove("on"); a.classList.add("off");
      b.classList.remove("off"); b.classList.add("on");
      setTimeout(() => a.classList.remove("off"), 800);
    }, 2400);
  });

  /* ---------- Urmia clock ---------- */
  const clock = $("[data-clock]");
  if (clock) {
    const tick = () => {
      const fa = root.lang === "fa";
      clock.textContent = new Date().toLocaleTimeString(fa ? "fa-IR" : "en-GB", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" });
    };
    tick(); setInterval(tick, 15000); document.addEventListener("rt:lang", tick);
  }

  /* ---------- videos: only play while visible ---------- */
  const vio = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting && !reduce()) v.play().catch(() => {}); else v.pause();
  }), { threshold: 0.2 });
  $$("video[data-auto]").forEach((v) => { v.muted = true; v.loop = true; v.playsInline = true; vio.observe(v); });

  $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
