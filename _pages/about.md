---
layout: home
title: about
permalink: /
subtitle: >
  <span class="intro-line">Undergraduate at Harvard University</span>
  <span class="intro-sub">A.B. candidate in Applied Mathematics and Economics, expected May 2030</span>
  <span class="intro-line">Equity research and asset pricing</span>
  <span class="intro-sub">Venture capital analyst, Harvard Undergraduate Capital Partners · Former intern, Ariel Investments</span>
  <span class="intro-contact">Email: <a href="mailto:djchang@college.harvard.edu">djchang@college.harvard.edu</a></span>
  <span class="intro-links"><a href="/research/">Research</a><a href="/projects/">Projects</a><a href="https://github.com/djchang1234">GitHub</a><a href="/cv/">CV</a></span>

profile:
  align: right
  image: prof_pic.jpg
  image_circular: false

selected_papers: false
social: false

announcements:
  enabled: true
  scrollable: false
  limit: 5

latest_posts:
  enabled: false
  scrollable: false
  limit: 5
---

<section class="h-hero" id="top"><canvas id="heroField" aria-label="Fifty-four stocks' five-year price paths"></canvas><div class="h-field-label" id="heroLabel"></div><span class="h-hero-tag">Fig. 1: every line is a stock's last five years. Crimson lines are ones I've pitched. Hover to name one; click to chart it.</span></section>

<section class="h-hero2">
  <div class="h-intro">
    <h1 class="h-name" aria-label="Daniel Chang"><span class="h-word">Daniel</span> <span class="h-word">Chang</span></h1>
    <svg class="h-spark" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0 C53 40 60 47 100 50 C60 53 53 60 50 100 C47 60 40 53 0 50 C40 47 47 40 50 0Z"/></svg>
    <div class="h-introrow">
      <p class="h-role">Applied Mathematics &amp; Economics at Harvard <em>·</em> VC analyst at HUCP <em>·</em> formerly Ariel Investments</p>
      <nav class="h-actions" aria-label="Quick links">
        <a href="/#experience">Experience</a><a href="/research/">Research</a><a href="/cv/">CV</a>
        <a class="h-icon" href="https://github.com/djchang1234" aria-label="GitHub"><i class="fa-brands fa-github"></i></a>
        <a class="h-icon" href="mailto:djchang@college.harvard.edu" aria-label="Email"><i class="fa-solid fa-envelope"></i></a>
        <button class="h-icon" id="contrastToggle" type="button" aria-label="Switch contrast" title="Switch contrast"><i class="fa-solid fa-circle-half-stroke"></i></button>
      </nav>
    </div>
  </div>

  <div class="mkt" id="mkt">
    <div class="mkt-top">
      <div class="mkt-chips" role="tablist" aria-label="Choose a ticker"></div>
      <form class="mkt-search" id="mktSearch" autocomplete="off"><input id="mktInput" list="mktList" placeholder="Any S&amp;P 500 ticker" aria-label="Chart any S&amp;P 500 ticker" maxlength="8"><datalist id="mktList"></datalist><button type="submit">Chart</button></form>
      <div class="mkt-ranges" role="tablist" aria-label="Choose a period">
        <button data-w="52">1Y</button><button data-w="156">3Y</button><button data-w="0" class="on">5Y</button>
      </div>
    </div>
    <div class="mkt-read" aria-live="polite">
      <div class="mkt-name"><strong id="mktTicker">EVR</strong> <span id="mktName">Evercore</span></div>
      <div class="mkt-stats" id="mktStats"></div>
    </div>
    <div class="mkt-canvas"><canvas id="mktChart" aria-label="Interactive chart: growth of $100"></canvas><div class="mkt-tip" id="mktTip"></div></div>
    <div class="mkt-foot"><span id="mktHint">Hover to read a date. Click and drag to measure a move. Crimson flags mark my pitches.</span><span id="mktAsof"></span></div>
  </div>
