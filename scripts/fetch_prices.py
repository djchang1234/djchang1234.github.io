"""Download price history for the portfolio optimizer on /tools/.

Writes assets/data/prices.json: weekly total returns (adjusted closes) for the
S&P 500 plus a few extra stocks and ETFs, the S&P 500 ETF (SPY) as the market,
and the 13-week T-bill yield as the risk-free rate.

Run locally:   python scripts/fetch_prices.py
Runs nightly:  .github/workflows/deploy.yml (before the site build)

Needs: pip install yfinance pandas lxml
"""

from __future__ import annotations

import io
import json
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd
import yfinance as yf

OUT = Path(__file__).resolve().parent.parent / "assets" / "data" / "prices.json"
YEARS = 5
WEEKS = 52 * YEARS
MARKET = "SPY"
RF_TICKER = "^IRX"  # 13-week T-bill, annualized percent yield

# Stocks and ETFs outside the S&P 500 worth having. name, sector
EXTRAS = {
    "EVR": ("Evercore", "Financials"),
    "LAZ": ("Lazard", "Financials"),
    "PJT": ("PJT Partners", "Financials"),
    "HLI": ("Houlihan Lokey", "Financials"),
    "MC": ("Moelis & Company", "Financials"),
    "FTAI": ("FTAI Aviation", "Industrials"),
    "PWP": ("Perella Weinberg Partners", "Financials"),
    "SPY": ("S&P 500 ETF", "ETF"),
    "QQQ": ("Nasdaq-100 ETF", "ETF"),
    "IWM": ("Russell 2000 ETF", "ETF"),
    "EFA": ("Developed ex-US ETF", "ETF"),
    "EEM": ("Emerging Markets ETF", "ETF"),
    "TLT": ("20+ Year Treasury ETF", "ETF"),
    "IEF": ("7-10 Year Treasury ETF", "ETF"),
    "LQD": ("Investment Grade Corporate Bond ETF", "ETF"),
    "HYG": ("High Yield Bond ETF", "ETF"),
    "GLD": ("Gold ETF", "ETF"),
    "VNQ": ("Real Estate ETF", "ETF"),
}


def sp500() -> dict[str, tuple[str, str]]:
    """Current S&P 500 members from Wikipedia: {yahoo_ticker: (name, sector)}."""
    req = urllib.request.Request(
        "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies",
        headers={"User-Agent": "Mozilla/5.0 (portfolio-optimizer data script)"},
    )
    html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
    table = pd.read_html(io.StringIO(html), attrs={"id": "constituents"})[0]
    return {
        str(r["Symbol"]).replace(".", "-"): (str(r["Security"]), str(r["GICS Sector"]))
        for _, r in table.iterrows()
    }


def previous_universe() -> dict[str, tuple[str, str]]:
    """Fallback if Wikipedia is unreachable: reuse the last file's tickers."""
    if not OUT.exists():
        return {}
    old = json.loads(OUT.read_text())
    return {t: (m[0], m[1]) for t, m in old["meta"].items() if m[1] != "ETF"}


TAPE = ["SPY", "QQQ", "IWM", "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "AVGO", "LLY",
        "UNH", "JPM", "V", "XOM", "CVX", "KO", "PG", "COST", "WMT", "HD", "CAT", "BA", "DIS",
        "NFLX", "EVR", "FTAI", "GLD", "TLT", "HYG", "EFA", "EEM"]
TAPE_OUT = OUT.parent / "tape.json"
HERO = ["EVR", "FTAI", "DECK", "SPY", "QQQ", "AAPL", "NVDA", "MSFT", "AMZN", "TSLA", "LLY", "XOM", "KO", "GLD", "TLT",
        # extra lines for the homepage field (the first 14 are the chart's chips)
        "GOOGL", "META", "AVGO", "JPM", "GS", "MS", "V", "MA", "UNH", "JNJ", "PFE", "CVX", "COP", "PG",
        "COST", "WMT", "HD", "MCD", "NKE", "DIS", "NFLX", "CAT", "BA", "GE", "LMT", "UNP", "NEE", "AMD",
        "INTC", "CRM", "ORCL", "PLTR", "LAZ", "PJT", "HLI", "BX", "KKR", "IWM", "EFA", "EEM"]
