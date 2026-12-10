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
  <span class="intro-links"><a href="/research/">Research</a><a href="/projects/">Projects</a><a href="https://www.linkedin.com/in/daniel-chang-05838129a/">LinkedIn</a><a href="https://github.com/djchang1234">GitHub</a><a href="/assets/pdf/daniel-chang-resume.pdf" target="_blank" rel="noopener">CV</a></span>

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



<div class="landing" id="landing" aria-label="Introduction">
  <div class="ld-inner">
    <img class="ld-logo" src="/assets/img/logo-dc.svg" alt="" width="56" height="56">
    <div class="ld-name" aria-label="Daniel Chang"><span><i>Daniel</i></span> <span><i>Chang</i></span></div>
    <p class="ld-role"><span>Applied Mathematics &amp; Economics, Harvard</span><span>Equity research · asset pricing · venture</span></p>
  </div>
  <svg class="ld-line" viewBox="0 0 1000 220" preserveAspectRatio="none" aria-hidden="true"><path id="ldPath" d=""/></svg>
  <div class="ld-tag" id="ldTag" aria-hidden="true"></div>
  <button class="ld-cue" type="button" id="ldCue">Scroll<span aria-hidden="true"></span></button>
</div>
<div class="landing-spacer" aria-hidden="true"></div>

<section class="h-hero" id="top" data-bg="#ffffff"><canvas id="heroField" aria-label="Fifty-four stocks' five-year price paths"></canvas><div class="h-field-label" id="heroLabel"></div><span class="h-hero-tag">Fig. 1: every line is a stock's last five years. Crimson lines are ones I've pitched. Hover to name one; click to chart it.</span></section>

<section class="h-hero2" data-bg="#ffffff">
  <div class="h-intro">
    <h1 class="h-name" aria-label="Daniel Chang"><span class="h-word">Daniel</span> <span class="h-word">Chang</span></h1>
    <svg class="h-spark" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0 C53 40 60 47 100 50 C60 53 53 60 50 100 C47 60 40 53 0 50 C40 47 47 40 50 0Z"/></svg>
    <div class="h-introrow">
      <p class="h-role">Applied Mathematics &amp; Economics at Harvard <em>·</em> VC analyst at HUCP <em>·</em> formerly Ariel Investments</p>
      <nav class="h-actions" aria-label="Quick links">
        <a href="/#experience">Experience</a><a href="/#research">Research</a><a href="/assets/pdf/daniel-chang-resume.pdf" target="_blank" rel="noopener">CV</a>
        <a class="h-icon" href="https://www.linkedin.com/in/daniel-chang-05838129a/" aria-label="LinkedIn"><i class="fa-brands fa-linkedin"></i></a>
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
<script>window.PITCHES = [{% for m in site.memos %}{"t": "{{ m.ticker }}", "date": "{{ m.date | date: '%Y-%m-%d' }}", "price": "{{ m.price }}", "target": "{{ m.target }}", "upside": "{{ m.upside }}", "company": "{{ m.company }}", "rec": "{{ m.rec }}", "url": "{{ m.url | relative_url }}"}{% unless forloop.last %},{% endunless %}{% endfor %}];</script>

<div class="h-tape" data-tape aria-label="Weekly returns"><div class="h-tape-track"></div></div>

<section class="h-about" id="about" data-bg="#f8f8f8">
  <span id="experience" class="anchor-alias" aria-hidden="true"></span>
  <div class="h-label">About</div>
  {% assign S = site.data.cv.cv.sections %}
  <div class="tabs about-tabs" data-tabs>
    <div class="tabs-bar" role="tablist" aria-label="About and résumé">
      <button role="tab" aria-selected="true" aria-controls="tp-about" id="tb-about">About</button>
      <button role="tab" aria-selected="false" aria-controls="tp-work" id="tb-work" tabindex="-1">Experience <sup>{{ S.Experience | size }}</sup></button>
      <button role="tab" aria-selected="false" aria-controls="tp-edu" id="tb-edu" tabindex="-1">Education <sup>{{ S.Education | size }}</sup></button>
      <button role="tab" aria-selected="false" aria-controls="tp-comp" id="tb-comp" tabindex="-1">Competitions <sup>{{ S["Competitions and Programs"] | size }}</sup></button>
      <button role="tab" aria-selected="false" aria-controls="tp-lead" id="tb-lead" tabindex="-1">Leadership <sup>{{ S.Leadership | size | plus: S.Athletics.size }}</sup></button>
      <button role="tab" aria-selected="false" aria-controls="tp-skills" id="tb-skills" tabindex="-1">Skills</button>
      <a class="tabs-more" href="/assets/pdf/daniel-chang-resume.pdf" target="_blank" rel="noopener">Résumé (PDF) →</a>
    </div>
    <div class="tabs-panels">
      <div class="tab-panel on" role="tabpanel" id="tp-about" aria-labelledby="tb-about">
        <div class="h-about-body">
          <figure class="liquid" data-liquid>
            <img class="lq-base" src="/assets/img/prof_pic.jpg" alt="Daniel Chang in a suit">
            <canvas class="lq-top" data-src="/assets/img/about_alt.jpg" aria-hidden="true"></canvas>
            <figcaption>Move over the photo</figcaption>
          </figure>
          <div class="h-about-text">