</section>
<script>window.PITCHES = [{% for m in site.memos %}{"t": "{{ m.ticker }}", "date": "{{ m.date | date: '%Y-%m-%d' }}", "price": "{{ m.price }}", "rec": "{{ m.rec }}", "url": "{{ m.url | relative_url }}"}{% unless forloop.last %},{% endunless %}{% endfor %}];</script>

<div class="h-tape" data-tape aria-label="Weekly returns"><div class="h-tape-track"></div></div>

<section class="h-about" id="about">
  <div class="h-label">About</div>
  <div class="h-about-body">
    <img class="h-photo reveal" src="/assets/img/prof_pic.jpg" alt="Daniel Chang">
    <div class="h-about-text">
<p class="reveal h-lede">I study Applied Mathematics and Economics at Harvard and care most about public equities and asset pricing: what a business is worth, and why markets price risk the way they do.</p>
<ul class="h-facts reveal">
  <li><span>Now</span><div>Venture capital analyst, Harvard Undergraduate Capital Partners</div></li>
  <li><span>Before</span><div>Investment research intern, Ariel Investments</div></li>
  <li><span>Building</span><div><a href="/projects/1_footnote_alpha/">Footnote Alpha</a>, ~240 return signals tested, one live</div></li>
  <li><span>Pitched</span><div><a href="/research/evercore/">Evercore</a> (HFAC finalist) · <a href="/research/ftai/">FTAI</a> (Point72)</div></li>
  <li><span>Outside</span><div>Golf (2x state qualifier), poker, mechanical watches; Korean and Spanish</div></li>
</ul>
</div>
  </div>
</section>

<section class="h-exp" id="experience">
  <div class="h-label">Experience</div>
  {% assign S = site.data.cv.cv.sections %}
  {% assign t0 = 2024 | times: 12 | plus: 5 %}{% assign t1 = 2027 | times: 12 | plus: 0 %}{% assign span = t1 | minus: t0 %}
  {% assign nowm = site.time | date: "%Y" | times: 12 | plus: 0 %}{% assign nowmm = site.time | date: "%m" | plus: 0 | minus: 1 %}{% assign nowm = nowm | plus: nowmm %}
  <div class="tl">
    <div class="tl-axis">{% for y in (2025..2026) %}{% assign m = y | times: 12 | minus: t0 %}<span style="left: {{ m | times: 100.0 | divided_by: span }}%">{{ y }}</span>{% endfor %}</div>
    {% for e in S.Experience %}
      {% if e.date %}{% assign sd = e.date %}{% assign ed = e.date %}{% else %}{% assign sd = e.start_date %}{% assign ed = e.end_date %}{% endif %}
      {% assign sm = sd | slice: 0, 4 | times: 12 | plus: 0 %}{% assign smo = sd | slice: 5, 2 | plus: 0 | minus: 1 %}{% assign sm = sm | plus: smo %}
      {% if ed == "present" %}{% assign em = nowm %}{% else %}{% assign em = ed | slice: 0, 4 | times: 12 | plus: 0 %}{% assign emo = ed | slice: 5, 2 | plus: 0 %}{% assign em = em | plus: emo %}{% endif %}
      {% assign left = sm | minus: t0 | times: 100.0 | divided_by: span %}{% assign width = em | minus: sm | times: 100.0 | divided_by: span %}
      <div class="tl-row reveal">
        <div class="tl-name"><strong>{{ e.company | split: " (" | first | split: "," | first }}</strong><span>{{ e.position | split: "," | first | split: " (" | first }}</span></div>
        <div class="tl-track"><i class="tl-bar{% if ed == 'present' %} now{% endif %}" style="left: {{ left }}%; width: max(10px, {{ width }}%)" title="{{ e.highlights | first }}"></i></div>
      </div>
    {% endfor %}
  </div>
  <p class="xp-cv"><a href="/cv/">Full experience, education and skills →</a></p>
</section>

