// Homepage interactions. Structure inspired by wodniack.dev; all code our own.
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = (v, d) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || d;
  const ACCENT = () => css("--pop-accent", "#a51c30");

  const ct = document.getElementById("contrastToggle");
  if (ct) ct.addEventListener("click", () => window.toggleContrast && window.toggleContrast());

  // ===================================================================
  // Market chart: growth of $100, ticker chips, ranges, hover, drag-to-measure
  // Data: assets/data/hero.json (weekly total returns in bp, from fetch_prices.py)
  // ===================================================================
  const box = document.getElementById("mkt");
  const heroData = fetch("/assets/data/hero.json").then((r) => r.json());
  if (box) heroData.then(initChart).catch(() => box.remove());
  heroData.then(initField).catch(() => {});

  // ===================================================================
  // Hero field: every line is a real stock's 5-year path (weekly, log scale),
  // stacked like a ridgeline. Lines bend away from the cursor; hover names the
  // stock, click opens it in the chart below. Crimson = stocks I've pitched.
  // ===================================================================
  function initField(D) {
    const cv = document.getElementById("heroField"); if (!cv) return;
    const ctx = cv.getContext("2d"), label = document.getElementById("heroLabel");
    const pitched = new Set((window.PITCHES || []).map((p) => p.t));
    const N = D.dates.length;
    // build each stock's log-level path, then scale to its own range
    const lines = Object.entries(D.series).map(([t, s]) => {
      const first = s.r.findIndex((v) => v !== null);
      let lv = 0; const path = s.r.map((v, k) => (k <= first ? 0 : (lv += Math.log(1 + (v || 0) / 1e4))));
      const live = path.slice(Math.max(0, first)), lo = Math.min(...live), hi = Math.max(...live);
      return { t, name: s.name, path, lo, hi, first, tot: Math.exp(path[N - 1] - path[Math.max(0, first)]) - 1, hot: pitched.has(t) };
    });
    // shuffle deterministically so neighbours differ
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = lines.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [lines[i], lines[j]] = [lines[j], lines[i]]; }
    let W = 0, H = 0, dpr = 1, mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 }, hoverLine = null, visible = true;
    const STEP = 2; // sample every 2nd week
    const resize = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const ys = []; // computed y arrays for hit-testing
    const draw = (time) => {
      mouse.x += (mouse.tx - mouse.x) * 0.09; mouse.y += (mouse.ty - mouse.y) * 0.09;
      ctx.clearRect(0, 0, W, H);
      const n = lines.length, band = (H * 0.8) / n, amp = Math.min(band * 7, H * 0.22);
      let best = null, bestD = hoverLine ? 26 : 18;
      lines.forEach((L, i) => {
        const base = H * 0.06 + band * (i + 0.5) + amp * 0.55;
        const pts = [];
        for (let k = Math.max(0, L.first); k < N; k += STEP) {
          const x = (k / (N - 1)) * W;
          const norm = (L.path[k] - L.lo) / Math.max(1e-6, L.hi - L.lo);
          const held = L === hoverLine; // the line you're aiming at stays still inside the bubble
          let y = base - norm * amp + (held ? 0 : Math.sin(k * 0.05 + time * 0.0005 + i * 0.4) * band * 0.18);
          const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy, R = 120;
          if (!held && d2 < R * R * 5) y += (dy >= 0 ? 1 : -1) * Math.exp(-d2 / (2 * R * R)) * 42;
          pts.push([x, y]);
          if (Math.abs(x - mouse.tx) < (W / N) * STEP) { const dd = Math.abs(y - mouse.ty) - (held ? 10 : 0); if (dd < bestD) { bestD = dd; best = L; } }
        }
        ys[i] = pts;
        const on = hoverLine === L;
        ctx.beginPath(); pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.strokeStyle = on ? "#111" : (L.hot ? ACCENT() : "#111");
        ctx.globalAlpha = on ? 1 : (L.hot ? 0.95 : (hoverLine ? 0.25 : 0.6));
        ctx.lineWidth = on ? 2.6 : (L.hot ? 2 : 0.8);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      if (best !== hoverLine) {
        hoverLine = best;
        if (best) {
          const pct = (best.tot >= 0 ? "+" : "−") + Math.abs(best.tot * 100).toFixed(0) + "%";
          label.innerHTML = `<b>${best.t}</b> ${best.name} <span class="${best.tot >= 0 ? "up" : "dn"}">${pct}</span> <em>5y · click to chart</em>`;
          label.classList.add("on");
        } else label.classList.remove("on");
        cv.style.cursor = best ? "pointer" : "crosshair";
      }
      if (label.classList.contains("on")) label.style.transform = `translate(${Math.min(mouse.tx + 16, W - label.offsetWidth - 8)}px, ${Math.max(8, mouse.ty - 36)}px)`;
    };
    const loop = (t) => { if (visible) draw(t); requestAnimationFrame(loop); };
    resize(); new ResizeObserver(resize).observe(cv);
    const pos = (e) => { const r = cv.getBoundingClientRect(); mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top; };
    cv.addEventListener("pointermove", pos);
    cv.addEventListener("pointerdown", (e) => { pos(e); if (e.pointerType === "touch") { mouse.x = mouse.tx; mouse.y = mouse.ty; } });
    cv.addEventListener("pointerleave", () => { mouse.tx = mouse.ty = -1e4; });
    cv.addEventListener("click", (e) => {
      // pick the line nearest the click right now (lines keep moving between frames)
      const r = cv.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
      let pick = hoverLine, bd = Infinity;
      if (!pick)
      ys.forEach((pts, i) => { let near = pts[0]; for (const p of pts) if (Math.abs(p[0] - cx) < Math.abs(near[0] - cx)) near = p; const d = Math.abs(near[1] - cy); if (d < bd) { bd = d; pick = lines[i]; } });
      if (!pick || !window.mktSelect) return;
      window.mktSelect(pick.t);
      const m = document.getElementById("mkt");
      if (window.lenis) window.lenis.scrollTo(m, { offset: -80 }); else m.scrollIntoView({ behavior: "smooth" });
    });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);
    if (reduce) draw(0); else requestAnimationFrame(loop);
  }

  function initChart(D) {
    const cv = document.getElementById("mktChart"), ctx = cv.getContext("2d");
    const tip = document.getElementById("mktTip"), statsEl = document.getElementById("mktStats");
    const chipsEl = box.querySelector(".mkt-chips"), rangesEl = box.querySelector(".mkt-ranges");
    const dates = D.dates.map((s) => new Date(s + "T00:00:00")), N = dates.length;
    const pitches = (window.PITCHES || []).filter((p) => D.series[p.t]);
    const tickers = Object.keys(D.series).slice(0, 14); // chips; the rest feed the hero field
    const fmtD = (d, long) => d.toLocaleDateString("en-US", long ? { month: "short", day: "numeric", year: "numeric" } : { month: "short", year: "numeric" });
    const pct = (x, dp = 1) => (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(dp) + "%";
    if (!matchMedia("(hover: hover)").matches) document.getElementById("mktHint").textContent = "Drag sideways across the chart to read any week. Crimson flags mark my pitches.";
    document.getElementById("mktAsof").textContent = "Weekly total returns through " + fmtD(dates[N - 1], true);

    let T = tickers[0], W = 0, hover = null, drag = null, measure = null;
    let w = 0, h = 0, dpr = 1, pad = { l: 12, r: 64, t: 26, b: 28 };
    let shown = null, anim = null, intro = reduce ? 1 : 0;

    const addChip = (t) => {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.t = t; b.setAttribute("role", "tab");
      b.innerHTML = t + (pitches.some((p) => p.t === t) ? '<i class="mkt-dot" title="I pitched this"></i>' : "");
      b.addEventListener("click", () => setTicker(t));
      chipsEl.appendChild(b);
    };
    tickers.forEach(addChip);

    // search: lazy-load the full universe (the optimizer's prices.json) on first use
    const form = document.getElementById("mktSearch"), input = document.getElementById("mktInput");
    let full = null;
    const loadFull = () => full || (full = fetch("/assets/data/prices.json").then((r) => r.json()).then((P) => {
      document.getElementById("mktList").innerHTML = Object.keys(P.meta).sort().map((t) => `<option value="${t}">${P.meta[t][0]}</option>`).join("");
      return P;
    }));
    if (form) {
      input.addEventListener("focus", loadFull, { once: true });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const t = input.value.trim().toUpperCase(); if (!t) return;
        if (!D.series[t]) {
          const P = await loadFull();
          if (!P.r[t]) { input.value = ""; input.placeholder = t + " isn't in the data"; return; }
          D.series[t] = { name: P.meta[t][0], r: P.r[t] }; addChip(t);
        }
        input.value = ""; input.placeholder = "Any S&P 500 ticker"; setTicker(t);
      });
    }
    rangesEl.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      rangesEl.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      W = +b.dataset.w; measure = null; retarget();
    }));

    const firstValid = (t) => D.series[t].r.findIndex((v) => v !== null);
    const startIdx = () => Math.max(W ? N - 1 - W : 0, firstValid(T), T === "SPY" ? 0 : firstValid("SPY"));
    // levels[k] = value of $100 invested at start, k = start..N-1
    const levels = (t, s) => { const out = [100]; for (let k = s + 1; k < N; k++) out.push(out[out.length - 1] * (1 + (D.series[t].r[k] || 0) / 1e4)); return out; };

    function target() {
      const s = startIdx();
      const main = levels(T, s), bench = T === "SPY" ? null : levels("SPY", s);
      let lo = Math.min(...main, ...(bench || [])), hi = Math.max(...main, ...(bench || []));
      const padY = (hi - lo) * 0.08; lo -= padY; hi += padY;
      return { s, main, bench, lo, hi };
    }

    function resample(arr, n) {
      if (!arr) return null; if (arr.length === n) return arr.slice();
      return Array.from({ length: n }, (_, i) => arr[Math.round((i / (n - 1)) * (arr.length - 1))]);
    }
    function retarget() {
      const to = target();
      if (!shown || reduce) { shown = to; draw(); stats(); return; }
      const from = { ...shown, main: resample(shown.main, to.main.length), bench: resample(shown.bench || to.bench, to.main.length) };
      anim = { from, to, t0: performance.now() };
      stats();
      requestAnimationFrame(step);
    }
    function step(now) {
      if (!anim) return;
      const p = Math.min(1, (now - anim.t0) / 550), e = 1 - Math.pow(1 - p, 3);
      const L = (a, b) => a + (b - a) * e, A = anim.from, B = anim.to;
      shown = {
        s: B.s, main: B.main.map((v, i) => L(A.main[i], v)),
        bench: B.bench ? B.bench.map((v, i) => L(A.bench ? A.bench[i] : v, v)) : null,
        lo: L(A.lo, B.lo), hi: L(A.hi, B.hi),
      };
      draw();
      if (p < 1) requestAnimationFrame(step); else { shown = B; anim = null; draw(); }
    }
    window.mktSelect = (t) => { if (!chipsEl.querySelector(`[data-t="${t}"]`)) addChip(t); setTicker(t); };
    function setTicker(t) {
      T = t; measure = null; hover = null;
      chipsEl.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
      document.getElementById("mktTicker").textContent = t;
      document.getElementById("mktName").textContent = D.series[t].name;
      retarget();
    }

    // geometry
    const X = (i) => pad.l + (i / Math.max(1, shown.main.length - 1)) * (w - pad.l - pad.r);
    const Y = (v) => pad.t + (1 - (v - shown.lo) / (shown.hi - shown.lo)) * (h - pad.t - pad.b);
    const idxAt = (px) => Math.max(0, Math.min(shown.main.length - 1, Math.round(((px - pad.l) / (w - pad.l - pad.r)) * (shown.main.length - 1))));

    function niceTicks(lo, hi, n = 4) {
      const raw = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
      const stepv = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((m) => m >= raw);
      const out = []; for (let v = Math.ceil(lo / stepv) * stepv; v <= hi; v += stepv) out.push(v); return out;
    }

    function draw() {
      if (!shown || !w) return;
      const ink = "#111", acc = ACCENT();
      ctx.clearRect(0, 0, w, h);
      ctx.font = "12px 'Times New Roman', Times, serif"; ctx.textBaseline = "middle";

      // grid + y labels
      niceTicks(shown.lo, shown.hi).forEach((v) => {
        const y = Y(v);
        ctx.strokeStyle = "#ececec"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
        ctx.fillStyle = "#888"; ctx.textAlign = "left"; ctx.fillText("$" + Math.round(v), w - pad.r + 8, y);
      });
      // x labels: each January (or each quarter on 1Y)
      ctx.textAlign = "center"; ctx.fillStyle = "#888";
      let lastM = -1;
      for (let i = 0; i < shown.main.length; i++) {
        const d = dates[shown.s + i], m = d.getMonth();
        const mark = W === 52 ? (m % 3 === 0 && m !== lastM) : (m === 0 && lastM === 11);
        if (mark) {
          const x = X(i); ctx.fillText(W === 52 ? fmtD(d) : String(d.getFullYear()), x, h - 10);
          ctx.strokeStyle = "#f3f3f3"; ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, h - pad.b); ctx.stroke();
        }
        lastM = m;
      }

      const clipW = pad.l + intro * (w - pad.l);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, clipW, h); ctx.clip();

      // measure band
      if (measure) {
        const [a, b] = [Math.min(measure.a, measure.b), Math.max(measure.a, measure.b)];
        const up = shown.main[b] >= shown.main[a];
        ctx.fillStyle = up ? "rgba(15,123,74,.08)" : "rgba(165,28,48,.08)";
        ctx.fillRect(X(a), pad.t, X(b) - X(a), h - pad.t - pad.b);
      }
      // benchmark
      if (shown.bench) {
        ctx.beginPath(); shown.bench.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
        ctx.strokeStyle = "#b5b5b5"; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
      }
      // area + line
      const g = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
      g.addColorStop(0, "rgba(165,28,48,.16)"); g.addColorStop(1, "rgba(165,28,48,0)");
      ctx.beginPath(); shown.main.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
      ctx.lineTo(X(shown.main.length - 1), h - pad.b); ctx.lineTo(X(0), h - pad.b); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); shown.main.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
      ctx.strokeStyle = acc; ctx.lineWidth = 2.2; ctx.lineJoin = "round"; ctx.stroke();
      ctx.restore();

      // last value pill
      if (intro >= 1) {
        const lv = shown.main[shown.main.length - 1], y = Y(lv);
        ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(X(shown.main.length - 1), y, 3.5, 0, 7); ctx.fill();
        roundRect(w - pad.r + 4, y - 10, pad.r - 6, 20, 3); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.fillText("$" + lv.toFixed(0), w - pad.r + 9, y + 0.5);
      }

      // pitch flags
      pitches.filter((p) => p.t === T).forEach((p) => {
        const pi = dates.findIndex((d) => d >= new Date(p.date + "T00:00:00"));
        const i = (pi < 0 ? N - 1 : pi) - shown.s; if (i < 0) return;
        const x = X(i);
        ctx.strokeStyle = acc; ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, pad.t - 8); ctx.lineTo(x, h - pad.b); ctx.stroke(); ctx.setLineDash([]);
        const label = "Pitched " + p.rec.toLowerCase() + " · " + fmtD(new Date(p.date + "T00:00:00"));
        ctx.font = "bold 12px 'Times New Roman', Times, serif";
        const tw = ctx.measureText(label).width + 14, lx = Math.min(x - 4, w - pad.r - tw);
        ctx.fillStyle = acc; roundRect(lx, pad.t - 22, tw, 18, 3); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.fillText(label, lx + 7, pad.t - 12.5);
        ctx.font = "12px 'Times New Roman', Times, serif";
        p._hit = { x0: lx, x1: lx + tw, y0: pad.t - 22, y1: pad.t - 4 };
      });

      // crosshair
      if (hover !== null && intro >= 1) {
        const x = X(hover), v = shown.main[hover], y = Y(v);
        ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, h - pad.b); ctx.stroke();
        ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#fff"; ctx.strokeStyle = ACCENT(); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.stroke();
        if (shown.bench) { ctx.fillStyle = "#999"; ctx.beginPath(); ctx.arc(x, Y(shown.bench[hover]), 3, 0, 7); ctx.fill(); }
      }
    }
    function roundRect(x, y, rw, rh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + rw, y, x + rw, y + rh, r); ctx.arcTo(x + rw, y + rh, x, y + rh, r); ctx.arcTo(x, y + rh, x, y, r); ctx.arcTo(x, y, x + rw, y, r); ctx.closePath(); }

    // statistics over [a, b] (indices into the shown window)
    function calc(a, b) {
      const s = target().s, A = s + a, B = s + b;
      const r = [], m = [], rf = [];
      for (let k = A + 1; k <= B; k++) { r.push((D.series[T].r[k] || 0) / 1e4); m.push((D.series.SPY.r[k] || 0) / 1e4); rf.push((D.rf[k] || 0) / 1e4); }
      const n = r.length; if (n < 2) return null;
      const mean = (x) => x.reduce((p, q) => p + q, 0) / x.length;
      let lvl = 1, peak = 1, mdd = 0, mk = 1;
      r.forEach((x, i) => { lvl *= 1 + x; peak = Math.max(peak, lvl); mdd = Math.min(mdd, lvl / peak - 1); mk *= 1 + m[i]; });
      const ex = r.map((x, i) => x - rf[i]), mu = mean(ex), sd = Math.sqrt(mean(r.map((x) => (x - mean(r)) ** 2)));
      const mm = mean(m), cov = mean(r.map((x, i) => (x - mean(r)) * (m[i] - mm))), vm = mean(m.map((x) => (x - mm) ** 2));
      return { tot: lvl - 1, cagr: Math.pow(lvl, 52 / n) - 1, vol: sd * Math.sqrt(52), sharpe: (mu / sd) * Math.sqrt(52), mdd, beta: cov / vm, spy: mk - 1, n, A, B };
    }
    function stats() {
      const S = target();
      const a = measure ? Math.min(measure.a, measure.b) : 0, b = measure ? Math.max(measure.a, measure.b) : S.main.length - 1;
      const c = calc(a, b); if (!c) return;
      const cell = (k, v, cls = "") => `<div><span>${k}</span><strong class="${cls}">${v}</strong></div>`;
      const span = measure ? `${fmtD(dates[c.A])} → ${fmtD(dates[c.B])}` : (W ? (W / 52) + "-year" : "Full period");
      statsEl.innerHTML =
        cell(measure ? "Measured" : "Period", span) +
        cell("Return", pct(c.tot), c.tot >= 0 ? "up" : "dn") +
        cell("Per year", pct(c.cagr), c.cagr >= 0 ? "up" : "dn") +
        cell("Volatility", (c.vol * 100).toFixed(1) + "%") +
        cell("Sharpe", c.sharpe.toFixed(2)) +
        cell("Max drawdown", pct(c.mdd), "dn") +
        (T === "SPY" ? "" : cell("Beta", c.beta.toFixed(2)) + cell("S&P 500", pct(c.spy), c.spy >= 0 ? "up" : "dn"));
    }

    function showTip(i, px, py) {
      const d = dates[shown.s + i], v = shown.main[i];
      tip.innerHTML = `<b>${fmtD(d, true)}</b><br>${T} $${v.toFixed(2)} <em class="${v >= 100 ? "up" : "dn"}">${pct(v / 100 - 1)}</em>` +
        (shown.bench ? `<br><span class="muted">S&amp;P 500 $${shown.bench[i].toFixed(2)}</span>` : "");
      tip.style.opacity = 1;
      const left = Math.min(px + 14, w - tip.offsetWidth - 4);
      tip.style.transform = `translate(${left}px, ${Math.max(4, py - tip.offsetHeight - 12)}px)`;
    }

    // pointer
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener("pointerdown", (e) => {
      const p = pos(e);
      const flag = pitches.find((f) => f.t === T && f._hit && p.x >= f._hit.x0 && p.x <= f._hit.x1 && p.y >= f._hit.y0 && p.y <= f._hit.y1);
      if (flag) { location.href = flag.url; return; }
      if (e.pointerType === "touch") return;
      drag = { a: idxAt(p.x), moved: false }; cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener("pointermove", (e) => {
      if (!shown) return;
      const p = pos(e); hover = idxAt(p.x);
      const onFlag = pitches.some((f) => f.t === T && f._hit && p.x >= f._hit.x0 && p.x <= f._hit.x1 && p.y >= f._hit.y0 && p.y <= f._hit.y1);
      cv.style.cursor = onFlag ? "pointer" : "crosshair";
      if (drag && Math.abs(hover - drag.a) > 0) { drag.moved = true; measure = { a: drag.a, b: hover }; stats(); }
      draw(); showTip(hover, X(hover), Y(shown.main[hover]));
    });
    cv.addEventListener("pointerup", () => { if (drag && !drag.moved && measure) { measure = null; stats(); } drag = null; draw(); });
    cv.addEventListener("pointerleave", () => { if (drag) return; hover = null; tip.style.opacity = 0; draw(); });
    cv.tabIndex = 0;
    cv.addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight", "Escape"].includes(e.key)) return;
      e.preventDefault();
      if (e.key === "Escape") { hover = null; measure = null; tip.style.opacity = 0; stats(); draw(); return; }
      hover = Math.max(0, Math.min(shown.main.length - 1, (hover ?? shown.main.length - 1) + (e.key === "ArrowLeft" ? -1 : 1)));
      draw(); showTip(hover, X(hover), Y(shown.main[hover]));
    });

    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight; pad.r = w < 500 ? 50 : 64;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    }
    new ResizeObserver(resize).observe(cv);
    setTicker(T); resize();
    if (!reduce) {
      const t0 = performance.now();
      const grow = (now) => { intro = Math.min(1, (now - t0) / 1400); intro = 1 - Math.pow(1 - intro, 3); draw(); if (intro < 1) requestAnimationFrame(grow); };
      requestAnimationFrame(grow);
    }
  }

  // ===================================================================
  // ticker tapes
  // ===================================================================
  const tapes = document.querySelectorAll("[data-tape] .h-tape-track");
  if (tapes.length) {
    fetch("/assets/data/tape.json").then((r) => r.json()).then((d) => {
      const fmt = (v) => (v > 0 ? "+" : "") + v.toFixed(Math.abs(v) < 10 ? 2 : 1) + "%";
      const items = d.rows.map((r) =>
        `<span class="tk"><b>${r.t}</b><span class="${r.w >= 0 ? "up" : "dn"}">${r.w >= 0 ? "▲" : "▼"} ${fmt(r.w)}</span> <span class="sep">wk</span> <span class="${r.y >= 0 ? "up" : "dn"}">${fmt(r.y)}</span> <span class="sep">1y</span></span>`);
      const html = [`<span class="tk"><b>WEEK ENDING ${d.asof}</b></span>`, ...items].join("");
      tapes.forEach((t, i) => { t.innerHTML = html + html; if (i % 2) t.style.animationDirection = "reverse"; });
    }).catch(() => tapes.forEach((t) => t.parentElement.remove()));
  }

  // ===================================================================
  // giant name: letters slide up
  // ===================================================================
  const name = document.querySelector(".h-name");
  if (name) {
    name.querySelectorAll(".h-word").forEach((wd) => {
      wd.innerHTML = [...wd.textContent].map((c, i) => `<span class="ch" style="transition-delay:${i * 40}ms">${c}</span>`).join("");
    });
    requestAnimationFrame(() => requestAnimationFrame(() => name.classList.add("in")));
  }

  // ===================================================================
  // count-up numbers
  // ===================================================================
  const runCount = (el) => {
    const end = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length;
    const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "", t0 = performance.now(), dur = 1400;
    const stepc = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = pre + (end * e).toFixed(dec) + suf; if (p < 1) requestAnimationFrame(stepc); };
    requestAnimationFrame(stepc);
  };
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { runCount(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
    document.querySelectorAll("[data-count]").forEach((c) => io.observe(c));
  }


  // ===================================================================
  // floating preview over the work index
  // ===================================================================
  const prev = document.getElementById("workPreview");
  if (prev && matchMedia("(hover: hover)").matches) {
    let x = 0, y = 0, cx = 0, cy = 0, on = false;
    document.querySelectorAll(".h-index a").forEach((a) => {
      a.addEventListener("pointerenter", () => { if (a.dataset.img) { prev.src = a.dataset.img; prev.classList.add("on"); on = true; } });
      a.addEventListener("pointerleave", () => { prev.classList.remove("on"); on = false; });
    });
    addEventListener("pointermove", (e) => { x = e.clientX + 200; y = e.clientY; });
    const follow = () => { cx += (x - cx) * 0.15; cy += (y - cy) * 0.15; if (on) { prev.style.left = cx + "px"; prev.style.top = cy + "px"; } requestAnimationFrame(follow); };
    requestAnimationFrame(follow);
  }
})();