HERO_OUT = OUT.parent / "hero.json"


def write_tape(data: dict) -> None:
    """Small file for the homepage ticker strip: last week's and trailing-year return."""
    rows = []
    for t in TAPE:
        r = data["r"].get(t)
        if not r or r[-1] is None:
            continue
        yr = 1.0
        for v in r[-52:]:
            yr *= 1 + (v or 0) / 10000
        rows.append({"t": t, "w": round(r[-1] / 100, 2), "y": round((yr - 1) * 100, 1)})
    TAPE_OUT.write_text(json.dumps({"asof": data["asof"], "rows": rows}, separators=(",", ":")))
    print(f"Wrote {TAPE_OUT} : {len(rows)} tickers")
    # homepage chart: weekly returns (bp) for a handful of tickers
    hero = {"asof": data["asof"], "dates": data["dates"], "rf": data["rf"], "series": {}}
    for t in HERO:
        if t in data["r"]:
            hero["series"][t] = {"name": data["meta"][t][0], "r": data["r"][t]}
    HERO_OUT.write_text(json.dumps(hero, separators=(",", ":")))
    print(f"Wrote {HERO_OUT} : {len(hero['series'])} tickers")


def main() -> int:
    if "--tape-only" in sys.argv:
        write_tape(json.loads(OUT.read_text()))
        return 0
    try:
        universe = sp500()
    except Exception as e:  # noqa: BLE001
        print(f"Could not read S&P 500 list ({e}); reusing previous universe", file=sys.stderr)
        universe = previous_universe()
    universe.update(EXTRAS)
    tickers = sorted(universe)

    start = pd.Timestamp.today() - pd.DateOffset(years=YEARS, weeks=3)
    px = yf.download(tickers + [RF_TICKER], start=start, auto_adjust=True, progress=False, threads=True)["Close"]

    # Weekly (Friday) closes -> weekly simple returns
    weekly = px.resample("W-FRI").last()
    # Drop the current week if it hasn't finished yet (bins are labeled by their Friday)
    weekly = weekly[weekly.index <= pd.Timestamp.today().normalize()]
    rf_yield = weekly.pop(RF_TICKER).ffill() / 100.0  # annualized
    rets = weekly.pct_change(fill_method=None).iloc[1:]
    rets = rets.iloc[-WEEKS:]
    rf_yield = rf_yield.reindex(rets.index).ffill().bfill()
    rf_weekly = (1 + rf_yield) ** (1 / 52) - 1  # per-week risk-free return

    if MARKET not in rets or rets[MARKET].isna().sum() > 2:
        print("Market series missing; aborting", file=sys.stderr)
        return 1

    out_r, meta, dropped = {}, {}, []
    for t in tickers:
        if t not in rets:
            dropped.append(t)
            continue
        s = rets[t]
        first = s.first_valid_index()
        if first is None or s.loc[first:].notna().sum() < 52:  # need a year of data
            dropped.append(t)
            continue
        s = s.copy()
        s.loc[first:] = s.loc[first:].fillna(0.0)  # rare gaps (halts) count as flat weeks
        # basis points as integers keeps the file small; null before the stock existed
        out_r[t] = [None if pd.isna(v) else int(round(v * 10000)) for v in s.values]
        meta[t] = list(universe[t])

    data = {
        "asof": rets.index[-1].strftime("%Y-%m-%d"),
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
        "freq": 52,
        "market": MARKET,
        "dates": [d.strftime("%Y-%m-%d") for d in rets.index],
        "rf": [round(float(v) * 10000, 3) for v in rf_weekly.values],  # bp per week
        "meta": meta,
        "r": out_r,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(",", ":")))
    write_tape(data)
    print(f"Wrote {OUT} : {len(out_r)} tickers, {len(rets)} weeks through {data['asof']}"
          f" ({OUT.stat().st_size / 1e6:.2f} MB); dropped {len(dropped)}: {' '.join(dropped[:20])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