<p class="reveal">I'm a first-year at Harvard studying Applied Mathematics and Economics. I care most about public equities and asset pricing: what a business is worth, and why markets price risk the way they do.</p>
<p class="reveal"><strong>Now.</strong> I'm a venture capital analyst at Harvard Undergraduate Capital Partners, where I source early-stage companies (75+ so far) and work on diligence. This fall I also interned at Dataspace AI. On my own I run <a href="/projects/1_footnote_alpha/">Footnote Alpha</a>, a research system that has tested about 240 equity return signals under pre-registered rules; one strategy survived its sealed holdout and has been paper trading since November.</p>
<p class="reveal"><strong>Investing.</strong> This past May I interned at Ariel Investments in Chicago, where I built three-statement models and DCFs on FactSet and pitched two stocks to the investment committee; the firm bought both. Since then I've pitched <a href="/research/ftai/">FTAI Aviation</a> in Point72's stock pitch competition, and <a href="/research/evercore/">Evercore</a>, which made the final of the Harvard Financial Analysts Club's stock pitch competition. I'm also part of Celadon Capital's Asian Leadership Initiative.</p>
<p class="reveal"><strong>Research.</strong> Before college I worked at the University of Chicago: as a research assistant to Professor Ali Hortaçsu on how insurance companies invest in money market funds; at Booth's Roman Family Center for Decision Research, where I designed my own study of Buy Now, Pay Later adoption; and at Professor James Heckman's Center for the Economics of Human Development. I took finance and statistics courses at Booth through dual enrollment.</p>
<p class="reveal"><strong>Otherwise.</strong> I play golf (two-time state qualifier, and I coach younger players), poker, pickleball and too much fantasy football, and I like mechanical watches. I speak Korean and Spanish.</p>
<p class="about-jump">Résumé, right here: <button type="button" data-goto="tb-work">Experience</button><button type="button" data-goto="tb-edu">Education</button><button type="button" data-goto="tb-comp">Competitions</button><button type="button" data-goto="tb-lead">Leadership</button><button type="button" data-goto="tb-skills">Skills</button></p>
          </div>
        </div>
      </div>
      <div class="tab-panel" role="tabpanel" id="tp-work" aria-labelledby="tb-work" hidden>
        <p class="about-jump about-jump-top"><button type="button" data-goto="tb-about">← About me</button><button type="button" data-goto="tb-work" class="on" aria-current="true">Experience</button><button type="button" data-goto="tb-edu">Education</button><button type="button" data-goto="tb-comp">Competitions</button><button type="button" data-goto="tb-lead">Leadership</button><button type="button" data-goto="tb-skills">Skills</button><a class="jump-cv" href="/assets/pdf/daniel-chang-resume.pdf" target="_blank" rel="noopener">Résumé (PDF)</a></p>

        <div class="resume">
        {% for e in S.Experience %}
          <article class="rs-item">
            <header>
              <h4>{{ e.company }}</h4><span class="rs-loc">{{ e.location }}</span>
              <em>{{ e.position }}</em><span class="rs-date">{% if e.date %}{{ e.date | append: "-01" | date: "%B %Y" }}{% else %}{{ e.start_date | append: "-01" | date: "%B %Y" }} – {% if e.end_date == "present" %}Present{% else %}{{ e.end_date | append: "-01" | date: "%B %Y" }}{% endif %}{% endif %}</span>
            </header>
            <ul>{% for h in e.highlights %}<li>{{ h }}</li>{% endfor %}</ul>
          </article>
        {% endfor %}
        </div>
      </div>
      <div class="tab-panel" role="tabpanel" id="tp-edu" aria-labelledby="tb-edu" hidden>
        <p class="about-jump about-jump-top"><button type="button" data-goto="tb-about">← About me</button><button type="button" data-goto="tb-work">Experience</button><button type="button" data-goto="tb-edu" class="on" aria-current="true">Education</button><button type="button" data-goto="tb-comp">Competitions</button><button type="button" data-goto="tb-lead">Leadership</button><button type="button" data-goto="tb-skills">Skills</button><a class="jump-cv" href="/assets/pdf/daniel-chang-resume.pdf" target="_blank" rel="noopener">Résumé (PDF)</a></p>

        <div class="resume">
        {% for e in S.Education %}
          <article class="rs-item">
            <header>
              <h4>{{ e.institution }}</h4><span class="rs-loc">{{ e.location }}</span>
              <em>{{ e.studyType }}, {{ e.area }}</em><span class="rs-date">{{ e.start_date | append: "-01" | date: "%B %Y" }} – {{ e.end_date | append: "-01" | date: "%B %Y" }}</span>
            </header>
            <ul>{% for h in e.highlights %}<li>{{ h }}</li>{% endfor %}</ul>
          </article>
        {% endfor %}
        </div>
      </div>
      <div class="tab-panel" role="tabpanel" id="tp-comp" aria-labelledby="tb-comp" hidden>
        <p class="about-jump about-jump-top"><button type="button" data-goto="tb-about">← About me</button><button type="button" data-goto="tb-work">Experience</button><button type="button" data-goto="tb-edu">Education</button><button type="button" data-goto="tb-comp" class="on" aria-current="true">Competitions</button><button type="button" data-goto="tb-lead">Leadership</button><button type="button" data-goto="tb-skills">Skills</button><a class="jump-cv" href="/assets/pdf/daniel-chang-resume.pdf" target="_blank" rel="noopener">Résumé (PDF)</a></p>

        <ol class="tab-list">{% for c in S["Competitions and Programs"] %}<li>{{ c.bullet | markdownify | remove: '<p>' | remove: '</p>' }}</li>{% endfor %}</ol>
      </div>
      <div class="tab-panel" role="tabpanel" id="tp-lead" aria-labelledby="tb-lead" hidden>
        <p class="about-jump about-jump-top"><button type="button" data-goto="tb-about">← About me</button><button type="button" data-goto="tb-work">Experience</button><button type="button" data-goto="tb-edu">Education</button><button type="button" data-goto="tb-comp">Competitions</button><button type="button" data-goto="tb-lead" class="on" aria-current="true">Leadership</button><button type="button" data-goto="tb-skills">Skills</button><a class="jump-cv" href="/assets/pdf/daniel-chang-resume.pdf" target="_blank" rel="noopener">Résumé (PDF)</a></p>

        <ol class="tab-list">{% for c in S.Leadership %}<li>{{ c.bullet | markdownify | remove: '<p>' | remove: '</p>' }}</li>{% endfor %}{% for c in S.Athletics %}<li>{{ c.bullet | markdownify | remove: '<p>' | remove: '</p>' }}</li>{% endfor %}</ol>
      </div>
      <div class="tab-panel" role="tabpanel" id="tp-skills" aria-labelledby="tb-skills" hidden>
        <p class="about-jump about-jump-top"><button type="button" data-goto="tb-about">← About me</button><button type="button" data-goto="tb-work">Experience</button><button type="button" data-goto="tb-edu">Education</button><button type="button" data-goto="tb-comp">Competitions</button><button type="button" data-goto="tb-lead">Leadership</button><button type="button" data-goto="tb-skills" class="on" aria-current="true">Skills</button><a class="jump-cv" href="/assets/pdf/daniel-chang-resume.pdf" target="_blank" rel="noopener">Résumé (PDF)</a></p>

        <div class="tab-skills">{% for g in S.Skills %}<div><span>{{ g.name }}</span><p>{% for k in g.keywords %}<i>{{ k }}</i>{% endfor %}</p></div>{% endfor %}</div>
      </div>
    </div>
  </div>