// Tabbed sections and the Work filter
(function () {
  document.querySelectorAll("[data-tabs]").forEach((box) => {
    const tabs = [...box.querySelectorAll('[role="tab"]')];
    const show = (t, focus) => {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) t.focus();
    };
    box.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => show(document.getElementById(b.dataset.goto), true)));
    box._show = show;
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => show(t));
      t.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  });
  const bar = document.querySelector(".work-filter");
  if (bar) {
    const items = [...document.querySelectorAll(".h-index li")];
    bar.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      bar.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      const f = b.dataset.filter;
      items.forEach((li) => li.classList.toggle("is-hidden", f !== "all" && !li.dataset.kind.split(" ").includes(f)));
      if (window.lenis) window.lenis.resize && window.lenis.resize();
    }));
  }
})();

// "Experience" links open the About box on its Experience tab
(function () {
  const tab = document.getElementById("tb-work"), box = tab && tab.closest("[data-tabs]");
  if (!box) return;
  const open = () => box._show && box._show(tab);
  if (location.hash === "#experience") open();
  document.addEventListener("click", (e) => { const a = e.target.closest('a[href$="#experience"]'); if (a) open(); }, true);
  addEventListener("hashchange", () => { if (location.hash === "#experience") open(); });
})();

// Liquid reveal: the cursor paints a small liquid stroke over the photo that
// uncovers the second photo (Daniel in a Harvard hoodie), edged in crimson.
// Built for speed: strokes go straight into a low-res mask (no per-pixel
// work), the edge wobbles by varying stroke width, and the mask is scaled up
// with smoothing so the edge stays soft. It follows the cursor with no lag.
(function () {
  document.querySelectorAll("[data-liquid]").forEach((fig) => {
    const cv = fig.querySelector(".lq-top"), ctx = cv.getContext("2d");
    const img = new Image(); img.src = cv.dataset.src;
    const m = document.createElement("canvas"), mx = m.getContext("2d");
    const rim = document.createElement("canvas"), rx = rim.getContext("2d");
    const SC = 0.35, LIFE = 650;
    let W = 0, H = 0, dpr = 1, trail = [], running = false, inside = false, last = null;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5); W = fig.clientWidth; H = fig.querySelector(".lq-base").clientHeight || fig.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + "px";
      m.width = rim.width = Math.max(1, Math.round(W * SC)); m.height = rim.height = Math.max(1, Math.round(H * SC));
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
    const add = (x, y) => {
      const now = performance.now();
      if (last) { const dx = x - last[0], dy = y - last[1], n = Math.min(8, Math.floor(Math.hypot(dx, dy) / 10));
        for (let i = 1; i <= n; i++) trail.push({ x: last[0] + dx * i / (n + 1), y: last[1] + dy * i / (n + 1), t: now }); }
      trail.push({ x, y, t: now }); last = [x, y]; kick();
    };
    const paint = (c, extra, now) => {
      const base = Math.min(W, H) * 0.2 * SC;
      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
      c.lineCap = "round"; c.lineJoin = "round";
      for (let i = 1; i < trail.length; i++) {
        const p = trail[i - 1], q = trail[i], age = (now - q.t) / LIFE;
        const wob = 1 + 0.18 * Math.sin(now / 90 + i * 0.7);
        c.lineWidth = Math.max(0.5, base * Math.pow(1 - age, 0.9) * wob + extra);
        c.beginPath(); c.moveTo(p.x * SC, p.y * SC); c.lineTo(q.x * SC, q.y * SC); c.stroke();
      }
      if (inside && last) { c.beginPath(); c.arc(last[0] * SC, last[1] * SC, base * 0.62 * (1 + 0.08 * Math.sin(now / 120)) + extra / 2, 0, 7); c.fill(); }
    };
    function frame(now) {
      trail = trail.filter((p) => now - p.t < LIFE);
      mx.strokeStyle = mx.fillStyle = "#000"; paint(mx, 0, now);
      rx.strokeStyle = rx.fillStyle = "#a51c30"; paint(rx, 2.2, now);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, W, H);
      if (img.complete && img.naturalWidth) {
        const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
        ctx.globalCompositeOperation = "destination-in"; ctx.drawImage(m, 0, 0, W, H);
        ctx.globalCompositeOperation = "destination-over"; ctx.drawImage(rim, 0, 0, W, H);
        ctx.globalCompositeOperation = "source-over";
      }
      if (trail.length || inside) requestAnimationFrame(frame); else { running = false; ctx.clearRect(0, 0, W, H); }
    }
    const rel = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    fig.addEventListener("pointerenter", (e) => { inside = true; last = null; fig.classList.add("touched"); add(...rel(e)); });
    fig.addEventListener("pointermove", (e) => { inside = true; add(...rel(e)); });
    fig.addEventListener("pointerdown", (e) => { inside = true; fig.classList.add("touched"); add(...rel(e)); });
    fig.addEventListener("pointerleave", () => { inside = false; last = null; kick(); });
    fig.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") { inside = false; last = null; kick(); } });
    img.onload = size; new ResizeObserver(size).observe(fig); size();
    // a short self-demo the first time the photo scrolls into view
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting || matchMedia("(prefers-reduced-motion: reduce)").matches) return; o.disconnect();
      setTimeout(() => {
        if (fig.classList.contains("touched")) return;
        let k = 0; last = null;
        const step = () => { if (fig.classList.contains("touched")) return; const t = k / 40;
          add(W * (0.2 + 0.6 * t), H * (0.72 + 0.08 * Math.sin(t * 7)));
          if (++k <= 40) setTimeout(step, 18); else last = null; };
        step();
      }, 500);
    }, { threshold: 0.6 }).observe(fig);
  });
})();

