"""Draw the site's data charts (SVG) from assets/data/prices.json.

For every memo in _memos/ with a `ticker:` it writes
assets/img/charts/<ticker>.svg: growth of $1 in the stock vs. the S&P 500
(SPY) over the data window, with the memo date marked.

Run after scripts/fetch_prices.py:  python scripts/make_charts.py
Needs: pip install matplotlib
"""

from __future__ import annotations

import json
import re
from datetime import date
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.dates as mdates  # noqa: E402
import matplotlib.patches  # noqa: E402,F401
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib import font_manager  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "assets" / "data" / "prices.json"
OUT = ROOT / "assets" / "img" / "charts"
ACCENT = "#a51c30"
GREY = "#9a9a9a"

for f in font_manager.findSystemFonts():
    if "Times New Roman" in f:
        font_manager.fontManager.addfont(f)
plt.rcParams.update({
    "font.family": "serif",
    "font.serif": ["Times New Roman", "Times", "DejaVu Serif"],
    "font.size": 12,
    "axes.edgecolor": "#222",
    "axes.linewidth": 0.8,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "xtick.color": "#333",
    "ytick.color": "#333",
    "svg.fonttype": "none",  # keep text as text
})


def growth(returns: list[int | None]) -> list[float | None]:
    out, level = [], None
    for r in returns:
        if r is None:
            out.append(None)
            continue
        level = 1.0 if level is None else level * (1 + r / 1e4)
        out.append(level)
    return out


def memos() -> list[dict]:
    items = []
    for p in sorted((ROOT / "_memos").glob("*.md")):
        fm = p.read_text().split("---")[1]
        get = lambda k: (m.group(1).strip().strip('"') if (m := re.search(rf"^{k}:\s*(.+)$", fm, re.M)) else None)  # noqa: E731
        if get("ticker"):
            items.append({"ticker": get("ticker").split()[0].upper(), "date": get("date")})
    return items


def price_chart(d: dict, ticker: str, mark: str | None) -> None:
    if ticker not in d["r"]:
        print(f"skip {ticker}: not in price data")
        return
    dates = [date.fromisoformat(x) for x in d["dates"]]
    s, m = growth(d["r"][ticker]), growth(d["r"][d["market"]])
    first = next(i for i, v in enumerate(s) if v is not None)
    base_m = m[first] / 1.0 if first else 1.0
    m = [v / base_m if v is not None and i >= first else None for i, v in enumerate(m)]

    fig, ax = plt.subplots(figsize=(8, 3.6), dpi=100)
    ax.plot(dates, m, color=GREY, lw=1.6, label="S&P 500 (SPY)")
    ax.plot(dates, s, color=ACCENT, lw=2.4, label=ticker)
    ax.axhline(1, color="#ccc", lw=0.8, zorder=0)
    if mark:
        md = date.fromisoformat(mark)
        if dates[0] <= md <= dates[-1]:
            ax.axvline(md, color="#e4572e", lw=1.2, ls="--")
            ax.text(md, ax.get_ylim()[1], " memo", color="#e4572e", va="top", fontsize=11)
    ax.yaxis.set_major_formatter(lambda v, _: f"${v:.1f}")
    ax.xaxis.set_major_locator(mdates.YearLocator())
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%Y"))
    ax.set_ylabel("Growth of $1")
    ax.legend(frameon=False, loc="upper left")
    ax.grid(axis="y", color="#eee", lw=0.8)
    fig.tight_layout()
    save(fig, f"{ticker.lower()}.svg")


def save(fig, name: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT / name, facecolor="white")
    plt.close(fig)
    print(f"wrote {name}")