</section>

<section class="h-record" data-bg="#f1f1f1">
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

<section class="h-sec" id="research" data-bg="#ebebeb">
  <div class="h-label">Research</div>
  <div class="h-inner">
{% include research_body.liquid %}
  </div>
</section>

<section class="h-lab" id="lab" data-bg="#e3e3e3">
  <div class="h-label">Lab</div>
  <div class="tabs lab-tabs" data-tabs>
    <div class="tabs-bar" role="tablist" aria-label="Lab">
      <button role="tab" aria-selected="true" aria-controls="tp-map" id="tb-map">Market map</button>
      <button role="tab" aria-selected="false" aria-controls="tp-noise" id="tb-noise" tabindex="-1">Noise machine</button>
      <button role="tab" aria-selected="false" aria-controls="tp-since" id="tb-since" tabindex="-1">Since the pitch</button>
      <button role="tab" aria-selected="false" aria-controls="tp-cloud" id="tb-cloud" tabindex="-1">Risk cloud <sup>3D</sup></button>
    </div>
    <div class="tabs-panels">
      <div class="tab-panel lab-panel" role="tabpanel" id="tp-map" aria-labelledby="tb-map">
        <div class="lab-text"><h3>Market map</h3><p>The fifty-four stocks from the top of the page, one tile each, sorted by how they did over the period you pick. Green rose, crimson fell; the deeper the color, the bigger the move. Click a tile to chart it.</p>
          <div class="lab-seg" data-map-range><button data-w="4">1M</button><button data-w="13">3M</button><button data-w="52" class="on">1Y</button><button data-w="0">5Y</button></div>
          <p class="lab-note" id="mapNote"></p></div>
        <div class="map-grid" id="mapGrid"></div>
      </div>
      <div class="tab-panel lab-panel" role="tabpanel" id="tp-noise" aria-labelledby="tb-noise" hidden>
        <div class="lab-text"><h3>Noise machine</h3><p>Press run and it invents 240 trading strategies made of pure coin flips: twenty years of random monthly returns with no edge at all. Each lands in the histogram at its t-statistic. Around one in twenty clears the textbook bar of 2. That is why <a href="/projects/1_footnote_alpha/">Footnote Alpha</a> counts every test and asks for 3.</p>
          <div class="lab-seg"><button id="noiseRun" class="on">Run 240 strategies</button></div>
          <dl class="lab-stats" id="noiseStats"></dl></div>
        <div class="lab-canvas"><canvas id="noiseCv" aria-label="Histogram of t-statistics from random strategies"></canvas></div>
      </div>
      <div class="tab-panel lab-panel" role="tabpanel" id="tp-since" aria-labelledby="tb-since" hidden>
        <div class="lab-text"><h3>Since the pitch</h3><p>How my published pitches have done since the day I pitched them, against the S&amp;P 500 over the same weeks and against the upside we argued for. Total returns from weekly data, so a few days of rounding either way. A short window says little about whether the thesis was right.</p><p class="lab-note" id="sinceNote"></p></div>
        <div class="since" id="sinceBox"></div>
      </div>
      <div class="tab-panel lab-panel" role="tabpanel" id="tp-cloud" aria-labelledby="tb-cloud" hidden>
        <div class="lab-text"><h3>Risk cloud</h3><p>Every stock as a point in three dimensions: yearly return, volatility and beta to the S&amp;P 500, all over the last five years. Drag to turn it. The cloud shows the trade-off the textbook promises (more risk, more return) is loose in practice: plenty of volatile names went nowhere.</p><p class="lab-note">Drag to rotate · hover a point · click to chart</p></div>
        <div class="lab-canvas cloud"><canvas id="cloudCv" aria-label="3D scatter of stocks by return, volatility and beta"></canvas><div class="h-field-label" id="cloudLabel"></div></div>
      </div>
    </div>
  </div>
