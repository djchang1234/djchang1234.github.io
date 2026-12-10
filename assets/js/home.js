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
  // Hero field: every line is one real stock's 5-year path (weekly, log
  // scale), stacked like a ridgeline and labeled with its ticker at the right.
  // The lines plot themselves in on load; hover shows a crosshair with the
  // date and that stock's return to that week; click charts it below.
  // Crimson = stocks I've pitched. No smoothing or decoration: data only.
  // ===================================================================
  function initField(D) {
    const cv = document.getElementById("heroField"); if (!cv) return;
    const ctx = cv.getContext("2d"), label = document.getElementById("heroLabel");
    const pitched = new Set((window.PITCHES || []).map((p) => p.t));
    const N = D.dates.length, dates = D.dates.map((s) => new Date(s + "T00:00:00"));
    const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    const lines = Object.entries(D.series).map(([t, s]) => {
      const first = Math.max(0, s.r.findIndex((v) => v !== null));
      let lv = 0; const path = s.r.map((v, k) => (k <= first ? 0 : (lv += Math.log(1 + (v || 0) / 1e4))));
      const live = path.slice(first), lo = Math.min(...live), hi = Math.max(...live);
      return { t, name: s.name, path, lo, hi, first, hot: pitched.has(t) };
    });
    // order by 5-year return so the ridgeline reads best (top) to worst (bottom)
    lines.sort((a, b) => (b.path[N - 1] - b.path[b.first]) - (a.path[N - 1] - a.path[a.first]));
    const yearIdx = []; dates.forEach((d, k) => { if (k && d.getFullYear() !== dates[k - 1].getFullYear()) yearIdx.push(k); });

    let W = 0, H = 0, dpr = 1, gutter = 0, top = 0, band = 0, amp = 0;
    let pressed = null, hoverK = null, hoverY = null, hoverLine = null, prog = reduce ? 1 : 0, t0 = null, dirty = true;
    const geo = [];
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gutter = W < 640 ? 8 : 58; top = 26;
      band = (H - top - 40) / lines.length; amp = Math.min(band * 6, H * 0.2);
      lines.forEach((L, i) => {
        const base = top + amp + band * i;
        geo[i] = L.path.map((v, k) => k < L.first ? null : base - ((v - L.lo) / Math.max(1e-6, L.hi - L.lo)) * amp);
      });
      dirty = true;
    };
    const X = (k) => (k / (N - 1)) * (W - gutter);

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const kMax = Math.round(prog * (N - 1));
      // year grid
      ctx.font = "11px 'Times New Roman', serif"; ctx.textBaseline = "top"; ctx.fillStyle = "#888"; ctx.strokeStyle = "#000"; ctx.globalAlpha = 0.08; ctx.lineWidth = 1;
      yearIdx.forEach((k) => { ctx.beginPath(); ctx.moveTo(X(k) + 0.5, top - 6); ctx.lineTo(X(k) + 0.5, H - 30); ctx.stroke(); });
      ctx.globalAlpha = 1; yearIdx.forEach((k) => ctx.fillText(dates[k].getFullYear(), X(k) + 4, 8));
      // lines
      const ends = [];
      lines.forEach((L, i) => {
        const g = geo[i]; if (!g || L.first > kMax) return;
        const on = hoverLine === L;
        ctx.beginPath();
        for (let k = L.first; k <= kMax; k++) k === L.first ? ctx.moveTo(X(k), g[k]) : ctx.lineTo(X(k), g[k]);
        ctx.strokeStyle = L.hot && !on ? ACCENT() : "#111";
        ctx.globalAlpha = on ? 1 : L.hot ? 0.95 : hoverLine ? 0.18 : 0.55;
        ctx.lineWidth = on ? 2.4 : L.hot ? 1.8 : 0.75;
        ctx.stroke();
        ends.push({ L, y: g[kMax], on });
      });
      ctx.globalAlpha = 1;
      // ticker labels in the right gutter, nudged apart so they never overlap
      if (gutter > 20) {
        ctx.font = "9px 'Times New Roman', serif"; ctx.textBaseline = "middle";
        ends.sort((a, b) => a.y - b.y);
        let last = -1e9;
        ends.forEach((e) => {
          const must = e.on || e.L.hot, y = Math.max(e.y, last + 9.5);
          if (y - e.y > 14 && !must) return;
          last = y;
          ctx.fillStyle = e.on ? "#111" : e.L.hot ? ACCENT() : "#777";
          ctx.font = (e.on || e.L.hot ? "bold " : "") + "9px 'Times New Roman', serif";
          ctx.fillText(e.L.t, X(kMax) + 6, y);
        });
      }
      // playhead during the draw-in, crosshair on hover
      const k = hoverK !== null ? hoverK : (prog < 1 ? kMax : null);
      if (k !== null) {
        ctx.strokeStyle = "#111"; ctx.globalAlpha = 0.5; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(X(k) + 0.5, top - 6); ctx.lineTo(X(k) + 0.5, H - 30); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        const txt = fmt(dates[k]); ctx.font = "bold 11px 'Times New Roman', serif"; ctx.textBaseline = "top";
        const tw = ctx.measureText(txt).width, tx = Math.min(Math.max(2, X(k) - tw / 2 - 4), W - gutter - tw - 8);
        ctx.fillStyle = "#111"; ctx.fillRect(tx, 6, tw + 8, 16); ctx.fillStyle = "#fff"; ctx.fillText(txt, tx + 4, 8);
        if (hoverLine) { const i = lines.indexOf(hoverLine), y = geo[i][k]; if (y != null) { ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(X(k), y, 3.5, 0, 7); ctx.fill(); } }
      }
      if (pressed) { // ripple where the line was pressed
        const u = (performance.now() - pressed.t) / 450;
        if (u < 1) { ctx.strokeStyle = ACCENT(); ctx.globalAlpha = 1 - u; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pressed.x, pressed.y, 6 + u * 34, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; dirty = true; }
        else pressed = null;
      }
    };

    const pick = (mx, my, cap = 22) => {
      const k = Math.max(0, Math.min(N - 1, Math.round((Math.min(mx, W - gutter) / (W - gutter)) * (N - 1))));
      let best = null, bd = cap;
      lines.forEach((L, i) => { const y = geo[i][k]; if (y != null && Math.abs(y - my) < bd) { bd = Math.abs(y - my); best = L; } });
      return { k, best };
    };
    const setHover = (mx, my) => {
      if (mx > W - gutter) mx = W - gutter;
      const { k, best } = pick(mx, my);
      hoverK = k; hoverY = my; dirty = true;
      if (best !== hoverLine || best) {
        hoverLine = best;
        if (best) {
          const r = Math.exp(best.path[k] - best.path[best.first]) - 1, since = fmt(dates[best.first]);
          const pct = (r >= 0 ? "+" : "−") + Math.abs(r * 100).toFixed(0) + "%";
          label.innerHTML = `<b>${best.t}</b> ${best.name} <span class="${r >= 0 ? "up" : "dn"}">${pct}</span> <em>${since} → ${fmt(dates[k])} · click to chart</em>`;
          label.classList.add("on");
          label.style.transform = `translate(${Math.min(mx + 16, W - label.offsetWidth - 8)}px, ${Math.max(28, my - 38)}px)`;
        } else label.classList.remove("on");
        cv.style.cursor = "pointer";
      }
    };
    const rel = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener("pointermove", (e) => setHover(...rel(e)));
    cv.addEventListener("pointerdown", (e) => setHover(...rel(e)));
    cv.addEventListener("pointerleave", () => { hoverK = hoverLine = null; label.classList.remove("on"); dirty = true; });
    cv.addEventListener("click", (e) => {
      // any click counts: take the nearest line, flash it, then chart it
      const [cx, cy] = rel(e), { k, best } = pick(cx, cy, Infinity);
      if (!best || !window.mktSelect) return;
      hoverLine = best; hoverK = k; pressed = { x: X(k), y: geo[lines.indexOf(best)][k] ?? cy, t: performance.now() }; dirty = true;
      window.mktSelect(best.t);
      setTimeout(() => {
        const m = document.getElementById("mkt");
        if (window.lenis) window.lenis.scrollTo(m, { offset: -80 }); else m.scrollIntoView({ behavior: "smooth" });
      }, 380);
    });
    resize(); new ResizeObserver(resize).observe(cv);
    const loop = (t) => {
      if (prog < 1) { if (t0 === null) t0 = t; const u = Math.min(1, (t - t0) / 3200); prog = 1 - Math.pow(1 - u, 2); dirty = true; }
      if (dirty) { draw(); dirty = false; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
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
  // WORK capsule widens with scroll
  // ===================================================================
  const pin = document.querySelector(".h-work-pin");
  if (pin && !reduce) {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        const r = pin.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight * 0.9)));
        pin.style.setProperty("--wp", p.toFixed(3)); ticking = false;
      });
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  } else if (pin) pin.style.setProperty("--wp", 1);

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