def tstat_chart() -> None:
    """footnote_alpha: every headline test against the t = 3.0 multiple-testing hurdle.
    Numbers are copied from footnote_alpha/docs (RESEARCH_LOG, PHILOSOPHY); gross/net as labeled."""
    rows = [
        ("Uncertain tax positions (net FF6)", -2.16),
        ("Lottery-stock (MAX) avoid rule (net)", -1.0),
        ("Lazy Prices, 10-K text changes (net)", -0.63),
        ("Payout stress (gross FF6)", 1.55),
        ("Carry, cross-asset", 2.71),
        ("R&D intensity (FF6)", 2.9),
        ("Commodity basis momentum, holdout 2021-26", 2.41),
        ("Owner-operators (net FF6, unconfirmed)", 3.76),
        ("Trend, cross-asset", 3.78),
        ("Losers with insider buying (gross FF6)", 4.2),
        ("Commodity basis momentum, in-sample (net)", 4.39),
    ]
    fig, ax = plt.subplots(figsize=(8, 4.6), dpi=100)
    names = [r[0] for r in rows][::-1]
    vals = [r[1] for r in rows][::-1]
    colors = [ACCENT if v >= 3 else ("#333333" if v < 0 else GREY) for v in vals]
    ax.barh(names, vals, color=colors, height=0.62)
    ax.axvline(3.0, color="#e4572e", ls="--", lw=1.3)
    ax.text(3.05, len(rows) - 0.4, "t = 3.0 hurdle", color="#e4572e", fontsize=11, va="top")
    ax.axvline(0, color="#222", lw=0.8)
    ax.set_xlabel("t-statistic")
    ax.tick_params(axis="y", length=0, labelsize=11)
    ax.grid(axis="x", color="#eee", lw=0.8)
    ax.set_axisbelow(True)
    fig.tight_layout()
    save(fig, "footnote_alpha_tstats.svg")


def frontier_chart(d: dict, tickers: list[str], look: int = 156) -> None:
    """Efficient frontier (long-only) from real weekly returns, like the Tools page."""
    import numpy as np
    from scipy.optimize import minimize

    T = len(d["dates"]); s = T - look
    rf = np.array(d["rf"][s:]) / 1e4
    R = np.array([np.array(d["r"][t][s:], dtype=float) / 1e4 for t in tickers])
    em = np.array(d["r"][d["market"]][s:]) / 1e4 - rf
    beta = np.array([np.cov(r - rf, em)[0, 1] / np.var(em, ddof=1) for r in R])
    rfn = (1 + d["rf"][-1] / 1e4) ** 52 - 1
    mu = rfn + beta * em.mean() * 52
    S = np.cov(R) * 52
    n = len(tickers); b = [(0, 1)] * n
    cons = [{"type": "eq", "fun": lambda w: w.sum() - 1}]
    vols, rets = [], []
    for target in np.linspace(mu.min(), mu.max(), 40):
        c = cons + [{"type": "eq", "fun": lambda w, t=target: w @ mu - t}]
        r = minimize(lambda w: w @ S @ w, np.ones(n) / n, bounds=b, constraints=c, method="SLSQP")
        if r.success:
            vols.append(np.sqrt(r.x @ S @ r.x)); rets.append(r.x @ mu)
    sh = minimize(lambda w: -(w @ mu - rfn) / np.sqrt(w @ S @ w), np.ones(n) / n, bounds=b, constraints=cons, method="SLSQP").x
    rng = np.random.default_rng(0)
    W = rng.dirichlet(np.ones(n), 3000)
    cv = np.sqrt(np.einsum("ij,jk,ik->i", W, S, W)); cr = W @ mu
    fig, ax = plt.subplots(figsize=(8, 4.2), dpi=100)
    ax.scatter(cv, cr, s=3, color=ACCENT, alpha=0.18, lw=0)
    i = int(np.argmin(vols))
    ax.plot(vols[i:], rets[i:], color=ACCENT, lw=2.6)
    sv, sr = np.sqrt(sh @ S @ sh), sh @ mu
    xmax = max(np.sqrt(np.diag(S))) * 1.1
    ax.plot([0, xmax], [rfn, rfn + (sr - rfn) / sv * xmax], color="#666", ls="--", lw=1.1)
    ax.scatter([sv], [sr], marker="*", s=260, color="#f5b301", edgecolor="#333", zorder=5)
    for t, v, r in zip(tickers, np.sqrt(np.diag(S)), mu):
        ax.scatter([v], [r], s=18, color="#111", zorder=4)
        ax.annotate(t, (v, r), xytext=(5, -3), textcoords="offset points", fontsize=11)
    ax.set_xlim(0, xmax)
    ax.xaxis.set_major_formatter(lambda v, _: f"{v:.0%}")
    ax.yaxis.set_major_formatter(lambda v, _: f"{v:.0%}")
    ax.set_xlabel("Risk (annual volatility)"); ax.set_ylabel("CAPM expected return")
    ax.grid(color="#eee", lw=0.8); ax.set_axisbelow(True)
    fig.tight_layout()
    save(fig, "frontier.svg")


