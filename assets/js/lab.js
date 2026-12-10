// Homepage "Lab": small interactive pieces built on the same weekly data as
// the hero (assets/data/hero.json: weekly total returns in basis points).
// Market map, Noise machine, Since the pitch, Risk cloud (3D). All our own code.
(function () {
  const lab = document.getElementById("lab"); if (!lab) return;
  const css = (v, d) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || d;
  const ACC = () => css("--pop-accent", "#a51c30"), UP = "#0f7b4a";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pct = (x, dp = 1) => (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(dp) + "%";
  const fmtD = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const chart = (t) => {
    if (!window.mktSelect) return; window.mktSelect(t);
    const m = document.getElementById("mkt");
    if (window.lenis) window.lenis.scrollTo(m, { offset: -80 }); else m.scrollIntoView({ behavior: "smooth" });
  };
  const sizeCanvas = (cv) => {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; const ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W, H };
  };
  const pitched = new Set((window.PITCHES || []).map((p) => p.t));

  fetch("/assets/data/hero.json").then((r) => r.json()).then((D) => {
    const N = D.dates.length, dates = D.dates.map((s) => new Date(s + "T00:00:00"));
    const T = Object.keys(D.series);
    const ret = (t, from) => { let v = 1; for (let k = Math.max(from, 1); k < N; k++) { const x = D.series[t].r[k]; if (x !== null) v *= 1 + x / 1e4; } return v - 1; };
    initMap(); initNoise(); initSince(); initCloud();

    // ---------------- Market map ----------------
    function initMap() {
      const grid = document.getElementById("mapGrid"), note = document.getElementById("mapNote");
      const seg = lab.querySelector("[data-map-range]");
      const render = (w) => {
        const from = w ? N - 1 - w : 0;
        const rows = T.map((t) => ({ t, name: D.series[t].name, r: ret(t, from) })).sort((a, b) => b.r - a.r);
        const max = Math.max(...rows.map((x) => Math.abs(x.r))) || 1;
        grid.innerHTML = rows.map((x, i) => {
          const a = Math.pow(Math.min(1, Math.abs(x.r) / max), 0.6);
          const bg = x.r >= 0 ? `rgba(15,123,74,${0.12 + a * 0.85})` : `rgba(165,28,48,${0.12 + a * 0.85})`;
          const ink = a > 0.45 ? "#fff" : "#111";
          return `<button style="--bg:${bg};--ink:${ink};--i:${i}" title="${x.name}" data-t="${x.t}" class="${pitched.has(x.t) ? "hot" : ""}"><b>${x.t}</b><span>${pct(x.r, 0)}</span></button>`;
        }).join("");
        const up = rows.filter((x) => x.r > 0).length;
        note.textContent = `${up} of ${rows.length} rose · best ${rows[0].t} ${pct(rows[0].r, 0)} · worst ${rows[rows.length - 1].t} ${pct(rows[rows.length - 1].r, 0)} · through ${fmtD(dates[N - 1])}`;
      };
      seg.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        seg.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); render(+b.dataset.w);
      }));
      grid.addEventListener("click", (e) => { const b = e.target.closest("button[data-t]"); if (b) chart(b.dataset.t); });
      render(52);
    }

    // ---------------- Noise machine ----------------
    function initNoise() {
      const cv = document.getElementById("noiseCv"), stats = document.getElementById("noiseStats"), btn = document.getElementById("noiseRun");
      const LO = -4.5, HI = 4.5, BW = 0.25, NB = Math.round((HI - LO) / BW);
      let drops = [], best = null, t0 = 0, anim = false, ran = 0;
      const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
      const run = () => {
        drops = []; best = null; ran++;
        for (let s = 0; s < 240; s++) {
          let sum = 0, sq = 0, eq = [1]; const n = 240;
          for (let m = 0; m < n; m++) { const r = 0.04 * gauss(); sum += r; sq += r * r; eq.push(eq[eq.length - 1] * (1 + r)); }
          const mean = sum / n, sd = Math.sqrt(sq / n - mean * mean), t = mean / (sd / Math.sqrt(n));
          drops.push({ t, delay: s * 9 + Math.random() * 60 });
          if (!best || t > best.t) best = { t, eq };
        }
        const c2 = drops.filter((d) => Math.abs(d.t) > 2).length, c3 = drops.filter((d) => d.t > 3).length;
        stats.innerHTML = `<div><dt>|t| above 2</dt><dd>${c2} <small>of 240 (expect about 11)</small></dd></div><div><dt>t above 3</dt><dd>${c3} <small>(expect about 0)</small></dd></div><div><dt>Luckiest one</dt><dd>t = ${best.t.toFixed(2)} <small>pure noise</small></dd></div>`;
        btn.textContent = "Run again"; t0 = performance.now(); if (!anim) { anim = true; requestAnimationFrame(draw); }
      };
      function draw(now) {
        const { ctx, W, H } = sizeCanvas(cv); ctx.clearRect(0, 0, W, H);
        const padL = 10, padB = 26, plotH = H - padB - 10, x = (t) => padL + ((t - LO) / (HI - LO)) * (W - 2 * padL);
        const counts = new Array(NB).fill(0), el = reduce ? 1e9 : now - t0;
        // axis and bars
        ctx.strokeStyle = "#111"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(padL, H - padB + .5); ctx.lineTo(W - padL, H - padB + .5); ctx.stroke();
        ctx.fillStyle = "#888"; ctx.font = "11px 'Times New Roman', serif"; ctx.textAlign = "center";
        for (let t = -4; t <= 4; t += 1) ctx.fillText(t, x(t), H - 8);
        const cell = Math.max(3, Math.min(9, (W - 2 * padL) / NB - 2)), rowH = cell + 1.5;
        let done = true;
        drops.forEach((d) => {
          const b = Math.max(0, Math.min(NB - 1, Math.floor((d.t - LO) / BW)));
          const u = Math.max(0, Math.min(1, (el - d.delay) / 380)); if (u < 1) done = false; if (u <= 0) return;
          const yEnd = H - padB - 3 - counts[b] * rowH - cell / 2; counts[b]++;
          const y = 10 + (yEnd - 10) * (1 - Math.pow(1 - u, 3));
          const cx = x(LO + (b + 0.5) * BW);
          ctx.fillStyle = d.t > 3 ? ACC() : Math.abs(d.t) > 2 ? "#111" : "#bdbdbd";
          ctx.fillRect(cx - cell / 2, y - cell / 2, cell, cell);
        });
        // thresholds
        [[2, "#111", "t = 2"], [-2, "#111", ""], [3, ACC(), "t = 3"]].forEach(([t, c, lab]) => {
          ctx.strokeStyle = c; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x(t) + .5, 8); ctx.lineTo(x(t) + .5, H - padB); ctx.stroke(); ctx.setLineDash([]);
          if (lab) { ctx.fillStyle = c; ctx.textAlign = "left"; ctx.fillText(lab, x(t) + 4, 18); }
        });
        // inset: the luckiest strategy's equity curve
        if (best && el > 240 * 9) {
          const iw = Math.min(220, W * 0.32), ih = 70, ix = padL + 6, iy = 10;
          ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.fillRect(ix, iy, iw, ih + 18); ctx.strokeStyle = "#111"; ctx.strokeRect(ix + .5, iy + .5, iw, ih + 18);
          const e = best.eq, lo = Math.min(...e), hi = Math.max(...e);
          ctx.beginPath(); e.forEach((v, i) => { const px = ix + 6 + (i / (e.length - 1)) * (iw - 12), py = iy + 6 + (1 - (v - lo) / (hi - lo || 1)) * (ih - 6); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
          ctx.strokeStyle = ACC(); ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = "#111"; ctx.textAlign = "left"; ctx.font = "italic 11px 'Times New Roman', serif"; ctx.fillText("the luckiest coin flipper, 20 years", ix + 6, iy + ih + 13);
        }
        if (!done) requestAnimationFrame(draw); else anim = false;
      }
      btn.addEventListener("click", run);
      // run once the first time the tab is opened
      document.getElementById("tb-noise").addEventListener("click", () => { if (!ran) setTimeout(run, 150); });
      new ResizeObserver(() => { if (!anim && drops.length) requestAnimationFrame(draw); }).observe(cv);
    }

    // ---------------- Since the pitch ----------------
    function initSince() {
      const box = document.getElementById("sinceBox"), note = document.getElementById("sinceNote");
      const P = (window.PITCHES || []).filter((p) => D.series[p.t] && p.date);
      if (!P.length) { box.textContent = "No published pitches in the data yet."; return; }
      const rows = P.map((p) => {
        const d = new Date(p.date + "T00:00:00"); let k = dates.findIndex((x) => x >= d); if (k < 0) k = N - 1;
        const r = ret(p.t, k + 1), s = ret("SPY", k + 1), up = parseFloat(String(p.upside).replace(/[^0-9.\-]/g, "")) / 100;
        return { ...p, r, s, up: isFinite(up) ? up : null, weeks: N - 1 - k };
      });
      const max = Math.max(...rows.map((x) => Math.max(Math.abs(x.r), Math.abs(x.s), x.up || 0))) * 1.08;
      const pos = (v) => 50 + (v / max) * 50;
      box.innerHTML = rows.map((x) => `
        <a class="since-row" href="${x.url}">
          <div class="since-name"><strong>${x.t}</strong> ${x.company || ""}<span>${x.rec} · pitched ${fmtD(new Date(x.date + "T00:00:00"))} at ${x.price} · ${x.weeks} weeks</span></div>
          <div class="since-track">
            <i class="zero"></i>
            ${x.up !== null ? `<i class="goal" style="left:${pos(x.up)}%"><em>target ${pct(x.up, 0)}</em></i>` : ""}
            <b class="bar me ${x.r >= 0 ? "up" : "dn"}" style="--from:${Math.min(50, pos(x.r))}%;--w:${Math.abs(pos(x.r) - 50)}%"><em>${pct(x.r)}</em></b>
            <b class="bar spx" style="--from:${Math.min(50, pos(x.s))}%;--w:${Math.abs(pos(x.s) - 50)}%"><em>S&amp;P ${pct(x.s)}</em></b>
          </div>
        </a>`).join("");
      note.textContent = `Weekly total returns through ${fmtD(dates[N - 1])}.`;
    }

    // ---------------- Risk cloud (3D) ----------------
    function initCloud() {
      const cv = document.getElementById("cloudCv"), label = document.getElementById("cloudLabel");
      const spy = D.series.SPY.r;
      const pts = T.map((t) => {
        const r = D.series[t].r; let n = 0, s = 0, s2 = 0, cov = 0, sm = 0, sm2 = 0, first = r.findIndex((v) => v !== null);
        for (let k = Math.max(1, first + 1); k < N; k++) { if (r[k] === null || spy[k] === null) continue; const a = r[k] / 1e4, b = spy[k] / 1e4; n++; s += a; s2 += a * a; sm += b; sm2 += b * b; cov += a * b; }
        const ma = s / n, mb = sm / n, va = s2 / n - ma * ma, vb = sm2 / n - mb * mb;
        const growth = ret(t, first + 1), yrs = (N - 1 - first) / 52;
        return { t, name: D.series[t].name, cagr: Math.pow(1 + growth, 1 / yrs) - 1, vol: Math.sqrt(va * 52), beta: (cov / n - ma * mb) / vb, hot: pitched.has(t) };
      }).filter((p) => isFinite(p.beta) && isFinite(p.cagr));
      const rng = (k) => { const v = pts.map((p) => p[k]); const lo = Math.min(...v), hi = Math.max(...v); return [lo, hi]; };
      const R = { cagr: rng("cagr"), vol: rng("vol"), beta: rng("beta") };
      const nrm = (k, v) => ((v - R[k][0]) / (R[k][1] - R[k][0] || 1)) * 2 - 1;
      pts.forEach((p) => { p.x = nrm("vol", p.vol); p.y = nrm("cagr", p.cagr); p.z = nrm("beta", p.beta); });
      let yaw = -0.6, pitch = 0.35, drag = null, auto = !reduce, hover = null, proj = [], vis = false;
      const project = (x, y, z, W, H) => {
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const x1 = x * cy - z * sy, z1 = x * sy + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const f = 3.2 / (3.2 + z2), S = Math.min(W, H) * 0.29;
        return [W / 2 + x1 * S * f, H / 2 - y1 * S * f, z2, f];
      };
      const draw = () => {
        const { ctx, W, H } = sizeCanvas(cv); ctx.clearRect(0, 0, W, H);
        // box edges
        const C = [-1, 1], edges = [];
        C.forEach((a) => C.forEach((b) => { edges.push([[-1, a, b], [1, a, b]], [[a, -1, b], [a, 1, b]], [[a, b, -1], [a, b, 1]]); }));
        ctx.strokeStyle = "#111"; ctx.globalAlpha = 0.14; ctx.lineWidth = 1;
        edges.forEach(([p, q]) => { const A = project(...p, W, H), B = project(...q, W, H); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); });
        ctx.globalAlpha = 1;
        // axis labels
        ctx.font = "12px 'Times New Roman', serif"; ctx.fillStyle = "#555"; ctx.textAlign = "center";
        const L = (x, y, z, s) => { const P = project(x, y, z, W, H); ctx.fillText(s, P[0], P[1]); };
        L(1.25, -1, -1, "volatility →"); L(-1, 1.18, -1, "↑ yearly return"); L(-1, -1, 1.3, "beta →");
        L(-1, -1.12, -1, "low");
        // points, back to front
        proj = pts.map((p) => { const P = project(p.x, p.y, p.z, W, H); return { p, sx: P[0], sy: P[1], z: P[2], f: P[3] }; }).sort((a, b) => b.z - a.z);
        proj.forEach((q) => {
          const r = (q.p.hot ? 5.5 : 3.6) * q.f, on = hover === q.p;
          // drop line to the floor for depth
          const F = project(q.p.x, -1, q.p.z, W, H); ctx.strokeStyle = "#111"; ctx.globalAlpha = 0.08; ctx.beginPath(); ctx.moveTo(q.sx, q.sy); ctx.lineTo(F[0], F[1]); ctx.stroke();
          ctx.globalAlpha = 0.35 + 0.65 * Math.min(1, (q.f - 0.6) / 0.8);
          ctx.fillStyle = q.p.hot ? ACC() : "#111"; ctx.beginPath(); ctx.arc(q.sx, q.sy, on ? r + 3 : r, 0, 7); ctx.fill();
          if (q.p.hot || on) { ctx.globalAlpha = 1; ctx.font = (on ? "bold " : "") + "11px 'Times New Roman', serif"; ctx.textAlign = "left"; ctx.fillText(q.p.t, q.sx + r + 3, q.sy + 4); }
        });
        ctx.globalAlpha = 1;
      };
      const loop = () => { if (vis) { if (auto && !drag) yaw += 0.0035; draw(); } requestAnimationFrame(loop); };
      const rel = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      const near = (x, y) => { let b = null, bd = 14; proj.forEach((q) => { const d = Math.hypot(q.sx - x, q.sy - y); if (d < bd) { bd = d; b = q; } }); return b; };
      cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }; cv.setPointerCapture(e.pointerId); auto = false; });
      cv.addEventListener("pointermove", (e) => {
        if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; yaw = drag.yaw + dx * 0.008; pitch = Math.max(-1.2, Math.min(1.2, drag.pitch + dy * 0.006)); }
        const [x, y] = rel(e), q = near(x, y); hover = q ? q.p : null;
        if (q) { const p = q.p; label.innerHTML = `<b>${p.t}</b> ${p.name} <em>return ${pct(p.cagr)}/yr · vol ${(p.vol * 100).toFixed(0)}% · beta ${p.beta.toFixed(2)}</em>`; label.classList.add("on"); label.style.transform = `translate(${Math.min(x + 14, cv.clientWidth - label.offsetWidth - 6)}px, ${Math.max(6, y - 36)}px)`; }
        else label.classList.remove("on");
        cv.style.cursor = drag ? "grabbing" : q ? "pointer" : "grab";
      });
      cv.addEventListener("pointerup", (e) => { const d = drag; drag = null; if (d && !d.moved) { const q = near(...rel(e)); if (q) chart(q.p.t); } });
      cv.addEventListener("pointerleave", () => { hover = null; label.classList.remove("on"); });
      new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(cv);
      requestAnimationFrame(loop);
    }
  }).catch(() => {});
})();
