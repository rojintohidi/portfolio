/* Home page, below the hero: the small posters that wake up when pointed at, the real/drawn portrait,
   and the figure beside the email address. Still under reduced motion. */
(() => {
  const RT = window.RT; if (!RT) return;
  const { $, $$, reduce } = RT;

  /* small posters: their drawings only move while pointed at or focused */
  $$(".idx .mini").forEach((a) => {
    const p = $(".hov", a); if (!p) return;
    const on = () => p.classList.add("play"), off = () => p.classList.remove("play");
    a.addEventListener("pointerenter", on); a.addEventListener("pointerleave", off); a.addEventListener("focus", on); a.addEventListener("blur", off);
  });

  /* one portrait, two versions: the line starts on the drawing and sweeps across to the real one */
  const ab = $(".poster.ab"), range = ab && $(".ab-r", ab);
  if (ab) {
    let raf = 0, touched = false;
    const set = (v) => ab.style.setProperty("--cut", v + "%");
    range.addEventListener("input", () => { touched = true; cancelAnimationFrame(raf); set(range.value); });
    const sweep = () => {
      const t0 = performance.now(), a = 7, b = 93, ms = 1700, e = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const run = (n) => { if (touched) return; const t = Math.min(1, (n - t0) / ms); set((a + (b - a) * e(t)).toFixed(2)); if (t < 1) raf = requestAnimationFrame(run); };
      raf = requestAnimationFrame(run);
    };
    if (!reduce() && "IntersectionObserver" in window) {
      set(7);
      const go = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; go.disconnect(); setTimeout(sweep, 450); }, { threshold: .35 });
      go.observe(ab);
    }
  }

  /* contact: she says one line when the section arrives, and laughs when you reach for the address */
  const c = $(".c-fig"), mail = $(".big-mail");
  if (c && mail) {
    const me = $(".c-me", c), im = Object.fromEntries($$("img", me).map((i) => [i.dataset.p, i]));
    let cur = "wave", t = 0;
    const pose = (n) => { if (n === cur) return; im[cur].classList.remove("on"); im[n].classList.add("on"); cur = n; me.classList.remove("pop"); if (!reduce()) { void me.offsetWidth; me.classList.add("pop"); } };
    const say = (ms) => { clearTimeout(t); c.classList.add("talk"); if (ms) t = setTimeout(() => c.classList.remove("talk"), ms); };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) say(5200); else { clearTimeout(t); c.classList.remove("talk"); } }, { threshold: .55 }).observe(c);
    const near = () => { pose("laugh"); say(0); }, far = () => { pose("wave"); say(1400); };
    mail.addEventListener("pointerenter", near); mail.addEventListener("pointerleave", far); mail.addEventListener("focus", near); mail.addEventListener("blur", far);
  }
})();
