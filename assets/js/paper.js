// Live paper book from assets/data/paper.json (written by scripts/fetch_paper.py, read-only).
// Renders into every .paper-book on the page. data-compact (homepage) drops the positions table
// and links to the full project page. With no data yet, each box removes itself.
(function () {
  const boxes = [...document.querySelectorAll(".paper-book")];
  if (!boxes.length) return;

  const pct = (x, dp = 2) => (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(dp) + "%";
  const money = (x) => "$" + Math.round(x).toLocaleString("en-US");
  const fmtD = (s, long) => new Date(s + "T00:00:00").toLocaleDateString("en-US", long ? { month: "short", day: "numeric", year: "numeric" } : { month: "short", day: "numeric" });

  // no data yet: hide the box (and, on the homepage, its whole section)
  const drop = (b) => (b.closest("section.h-paper") || b).remove();

  function render(P) {
    if (!P || P.empty || !P.equity || P.equity.length < 2) { boxes.forEach(drop); return; }
    const eq = P.equity, e0 = eq[0].v, eN = eq[eq.length - 1].v;
    const spyMap = Object.fromEntries((P.spy || []).map((b) => [b.d, b.c]));
    const s0 = spyMap[eq[0].d] || ((P.spy || [])[0] || {}).c;
    let lastS = s0;
    // both lines as growth of $100 from the first day
    const book = eq.map((p) => (p.v / e0) * 100);
    const mkt = eq.map((p) => { if (spyMap[p.d]) lastS = spyMap[p.d]; return s0 ? (lastS / s0) * 100 : null; });
    const hasMkt = mkt.every((v) => v !== null);
    let peak = 0, mdd = 0; eq.forEach((p) => { peak = Math.max(peak, p.v); mdd = Math.min(mdd, p.v / peak - 1); });
    const ret = book[book.length - 1] / 100 - 1, sret = hasMkt ? mkt[mkt.length - 1] / 100 - 1 : null;

    boxes.forEach((el) => {
      const compact = el.hasAttribute("data-compact");
      const W = 760, H = compact ? 260 : 240, pl = 10, pr = 92, pt = 14, pb = 26;
      const all = book.concat(hasMkt ? mkt : []);
      let lo = Math.min(...all), hi = Math.max(...all); const pd = (hi - lo) * 0.12 || 1; lo -= pd; hi += pd;
      const X = (i) => pl + (i / (eq.length - 1)) * (W - pl - pr), Y = (v) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
      const path = (arr) => arr.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join("");
      const bN = book[book.length - 1], mN = hasMkt ? mkt[mkt.length - 1] : null;
      // keep the two end labels from overlapping
      let yb = Y(bN) + 4, ym = hasMkt ? Y(mN) + 4 : 0;
      if (hasMkt && Math.abs(yb - ym) < 15) { if (yb < ym) { yb -= 8; ym += 8; } else { yb += 8; ym -= 8; } }

      const svg = `<svg viewBox="0 0 ${W} ${H}" class="pb-chart" role="img" aria-label="Paper account versus the S&P 500 since ${fmtD(P.start, true)}: account ${pct(ret)}, S&P 500 ${hasMkt ? pct(sret) : "n/a"}">
        <line x1="${pl}" x2="${W - pr}" y1="${Y(100)}" y2="${Y(100)}" stroke="#cfcfcf" stroke-dasharray="3 3"/>
        ${hasMkt ? `<path d="${path(mkt)}" fill="none" stroke="#777" stroke-width="1.5" stroke-dasharray="5 4"/>` : ""}
        <path d="${path(book)}" fill="none" stroke="var(--pop-accent)" stroke-width="2.4"/>
        <text x="${W - pr + 8}" y="${yb}" font-size="13" fill="var(--pop-accent)">Account ${pct(ret, 1)}</text>
        ${hasMkt ? `<text x="${W - pr + 8}" y="${ym}" font-size="13" fill="#555">S&amp;P 500 ${pct(sret, 1)}</text>` : ""}
        <text x="${pl}" y="${H - 7}" font-size="12" fill="#555">${fmtD(eq[0].d, true)}</text>
        <text x="${W - pr}" y="${H - 7}" font-size="12" fill="#555" text-anchor="end">${fmtD(eq[eq.length - 1].d, true)}</text>
        <g class="pb-hover" style="display:none"><line y1="${pt}" y2="${H - pb}" stroke="#111" stroke-width="1"/>
          <circle r="4" fill="var(--pop-accent)"/>${hasMkt ? '<circle r="3.5" fill="#777"/>' : ""}</g>
        <rect x="${pl}" y="${pt}" width="${W - pl - pr}" height="${H - pt - pb}" fill="transparent" class="pb-hit"/></svg>`;

      const rows = compact ? "" : (P.positions || []).slice(0, 15).map((p) =>
        `<tr><td>${p.sym}</td><td>${p.side}</td><td class="num">${p.w.toFixed(1)}%</td><td class="num ${p.pl >= 0 ? "up" : "dn"}">${pct(p.pl / 100)}</td></tr>`).join("");
      const heading = el.querySelector("h2") ? el.querySelector("h2").outerHTML : "";

      el.innerHTML = `${heading}
        <div class="pb-stats">
          <div><span>Account since ${fmtD(P.start)}</span><strong class="${ret >= 0 ? "up" : "dn"}">${pct(ret)}</strong></div>
          ${hasMkt ? `<div><span>S&amp;P 500, same days</span><strong class="${sret >= 0 ? "up" : "dn"}">${pct(sret)}</strong></div>
          <div><span>Difference</span><strong class="${ret - sret >= 0 ? "up" : "dn"}">${pct(ret - sret)}</strong></div>` : ""}
          <div><span>Max drawdown</span><strong class="dn">${pct(mdd)}</strong></div>
          <div><span>Equity</span><strong>${money(eN)}</strong></div>
        </div>
        <div class="pb-read" aria-live="polite">Hover the chart to read any day.</div>
        ${svg}
        ${rows ? `<table class="table table-sm pb-pos"><thead><tr><th>Position</th><th>Side</th><th class="num">Weight</th><th class="num">Open P&amp;L</th></tr></thead><tbody>${rows}</tbody></table>` : ""}
        <p class="pb-note">Paper (simulated) account on Alpaca running the one Footnote Alpha strategy that survived its sealed holdout. Both lines start at $100 on ${fmtD(P.start, true)}; the S&amp;P 500 line is SPY. Updated every weekday, last ${P.asof.replace("T", " ")} UTC. A few weeks of live returns are mostly noise.${compact ? ' <a href="/projects/1_footnote_alpha/#live-paper-book">Positions and the research behind it</a>' : ""}</p>`;

      // hover readout
      const s = el.querySelector("svg"), g = s.querySelector(".pb-hover"), read = el.querySelector(".pb-read");
      const [cb, cm] = g.querySelectorAll("circle"), ln = g.querySelector("line");
      const show = (e) => {
        const r = s.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
        const i = Math.max(0, Math.min(eq.length - 1, Math.round(((x - pl) / (W - pl - pr)) * (eq.length - 1))));
        g.style.display = ""; ln.setAttribute("x1", X(i)); ln.setAttribute("x2", X(i));
        cb.setAttribute("cx", X(i)); cb.setAttribute("cy", Y(book[i]));
        if (cm) { cm.setAttribute("cx", X(i)); cm.setAttribute("cy", Y(mkt[i])); }
        read.innerHTML = `<b>${fmtD(eq[i].d, true)}</b> <span class="pb-acc">Account ${pct(book[i] / 100 - 1)}</span>${hasMkt ? ` <span class="pb-mkt">S&amp;P 500 ${pct(mkt[i] / 100 - 1)}</span>` : ""}`;
      };
      s.querySelector(".pb-hit").addEventListener("pointermove", show);
      s.querySelector(".pb-hit").addEventListener("pointerdown", show);
      s.addEventListener("pointerleave", () => { g.style.display = "none"; read.textContent = "Hover the chart to read any day."; });
    });
  }

  window.renderPaperBook = render; // lets the page be checked with sample data
  fetch("/assets/data/paper.json?v=" + Date.now().toString().slice(0, -5)).then((r) => r.json()).then(render).catch(() => boxes.forEach(drop));
})();