// Liquid reveal: a gooey blob follows the cursor and uncovers the second photo.
// The blob is drawn into a small mask, thresholded (that is what makes the
// edges merge like liquid), then scaled up as an alpha mask over the photo.
(function () {
  document.querySelectorAll("[data-liquid]").forEach((fig) => {
    const cv = fig.querySelector(".lq-top"), ctx = cv.getContext("2d");
    const img = new Image(); img.src = cv.dataset.src;
    const m = document.createElement("canvas"), mx = m.getContext("2d", { willReadFrequently: true });
    const SC = 0.25; let W = 0, H = 0, dpr = 1, pts = [], running = false, last = null, idleT = 0;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = fig.clientWidth; H = fig.querySelector(".lq-base").clientHeight || fig.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + "px";
      m.width = Math.max(1, Math.round(W * SC)); m.height = Math.max(1, Math.round(H * SC));
    };
    const add = (x, y, boost) => {
      if (last) { const dx = x - last[0], dy = y - last[1], d = Math.hypot(dx, dy), n = Math.min(6, Math.floor(d / 14));
        for (let i = 1; i <= n; i++) pts.push({ x: last[0] + dx * i / (n + 1), y: last[1] + dy * i / (n + 1), t: performance.now(), r: 0.9 }); }
      pts.push({ x, y, t: performance.now(), r: boost || 1 }); last = [x, y];
      if (!running) { running = true; requestAnimationFrame(frame); }
    };
    const R = () => Math.max(60, Math.min(W, H) * 0.23), LIFE = 1700;
    let inside = false, head = null, target = null;
    const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
    function frame(now) {
      // the head eases toward the cursor like a spring, leaving a trail of drops behind it
      if (inside && target) {
        if (!head) head = { x: target[0], y: target[1], vx: 0, vy: 0 };
        head.vx = head.vx * 0.72 + (target[0] - head.x) * 0.09; head.vy = head.vy * 0.72 + (target[1] - head.y) * 0.09;
        head.x += head.vx; head.y += head.vy;
        const sp = Math.hypot(head.vx, head.vy);
        pts.push({ x: head.x, y: head.y, t: now, r: 1.05 + Math.min(0.35, sp / 60) });
      }
      pts = pts.filter((p) => now - p.t < LIFE);
      mx.clearRect(0, 0, m.width, m.height);
      pts.forEach((p, i) => {
        const age = (now - p.t) / LIFE, grow = Math.min(1, (now - p.t) / 160);
        const r = R() * SC * p.r * grow * (1 - age * age) * (1 + 0.12 * Math.sin(now / 180 + i));
        if (r <= 0.5) return;
        const g = mx.createRadialGradient(p.x * SC, p.y * SC, 0, p.x * SC, p.y * SC, r);
        g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
        mx.fillStyle = g; mx.beginPath(); mx.arc(p.x * SC, p.y * SC, r, 0, 7); mx.fill();
      });
      const id = mx.getImageData(0, 0, m.width, m.height), a = id.data;
      for (let i = 3; i < a.length; i += 4) { const v = a[i] / 255; a[i] = v < 0.32 ? 0 : v > 0.4 ? 255 : ((v - 0.32) / 0.08) * 255; }
      mx.putImageData(id, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, W, H);
      if (img.complete && img.naturalWidth) {
        const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
        ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
        ctx.globalCompositeOperation = "destination-in"; ctx.imageSmoothingEnabled = true; ctx.drawImage(m, 0, 0, W, H);
      }
      if (pts.length > 240) pts.splice(0, pts.length - 240);
      if (pts.length || inside) requestAnimationFrame(frame); else { running = false; ctx.clearRect(0, 0, W, H); }
    }
    const rel = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    fig.addEventListener("pointerenter", (e) => { inside = true; target = rel(e); head = null; fig.classList.add("touched"); kick(); });
    fig.addEventListener("pointermove", (e) => { inside = true; target = rel(e); kick(); });
    fig.addEventListener("pointerdown", (e) => { inside = true; target = rel(e); last = null; add(...target, 1.6); fig.classList.add("touched"); kick(); });
    fig.addEventListener("pointerleave", () => { inside = false; head = null; last = null; });
    fig.addEventListener("pointerup", (e) => { if (e.pointerType === "touch") { inside = false; head = null; } });
    img.onload = size; new ResizeObserver(size).observe(fig); size();
    // a short self-demo the first time the photo scrolls into view
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting || matchMedia("(prefers-reduced-motion: reduce)").matches) return; o.disconnect();
      let k = 0; const demo = () => { if (fig.classList.contains("touched") || k > 40) return; const t = k / 40;
        add(W * (0.25 + 0.5 * t), H * (0.45 + 0.18 * Math.sin(t * 6.3))); k++; setTimeout(demo, 30); };
      setTimeout(() => { last = null; demo(); }, 600);
    }, { threshold: 0.6 }).observe(fig);
  });
})();