// Page background: one continuous vertical gradient, white at the top,
// deepening grays down the page, then black from Contact. The stops sit at
// each section's real position (data-bg), so it is recomputed whenever the
// page changes height. The navbar takes the color under it.
(function () {
  const secs = [...document.querySelectorAll("section[data-bg]")]; if (secs.length < 2) return;
  const root = document.documentElement, body = document.body; root.classList.add("bgflow");
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  let stops = [];
  const build = () => {
    const y0 = scrollY;
    stops = [];
    secs.forEach((s, i) => {
      const top = s.getBoundingClientRect().top + y0, c = hex(s.dataset.bg);
      if (i === secs.length - 1) { const prev = stops[stops.length - 1].c; stops.push({ y: top - 10, c: prev }, { y: top + 56, c }); }
      else stops.push({ y: i === 0 ? 0 : top, c });
    });
    const H = Math.max(body.scrollHeight, root.scrollHeight);
    body.style.backgroundImage = `linear-gradient(to bottom, ${stops.map((t) => `rgb(${t.c.join(",")}) ${Math.round(t.y)}px`).join(", ")})`;
    body.style.backgroundSize = `100% ${H}px`; body.style.backgroundRepeat = "no-repeat";
    tint();
  };
  const at = (y) => {
    if (!stops.length) return [255, 255, 255];
    if (y <= stops[0].y) return stops[0].c;
    for (let i = 1; i < stops.length; i++) if (y <= stops[i].y) {
      const a = stops[i - 1], b = stops[i], u = (y - a.y) / Math.max(1, b.y - a.y);
      return a.c.map((x, k) => Math.round(x + (b.c[k] - x) * u));
    }
    return stops[stops.length - 1].c;
  };
  let ticking = false;
  function tint() {
    ticking = false;
    const c = at(scrollY + 30);
    root.style.setProperty("--page-bg", `rgb(${c.join(",")})`);
    root.classList.toggle("bg-dark", (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) < 120);
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(tint); } }, { passive: true });
  let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(build, 120); }).observe(body);
  addEventListener("load", build); build();
})();

