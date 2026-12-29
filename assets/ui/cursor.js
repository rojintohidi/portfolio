/* The pointer. The nib itself is a normal (native) cursor image, so it never lags. On top of it:
   small dots left at equal time steps, like an animator's spacing chart (far apart = fast, close = slow),
   a 30px chip with the icon of the project being pointed at, and a tick when you click.
   Mouse only. Reduced motion: no dots, no ticks. */
(() => {
  const RT = window.RT, G = window.RT_GUIDE; if (!RT || !RT.fine || matchMedia("(forced-colors: active)").matches) return;
  const root = document.documentElement, reduce = RT.reduce, I = (G && G.i) || {};
  root.classList.add("cur");
  const box = document.createElement("div"); box.className = "curs"; box.setAttribute("aria-hidden", "true");
  const N = 9; box.innerHTML = "<i></i>".repeat(N) + '<svg class="curs-k" viewBox="0 0 34 34"><path d="M17 1v6M33 17h-6M17 33v-6M1 17h6"/><path d="M17 1v6M33 17h-6M17 33v-6M1 17h6"/></svg><div class="curs-c"><span></span></div>';
  document.body.append(box);
  const dots = [...box.querySelectorAll("i")], tick = box.querySelector(".curs-k"), chip = box.querySelector(".curs-c"), face = chip.firstChild;
  const STEP = 42, LIFE = 380, trail = []; // one dot every STEP ms, each lives LIFE ms
  let x = -99, y = -99, cx = x, cy = y, live = false, raf = 0, lastT = 0, lx = x, ly = y, icon = "", quiet = false, prev = 0;

  const slugOf = (a) => { const u = new URL(a.href, location); if (u.origin !== location.origin) return ""; const m = u.pathname.match(/([\w-]+)\.html$/); return m && G && G.p[m[1]] ? m[1] : ""; };
  function what(t) { // [icon, background, line colour]
    if (!t || !t.closest) return null;
    if (t.closest(".me-btn, .gd-btn")) return ["chat", "#171513", "#fffaf0"];
    const a = t.closest("a[href]"); if (!a || a.closest(".hdr, .skip")) return null;
    if (a.matches("[data-lb]")) return ["zoom", "#171513", "#fffaf0"];
    if (a.protocol === "mailto:") return ["mail", "#171513", "#fffaf0"];
    const s = slugOf(a); if (s) { const p = G.p[s]; return I[s] ? [s, p[6], p[5]] : null; } // reversed colours, so it shows on the project's own plate
    return a.origin !== location.origin ? ["ext", "#171513", "#fffaf0"] : null;
  }
  function set(w) {
    box.classList.toggle("on", !!w); if (!w) return;
    face.style.setProperty("--cb", w[1]); face.style.setProperty("--cf", w[2]);
    if (w[0] !== icon) { icon = w[0]; face.innerHTML = `<svg class="ic new" viewBox="0 0 24 24"><path d="${I[icon]}"/></svg>`; }
  }
  function frame(now) {
    const still = reduce(), dt = Math.min(50, now - (prev || now)); prev = now;
    if (!still && !quiet && live && now - lastT >= STEP) { // leave a dot where the pointer was one step ago
      if (Math.hypot(x - lx, y - ly) > 9) { trail.unshift([lx, ly, now]); trail.length = Math.min(trail.length, N); }
      lx = x; ly = y; lastT = now;
    }
    while (trail.length && now - trail[trail.length - 1][2] > LIFE) trail.pop();
    dots.forEach((d, i) => { const p = trail[i]; if (!p) { if (d.style.opacity !== "0") d.style.opacity = "0"; return; } const k = 1 - (now - p[2]) / LIFE; d.style.opacity = Math.min(1, k * 1.7).toFixed(2); d.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) scale(${(.35 + .65 * k).toFixed(2)})`; });
    const tx = x + (x > innerWidth - 56 ? -42 : 15), ty = y + (y > innerHeight - 56 ? -40 : 17), e = still ? 1 : 1 - Math.pow(.0008, dt / 260);
    cx += (tx - cx) * e; cy += (ty - cy) * e; chip.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
    if (trail.length || Math.abs(tx - cx) + Math.abs(ty - cy) > .3 || Math.hypot(x - lx, y - ly) > 9) raf = requestAnimationFrame(frame); else { raf = 0; prev = 0; }
  }
  const wake = () => { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return leave();
    x = e.clientX; y = e.clientY; if (!live) { live = true; lx = x; ly = y; cx = x + 15; cy = y + 17; } wake();
  }, { passive: true });
  document.addEventListener("pointerover", (e) => { if (e.pointerType !== "mouse") return; quiet = !!(e.target.closest && e.target.closest("#prototype, .demo-ui, dialog")); set(quiet ? null : what(e.target)); });
  function leave() { live = false; set(null); trail.length = 0; }
  root.addEventListener("pointerleave", leave); addEventListener("blur", () => set(null));
  addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || quiet) return; box.classList.add("down"); if (reduce()) return; tick.style.left = e.clientX - 17 + "px"; tick.style.top = e.clientY - 17 + "px"; tick.classList.remove("go"); void tick.getBoundingClientRect(); tick.classList.add("go"); });
  addEventListener("pointerup", () => box.classList.remove("down")); addEventListener("pointercancel", () => box.classList.remove("down"));
})();
