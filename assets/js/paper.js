// Live paper book from assets/data/paper.json (written by scripts/fetch_paper.py, read-only).
(function () {
  const el = document.getElementById("paperBook");
  if (!el) return;
  fetch("/assets/data/paper.json").then((r) => r.json()).then((P) => {
    if (P.empty || !P.equity || P.equity.length < 2) { el.remove(); return; }
    const eq = P.equity, e0 = eq[0].v, eN = eq[eq.length - 1].v;
    const spyMap = Object.fromEntries((P.spy || []).map((b) => [b.d, b.c]));
    const s0 = spyMap[eq[0].d] || (P.spy[0] || {}).c;
    let peak = 0, mdd = 0; eq.forEach((p) => { peak = Math.max(peak, p.v); mdd = Math.min(mdd, p.v / peak - 1); });
    let lastS = s0; const spyLine = eq.map((p) => { if (spyMap[p.d]) lastS = spyMap[p.d]; return (lastS / s0) * e0; });
    const pct = (x) => (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(2) + "%";
    const money = (x) => "$" + Math.round(x).toLocaleString("en-US");
    const ret = eN / e0 - 1, sret = spyLine[spyLine.length - 1] / e0 - 1;

    // chart (SVG)
    const W = 760, H = 240, pl = 8, pr = 70, pt = 12, pb = 24;
    const all = eq.map((p) => p.v).concat(spyLine); let lo = Math.min(...all), hi = Math.max(...all); const pd = (hi - lo) * 0.1 || 1; lo -= pd; hi += pd;
    const X = (i) => pl + (i / (eq.length - 1)) * (W - pl - pr), Y = (v) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
    const path = (arr) => arr.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join("");
    const svg = `<svg viewBox="0 0 ${W} ${H}" class="pb-chart" role="img" aria-label="Paper book equity vs S&P 500">
      <line x1="${pl}" x2="${W - pr}" y1="${Y(e0)}" y2="${Y(e0)}" stroke="#ddd" stroke-dasharray="3 3"/>
      <path d="${path(spyLine)}" fill="none" stroke="#aaa" stroke-width="1.4" stroke-dasharray="4 4"/>
      <path d="${path(eq.map((p) => p.v))}" fill="none" stroke="var(--pop-accent)" stroke-width="2.2"/>
      <text x="${W - pr + 6}" y="${Y(eN) + 4}" font-size="12" fill="var(--pop-accent)">Book ${money(eN)}</text>
      <text x="${W - pr + 6}" y="${Y(spyLine[spyLine.length - 1]) + 4}" font-size="12" fill="#888">SPY</text>
      <text x="${pl}" y="${H - 6}" font-size="11" fill="#888">${eq[0].d}</text>
      <text x="${W - pr}" y="${H - 6}" font-size="11" fill="#888" text-anchor="end">${eq[eq.length - 1].d}</text></svg>`;

    const rows = (P.positions || []).slice(0, 15).map((p) =>
      `<tr><td>${p.sym}</td><td>${p.side}</td><td class="num">${p.w.toFixed(1)}%</td><td class="num ${p.pl >= 0 ? "up" : "dn"}">${pct(p.pl / 100)}</td></tr>`).join("");

    el.innerHTML = `<h2 id="live-paper-book">Live paper book</h2>
      <div class="pb-stats">
        <div><span>Equity</span><strong>${money(eN)}</strong></div>
        <div><span>Since ${P.start}</span><strong class="${ret >= 0 ? "up" : "dn"}">${pct(ret)}</strong></div>
        <div><span>S&amp;P 500</span><strong class="${sret >= 0 ? "up" : "dn"}">${pct(sret)}</strong></div>
        <div><span>Max drawdown</span><strong class="dn">${pct(mdd)}</strong></div>
        <div><span>Trading days</span><strong>${eq.length}</strong></div>
      </div>
      ${svg}
      ${rows ? `<table class="table table-sm pb-pos"><thead><tr><th>Position</th><th>Side</th><th class="num">Weight</th><th class="num">Open P&amp;L</th></tr></thead><tbody>${rows}</tbody></table>` : ""}
      <p class="pb-note">Paper account on Alpaca, updated every weekday. Snapshot ${P.asof.replace("T", " ")} UTC. Short live records are mostly noise; the backtest remains the main evidence.</p>`;
  }).catch(() => el.remove());
})();