def color_wheel() -> None:
    """Clothesify: the 12-hue wheel its outfit scorer uses (complementary pair highlighted)."""
    import colorsys
    import numpy as np
    fig, ax = plt.subplots(figsize=(8, 4.2), dpi=100, subplot_kw={"aspect": "equal"})
    for k in range(12):
        c = colorsys.hsv_to_rgb(k / 12, 0.75, 0.92)
        ax.add_patch(matplotlib.patches.Wedge((0, 0), 1, 90 - (k + 1) * 30, 90 - k * 30, width=0.38, color=c, ec="white", lw=2))
    a1, a2 = np.deg2rad(90 - 15), np.deg2rad(90 - 195)
    ax.plot([0.8 * np.cos(a1), 0.8 * np.cos(a2)], [0.8 * np.sin(a1), 0.8 * np.sin(a2)], color="#111", lw=1.5, ls="--")
    ax.text(1.35, 0.45, "+3  complementary, analogous,\n      or neutral + color", fontsize=12, va="center")
    ax.text(1.35, 0.0, "+2  two neutrals, or a color twice", fontsize=12, va="center")
    ax.text(1.35, -0.45, "−2  clash", fontsize=12, va="center")
    ax.set_xlim(-1.1, 3.6); ax.set_ylim(-1.1, 1.1); ax.axis("off")
    fig.tight_layout()
    save(fig, "clothesify_wheel.svg")


def title_card(name: str, big: str, sub: str, bg: str) -> None:
    """Plain typographic thumbnail for projects without a natural chart."""
    fig = plt.figure(figsize=(8, 4.2), dpi=100, facecolor=bg)
    fig.text(0.07, 0.56, big, fontsize=64, color="#111", va="center")
    fig.text(0.07, 0.24, sub, fontsize=19, color="#333", va="center")
    OUT.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT / name, facecolor=bg)
    plt.close(fig)
    print(f"wrote {name}")


