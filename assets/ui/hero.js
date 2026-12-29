/* The hero: a full figure of Rojin on her own model sheet. She waves, breathes, blinks and reacts:
   point at the name, the menu or a, b, c, or click her. Drawings: assets/guide/full/*.webp.
   Under reduced motion she only changes pose. */
(() => {
  const RT = window.RT, stage = document.querySelector(".me"); if (!RT || !stage) return;
  const { $, $$, reduce, fine } = RT, root = document.documentElement;
  const btn = $(".me-btn", stage), fig = $(".me-fig", stage), say = $(".me-say", stage), curve = $(".me-curve", stage), ball = $(".me-ball", stage), keys = $$(".me-key button", stage);
  const base = $("img", fig).src.replace(/stand\.webp.*$/, ""), ver = ($("img", fig).src.match(/\?.*$/) || [""])[0];
  const img = { stand: $("img", fig) }, T = JSON.parse($("#me-lines").textContent);
  const fa = () => root.lang === "fa";
  let cur = "stand", seen = true, busy = 0, tBack = 0, tSay = 0, pokes = 0, moved = performance.now(), sleeping = false;

  /* ---------- poses ---------- */
  function play(c) { fig.classList.remove("pop", "jump", "land", "hello"); if (reduce() || !c) return; void fig.offsetWidth; fig.classList.add(c); }
  function pose(n, how = "pop") {
    if (!img[n]) n = "stand"; if (n === cur) return;
    img[cur].classList.remove("on"); img[n].classList.add("on"); cur = n; stage.dataset.pose = n; play(how);
  }
  const back = (ms) => { clearTimeout(tBack); tBack = setTimeout(() => { if (performance.now() < busy) return back(busy - performance.now() + 20); act(""); pose("stand"); }, ms); };
  const speak = (k, live) => {
    const t = T[k]; if (!t) return; clearTimeout(tSay);
    say.setAttribute("aria-live", live ? "polite" : "off"); say.dataset.k = k; say.textContent = t[fa() ? 1 : 0];
    if (fa()) say.dataset.proof = "fa"; else delete say.dataset.proof;
    stage.classList.add("talk"); tSay = setTimeout(() => stage.classList.remove("talk"), 2600 + t[0].length * 45);
  };
  const quiet = () => { clearTimeout(tSay); stage.classList.remove("talk"); };

  /* ---------- the three props ---------- */
  const len = curve.getTotalLength(), at = (t) => { const p = curve.getPointAtLength(len * t); ball.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); };
  let run = 0; at(1);
  function roll() { // the ball travels the curve with the easing the curve describes
    const id = ++run, t0 = performance.now(), D = 1500; if (reduce()) return at(1);
    curve.classList.remove("draw"); void curve.getBoundingClientRect(); curve.classList.add("draw");
    const step = (now) => { if (id !== run) return; const k = Math.min(1, (now - t0) / D), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; at(e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const ACT = { a: "show", b: "up", c: "sketch" };
  function act(k) {
    if ((stage.dataset.act || "") === k) return; stage.dataset.act = k;
    keys.forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === k ? "true" : "false"));
    if (k === "c") roll();
  }
  function show(k, ms, live) { sleeping = false; act(k); pose(ACT[k]); speak(k, live); back(ms); }
  keys.forEach((b) => {
    const k = b.dataset.k;
    if (fine) { b.addEventListener("pointerenter", () => show(k, 6000)); b.addEventListener("pointerleave", () => { back(450); quiet(); }); }
    b.addEventListener("focus", () => { if (b.matches(":focus-visible")) show(k, 6000); });
    b.addEventListener("blur", () => back(300));
    b.addEventListener("click", () => { if (k === "c") roll(); show(k, 4800, true); });
  });

  /* ---------- clicking her ---------- */
  btn.addEventListener("click", () => {
    const n = pokes++ % 3; act(""); sleeping = false; busy = performance.now() + 900;
    if (n === 2) { pose("sketch"); speak("p3", true); busy = 0; return back(3200); }
    pose("hop", "jump"); speak(n ? "p2" : "p1", true);
    setTimeout(() => { pose("laugh", "land"); back(1900); }, reduce() ? 900 : 560);
  });

  /* ---------- noticing what the visitor points at ---------- */
  const spot = (t) => !t.closest ? "" : t.closest(".hero-name, .hero-say") ? "show" : t.closest(".hdr") ? "up" : t.closest(".hero a[href^='mailto']") ? "wave" : "";
  let last = "";
  if (fine) {
    document.addEventListener("pointerover", (e) => {
      if (e.pointerType === "touch" || !seen || performance.now() < busy || e.target.closest && e.target.closest(".me-key, .me-btn")) return;
      const s = spot(e.target); if (s === last) return; last = s;
      if (s) { clearTimeout(tBack); act(""); pose(s, s === "wave" ? "hello" : "pop"); } else if (cur !== "stand") back(320);
    });
    let q = false;
    addEventListener("pointermove", (e) => {
      moved = performance.now(); if (sleeping) { sleeping = false; back(250); }
      if (q || !seen || reduce()) return; q = true;
      requestAnimationFrame(() => {
        q = false; const r = stage.getBoundingClientRect(), f = root.dir === "rtl" ? -1 : 1;
        const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (innerWidth * .6))), y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / innerHeight));
        stage.style.setProperty("--px", (x * f).toFixed(3)); stage.style.setProperty("--py", y.toFixed(3));
      });
    }, { passive: true });
  }

  /* ---------- small life: blinking, and drawing when nobody is around ---------- */
  (function blink() {
    setTimeout(() => {
      if (seen && !document.hidden && !reduce() && cur === "stand" && img.blink) { img.stand.classList.remove("on"); img.blink.classList.add("on"); setTimeout(() => { img.blink.classList.remove("on"); if (cur === "stand") img.stand.classList.add("on"); }, 130); }
      if (seen && !reduce() && !sleeping && cur === "stand" && performance.now() - moved > 14000) { sleeping = true; act("c"); pose("sketch"); back(7000); moved = performance.now(); }
      blink();
    }, 2400 + Math.random() * 3000);
  })();
  new IntersectionObserver(([e]) => { seen = e.intersectionRatio >= .15; }, { threshold: [0, .15] }).observe(stage);
  document.addEventListener("rt:lang", () => { if (stage.classList.contains("talk")) speak(say.dataset.k); if (seen && img.wave) { pose("wave", "hello"); back(1600); } });

  /* ---------- the other poses arrive after the page, then she says hello ---------- */
  const start = async () => {
    await Promise.all(["blink", "wave", "show", "hop", "laugh", "sketch", "up"].map(async (n) => {
      const i = new Image(); i.src = base + n + ".webp" + ver; i.alt = ""; i.width = 450; i.height = 996; i.draggable = false;
      try { await i.decode(); fig.append(i); img[n] = i; } catch (e) {}
    }));
    stage.dataset.ready = ""; if (cur !== "stand" || performance.now() < busy) return;
    pose("wave", "hello"); speak(fine ? "hi" : "tap"); back(2400);
  };
  const soon = () => setTimeout(start, 250);
  if (document.readyState === "complete") soon(); else addEventListener("load", soon);
})();