</section>

<div class="h-tape" data-tape aria-hidden="true"><div class="h-tape-track"></div></div>

<section class="h-work" id="projects" data-bg="#dbdbdb">
  <div class="h-label">Projects</div>
  <div class="tabs-bar work-filter" role="toolbar" aria-label="Filter work">
    <button aria-pressed="true" data-filter="all">All</button><button aria-pressed="false" data-filter="memo">Memos</button><button aria-pressed="false" data-filter="research">Research</button><button aria-pressed="false" data-filter="finance">Finance</button><button aria-pressed="false" data-filter="software">Software</button><button aria-pressed="false" data-filter="pdf">With PDF</button>
  </div>
  <ol class="h-index">
  {% assign memos = site.memos | sort: "date" | reverse %}
  {% for m in memos %}
    {% assign hasdoc = false %}{% if m.content contains 'class="doc"' or m.content contains 'doc.liquid' %}{% assign hasdoc = true %}{% endif %}
    <li data-kind="memo{% if hasdoc %} pdf{% endif %}"><a href="{{ m.url | relative_url }}" data-img="{{ m.img }}">
      <span class="i-num">{{ forloop.index | prepend: '0' | slice: -2, 2 }}</span>
      <span class="i-title">{{ m.company }} <em>({{ m.ticker }})</em></span>
      <span class="i-kind"><span class="pill pill-{{ m.rec | downcase }}">{{ m.rec }}</span> memo{% if hasdoc %} <b class="i-pdf">PDF</b>{% endif %}</span>
      <span class="i-year">{{ m.date | date: "%Y" }}</span>
      <span class="i-desc">{{ m.summary | default: m.description | strip_html | truncate: 170 }}</span>
      <img class="i-thumb" src="{{ m.img }}" alt="" loading="lazy">
    </a></li>
  {% endfor %}
  {% assign nm = memos | size %}
  {% assign projects = site.projects | sort: "importance" %}
  {% for p in projects %}
    {% assign n = forloop.index | plus: nm %}
    {% assign hasdoc = false %}{% if p.content contains 'class="doc"' or p.content contains 'doc.liquid' %}{% assign hasdoc = true %}{% endif %}
    <li data-kind="{{ p.category }}{% if hasdoc %} pdf{% endif %}"><a href="{% if p.redirect %}{{ p.redirect | relative_url }}{% else %}{{ p.url | relative_url }}{% endif %}" data-img="{{ p.img }}">
      <span class="i-num">{{ n | prepend: '0' | slice: -2, 2 }}</span>
      <span class="i-title">{{ p.title | split: ':' | first }}</span>
      <span class="i-kind">{{ p.category }}{% if hasdoc %} <b class="i-pdf">PDF</b>{% endif %}{% if p.live %} <b class="i-pdf">LIVE</b>{% endif %}</span>
      <span class="i-year">{{ p.year }}</span>
      <span class="i-desc">{{ p.description | strip_html | truncate: 170 }}</span>
      {% if p.img %}<img class="i-thumb" src="{{ p.img }}" alt="" loading="lazy">{% endif %}
    </a></li>
  {% endfor %}
  </ol>
  <img class="h-preview" id="workPreview" alt="" aria-hidden="true">