<section class="h-record">
  <div class="h-label">Record</div>
  <div class="bento">
    <div class="b-cell b-big"><div><strong data-count="2">2</strong><span class="b-of"> / 2</span></div><p>stock pitches adopted by Ariel Investments' investment committee</p></div>
    <div class="b-cell b-hatch" aria-hidden="true"></div>
    <div class="b-cell"><strong data-count="240" data-prefix="~">~240</strong><p>return signals tested under pre-registered rules; one survived the sealed holdout</p></div>
    <div class="b-cell"><strong data-count="12.5" data-suffix="%">12.5%</strong><p>a year net of costs for commodity basis momentum, out of sample (2021–2026)</p></div>
    <div class="b-cell b-big"><strong data-count="75" data-suffix="+">75+</strong><p>startups sourced as a venture capital analyst at HUCP</p></div>
    <div class="b-cell b-hatch" aria-hidden="true"></div>
    <div class="b-cell"><strong>Point72</strong><p>stock pitch competition: FTAI Aviation, long</p></div>
    <div class="b-cell"><strong>Finalist</strong><p>HFAC Stock Pitch Competition, 2026: Evercore, long, $395 target</p></div>
    <div class="b-cell"><strong>Top 10</strong><p>Crimson Global Case Competition</p></div>
    <div class="b-cell b-star" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M50 0 C53 40 60 47 100 50 C60 53 53 60 50 100 C47 60 40 53 0 50 C40 47 47 40 50 0Z"/></svg></div>
  </div>
</section>

<div class="h-tape" data-tape aria-hidden="true"><div class="h-tape-track"></div></div>

<section class="h-work" id="projects">
  <div class="h-work-pin">
    <div class="h-work-capsule"><span>W</span><span>O</span><span>R</span><span>K</span></div>
  </div>
  <ol class="h-index">
  {% assign memos = site.memos | sort: "date" | reverse %}
  {% for m in memos %}
    <li><a href="{{ m.url | relative_url }}" data-img="{{ m.img }}">
      <span class="i-num">{{ forloop.index | prepend: '0' | slice: -2, 2 }}</span>
      <span class="i-title">{{ m.company }} <em>({{ m.ticker }})</em></span>
      <span class="i-kind"><span class="pill pill-{{ m.rec | downcase }}">{{ m.rec }}</span> memo</span>
      <span class="i-year">{{ m.date | date: "%Y" }}</span>
      <img class="i-thumb" src="{{ m.img }}" alt="" loading="lazy">
    </a></li>
  {% endfor %}
  {% assign nm = memos | size %}
  {% assign projects = site.projects | sort: "importance" %}
  {% for p in projects %}
    {% assign n = forloop.index | plus: nm %}
    <li><a href="{% if p.redirect %}{{ p.redirect | relative_url }}{% else %}{{ p.url | relative_url }}{% endif %}" data-img="{{ p.img }}">
      <span class="i-num">{{ n | prepend: '0' | slice: -2, 2 }}</span>
      <span class="i-title">{{ p.title | split: ':' | first }}</span>
      <span class="i-kind">{{ p.category }}</span>
      <span class="i-year">{{ p.year }}</span>
      {% if p.img %}<img class="i-thumb" src="{{ p.img }}" alt="" loading="lazy">{% endif %}
    </a></li>
  {% endfor %}
  </ol>
  <img class="h-preview" id="workPreview" alt="" aria-hidden="true">
</section>

<section class="h-now">
  <div class="h-label">Recently</div>
  <ul class="h-news">
  {% assign news = site.news | reverse %}
  {% for item in news limit: 6 %}
    <li class="reveal"><time>{{ item.date | date: "%b %d, %Y" }}</time><span>{{ item.content | remove: '<p>' | remove: '</p>' }}</span></li>
  {% endfor %}
  </ul>
</section>

<section class="h-contact" id="contact">
  <p class="reveal">Get in touch about research, investing, or a stock you think I'm wrong about.</p>
  <a class="h-mail" href="mailto:djchang@college.harvard.edu">djchang@college.harvard.edu</a>
  <div class="h-foot-name" aria-hidden="true">Daniel Chang</div>
</section>
