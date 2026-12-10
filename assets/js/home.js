// Homepage interactions. Structure inspired by wodniack.dev; all code our own.
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--pop-accent").trim() || "#a51c30";

  // contrast button
  const ct = document.getElementById("contrastToggle");
  if (ct) ct.addEventListener("click", () => window.toggleContrast && window.toggleContrast());

  // --- hero: random-walk "price paths" that bend away from the cursor
  const cv = document.getElementById("heroField");
  if (cv) {
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };
    const N = 40, STEPS = 140;
    // fixed random shocks per path so each line has its own character
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
    const shocks = Array.from({ length: N + 1 }, () => Array.from({ length: STEPS + 1 }, rnd));
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (t) => {
      mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08;
      ctx.clearRect(0, 0, W, H);
      const ink = "#111";
      for (let i = 0; i <= N; i++) {
        const hero = i === Math.round(N * 0.62);
        const base = H * (0.08 + 0.84 * (i / N));
        ctx.beginPath();
        let walk = 0;
        for (let k = 0; k <= STEPS; k++) {
          const x = (k / STEPS) * W;
          walk += shocks[i][k] * 2.2;
          const wave = Math.sin(k * 0.045 + t * 0.0006 + i * 0.35) * 10 + Math.sin(k * 0.013 - t * 0.0003 + i) * 16;
          let y = base + wave + walk * (hero ? 0.4 : 1) - (hero ? k * 0.35 : 0);
          const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy, R = 150;
          if (d2 < R * R * 4) { const f = Math.exp(-d2 / (2 * R * R)); y += (dy >= 0 ? 1 : -1) * f * 55; }
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = hero ? accent() : ink;
        ctx.lineWidth = hero ? 2.4 : 0.8;
        ctx.globalAlpha = hero ? 1 : 0.75;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    let raf, visible = true;
    const loop = (t) => { if (visible) draw(t); raf = requestAnimationFrame(loop); };
    resize(); addEventListener("resize", resize);
    cv.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top; });
    cv.addEventListener("pointerleave", () => { mouse.tx = mouse.ty = -1e4; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);
    if (reduce) draw(0); else raf = requestAnimationFrame(loop);
  }

  // --- ticker tapes from assets/data/tape.json (refreshed by the daily price job)
  const tapes = document.querySelectorAll("[data-tape] .h-tape-track");
  if (tapes.length) {
    fetch("/assets/data/tape.json").then((r) => r.json()).then((d) => {
      const fmt = (v) => (v > 0 ? "+" : "") + v.toFixed(Math.abs(v) < 10 ? 2 : 1) + "%";
      const items = d.rows.map((r) =>
        `<span class="tk"><b>${r.t}</b><span class="${r.w >= 0 ? "up" : "dn"}">${r.w >= 0 ? "▲" : "▼"} ${fmt(r.w)}</span> <span class="sep">wk</span> · <span class="${r.y >= 0 ? "up" : "dn"}">${fmt(r.y)}</span> <span class="sep">1y</span></span>`);
      const head = `<span class="tk"><b>WEEK ENDING ${d.asof}</b></span>`;
      const html = [head, ...items].join("");
      tapes.forEach((t, i) => { t.innerHTML = html + html; if (i % 2) t.style.animationDuration = "75s"; });
    }).catch(() => tapes.forEach((t) => t.parentElement.remove()));
  }

  // --- giant name: split into letters and slide them up
  const name = document.querySelector(".h-name");
  if (name) {
    name.querySelectorAll(".h-word").forEach((w) => {
      w.innerHTML = [...w.textContent].map((c, i) => `<span class="ch" style="transition-delay:${i * 45}ms">${c}</span>`).join("");
    });
    requestAnimationFrame(() => requestAnimationFrame(() => name.classList.add("in")));
  }

  // --- count-up numbers in the record grid
  const counters = document.querySelectorAll("[data-count]");
  const runCount = (el) => {
    const end = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length;
    const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "", t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + (end * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { runCount(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
    counters.forEach((c) => io.observe(c));
  }

  // --- WORK capsule widens as you scroll through it
  const pin = document.querySelector(".h-work-pin");
  if (pin && !reduce) {
    const onScroll = () => {
      const r = pin.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight * 0.9)));
      pin.style.setProperty("--wp", p.toFixed(3));
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  } else if (pin) pin.style.setProperty("--wp", 1);

  // --- floating preview that follows the cursor over the work index
  const prev = document.getElementById("workPreview");
  if (prev && matchMedia("(hover: hover)").matches) {
    let x = 0, y = 0, cx = 0, cy = 0, on = false;
    document.querySelectorAll(".h-index a").forEach((a) => {
      a.addEventListener("pointerenter", () => { if (a.dataset.img) { prev.src = a.dataset.img; prev.classList.add("on"); on = true; } });
      a.addEventListener("pointerleave", () => { prev.classList.remove("on"); on = false; });
    });
    addEventListener("pointermove", (e) => { x = e.clientX + 200; y = e.clientY; });
    const follow = () => { cx += (x - cx) * 0.15; cy += (y - cy) * 0.15; if (on) prev.style.left = cx + "px", prev.style.top = cy + "px"; requestAnimationFrame(follow); };
    requestAnimationFrame(follow);
  }
})();
