---
layout: page
title: tools
permalink: /tools/
description: Finance tools I'm building. First up, pick a stock and find the portfolio that fits around it.
nav: true
nav_order: 3
---

<div class="demo-banner"><strong>Demo.</strong> Returns, volatilities and correlations below are illustrative numbers I made up to show how the tool will work. They are not real market data, and nothing here is investment advice.</div>

<section class="opt">
  <h2 class="section-title">Portfolio builder</h2>
  <form class="opt-form" id="optForm" autocomplete="off">
    <label for="optTicker">Start with a stock</label>
    <div class="opt-row">
      <input id="optTicker" list="optTickers" value="EVR" spellcheck="false" aria-describedby="optHelp">
      <datalist id="optTickers"></datalist>
      <label class="opt-small" for="optN">Add</label>
      <select id="optN" aria-label="Number of companion stocks">
        <option>3</option><option selected>4</option><option>5</option><option>6</option>
      </select>
      <span class="opt-small">companions</span>
      <button type="submit">Build portfolio</button>
    </div>
    <p class="opt-help" id="optHelp"></p>
  </form>

  <div class="opt-steps">
    <div class="opt-card">
      <h3><span class="step">1</span> Best companions</h3>
      <p class="opt-note">Picked one at a time: each pick is the stock that raises the portfolio's Sharpe ratio the most.</p>
      <table class="opt-table" id="optTable"></table>
    </div>
    <div class="opt-card">
      <h3><span class="step">2</span> Your stock alone vs. optimized</h3>
      <div class="opt-compare" id="optCompare"></div>
      <h4>Weights</h4>
      <div id="optWeights"></div>
    </div>
  </div>

  <div class="opt-card opt-chart-card">
    <h3><span class="step">3</span> Efficient frontier</h3>
    <p class="opt-note">Each faint dot is a random mix of these stocks. The curve is the best return for each level of risk (long-only). The star is the max-Sharpe portfolio; the line through it is the capital market line.</p>
    <canvas id="optChart" role="img" aria-label="Efficient frontier chart"></canvas>
    <div class="opt-legend">
      <span><i class="lg lg-cloud"></i>Random portfolios</span>
      <span><i class="lg lg-front"></i>Efficient frontier</span>
      <span><i class="lg lg-star"></i>Max Sharpe</span>
      <span><i class="lg lg-min"></i>Min variance</span>
      <span><i class="lg lg-pick"></i>Your stock</span>
    </div>
  </div>
</section>

<h2 class="section-title">How the real version will work</h2>
<ol class="pipeline">
  <li><strong>Prices.</strong> A nightly GitHub Action pulls five years of daily prices for a stock universe and saves them as a JSON file on this site, so the page stays static and fast.</li>
  <li><strong>Estimates.</strong> Expected returns from a factor model; covariance from daily returns with Ledoit–Wolf shrinkage, so the optimizer doesn't chase noise.</li>
  <li><strong>Screen.</strong> For the stock you enter, rank candidates by how much each one adds to the portfolio's Sharpe ratio, given what's already in it.</li>
  <li><strong>Optimize.</strong> Markowitz mean-variance: long-only, with weight caps, solving for the max-Sharpe and minimum-variance portfolios.</li>
  <li><strong>Check.</strong> Backtest the suggested portfolio out of sample, so the result isn't just the past fitted perfectly.</li>
</ol>

<h2 class="section-title">Coming next</h2>
<div class="card-grid">
  <div class="card-x">
    <img src="https://picsum.photos/id/1076/800/450" alt="" loading="lazy">
    <div class="card-x-body"><div class="card-x-meta"><span class="pill">Planned</span></div><h3>Factor exposure checker</h3><p>Enter a portfolio and see its loadings on market, size, value, momentum and quality.</p></div>
  </div>
  <div class="card-x">
    <img src="https://picsum.photos/id/1056/800/450" alt="" loading="lazy">
    <div class="card-x-body"><div class="card-x-meta"><span class="pill">Planned</span></div><h3>Pitch scorecard</h3><p>Track every price target I publish against what the stock actually did.</p></div>
  </div>
</div>

<script src="{{ '/assets/js/optimizer.js' | relative_url }}"></script>
