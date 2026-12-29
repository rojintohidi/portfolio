/* Rojin Tohidi, portfolio: shared behaviour. Language, theme, menu, posters, slide strips,
   image viewer, films. No dependencies. */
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
  const ico = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  window.RT = { $, $$, reduce, lerp, fine };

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
      el.innerHTML = html;
    });
    $$("[data-fa-label]").forEach((el) => {
      if (el.dataset.enLabel === undefined) el.dataset.enLabel = el.getAttribute("aria-label") || "";
      el.setAttribute("aria-label", lang === "fa" ? el.dataset.faLabel : el.dataset.enLabel);
    });
    $$("[data-lang-toggle]").forEach((b) => { b.textContent = lang === "fa" ? "EN" : "فا"; b.setAttribute("aria-label", lang === "fa" ? "Switch to English" : "تغییر به فارسی"); });
    store.set("lang", lang);
    document.dispatchEvent(new CustomEvent("rt:lang", { detail: lang }));
    latinLtr(lang === "fa"); // last, so it judges the text each part has just set
  }
  // On the Persian page, English-only text (names, code, artwork copy) still reads left to right,
  // so its punctuation, arrows and numbers stay where they belong. Layout boxes are not flipped:
  // flex/grid containers are walked into, never re-directed, and text keeps its alignment.
  const ltrSkip = "script, style, svg, [dir], [lang], [data-fa], .demo-ui, .mi-stage";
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
    if (metaTheme) metaTheme.content = t === "light" ? "#f5f2eb" : "#131211";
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

  /* ---------- reveals, and posters that move only while on screen ---------- */
  $$(".draw").forEach((svg) => $$("path, line, polyline, circle.s", svg).forEach((p, i) => { p.setAttribute("pathLength", "1"); if (!p.style.getPropertyValue("--i")) p.style.setProperty("--i", i); }));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); e.target.dispatchEvent(new Event("rt:in")); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -6% 0px", threshold: 0.02 });
  $$(".rv, .draw, [data-in]").forEach((el) => io.observe(el));
  const pio = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("play", e.isIntersecting)), { threshold: 0.15 });
  $$(".poster, .plays").forEach((el) => pio.observe(el));

  /* ---------- eyes that follow the pointer; hero letters that thin out near it ---------- */
  const looks = $$(".look"), letters = $$(".hero-name .lt");
  if (fine && (looks.length || letters.length)) {
    let mx = 0, my = 0, queued = false;
    const run = () => {
      queued = false; if (reduce()) return;
      looks.forEach((g) => {
        const r = g.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        const dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220) * (+g.dataset.a || 6);
        g.style.transform = `translate(${(dx / d * k).toFixed(1)}px, ${(dy / d * k * 0.8).toFixed(1)}px)`;
      });
      letters.forEach((c) => {
        const r = c.getBoundingClientRect(), k = Math.max(0, 1 - Math.hypot(mx - (r.left + r.width / 2), my - (r.top + r.height / 2)) / 340);
        c.style.setProperty("--w", Math.round(lerp(720, 260, k * k)));
      });
    };
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
  }

  /* ---------- slide strips ---------- */
  $$(".rail").forEach((rail) => {
    const t = $(".rail-t", rail), n = $(".rail-n", rail), [prev, next] = $$(".rail-c button", rail), items = [...t.children];
    const num = (x) => x.toLocaleString(root.lang === "fa" ? "fa-IR" : "en");
    const pos = () => Math.abs(t.scrollLeft), max = () => t.scrollWidth - t.clientWidth;
    const step = () => items[1] ? Math.abs(items[1].offsetLeft - items[0].offsetLeft) : t.clientWidth;
    const sync = () => {
      const first = Math.min(items.length, Math.round(pos() / step()) + 1), shown = Math.max(1, Math.round(t.clientWidth / step())), last = Math.min(items.length, first + shown - 1);
      const end = pos() >= max() - 4;
      n.textContent = max() < 4 ? num(items.length) : `${num(end ? items.length - shown + 1 : first)}–${num(end ? items.length : last)} / ${num(items.length)}`;
      if (shown === 1 && max() >= 4) n.textContent = `${num(end ? items.length : first)} / ${num(items.length)}`;
      prev.disabled = pos() < 4; next.disabled = end;
      prev.hidden = next.hidden = max() < 4;
    };
    const go = (d) => t.scrollBy({ left: d * step() * (root.dir === "rtl" ? -1 : 1), behavior: reduce() ? "auto" : "smooth" });
    prev.addEventListener("click", () => go(-1)); next.addEventListener("click", () => go(1));
    t.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
    addEventListener("resize", sync); addEventListener("load", sync); document.addEventListener("rt:lang", () => { t.scrollLeft = 0; sync(); });
    sync();
  });

  /* ---------- image viewer: full-size, uncropped, grouped per project ---------- */
  (() => {
    const triggers = [...document.querySelectorAll("a[data-lb]")];
    if (!triggers.length) return;
    const V = {
      en: { close: "Close", prev: "Previous image", next: "Next image", zoom: "Actual size", fit: "Fit to screen", viewer: "Image viewer", of: "of" },
      fa: { close: "بستن", prev: "تصویر قبلی", next: "تصویر بعدی", zoom: "اندازهٔ واقعی", fit: "اندازهٔ صفحه", viewer: "نمایشگر تصویر", of: "از" },
    };
    const dlg = document.createElement("dialog");
    dlg.className = "lb";
    dlg.innerHTML = `
      <div class="lb-bar"><span class="lb-count" aria-live="polite"></span>
        <span class="lb-tools"><button type="button" class="lb-zoom"></button><button type="button" class="lb-close"><span class="lb-close-t"></span> ${ico("M5 5l14 14M19 5L5 19")}</button></span></div>
      <div class="lb-stage"><img class="lb-img" alt=""><span class="lb-spin" aria-hidden="true"></span></div>
      <button type="button" class="lb-nav lb-prev">${ico("M4 12h16M14 6l6 6-6 6")}</button>
      <button type="button" class="lb-nav lb-next">${ico("M4 12h16M14 6l6 6-6 6")}</button>
      <p class="lb-cap"></p>`;
    document.body.appendChild(dlg);
    const $ = (c) => dlg.querySelector(c);
    const img = $(".lb-img"), stage = $(".lb-stage"), cap = $(".lb-cap"), count = $(".lb-count");
    const prevB = $(".lb-prev"), nextB = $(".lb-next"), zoomB = $(".lb-zoom"), closeB = $(".lb-close");
    let group = [], idx = 0, opener = null, swiped = false;
    const v = () => V[root.lang === "fa" ? "fa" : "en"];
    const groupOf = (name) => { const seen = new Set(); return triggers.filter((a) => a.dataset.lb === name && !seen.has(a.getAttribute("href")) && seen.add(a.getAttribute("href"))); };
    const setZoom = (on) => {
      dlg.classList.toggle("zoomed", on);
      zoomB.textContent = on ? v().fit : v().zoom;
      zoomB.setAttribute("aria-pressed", on ? "true" : "false");
      if (!on) stage.scrollTo(0, 0);
    };
    const show = (i) => {
      idx = (i + group.length) % group.length;
      const a = group[idx], th = a.querySelector("img");
      setZoom(false);
      dlg.classList.add("loading");
      img.onload = img.onerror = () => dlg.classList.remove("loading");
      img.src = a.getAttribute("href");
      img.alt = th ? th.alt : (a.dataset.cap || "");
      const c = root.lang === "fa" && a.dataset.capFa ? a.dataset.capFa : (a.dataset.cap || "");
      cap.textContent = c; cap.hidden = !c;
      const many = group.length > 1;
      prevB.hidden = nextB.hidden = !many;
      count.textContent = many ? `${(idx + 1).toLocaleString(root.lang === "fa" ? "fa-IR" : "en")} ${v().of} ${group.length.toLocaleString(root.lang === "fa" ? "fa-IR" : "en")}` : "";
      if (many) [group[(idx + 1) % group.length], group[(idx - 1 + group.length) % group.length]].forEach((n) => { const p = new Image(); p.src = n.getAttribute("href"); });
      if (!reduce()) { img.classList.remove("swap"); void img.offsetWidth; img.classList.add("swap"); }
    };
    const open = (a) => {
      opener = a; group = groupOf(a.dataset.lb);
      dlg.setAttribute("aria-label", v().viewer);
      $(".lb-close-t").textContent = v().close;
      prevB.setAttribute("aria-label", v().prev); nextB.setAttribute("aria-label", v().next);
      show(group.findIndex((g) => g.getAttribute("href") === a.getAttribute("href")));
      dlg.showModal(); root.classList.add("lb-open");
      closeB.focus();
    };
    const close = () => { if (dlg.open) dlg.close(); };
    dlg.addEventListener("close", () => { root.classList.remove("lb-open"); img.removeAttribute("src"); if (opener) opener.focus(); });
    triggers.forEach((a) => a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault(); open(a);
    }));
    closeB.addEventListener("click", close);
    prevB.addEventListener("click", () => show(idx - 1));
    nextB.addEventListener("click", () => show(idx + 1));
    zoomB.addEventListener("click", () => setZoom(!dlg.classList.contains("zoomed")));
    img.addEventListener("click", () => setZoom(!dlg.classList.contains("zoomed")));
    dlg.addEventListener("click", (e) => { if (swiped) { swiped = false; return; } if (e.target === dlg || e.target === stage) close(); });
    dlg.addEventListener("keydown", (e) => {
      if (group.length < 2) return;
      const rtl = root.dir === "rtl";
      if (e.key === "ArrowRight") { e.preventDefault(); show(idx + (rtl ? -1 : 1)); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(idx + (rtl ? 1 : -1)); }
    });
    // touch: swipe sideways to browse, swipe down to close (not while zoomed, so the image can be panned)
    let sx = null, sy = 0;
    stage.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" && !dlg.classList.contains("zoomed")) { sx = e.clientX; sy = e.clientY; } });
    stage.addEventListener("pointerup", (e) => {
      if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 12 || Math.abs(dy) > 12) swiped = true;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && group.length > 1) { const fwd = dx < 0; show(idx + ((root.dir === "rtl" ? !fwd : fwd) ? 1 : -1)); }
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
    });
  })();

  /* ---------- Breath loop: plays muted while on screen; never autoplays under reduced motion ---------- */
  document.querySelectorAll("[data-loop]").forEach((v) => {
    const btn = v.parentElement.querySelector("[data-loop-toggle]");
    const lab = () => (root.lang === "fa" ? { play: "پخش", pause: "توقف" } : { play: "Play", pause: "Pause" });
    let userPaused = reduce();
    const sync = () => { if (!btn) return; const playing = !v.paused; (btn.querySelector(".tgl-t") || btn).textContent = playing ? lab().pause : lab().play; btn.dataset.state = playing ? "playing" : "paused"; };
    const tryPlay = () => { const p = v.play(); if (p && p.catch) p.catch(() => sync()); };
    v.addEventListener("play", sync); v.addEventListener("pause", sync);
    btn?.addEventListener("click", () => { if (v.paused) { userPaused = false; tryPlay(); } else { userPaused = true; v.pause(); } });
    document.querySelector("[data-lang-toggle]")?.addEventListener("click", () => setTimeout(sync));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { if (e.isIntersecting && !userPaused) tryPlay(); else if (!e.isIntersecting) v.pause(); }, { threshold: 0.35 }).observe(v);
    } else if (!userPaused) tryPlay();
    sync();
  });

  /* ---------- rotating word in the hero ---------- */
  // the language switch replaces the whole line, so always look the words up fresh and keep the state on them
  const showWord = () => $$(".rot").forEach((rot) => { const l = $$("span", rot); if (l[0] && !l.some((w) => w.classList.contains("on"))) l[0].classList.add("on"); });
  showWord(); document.addEventListener("rt:lang", showWord);
  if (!reduce()) setInterval(() => $$(".rot").forEach((rot) => {
    const l = $$("span", rot), n = l.findIndex((w) => w.classList.contains("on")); if (l.length < 2 || n < 0) return;
    const a = l[n], b = l[(n + 1) % l.length];
    a.classList.remove("on"); a.classList.add("off"); b.classList.remove("off"); b.classList.add("on");
    setTimeout(() => a.classList.remove("off"), 800);
  }), 2400);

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

  /* ---------- films: the page's own play button with the running time; the browser's controls take over once it plays ---------- */
  const films = $$("video[data-film]");
  films.forEach((v) => {
    const w = document.createElement("div"), b = document.createElement("button"), [m, s] = v.dataset.film.split(":");
    w.className = "vw"; v.parentNode.insertBefore(w, v); w.append(v, b); v.controls = false;
    b.type = "button"; b.className = "vb"; b.innerHTML = `<i>${ico("M7 5l12 7-12 7z")}</i><span></span>`;
    const label = () => { const f = root.lang === "fa", n = (x, d) => (+x).toLocaleString(f ? "fa-IR" : "en", { minimumIntegerDigits: d }); $("span", b).textContent = `${n(m, 1)}:${n(s, 2)}`; b.setAttribute("aria-label", `${f ? "پخش فیلم" : "Play film"}: ${v.getAttribute("aria-label") || ""}`); };
    label(); document.addEventListener("rt:lang", label);
    b.addEventListener("click", () => { v.controls = true; v.play().catch(() => {}); v.focus({ preventScroll: true }); });
    v.addEventListener("play", () => { w.classList.add("on"); v.controls = true; films.forEach((o) => { if (o !== v) o.pause(); }); });
    v.addEventListener("ended", () => { v.controls = false; w.classList.remove("on"); v.load(); });
  });

  if (films.length && root.lang === "fa") latinLtr(true); // judge the figures again now that their buttons are in

  /* ---------- moving between pages: the poster you picked grows into the next page's poster ---------- */
  addEventListener("pageswap", (e) => {
    if (!e.viewTransition || !e.activation || reduce()) return;
    const to = new URL(e.activation.entry.url).pathname; if (!/\/(work\/[\w-]+|archive)\.html$/.test(to)) return;
    const own = $(".cs-poster .poster"); if (own) own.style.viewTransitionName = "none";
    const seen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    const pick = $$("main a[href]").filter((a) => a.pathname === to).map((a) => $(".poster, .mn-p, .art", a)).find((el) => el && seen(el));
    if (!pick) return; pick.style.viewTransitionName = "sheet"; e.viewTransition.finished.finally(() => { pick.style.viewTransitionName = ""; });
  });

  const year = () => $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear().toLocaleString(root.lang === "fa" ? "fa-IR" : "en", { useGrouping: false }); });
  year(); document.addEventListener("rt:lang", year);
})();
