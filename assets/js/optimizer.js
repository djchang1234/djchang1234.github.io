// Portfolio builder demo: companion picker + Markowitz optimizer.
// All numbers are ILLUSTRATIVE (made up), not market data.
// Later: replace UNIVERSE + covariance with estimates from real prices.
(function () {
  "use strict";

  const RF = 0.04; // risk-free rate
  const MKT_VOL = 0.17; // market factor volatility

  // ticker, name, sector, expected return, market beta, sector loading, idiosyncratic vol
  const UNIVERSE = [
    ["AAPL", "Apple", "Tech", 0.12, 1.15, 0.1, 0.18],
    ["MSFT", "Microsoft", "Tech", 0.11, 1.05, 0.1, 0.16],
    ["NVDA", "Nvidia", "Tech", 0.22, 1.7, 0.14, 0.35],
    ["AMZN", "Amazon", "Tech", 0.13, 1.25, 0.08, 0.22],
    ["JPM", "JPMorgan", "Financials", 0.1, 1.1, 0.1, 0.14],
    ["GS", "Goldman Sachs", "Financials", 0.11, 1.3, 0.12, 0.18],
    ["EVR", "Evercore", "Financials", 0.13, 1.45, 0.12, 0.24],
    ["XOM", "Exxon Mobil", "Energy", 0.08, 0.8, 0.2, 0.16],
    ["CVX", "Chevron", "Energy", 0.08, 0.85, 0.2, 0.15],
    ["JNJ", "Johnson & Johnson", "Health", 0.07, 0.55, 0.08, 0.12],
    ["PG", "Procter & Gamble", "Staples", 0.07, 0.45, 0.08, 0.11],
    ["KO", "Coca-Cola", "Staples", 0.065, 0.5, 0.08, 0.11],
    ["WMT", "Walmart", "Staples", 0.08, 0.55, 0.06, 0.14],
    ["NEE", "NextEra Energy", "Utilities", 0.075, 0.55, 0.12, 0.15],
    ["TLT", "20+ Yr Treasury ETF", "Bonds", 0.045, -0.2, 0.1, 0.06],
    ["GLD", "Gold ETF", "Gold", 0.055, 0.05, 0.14, 0.08],
  ].map(([t, name, sector, mu, beta, s, idio]) => ({ t, name, sector, mu, beta, s, idio }));

  // Covariance from a one-factor model plus sector factors.
  function cov(a, b) {
    let c = a.beta * b.beta * MKT_VOL * MKT_VOL;
    if (a.sector === b.sector) c += a.s * b.s;
    if (a === b) c += a.idio * a.idio;
    return c;
  }
  const vol = (a) => Math.sqrt(cov(a, a));
  const corr = (a, b) => cov(a, b) / (vol(a) * vol(b));

  // ---------- small linear algebra ----------
  function solve(A, b) {
    // Gaussian elimination with partial pivoting; A is n x n, b is length n.
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) {
        const f = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
      let s = M[r][n];
      for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
      x[r] = s / M[r][r];
    }
    return x;
  }
  const covMatrix = (assets) => assets.map((a) => assets.map((b) => cov(a, b)));

  function stats(assets, w) {
    const S = covMatrix(assets);
    let ret = 0,
      v = 0;
    for (let i = 0; i < w.length; i++) {
      ret += w[i] * assets[i].mu;
      for (let j = 0; j < w.length; j++) v += w[i] * w[j] * S[i][j];
    }
    const risk = Math.sqrt(Math.max(v, 0));
    return { ret, risk, sharpe: (ret - RF) / risk };
  }

  // Long-only solution of Σw ∝ target, by dropping the most negative weight until all are ≥ 0.
  function longOnly(assets, target) {
    let active = assets.map((_, i) => i);
    while (active.length) {
      const sub = active.map((i) => assets[i]);
      const x = solve(covMatrix(sub), active.map((i) => target[i]));
      const sum = x.reduce((a, b) => a + b, 0);
      const wSub = x.map((v) => v / sum);
      let worst = -1,
        worstVal = 0;
      wSub.forEach((v, k) => {
        if (v < worstVal) {
          worstVal = v;
          worst = k;
        }
      });
      if (worst < 0 && sum > 0) {
        const w = new Array(assets.length).fill(0);
        active.forEach((i, k) => (w[i] = wSub[k]));
        return w;
      }
      active.splice(worst < 0 ? 0 : worst, 1);
    }
    return assets.map(() => 1 / assets.length);
  }
  const maxSharpe = (assets) => longOnly(assets, assets.map((a) => a.mu - RF));
  const minVariance = (assets) => longOnly(assets, assets.map(() => 1));

  // Projection onto the simplex (weights ≥ 0, sum to 1).
  function projectSimplex(v) {
    const u = [...v].sort((a, b) => b - a);
    let css = 0,
      theta = 0;
    for (let i = 0; i < u.length; i++) {
      css += u[i];
      const t = (css - 1) / (i + 1);
      if (u[i] - t > 0) theta = t;
    }
    return v.map((x) => Math.max(x - theta, 0));
  }

  // Long-only frontier: maximize w·μ − (λ/2) w'Σw for a range of λ, by projected gradient ascent.
  function frontier(assets) {
    const S = covMatrix(assets);
    const n = assets.length;
    const pts = [];
    for (let k = 0; k < 40; k++) {
      const lambda = Math.exp(Math.log(0.3) + (k / 39) * (Math.log(200) - Math.log(0.3)));
      let w = new Array(n).fill(1 / n);
      const lr = 1 / (lambda * 0.5 + 1);
      for (let it = 0; it < 1500; it++) {
        const g = w.map((_, i) => assets[i].mu - lambda * S[i].reduce((s, sij, j) => s + sij * w[j], 0));
        w = projectSimplex(w.map((wi, i) => wi + lr * g[i]));
      }
      pts.push(stats(assets, w));
    }
    pts.sort((a, b) => a.risk - b.risk);
    // keep the upper (efficient) branch only
    const out = [];
    let best = -Infinity;
    for (const p of pts) if (p.ret > best + 1e-6) (out.push(p), (best = p.ret));
    return out;
  }

  // Greedy companion search: add whichever stock raises the max Sharpe most.
  function companions(pick, n) {
    let chosen = [pick];
    while (chosen.length < n + 1) {
      let best = null,
        bestS = -Infinity;
      for (const c of UNIVERSE) {
        if (chosen.includes(c)) continue;
        const set = [...chosen, c];
        const s = stats(set, maxSharpe(set)).sharpe;
        if (s > bestS) (bestS = s), (best = c);
      }
      chosen.push(best);
    }
    return chosen;
  }

  // ---------- UI ----------
  const $ = (id) => document.getElementById(id);
  const pct = (x, d = 1) => (x * 100).toFixed(d) + "%";
  const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

  const form = $("optForm");
  if (!form) return;
  $("optTickers").innerHTML = UNIVERSE.map((a) => `<option value="${a.t}">${a.name}</option>`).join("");
  $("optHelp").textContent = "Demo universe: " + UNIVERSE.map((a) => a.t).join(", ") + ".";

  let last = null;

  function run() {
    const t = $("optTicker").value.trim().toUpperCase();
    const pick = UNIVERSE.find((a) => a.t === t);
    if (!pick) {
      $("optHelp").textContent = `"${t}" isn't in the demo universe yet. Try: ` + UNIVERSE.map((a) => a.t).join(", ") + ".";
      return;
    }
    $("optHelp").textContent = "Demo universe: " + UNIVERSE.map((a) => a.t).join(", ") + ".";
    const n = +$("optN").value;
    const set = companions(pick, n);
    const wMax = maxSharpe(set);
    const wMin = minVariance(set);
    const sMax = stats(set, wMax);
    const sMin = stats(set, wMin);
    const sPick = stats([pick], [1]);

    // table
    $("optTable").innerHTML =
      "<thead><tr><th>Stock</th><th>Sector</th><th>Corr. with " + pick.t + "</th><th>Weight</th></tr></thead><tbody>" +
      set
        .map(
          (a, i) =>
            `<tr class="${a === pick ? "is-pick" : ""}"><td><strong>${a.t}</strong> <span class="muted">${a.name}</span></td><td>${a.sector}</td><td>${
              a === pick ? "—" : corr(pick, a).toFixed(2)
            }</td><td>${pct(wMax[i], 0)}</td></tr>`
        )
        .join("") +
      "</tbody>";

    // compare
    const box = (label, s, cls) =>
      `<div class="cmp ${cls}"><span>${label}</span><div><b>${pct(s.ret)}</b><small>return</small></div><div><b>${pct(s.risk)}</b><small>risk</small></div><div><b>${s.sharpe.toFixed(
        2
      )}</b><small>Sharpe</small></div></div>`;
    $("optCompare").innerHTML = box(pick.t + " alone", sPick, "cmp-pick") + box("Max-Sharpe portfolio", sMax, "cmp-max");

    // weights
    $("optWeights").innerHTML = set
      .map((a, i) => `<div class="wbar"><span>${a.t}</span><div class="wtrack"><div class="wfill" style="width:${(wMax[i] * 100).toFixed(1)}%"></div></div><em>${pct(wMax[i], 0)}</em></div>`)
      .join("");

    last = { set, pick, wMax, sMax, sMin, sPick, front: frontier(set) };
    draw();
  }

  function draw() {
    if (!last) return;
    const { set, pick, sMax, sMin, front } = last;
    const cv = $("optChart");
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth,
      H = Math.round(Math.min(420, Math.max(280, W * 0.6)));
    cv.width = W * dpr;
    cv.height = H * dpr;
    cv.style.height = H + "px";
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const accent = css("--pop-accent", "#1d4ed8");
    const ink = "#111";
    const muted = "#777";

    // random portfolios (seeded so the cloud is stable)
    let seed = 42;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const cloud = [];
    for (let k = 0; k < 2500; k++) {
      const e = set.map(() => -Math.log(rnd() + 1e-12));
      const s = e.reduce((a, b) => a + b, 0);
      cloud.push(stats(set, e.map((x) => x / s)));
    }
    const singles = set.map((a) => stats([a], [1]));

    const all = [...cloud, ...singles, ...front];
    const maxX = Math.max(...all.map((p) => p.risk)) * 1.08;
    const maxY = Math.max(...all.map((p) => p.ret)) * 1.1;
    const minY = Math.min(0, ...all.map((p) => p.ret));
    const pad = { l: 52, r: 16, t: 14, b: 40 };
    const X = (v) => pad.l + (v / maxX) * (W - pad.l - pad.r);
    const Y = (v) => H - pad.b - ((v - minY) / (maxY - minY)) * (H - pad.t - pad.b);

    // axes + grid
    ctx.font = "12px 'Times New Roman', serif";
    ctx.fillStyle = muted;
    ctx.strokeStyle = "#e6e6e6";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const vx = (maxX / 5) * i,
        vy = minY + ((maxY - minY) / 5) * i;
      ctx.beginPath();
      ctx.moveTo(X(vx), pad.t);
      ctx.lineTo(X(vx), H - pad.b);
      ctx.moveTo(pad.l, Y(vy));
      ctx.lineTo(W - pad.r, Y(vy));
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillText(pct(vx, 0), X(vx), H - pad.b + 16);
      ctx.textAlign = "right";
      ctx.fillText(pct(vy, 0), pad.l - 6, Y(vy) + 4);
    }
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.fillText("Risk (annual volatility)", (W + pad.l) / 2, H - 6);
    ctx.save();
    ctx.translate(13, (H - pad.b + pad.t) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Expected return", 0, 0);
    ctx.restore();

    // cloud, shaded by Sharpe
    const sh = cloud.map((p) => p.sharpe);
    const lo = Math.min(...sh),
      hi = Math.max(...sh);
    for (const p of cloud) {
      const t = (p.sharpe - lo) / (hi - lo || 1);
      ctx.fillStyle = `rgba(29, 78, 216, ${0.06 + t * 0.32})`;
      ctx.fillRect(X(p.risk) - 1.2, Y(p.ret) - 1.2, 2.4, 2.4);
    }

    // capital market line
    ctx.strokeStyle = muted;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(X(0), Y(RF));
    const endX = maxX * 0.98;
    ctx.lineTo(X(endX), Y(RF + sMax.sharpe * endX));
    ctx.stroke();
    ctx.setLineDash([]);

    // frontier
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    front.forEach((p, i) => (i ? ctx.lineTo(X(p.risk), Y(p.ret)) : ctx.moveTo(X(p.risk), Y(p.ret))));
    ctx.stroke();

    // individual stocks (labels nudge down/up to avoid overlapping each other)
    const boxes = [];
    set.forEach((a, i) => {
      const p = singles[i];
      ctx.fillStyle = a === pick ? "#e4572e" : ink;
      ctx.beginPath();
      ctx.arc(X(p.risk), Y(p.ret), a === pick ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.textAlign = "left";
      ctx.font = (a === pick ? "bold " : "") + "13px 'Times New Roman', serif";
      const lx = X(p.risk) + 8, w = ctx.measureText(a.t).width;
      let ly = Y(p.ret) + 4;
      const hit = (y) => boxes.some((b) => lx < b.x + b.w && b.x < lx + w && Math.abs(b.y - y) < 14);
      for (let k = 1; hit(ly) && k < 6; k++) ly = Y(p.ret) + 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 14;
      boxes.push({ x: lx, y: ly, w });
      ctx.fillText(a.t, lx, ly);
    });

    // min variance (diamond)
    const mx = X(sMin.risk),
      my = Y(sMin.ret);
    ctx.fillStyle = "#0f7b4a";
    ctx.beginPath();
    ctx.moveTo(mx, my - 7);
    ctx.lineTo(mx + 7, my);
    ctx.lineTo(mx, my + 7);
    ctx.lineTo(mx - 7, my);
    ctx.closePath();
    ctx.fill();

    // max Sharpe (star)
    star(ctx, X(sMax.risk), Y(sMax.ret), 9, "#f5b301");
  }

  function star(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      ctx[i ? "lineTo" : "moveTo"](x + rr * Math.cos(a), y + rr * Math.sin(a));
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    run();
  });
  $("optN").addEventListener("change", run);
  let rt;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(draw, 120);
  });
  run();
})();