def memo_charts() -> None:
    """Charts for the memos. Numbers come from Daniel's team decks (public filings and data)."""
    import numpy as np

    # --- Evercore: senior MD headcount (10-K / 10-Q), 2007 to Q3 2026
    yrs = list(range(2007, 2026)) + ["Q3'26"]
    smd = [28, 35, 41, 47, 60, 60, 67, 68, 79, 81, 87, 98, 112, 107, 114, 130, 136, 144, 171, 191]
    fig, ax = plt.subplots(figsize=(8, 3.6), dpi=100)
    ax.bar([str(y) for y in yrs], smd, color=[ACCENT if str(y) in ("2025", "Q3'26") else "#e0a3ad" for y in yrs])
    for i in (0, 8, 12, 18, 19):
        ax.text(i, smd[i] + 3, str(smd[i]), ha="center", fontsize=11)
    ax.set_ylabel("Senior managing directors")
    ax.tick_params(axis="x", labelsize=10, rotation=60)
    ax.grid(axis="y", color="#eee"); ax.set_axisbelow(True)
    fig.tight_layout(); save(fig, "evr_smd.svg")

    # --- Evercore: net revenue, Street vs ours
    fig, ax = plt.subplots(figsize=(8, 3.6), dpi=100)
    x = np.arange(3); w = 0.36
    street = [4.91, 5.30, 5.40]; ours = [4.57, 5.31, 6.005]
    ax.bar(x - w / 2, street, w, color=GREY, label="Street consensus")
    ax.bar(x + w / 2, ours, w, color=ACCENT, label="Our model")
    for i in range(3):
        ax.text(x[i] - w / 2, street[i] + 0.05, f"${street[i]:.2f}B", ha="center", fontsize=11)
        ax.text(x[i] + w / 2, ours[i] + 0.05, f"${ours[i]:.2f}B", ha="center", fontsize=11, color=ACCENT)
    ax.set_xticks(x, ["2026E", "2027E", "2028E"]); ax.set_ylim(0, 6.8)
    ax.set_ylabel("Net revenue ($B)"); ax.legend(frameon=False, loc="upper left")
    ax.grid(axis="y", color="#eee"); ax.set_axisbelow(True)
    fig.tight_layout(); save(fig, "evr_street_vs_ours.svg")

    # --- Evercore: valuation range ("football field")
    rows = [("Street mean target", 351.5, 351.5), ("Re-rating to peer P/E", 335, 385),
            ("P/E full & fair (17.5x NTM)", 361, 361), ("Change of control (3.3x EV/rev)", 386, 386),
            ("Stress cases", 305, 344), ("DCF (10.4%, 4% growth)", 395, 395)]
    fig, ax = plt.subplots(figsize=(8, 3.6), dpi=100)
    for i, (n, lo, hi) in enumerate(rows):
        c = ACCENT if n.startswith("DCF") else ("#333333" if n.startswith("Stress") else "#e0a3ad")
        if hi - lo < 1:
            ax.scatter([lo], [i], s=90, color=c, zorder=3)
        else:
            ax.barh(i, hi - lo, left=lo, height=0.5, color=c)
        ax.text(hi + 4, i, f"${lo:.0f}" + ("" if hi - lo < 1 else f"–{hi:.0f}"), va="center", fontsize=11)
    ax.axvline(289.33, color="#111", ls="--", lw=1.2)
    ax.text(289.33, len(rows) - 0.35, " price $289", fontsize=11)
    ax.set_yticks(range(len(rows)), [r[0] for r in rows]); ax.tick_params(axis="y", length=0)
    ax.set_xlim(270, 440); ax.xaxis.set_major_formatter(lambda v, _: f"${v:.0f}")
    ax.grid(axis="x", color="#eee"); ax.set_axisbelow(True)
    fig.tight_layout(); save(fig, "evr_valuation.svg")

    # --- Evercore: 2025 revenue per established MD vs peers ($M)
    peers = [("Evercore", 27.7), ("PJT", 14.9), ("Perella", 11.7), ("Lazard", 8.7), ("Houlihan", 8.3)]
    fig, ax = plt.subplots(figsize=(8, 3.2), dpi=100)
    ax.barh([p[0] for p in peers][::-1], [p[1] for p in peers][::-1],
            color=[ACCENT if p[0] == "Evercore" else GREY for p in peers][::-1], height=0.6)
    for i, (n, v) in enumerate(peers[::-1]):
        ax.text(v + 0.4, i, f"${v}M", va="center", fontsize=11)
    ax.set_xlabel("2025 advisory revenue per established senior MD"); ax.set_xlim(0, 32)
    ax.tick_params(axis="y", length=0); ax.grid(axis="x", color="#eee"); ax.set_axisbelow(True)
    fig.tight_layout(); save(fig, "evr_rev_per_md.svg")

    # --- FTAI: segment EBITDA build
    fig, ax = plt.subplots(figsize=(8, 3.6), dpi=100)
    cols = ["2025A", "2026 guide", "2027 target"]
    aero = [671, 1050, 1400]; lease = [609, 475, 450]; power = [0, 0, 450]
    ax.bar(cols, aero, color=ACCENT, label="Aerospace Products")
    ax.bar(cols, lease, bottom=aero, color=GREY, label="Leasing / Strategic Capital")
    ax.bar(cols, power, bottom=[a + b for a, b in zip(aero, lease)], color="#f5b301", label="FTAI Power")
    for i, t in enumerate([1280, 1525, 2300]):
        ax.text(i, t + 40, f"${t / 1000:.2f}B", ha="center", fontsize=12)
    ax.set_ylabel("Segment EBITDA ($M)"); ax.set_ylim(0, 2650)
    ax.legend(frameon=False, loc="upper left"); ax.grid(axis="y", color="#eee"); ax.set_axisbelow(True)
    fig.tight_layout(); save(fig, "ftai_ebitda.svg")


def main() -> None:
    d = json.loads(DATA.read_text())
    for m in memos():
        price_chart(d, m["ticker"], m["date"])
    tstat_chart()
    frontier_chart(d, ["EVR", "AAPL", "JPM", "KO", "XOM", "GLD"])
    color_wheel()
    memo_charts()
    title_card("card_ariel.svg", "2 of 2", "stock pitches adopted at Ariel Investments", "#e3f4ea")
    title_card("card_bnpl.svg", "BNPL", "who buys now and pays later, and why", "#f7e8ea")
    title_card("card_mmf.svg", "4M+ rows", "insurers' money market fund holdings", "#f3effd")
    title_card("card_idr.svg", "min{τY, (1+r)L}", "income-driven repayment as insurance", "#fff7e0")


if __name__ == "__main__":
    main()
