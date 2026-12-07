---
layout: page
title: tools
permalink: /tools/
description: Finance tools I'm building. First up, a CAPM and Markowitz portfolio optimizer on real price data.
nav: true
nav_order: 3
---

<section class="opt" id="opt" data-src="{{ '/assets/data/prices.json' | relative_url }}">
  <h2 class="section-title">Portfolio optimizer</h2>
  <p class="opt-help"><span id="optAsof">Loading price data…</span>. Pick any stocks, and the optimizer estimates each one's beta and Sharpe ratio from past returns, then builds the efficient frontier.</p>

  <div class="opt-card">
    <label class="opt-label" for="optInput">Stocks</label>
    <div class="chips" id="optChips"></div>
    <form class="opt-row" id="optAdd" autocomplete="off">
      <input id="optInput" list="optList" placeholder="Add a ticker, e.g. MSFT" spellcheck="false" aria-label="Add a ticker">
      <datalist id="optList"></datalist>
      <button type="submit">Add</button>
    </form>
    <div class="opt-settings">
      <label>Lookback
        <select id="optLook"><option value="52">1 year</option><option value="156" selected>3 years</option><option value="260">5 years</option></select>
      </label>
      <label>Expected returns
        <select id="optModel"><option value="capm" selected>CAPM</option><option value="hist">Historical average</option></select>
      </label>
      <label>Market risk premium
        <span class="opt-unit"><input id="optMrp" type="number" step="0.5" inputmode="decimal" aria-describedby="optMrpHelp"> %</span>
      </label>
      <label>Max weight
        <select id="optCap"><option value="1">No cap</option><option value="0.5">50%</option><option value="0.4">40%</option><option value="0.3">30%</option><option value="0.25">25%</option><option value="0.2">20%</option></select>
      </label>
      <label class="opt-check"><input type="checkbox" id="optShort"> Allow short selling</label>
    </div>
    <p class="opt-note" id="optMrpHelp">Leave the premium blank to use the S&amp;P 500's realized excess return over the lookback.</p>
    <p class="opt-help" id="optStatus" aria-live="polite"></p>
  </div>

  <div class="opt-compare opt-summary" id="optSummary"></div>

  <div class="opt-card opt-chart-card">
    <h3><span class="step">1</span> Efficient frontier</h3>
    <p class="opt-note">Faint dots are random portfolios of these stocks. The blue curve is the highest expected return for each level of risk. The dashed line is the capital market line: the risk-free rate plus the max-Sharpe portfolio.</p>
    <canvas id="optChart" role="img" aria-label="Efficient frontier chart"></canvas>
    <div class="opt-legend">
      <span><i class="lg lg-cloud"></i>Random portfolios</span>
      <span><i class="lg lg-front"></i>Efficient frontier</span>
      <span><i class="lg lg-star"></i>Max Sharpe</span>
      <span><i class="lg lg-min"></i>Min variance</span>
      <span><i class="lg lg-eq"></i>Equal weight</span>
      <span><i class="lg lg-dot"></i>Single stock</span>
    </div>
  </div>

  <div class="opt-steps">
    <div class="opt-card">
      <h3><span class="step">2</span> <span id="optWeightsTitle">Max-Sharpe weights</span></h3>
      <div id="optWeights"></div>
    </div>
    <div class="opt-card">
      <h3><span class="step">3</span> Security market line</h3>
      <p class="opt-note">CAPM says every stock should sit on this line: the risk-free rate plus beta times the market's excess return. Green sticks are stocks that beat it over the window (positive alpha); red sticks lagged it.</p>
      <canvas id="smlChart" role="img" aria-label="Security market line chart"></canvas>
    </div>
  </div>

  <div class="opt-card">
    <h3><span class="step">4</span> The numbers</h3>
    <div class="opt-table-wrap"><table class="opt-table" id="optTable"></table></div>
  </div>

  <div class="opt-card">
    <h3><span class="step">5</span> What should I add?</h3>
    <p class="opt-note">Screens every stock in the data set and ranks them by how much each one raises the max-Sharpe ratio of the portfolio you've built. ETFs are left out: under CAPM the market index is itself the best portfolio, so SPY would win every time.</p>
    <button type="button" class="opt-btn" id="optSuggest">Find the best stock to add</button>
    <div id="optSuggestOut"></div>
  </div>
</section>

<h2 class="section-title">How it works</h2>
<ol class="pipeline">
  <li><strong>Data.</strong> Weekly total returns (dividends included) for the S&amp;P 500 plus a few extra stocks and ETFs, from Yahoo Finance. A GitHub Action refreshes them every weekday after the close. The S&amp;P 500 ETF (SPY) stands in for the market, and the 13-week T-bill yield is the risk-free rate.</li>
  <li><strong>CAPM.</strong> Each stock's beta comes from regressing its weekly excess returns on the market's. Expected return = risk-free rate + beta × market risk premium. Alpha is how far the stock's realized return landed above or below that line.</li>
  <li><strong>Risk.</strong> The covariance matrix comes from the same weekly returns, annualized.</li>
  <li><strong>Markowitz.</strong> The optimizer finds the minimum-variance portfolio, the max-Sharpe (tangency) portfolio, and the whole efficient frontier between them. By default it's long-only, with an optional cap on any single weight. Allowing short selling switches to the closed-form solution.</li>
</ol>
<p class="opt-note">Everything here is estimated in-sample from past returns. Betas drift, and historical averages are noisy, which is why CAPM is the default. This is a learning tool, not investment advice.</p>

<script src="{{ '/assets/js/optimizer.js' | relative_url }}"></script>
