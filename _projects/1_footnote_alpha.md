---
layout: page
title: "Footnote Alpha: a pre-registered search for equity anomalies"
description: Do investors underreact to what's buried in 10-K footnotes? A research system that tests every idea against the full Fama-French ladder, with the 2021+ data sealed.
img: /assets/img/charts/footnote_alpha_tstats.svg
importance: 1
category: research
---

**Status:** ongoing, Fall 2026. Python research codebase (~32,000 lines, 185 commits), paper trading since November 2026.

<div id="paperBook" class="paper-book"><h2 id="live-paper-book">Live paper book</h2><p class="pb-note">Loading the live paper account…</p></div>
<script src="/assets/js/paper.js" defer></script>

{% include doc.liquid file="/assets/pdf/footnote-alpha-report.pdf" title="Footnote Alpha: the research write-up" pages=3 note="This page as a printable report. The code and data stay private: the data is licensed (WRDS) and can't be redistributed." %}

## The question

Investors have limited attention. Information that is slow and tedious to read, like 10-K footnotes, payout strain, the terms of convertible bonds, or quiet changes in 10-K text, might be priced late. I wanted to know whether any of it predicts stock returns **after** controlling for the standard factor models, and whether it survives trading costs.

## The rules I set before looking at results

Most backtests fail because the researcher keeps trying things until one works. So I wrote the rules down first and committed them to git before computing anything:

- **The factor ladder.** A signal has to produce alpha against CAPM, then Fama-French 3, Carhart, FF5 and FF6, net of trading costs, with a Newey-West t-statistic of at least **3.0**. That is the multiple-testing bar from Harvey, Liu and Zhu (2016), not the usual 2.0.
- **No look-ahead.** Every accounting number is dated by its SEC EDGAR acceptance timestamp and only used from the next NYSE session.
- **A sealed holdout.** In-sample data ends in 2020. The 2021–2026 period can be read **once** per frozen hypothesis.
- **Count every test.** About 240 tests so far, all logged, failures included. The bar for believing a result rises with the count.

## What I found

<img src="/assets/img/charts/footnote_alpha_tstats.svg" alt="Bar chart of t-statistics for each tested signal against a 3.0 hurdle" style="width:100%;border:1px solid #e5e5e5;border-radius:10px;margin:0.5rem 0 1rem">

- **The original footnote theses failed.** All 16 signals across four hypotheses missed the bar in-sample. The best gross FF6 t-stat was 1.55. Uncertain tax positions came in with the *wrong* sign (−3.9% a year net, t = −2.16). That is a real result, and I report it.
- **Gross alpha is not net alpha.** Past losers with insider buying earned 5.2% a year gross (t = 4.2), but turned over ~80% a month. After costs: **−10.1% a year**.
- **One result survived the holdout.** Commodity basis momentum (Boons and Prado, 2019) passed in-sample (net alpha 7.2% a year, t = 4.39, Sharpe 0.78) and then passed its one-time out-of-sample read, January 2021 to March 2026: net 12.5% a year, Sharpe 1.15, alpha t = 2.41. A caveat I logged: after the original paper's sample it earned only 3.1% a year (t = 1.0), so I size it as a modest edge, not a discovery.
- **A promising lead I don't trust yet.** Firms whose CEOs own a top-decile stake earned 5.2% a year net FF6 alpha (t = 3.76), but an independent review found likely backfill bias in the ExecuComp data, so it stays "unconfirmed."

## What it became

The failures pointed toward slow, low-turnover strategies, so the project grew into a portfolio system: a valuation-and-quality stock screener, a cross-asset trend-and-carry sleeve, an analyst agent that builds three-statement models from SEC filings, and a paper-trading runner with code-enforced risk limits and frozen, versioned configurations. The current backtest (1993–2020, in-sample) earns 14.1% a year with a Sharpe of 0.79 versus 10.4% and 0.58 for the market. I treat that as an upper bound; the live paper record is weeks old and means nothing yet.

## What I learned

1. Anything cheap and fast to trade is already priced.
2. Turnover is the enemy. Estimate costs before getting excited.
3. What survives tends to be slow, unloved, and uncomfortable to hold.
4. Combining returns that don't move together is the one free lunch I have measured.

**Data and tools:** CRSP, Compustat point-in-time, ExecuComp and Thomson insider data via WRDS; SEC EDGAR/XBRL; Ken French data library. Python (pandas, statsmodels, cvxpy), pytest, git, Alpaca paper trading. I designed the hypotheses and made every research call; much of the implementation was written with an AI coding agent (Claude Code) under my direction. The code stays private because the data is under Harvard's academic license.