// Opening screen: full-height black intro that lifts away like a curtain as
// you scroll (scroll-linked, so it never blocks). The crimson line is EVR's
// real five-year path from hero.json.
(function () {
  const L = document.getElementById("landing"); if (!L) return;
  const inner = L.querySelector(".ld-inner"), root = document.documentElement;
  root.classList.add("has-landing");
  fetch("/assets/data/hero.json").then((r) => r.json()).then((D) => {
    const s = D.series.EVR || Object.values(D.series)[0]; let v = 0; const pts = [];
    s.r.forEach((x, k) => { v += Math.log(1 + (x || 0) / 1e4); pts.push(v); });
    const lo = Math.min(...pts), hi = Math.max(...pts);
    const d = pts.map((y, k) => `${k ? "L" : "M"}${(k / (pts.length - 1) * 1000).toFixed(1)},${(200 - (y - lo) / (hi - lo) * 180).toFixed(1)}`).join("");
    const path = document.getElementById("ldPath"); path.setAttribute("d", d);
    const len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
    requestAnimationFrame(() => { path.style.transition = "stroke-dashoffset 2.4s cubic-bezier(.3,.7,.2,1) .5s"; path.style.strokeDashoffset = 0; });
    const tot = Math.exp(pts[pts.length - 1] - pts[0]) - 1;
    document.getElementById("ldTag").textContent = `EVR, five years: ${tot >= 0 ? "+" : "−"}${Math.abs(tot * 100).toFixed(0)}%`;
  }).catch(() => {});
  const cue = document.getElementById("ldCue");
  cue.addEventListener("click", () => { const t = document.getElementById("top"); if (window.lenis) window.lenis.scrollTo(t); else t.scrollIntoView({ behavior: "smooth" }); });
  let ticking = false;
  const update = () => {
    ticking = false;
    const p = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.85)));
    L.style.clipPath = `inset(0 0 ${(p * 100).toFixed(2)}% 0)`;
    inner.style.transform = `translateY(${(-p * 18).toFixed(2)}vh) scale(${(1 - p * 0.06).toFixed(3)})`;
    inner.style.opacity = (1 - p * 1.3).toFixed(3);
    L.style.visibility = p >= 1 ? "hidden" : "visible";
    root.classList.toggle("landing-on", p < 0.92);
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update); update();
})();