</section>

<section class="h-sec" id="writing" data-bg="#d2d2d2">
  <div class="h-label">Writing</div>
  <div class="h-inner">
    <ol class="pj-list">
    {% for post in site.posts limit: 10 %}
      <li class="reveal"><a class="no-img" href="{{ post.url | relative_url }}">
        <span class="pj-num">{{ post.date | date: "%b %d" }}</span>
        <div><h3 class="pj-title">{{ post.title }}</h3>{% if post.description %}<p class="pj-desc">{{ post.description }}</p>{% endif %}<span class="pj-more">Read →</span></div>
      </a></li>
    {% endfor %}
    </ol>
    <p class="xp-cv" style="padding-left:0"><a href="/blog/">All writing →</a></p>
  </div>
</section>

<section class="h-sec" id="tools" data-bg="#c9c9c9">
  <div class="h-label">Tools</div>
  <div class="h-inner">
{% include optimizer.liquid %}
  </div>
</section>

<section class="h-sec" id="daily" data-bg="#c0c0c0">
  <div class="h-label">Daily</div>
  <div class="h-inner">
{% include daily_body.liquid limit=3 %}
    <p class="xp-cv" style="padding-left:0"><a href="/daily/">Every entry →</a></p>
  </div>
</section>

<section class="h-now" data-bg="#b7b7b7">
  <div class="h-label">Recently</div>
  <ul class="h-news">
  {% assign news = site.news | reverse %}
  {% for item in news limit: 6 %}
    <li class="reveal"><time>{{ item.date | date: "%b %d, %Y" }}</time><span>{{ item.content | remove: '<p>' | remove: '</p>' }}</span></li>
  {% endfor %}
  </ul>
</section>

<section class="h-contact" id="contact" data-bg="#0e0e0e">
  <p class="reveal">Get in touch about research, investing, or a stock you think I'm wrong about.</p>
  <a class="h-mail" href="mailto:djchang@college.harvard.edu">djchang@college.harvard.edu</a>
  <p class="h-elsewhere"><a href="https://www.linkedin.com/in/daniel-chang-05838129a/">LinkedIn</a> · <a href="https://github.com/djchang1234">GitHub</a> · <a href="/assets/pdf/daniel-chang-resume.pdf" target="_blank" rel="noopener">CV</a></p>
  <div class="h-foot-name" aria-hidden="true">Daniel Chang</div>
</section>
