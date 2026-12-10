---
layout: page
title: "One engine, every output: a code-generated equity pitch"
description: A Python pipeline that builds the Evercore model, deck, memo and evidence log from a single source of truth.
img: /assets/img/charts/evr.svg
importance: 2
category: finance
---

For our Evercore (EVR) pitch, I rebuilt the team's spreadsheet as a Python engine so that every number in the model, the slides and the memo comes from one place.

## How it works

- **Engine.** Holds every input (FY2018–2025 10-K history, the Q3 2026 10-Q, price, a CAPM cost of equity) and the forecast logic for 2026–2030.
- **Banker capacity model.** Advisory revenue is modeled as *productive senior managing directors × revenue per productive SMD*. The roster rolls forward with attrition, lateral hires and promotions, and each hiring class is weighted by a ramp schedule, because a new MD takes about two years to reach full productivity.
- **Full P&L.** Comp ratio, non-comp growth, tax, noncontrolling interests, buybacks and diluted EPS, with Q4 2026 modeled separately.
- **Scenarios.** A "market-implied" case that solves for the M&A cycle the Street is pricing in, plus Bear, Base (our long) and Bull, and a value bridge that turns each thesis lever on one at a time.
- **Outputs.** The build scripts write an Excel workbook with live formulas, the PowerPoint deck (native charts, waterfalls, footnoted sources), the memo, and an evidence register that links each claim to its SEC filing.

## Checking the work

Every formula in the generated workbook is evaluated independently and compared with the Python engine: all four scenarios match to eight decimal places, with 14 integrity checks. Rebuilding the model this way surfaced **14 errors** in the original team spreadsheet, each documented and fixed.

Read the investment case: [Evercore memo →](/research/evercore/)

**Tools:** Python, openpyxl, pycel, python-pptx, pandas, SEC EDGAR. Built with an AI coding agent under my direction. Source code and data aren't posted because they include licensed consensus and broker data.
