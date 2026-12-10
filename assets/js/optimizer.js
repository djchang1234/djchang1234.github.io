/*
 * CAPM + Markowitz portfolio optimizer for /tools/.
 *
 * Data: assets/data/prices.json, built by scripts/fetch_prices.py (weekly total
 * returns in basis points, SPY as the market, 13-week T-bill as risk-free).
 *
 * For the chosen stocks and lookback window:
 *   beta_i   = cov(r_i - rf, r_m - rf) / var(r_m - rf)            (weekly, OLS)
 *   alpha_i  = mean(r_i - rf) - beta_i * mean(r_m - rf)            (Jensen, x52)
 *   E[R_i]   = rf_now + beta_i * MRP                               (CAPM)
 *         or = rf_now + mean(r_i - rf) * 52                        (historical)
 *   Sigma    = sample covariance of weekly returns x 52
 * Then Markowitz: min-variance, max-Sharpe (tangency) and the efficient
 * frontier, long-only with an optional weight cap, or unconstrained (shorting)
 * in closed form.
 */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const root = $("opt");
  if (!root) return;

  const W = 52; // weeks per year
  const SQ = Math.sqrt(W);
  const DEFAULT = ["EVR", "AAPL", "JPM", "KO", "XOM", "GLD"];
  const MAX_N = 15;
  const COLORS = { pick: "#e4572e", star: "#f5b301", min: "#0f7b4a", eq: "#7c3aed" };
  const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--pop-accent").trim() || "#a51c30";

  let D = null;
  const state = { tickers: [], look: 156, model: "capm", mrp: null, short: false, cap: 1 };
  let last = null; // last analysis, for redraws

  // ---------- small math helpers ----------
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const cov = (a, b) => {
    const ma = mean(a), mb = mean(b);
    let s = 0;
    for (let i = 0; i < a.length; i++) s += (a[i] - ma) * (b[i] - mb);
    return s / (a.length - 1);
  };
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const matVec = (M, v) => M.map((row) => dot(row, v));
  const quad = (M, v) => dot(v, matVec(M, v));

  function solve(A, b) {
    // Gaussian elimination with partial pivoting
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      if (Math.abs(M[c][c]) < 1e-14) return null;
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    return M.map((r, i) => r[n] / r[i]);
  }

  function lmax(S) {
    // largest eigenvalue by power iteration (for the gradient step size)
    let v = S.map(() => 1), l = 0;
    for (let k = 0; k < 60; k++) {
      const w = matVec(S, v);
      l = Math.sqrt(dot(w, w));
      if (!l) return 1;
      v = w.map((x) => x / l);
    }
    return l;
  }

  function projCapped(v, c) {
    // Euclidean projection onto { w : sum w = 1, 0 <= w <= c }
    let lo = Math.min(...v) - c - 1, hi = Math.max(...v);
    for (let k = 0; k < 80; k++) {
      const th = (lo + hi) / 2;
      let s = 0;
      for (const x of v) s += Math.min(c, Math.max(0, x - th));
      if (s > 1) lo = th; else hi = th;
    }
    const th = (lo + hi) / 2;
    return v.map((x) => Math.min(c, Math.max(0, x - th)));
  }

  function solveLO(S, mu, tau, c, w0, L) {
    // min 1/2 w'Sw - tau mu'w over the capped simplex (FISTA)
    const n = mu.length;
    let w = w0 ? w0.slice() : projCapped(mu.map(() => 1 / n), c);
    let y = w.slice(), t = 1;
    const step = 1 / L;
    for (let it = 0; it < 4000; it++) {
      const g = matVec(S, y).map((x, i) => x - tau * mu[i]);
      const wn = projCapped(y.map((x, i) => x - step * g[i]), c);
      const tn = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
      let d = 0;
      y = wn.map((x, i) => { d += Math.abs(x - w[i]); return x + ((t - 1) / tn) * (x - w[i]); });
      w = wn; t = tn;
      if (d < 1e-11) break;
    }
    return w;
  }

  // ---------- analysis ----------
  const series = (t, s) => D.r[t].slice(s).map((x) => x / 1e4);

  function analyze(tks) {
    const T = D.dates.length;
    let s = T - state.look, shortBy = null;
    for (const t of tks) {
      let f = 0;
      while (f < T && D.r[t][f] == null) f++;
      if (f > s) { s = f; shortBy = t; }
    }
    const rf = D.rf.slice(s).map((x) => x / 1e4);
    const em = series(D.market, s).map((x, i) => x - rf[i]);
    const emMean = mean(em), emVar = cov(em, em);
    const rfNow = Math.pow(1 + D.rf[T - 1] / 1e4, W) - 1;
    const rfAvg = mean(rf) * W;
    const mrpHist = emMean * W;
    const mrp = state.mrp == null ? mrpHist : state.mrp;

    const R = tks.map((t) => series(t, s));
    const assets = tks.map((t, k) => {
      const r = R[k], e = r.map((x, i) => x - rf[i]);
      const beta = cov(e, em) / emVar;
      const eMean = mean(e);
      return {
        t, name: D.meta[t][0], sector: D.meta[t][1], beta,
        histRet: mean(r) * W,
        vol: Math.sqrt(cov(r, r)) * SQ,
        sharpe: (eMean * W) / (Math.sqrt(cov(e, e)) * SQ),
        alpha: (eMean - beta * emMean) * W,
        capm: rfNow + beta * mrp,
        muEx: state.model === "capm" ? beta * mrp : eMean * W,
      };
    });
    const S = R.map((a) => R.map((b) => cov(a, b) * W));
    return { s, weeks: T - s, shortBy, rf, em, emMean, emVar, rfNow, rfAvg, mrpHist, mrp, assets, S, mu: assets.map((a) => a.muEx) };
  }

  const pstats = (A, w) => {
    const ex = dot(A.mu, w), vol = Math.sqrt(Math.max(quad(A.S, w), 0));
    return { ret: A.rfNow + ex, vol, sharpe: vol > 0 ? ex / vol : 0, w };
  };

  function optimize(A) {
    const n = A.mu.length, S = A.S, mu = A.mu;
    const ridge = (S.reduce((s, r, i) => s + r[i], 0) / n) * 1e-8;
    const Sr = S.map((r, i) => r.map((x, j) => x + (i === j ? ridge : 0)));
    const out = { frontier: [], notes: [] };

    if (state.short) {
      const a = solve(Sr, mu.map(() => 1)), b = solve(Sr, mu);
      if (!a || !b) { out.notes.push("Covariance matrix is singular (two of these move almost identically). Remove one."); return out; }
      const sa = a.reduce((x, y) => x + y, 0), sb = b.reduce((x, y) => x + y, 0);
      const wMin = a.map((x) => x / sa);
      out.min = pstats(A, wMin);
      if (sb > 0) out.tan = pstats(A, b.map((x) => x / sb));
      else out.notes.push("With shorting allowed and these expected returns, no portfolio beats the risk-free rate on the efficient side, so there is no tangency portfolio.");
      const wTop = out.tan ? out.tan.w : wMin;
      const maxVol = Math.max(...A.assets.map((x) => x.vol)) * 1.25;
      for (let k = 0; k <= 80; k++) {
        const g = (k / 80) * 4;
        const w = wMin.map((x, i) => (1 - g) * x + g * wTop[i]);
        const p = pstats(A, w);
        if (p.vol > maxVol) break;
        out.frontier.push(p);
      }
      return out;
    }

    const c = Math.max(state.cap, 1 / n + 1e-9);
    const L = lmax(Sr);
    const wMin = solveLO(Sr, mu, 0, c, null, L);
    out.min = pstats(A, wMin);
    const scale = (S.reduce((s, r, i) => s + r[i], 0) / n) / Math.max(...mu.map(Math.abs), 1e-6);
    let w = wMin;
    for (let k = 0; k <= 36; k++) {
      const tau = scale * Math.pow(10, -3 + (k / 36) * 5);
      w = solveLO(Sr, mu, tau, c, w, L);
      out.frontier.push(pstats(A, w));
    }
    out.frontier.unshift(out.min);
    if (Math.max(...mu) <= 0) {
      out.notes.push("Every stock here has a non-positive expected excess return, so the max-Sharpe portfolio is not defined; showing the minimum-variance portfolio.");
    } else {
      // golden-section search over log(tau) for the highest Sharpe on the frontier
      const f = (lt) => pstats(A, solveLO(Sr, mu, scale * Math.pow(10, lt), c, wMin, L));
      let lo = -3, hi = 2, g = (Math.sqrt(5) - 1) / 2;
      let x1 = hi - g * (hi - lo), x2 = lo + g * (hi - lo), f1 = f(x1), f2 = f(x2);
      for (let k = 0; k < 30; k++) {
        if (f1.sharpe > f2.sharpe) { hi = x2; x2 = x1; f2 = f1; x1 = hi - g * (hi - lo); f1 = f(x1); }
        else { lo = x1; x1 = x2; f1 = f2; x2 = lo + g * (hi - lo); f2 = f(x2); }
      }
      let best = f1.sharpe > f2.sharpe ? f1 : f2;
      for (const p of out.frontier) if (p.sharpe > best.sharpe + 1e-9) best = p; // guard
      if (out.min.sharpe > best.sharpe) best = out.min;
      out.tan = best;
    }
    // keep only the efficient (upper) branch, sorted by risk
    const seen = new Set();
    out.frontier = out.frontier
      .filter((p) => p.ret >= out.min.ret - 1e-9)
      .sort((a, b) => a.vol - b.vol)
      .filter((p) => { const k = p.vol.toFixed(5); if (seen.has(k)) return false; seen.add(k); return true; });
    return out;
  }

  function cloud(A, k) {
    if (state.short) return [];
    const n = A.mu.length, pts = [], c = Math.max(state.cap, 1 / n);
    for (let j = 0; j < k; j++) {
      let w = A.mu.map(() => -Math.log(Math.random() + 1e-12));
      const s = w.reduce((a, b) => a + b, 0);
      w = w.map((x) => x / s);
      if (c < 1) w = projCapped(w, c);
      pts.push(pstats(A, w));
    }
    return pts;
  }

  // ---------- formatting ----------
  const pct = (x, d = 1) => (x * 100).toFixed(d) + "%";
  const num = (x, d = 2) => x.toFixed(d);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // ---------- rendering ----------
  function renderChips() {
    $("optChips").innerHTML = state.tickers
      .map((t) => `<span class="chip"><b>${t}</b> <small>${esc(D.meta[t][0])}</small><button type="button" aria-label="Remove ${t}" data-rm="${t}">×</button></span>`)
      .join("");
  }

  function run() {
    renderChips();
    writeHash();
    const msg = [];
    if (state.tickers.length < 2) {
      $("optStatus").textContent = "Add at least two stocks.";
      ["optSummary", "optTable", "optWeights"].forEach((id) => ($(id).innerHTML = ""));
      last = null; drawAll(); return;
    }
    const A = analyze(state.tickers);
    if (A.weeks < 26) {
      $("optStatus").textContent = `${A.shortBy} has only ${A.weeks} weeks of history. Remove it or pick a shorter lookback.`;
      return;
    }
    const O = optimize(A);
    const eqW = A.mu.map(() => 1 / A.mu.length);
    const eq = pstats(A, eqW);
    last = { A, O, eq, cloud: cloud(A, 2500) };

    const from = D.dates[A.s], to = D.dates[D.dates.length - 1];
    msg.push(`${A.weeks} weeks of returns, ${from} to ${to}. Risk-free (13-week T-bill) ${pct(A.rfNow, 2)}. Market risk premium ${pct(A.mrp)}${state.mrp == null ? " (S&P 500's realized excess return over this window)" : " (your input)"}.`);
    if (A.shortBy) msg.push(`Window shortened because ${A.shortBy} has less history.`);
    if (state.mrp == null && A.mrpHist < 0) msg.push("The market's realized excess return was negative over this window, so CAPM expects high-beta stocks to underperform. Try a longer lookback or type a premium.");
    msg.push(...O.notes);
    $("optStatus").innerHTML = msg.map(esc).join(" ");
    $("optMrp").placeholder = (A.mrpHist * 100).toFixed(1);

    // summary boxes
    const box = (cls, label, p) => p ? `<div class="cmp ${cls}"><span>${label}</span><div><b>${pct(p.ret)}</b><small>expected return</small></div><div><b>${pct(p.vol)}</b><small>volatility</small></div><div><b>${num(p.sharpe)}</b><small>Sharpe</small></div></div>` : "";
    $("optSummary").innerHTML = box("cmp-max", "Max Sharpe", O.tan) + box("cmp-min", "Min variance", O.min) + box("cmp-eq", "Equal weight", eq);

    // weights
    const tw = O.tan ? O.tan.w : O.min.w;
    const order = A.assets.map((a, i) => i).sort((i, j) => Math.abs(tw[j]) - Math.abs(tw[i]));
    const maxAbs = Math.max(...tw.map(Math.abs), 1e-9);
    $("optWeights").innerHTML = order
      .map((i) => `<div class="wbar"><span>${A.assets[i].t}</span><div class="wtrack"><div class="wfill${tw[i] < 0 ? " neg" : ""}" style="width:${(Math.abs(tw[i]) / maxAbs) * 100}%"></div></div><em>${pct(tw[i], 0)}</em></div>`)
      .join("");
    $("optWeightsTitle").textContent = O.tan ? "Max-Sharpe weights" : "Min-variance weights";

    // table
    const head = `<thead><tr><th>Stock</th><th title="Sensitivity to the S&P 500">Beta</th><th title="Average annual return over the window">Realized return</th><th>Volatility</th><th title="Realized excess return / volatility">Sharpe</th><th title="Jensen's alpha: realized return above what CAPM predicts">Alpha</th><th title="rf + beta x market risk premium">CAPM E[R]</th><th>Max-Sharpe</th><th>Min-var</th></tr></thead>`;
    const rows = A.assets
      .map((a, i) => `<tr><td><b>${a.t}</b> <span class="muted">${esc(a.name)}</span></td><td>${num(a.beta)}</td><td>${pct(a.histRet)}</td><td>${pct(a.vol)}</td><td>${num(a.sharpe)}</td><td class="${a.alpha >= 0 ? "pos" : "neg"}">${a.alpha >= 0 ? "+" : ""}${pct(a.alpha)}</td><td>${pct(a.capm)}</td><td>${O.tan ? pct(O.tan.w[i], 0) : "–"}</td><td>${pct(O.min.w[i], 0)}</td></tr>`)
      .join("");
    $("optTable").innerHTML = head + `<tbody>${rows}</tbody>`;
    $("optSuggestOut").innerHTML = "";
    drawAll();
  }

  // ---------- charts ----------
  function setupCanvas(cv, h) {
    const dpr = window.devicePixelRatio || 1;
    const Wd = cv.clientWidth, H = h;
    cv.width = Wd * dpr; cv.height = H * dpr; cv.style.height = H + "px";
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, Wd, H);
    return { ctx, Wd, H };
  }

  function axes(ctx, Wd, H, pad, x0, x1, y0, y1, fx, fy, xl, yl) {
    const X = (v) => pad.l + ((v - x0) / (x1 - x0)) * (Wd - pad.l - pad.r);
    const Y = (v) => H - pad.b - ((v - y0) / (y1 - y0)) * (H - pad.t - pad.b);
    ctx.strokeStyle = "#e5e5e5"; ctx.fillStyle = "#555"; ctx.lineWidth = 1;
    ctx.font = "12px 'Times New Roman', serif";
    for (let k = 0; k <= 5; k++) {
      const vx = x0 + ((x1 - x0) * k) / 5, vy = y0 + ((y1 - y0) * k) / 5;
      ctx.beginPath(); ctx.moveTo(X(vx), pad.t); ctx.lineTo(X(vx), H - pad.b); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad.l, Y(vy)); ctx.lineTo(Wd - pad.r, Y(vy)); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillText(fx(vx), X(vx), H - pad.b + 16);
      ctx.textAlign = "right"; ctx.fillText(fy(vy), pad.l - 6, Y(vy) + 4);
    }
    ctx.textAlign = "center"; ctx.fillText(xl, (Wd + pad.l) / 2, H - 4);
    ctx.save(); ctx.translate(13, (H - pad.b + pad.t) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(yl, 0, 0); ctx.restore();
    return { X, Y };
  }

  function labels(ctx, pts, X, Y, pickRight) {
    const boxes = [];
    ctx.font = "13px 'Times New Roman', serif"; ctx.textAlign = "left"; ctx.fillStyle = "#111";
    for (const p of pts) {
      const lx = X(p.x) + 7, w = ctx.measureText(p.t).width;
      let ly = Y(p.y) + 4;
      const hit = (y) => boxes.some((b) => lx < b.x + b.w && b.x < lx + w && Math.abs(b.y - y) < 13);
      for (let k = 1; hit(ly) && k < 7; k++) ly = Y(p.y) + 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 13;
      boxes.push({ x: lx, y: ly, w });
      ctx.fillText(p.t, lx, ly);
    }
  }

  function star(ctx, x, y, r, color) {
    ctx.fillStyle = color; ctx.strokeStyle = "#333"; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  function drawFrontier() {
    const cv = $("optChart");
    const narrow = cv.clientWidth < 520;
    const { ctx, Wd, H } = setupCanvas(cv, narrow ? 340 : 440);
    if (!last) return;
    const { A, O, eq } = last;
    const pts = [...last.cloud, ...O.frontier, ...A.assets.map((a) => ({ vol: a.vol, ret: A.rfNow + a.muEx })), O.min, eq].concat(O.tan ? [O.tan] : []);
    const xMax = Math.max(...pts.map((p) => p.vol)) * 1.1;
    const ys = pts.map((p) => p.ret).concat([A.rfNow]);
    let y0 = Math.min(...ys), y1 = Math.max(...ys);
    const padY = (y1 - y0) * 0.1 || 0.02; y0 -= padY; y1 += padY;
    const pad = { l: 52, r: 16, t: 12, b: 38 };
    const { X, Y } = axes(ctx, Wd, H, pad, 0, xMax, y0, y1, (v) => pct(v, 0), (v) => pct(v, 0), "Risk (annual volatility)", "Expected return");

    ctx.save();
    ctx.beginPath(); ctx.rect(pad.l, pad.t, Wd - pad.l - pad.r, H - pad.t - pad.b); ctx.clip();
    // random portfolios, shaded by Sharpe
    const sh = last.cloud.map((p) => p.sharpe), sMin = Math.min(...sh), sMax = Math.max(...sh);
    for (const p of last.cloud) {
      const a = 0.08 + 0.35 * ((p.sharpe - sMin) / (sMax - sMin || 1));
      ctx.fillStyle = `rgba(29,78,216,${a.toFixed(3)})`;
      ctx.fillRect(X(p.vol) - 1, Y(p.ret) - 1, 2, 2);
    }
    // capital market line
    if (O.tan) {
      ctx.setLineDash([5, 4]); ctx.strokeStyle = "#666"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(X(0), Y(A.rfNow));
      ctx.lineTo(X(xMax), Y(A.rfNow + O.tan.sharpe * xMax)); ctx.stroke(); ctx.setLineDash([]);
    }
    // frontier
    ctx.strokeStyle = accent(); ctx.lineWidth = 3;
    ctx.beginPath();
    O.frontier.forEach((p, i) => (i ? ctx.lineTo(X(p.vol), Y(p.ret)) : ctx.moveTo(X(p.vol), Y(p.ret))));
    ctx.stroke();
    ctx.restore();
    // stocks
    const lab = [];
    for (const a of A.assets) {
      const x = a.vol, y = A.rfNow + a.muEx;
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(X(x), Y(y), 4, 0, Math.PI * 2); ctx.fill();
      lab.push({ t: a.t, x, y });
    }
    labels(ctx, lab, X, Y);
    // equal weight, min var, max sharpe
    ctx.fillStyle = COLORS.eq; ctx.beginPath(); ctx.arc(X(eq.vol), Y(eq.ret), 5, 0, Math.PI * 2); ctx.fill();
    const mx = X(O.min.vol), my = Y(O.min.ret);
    ctx.fillStyle = COLORS.min; ctx.beginPath(); ctx.moveTo(mx, my - 7); ctx.lineTo(mx + 7, my); ctx.lineTo(mx, my + 7); ctx.lineTo(mx - 7, my); ctx.closePath(); ctx.fill();
    if (O.tan) star(ctx, X(O.tan.vol), Y(O.tan.ret), 10, COLORS.star);
    // risk-free point
    ctx.fillStyle = "#666"; ctx.beginPath(); ctx.arc(X(0), Y(A.rfNow), 3.5, 0, Math.PI * 2); ctx.fill();
  }

  function drawSML() {
    const cv = $("smlChart");
    const narrow = cv.clientWidth < 520;
    const { ctx, Wd, H } = setupCanvas(cv, narrow ? 300 : 360);
    if (!last) return;
    const { A } = last;
    const bs = A.assets.map((a) => a.beta).concat([0, 1]);
    let x0 = Math.min(...bs), x1 = Math.max(...bs);
    const px = (x1 - x0) * 0.12 || 0.2; x0 -= px; x1 += px;
    const line = (b) => A.rfAvg + b * A.mrpHist;
    const ys = A.assets.map((a) => a.histRet).concat([line(x0), line(x1), A.rfAvg + A.mrpHist]);
    let y0 = Math.min(...ys), y1 = Math.max(...ys);
    const py = (y1 - y0) * 0.1 || 0.02; y0 -= py; y1 += py;
    const pad = { l: 52, r: 16, t: 12, b: 38 };
    const { X, Y } = axes(ctx, Wd, H, pad, x0, x1, y0, y1, (v) => num(v, 1), (v) => pct(v, 0), "Beta to the S&P 500", "Realized annual return");
    // alpha sticks
    for (const a of A.assets) {
      ctx.strokeStyle = a.alpha >= 0 ? "rgba(15,123,74,.55)" : "rgba(180,35,24,.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X(a.beta), Y(line(a.beta))); ctx.lineTo(X(a.beta), Y(a.histRet)); ctx.stroke();
    }
    ctx.strokeStyle = accent(); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(X(x0), Y(line(x0))); ctx.lineTo(X(x1), Y(line(x1))); ctx.stroke();
    // market
    ctx.fillStyle = "#666"; ctx.beginPath(); ctx.arc(X(1), Y(line(1)), 5, 0, Math.PI * 2); ctx.fill();
    const lab = [{ t: "S&P 500", x: 1, y: line(1) }];
    for (const a of A.assets) {
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(X(a.beta), Y(a.histRet), 4, 0, Math.PI * 2); ctx.fill();
      lab.push({ t: a.t, x: a.beta, y: a.histRet });
    }
    labels(ctx, lab, X, Y);
  }

  function drawAll() { drawFrontier(); drawSML(); }

  // ---------- suggestion screen ----------
  function suggest() {
    if (!last) return;
    const out = $("optSuggestOut");
    out.innerHTML = "<p class='opt-help'>Screening every stock…</p>";
    setTimeout(() => {
      const base = last.O.tan ? last.O.tan.sharpe : last.O.min.sharpe;
      const A0 = last.A, s = A0.s;
      // individual stocks only: under CAPM the market ETF itself is the tangency portfolio, so it would always win
      const cand = Object.keys(D.r).filter((t) => !state.tickers.includes(t) && D.meta[t][1] !== "ETF" && D.r[t][s] != null);
      // quick screen: unconstrained max Sharpe^2 = mu' S^-1 mu with the candidate added
      const scored = [];
      for (const t of cand) {
        const r = series(t, s), e = r.map((x, i) => x - A0.rf[i]);
        const beta = cov(e, A0.em) / A0.emVar;
        const mu = state.model === "capm" ? beta * A0.mrp : mean(e) * W;
        const Rcov = state.tickers.map((u) => cov(series(u, s), r) * W);
        const S = A0.S.map((row, i) => [...row, Rcov[i]]);
        S.push([...Rcov, cov(r, r) * W]);
        const m = [...A0.mu, mu];
        const x = solve(S, m);
        if (x) scored.push({ t, q: dot(m, x) });
      }
      scored.sort((a, b) => b.q - a.q);
      // re-rank the top 15 with the real (constrained) optimizer
      const saved = state.tickers;
      const res = scored.slice(0, 15).map(({ t }) => {
        state.tickers = [...saved, t];
        const A = analyze(state.tickers), O = optimize(A);
        const best = O.tan || O.min;
        return { t, sharpe: best.sharpe, w: best.w[best.w.length - 1] };
      });
      state.tickers = saved;
      res.sort((a, b) => b.sharpe - a.sharpe);
      out.innerHTML = `<table class="opt-table"><thead><tr><th>Add</th><th>New max Sharpe</th><th>Change</th><th>Its weight</th><th></th></tr></thead><tbody>${res
        .slice(0, 6)
        .map((r) => `<tr><td><b>${r.t}</b> <span class="muted">${esc(D.meta[r.t][0])}</span></td><td>${num(r.sharpe)}</td><td class="${r.sharpe >= base ? "pos" : "neg"}">${r.sharpe >= base ? "+" : ""}${num(r.sharpe - base)}</td><td>${pct(r.w, 0)}</td><td><button type="button" class="opt-mini" data-add="${r.t}">Add</button></td></tr>`)
        .join("")}</tbody></table>`;
    }, 30);
  }

  // ---------- inputs ----------
  function addTicker(raw) {
    const t = String(raw || "").trim().toUpperCase().replace(".", "-").split(/\s/)[0];
    if (!t) return;
    if (!D.r[t]) { $("optStatus").textContent = `${t} isn't in the data set (S&P 500 plus a few extras).`; return; }
    if (state.tickers.includes(t)) return;
    if (state.tickers.length >= MAX_N) { $("optStatus").textContent = `Up to ${MAX_N} stocks at a time.`; return; }
    state.tickers.push(t);
    run();
  }

  function writeHash() {
    if (document.querySelector("main.home")) return; // on the one-page homepage the URL hash belongs to the section links
    const h = `t=${state.tickers.join(",")}&l=${state.look}&m=${state.model}${state.short ? "&s=1" : ""}${state.cap < 1 ? "&c=" + state.cap : ""}${state.mrp != null ? "&p=" + state.mrp : ""}`;
    history.replaceState(null, "", "#" + h);
  }

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    const t = (p.get("t") || "").split(",").map((x) => x.toUpperCase()).filter((x) => D.r[x]);
    state.tickers = t.length ? t.slice(0, MAX_N) : DEFAULT.filter((x) => D.r[x]);
    if (["52", "156", "260"].includes(p.get("l"))) state.look = +p.get("l");
    if (p.get("m") === "hist") state.model = "hist";
    state.short = p.get("s") === "1";
    if (p.get("c")) state.cap = Math.min(1, Math.max(0.05, +p.get("c")));
    if (p.get("p") != null && !isNaN(+p.get("p"))) state.mrp = +p.get("p");
    $("optLook").value = state.look; $("optModel").value = state.model;
    $("optShort").checked = state.short; $("optCap").value = String(state.cap);
    $("optMrp").value = state.mrp == null ? "" : (state.mrp * 100).toFixed(1);
    $("optCap").disabled = state.short;
  }

  function init() {
    $("optList").innerHTML = Object.keys(D.r).sort()
      .map((t) => `<option value="${t}">${esc(D.meta[t][0])}</option>`).join("");
    $("optAsof").textContent = `${Object.keys(D.r).length} stocks and ETFs, weekly returns through ${D.asof}`;
    readHash();
    $("optAdd").addEventListener("submit", (e) => { e.preventDefault(); addTicker($("optInput").value); $("optInput").value = ""; });
    root.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-rm]"), add = e.target.closest("[data-add]");
      if (rm) { state.tickers = state.tickers.filter((t) => t !== rm.dataset.rm); run(); }
      if (add) addTicker(add.dataset.add);
    });
    $("optLook").addEventListener("change", (e) => { state.look = +e.target.value; run(); });
    $("optModel").addEventListener("change", (e) => { state.model = e.target.value; run(); });
    $("optCap").addEventListener("change", (e) => { state.cap = +e.target.value; run(); });
    $("optShort").addEventListener("change", (e) => { state.short = e.target.checked; $("optCap").disabled = state.short; run(); });
    $("optMrp").addEventListener("change", (e) => {
      const v = e.target.value.trim();
      state.mrp = v === "" || isNaN(+v) ? null : +v / 100;
      run();
    });
    $("optSuggest").addEventListener("click", suggest);
    let rt;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(drawAll, 120); });
    run();
  }

  const load = () => fetch(root.dataset.src)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => { D = d; init(); })
    .catch(() => { $("optStatus").textContent = "Couldn't load the price data. Try refreshing."; });
  // on the homepage, wait until the optimizer is near the screen before downloading 600 KB of prices
  if (document.querySelector("main.home") && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "800px 0px" });
    io.observe(root);
  } else load();
})();
