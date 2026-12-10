"""Read-only snapshot of the Footnote Alpha paper-trading account on Alpaca.

Writes assets/data/paper.json for the site. It only makes GET requests: it never
places, changes or cancels orders. Keys come from the environment
(ALPACA_API_KEY, ALPACA_SECRET_KEY), set as GitHub Actions secrets; with no keys
it exits quietly and the committed snapshot stays.
"""
from __future__ import annotations

import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

START = "2026-11-11"  # first trading day of the paper book
TRADE = "https://paper-api.alpaca.markets"
DATA = "https://data.alpaca.markets"
OUT = Path(__file__).resolve().parent.parent / "assets" / "data" / "paper.json"


def get(base: str, path: str, params: dict | None = None):
    url = base + path + ("?" + urllib.parse.urlencode(params) if params else "")
    req = urllib.request.Request(url, headers={
        "APCA-API-KEY-ID": os.environ["ALPACA_API_KEY"],
        "APCA-API-SECRET-KEY": os.environ["ALPACA_SECRET_KEY"],
        "Accept": "application/json",
    })
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def main() -> int:
    if not os.environ.get("ALPACA_API_KEY") or not os.environ.get("ALPACA_SECRET_KEY"):
        print("No Alpaca keys set; keeping the committed paper.json")
        return 0

    acct = get(TRADE, "/v2/account")
    pos = get(TRADE, "/v2/positions")
    hist = get(TRADE, "/v2/account/portfolio/history", {"start": START, "timeframe": "1D"})
    bars = get(DATA, "/v2/stocks/SPY/bars", {"timeframe": "1Day", "start": START, "adjustment": "all", "feed": "iex", "limit": 10000})

    day = lambda ts: datetime.fromtimestamp(ts, timezone.utc).strftime("%Y-%m-%d")
    equity = [{"d": day(t), "v": round(v, 2)} for t, v in zip(hist["timestamp"], hist["equity"]) if v]
    spy = [{"d": b["t"][:10], "c": b["c"]} for b in bars.get("bars") or []]

    eq_now = float(acct["equity"])
    positions = sorted(
        ({"sym": p["symbol"], "side": p["side"], "w": round(float(p["market_value"]) / eq_now * 100, 2),
          "pl": round(float(p["unrealized_plpc"]) * 100, 2)} for p in pos),
        key=lambda x: -abs(x["w"]))

    data = {
        "asof": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
        "start": START,
        "account": {"equity": eq_now, "cash": float(acct["cash"]),
                    "long": float(acct["long_market_value"]), "short": float(acct["short_market_value"])},
        "equity": equity,
        "spy": spy,
        "positions": positions,
    }
    OUT.write_text(json.dumps(data, separators=(",", ":")))
    print(f"Wrote {OUT}: {len(equity)} days, {len(positions)} positions, equity ${eq_now:,.0f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
