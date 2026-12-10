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

<section class="h-hero2" id="top">
  <div class="h-intro">
    <h1 class="h-name" aria-label="Daniel Chang"><span class="h-word">Daniel</span> <span class="h-word">Chang</span></h1>
    <svg class="h-spark" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0 C53 40 60 47 100 50 C60 53 53 60 50 100 C47 60 40 53 0 50 C40 47 47 40 50 0Z"/></svg>
    <div class="h-introrow">
      <p class="h-role">Applied Mathematics &amp; Economics at Harvard <em>·</em> VC analyst at HUCP <em>·</em> formerly Ariel Investments</p>
      <nav class="h-actions" aria-label="Quick links">
        <a href="/#experience">Experience</a><a href="/#research">Research</a><a href="/cv/">CV</a>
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
<p class="reveal">I'm a first-year at Harvard studying Applied Mathematics and Economics. I care most about public equities and asset pricing: what a business is worth, and why markets price risk the way they do.</p>
<p class="reveal"><strong>Now.</strong> I'm a venture capital analyst at Harvard Undergraduate Capital Partners, where I source early-stage companies (75+ so far) and work on diligence. This fall I also interned at Dataspace AI. On my own I run <a href="/projects/1_footnote_alpha/">Footnote Alpha</a>, a research system that has tested about 240 equity return signals under pre-registered rules; one strategy survived its sealed holdout and has been paper trading since November.</p>
<p class="reveal"><strong>Investing.</strong> This past May I interned at Ariel Investments in Chicago, where I built three-statement models and DCFs on FactSet and pitched two stocks to the investment committee; the firm bought both. Since then I've pitched <a href="/research/ftai/">FTAI Aviation</a> in Point72's stock pitch competition and <a href="/research/evercore/">Evercore</a> with a team at Harvard. I'm also part of Celadon Capital's Asian Leadership Initiative.</p>
<p class="reveal"><strong>Research.</strong> Before college I worked at the University of Chicago: as a research assistant to Professor Ali Hortaçsu on how insurance companies invest in money market funds; at Booth's Roman Family Center for Decision Research, where I designed my own study of Buy Now, Pay Later adoption; and at Professor James Heckman's Center for the Economics of Human Development. I took finance and statistics courses at Booth through dual enrollment.</p>
<p class="reveal"><strong>Otherwise.</strong> I play golf (two-time state qualifier, and I coach younger players), poker, pickleball and too much fantasy football, and I like mechanical watches. I speak Korean and Spanish.</p>
    </div>
  </div>
</section>

<section class="h-exp" id="experience">
  <div class="h-label">Experience</div>
  {% assign S = site.data.cv.cv.sections %}
  <ol class="xp">
  {% for e in S.Experience %}
    <li class="xp-row reveal">
      <div class="xp-when">{% if e.date %}{{ e.date | append: "-01" | date: "%b %Y" }}{% else %}{{ e.start_date | append: "-01" | date: "%b %Y" }} – {% if e.end_date == "present" %}Present{% else %}{{ e.end_date | append: "-01" | date: "%b %Y" }}{% endif %}{% endif %}</div>
      <div class="xp-what">
        <h3>{{ e.company }}</h3>
        <p class="xp-role">{{ e.position }} <span>· {{ e.location }}</span></p>
        <ul>{% for h in e.highlights %}<li>{{ h }}</li>{% endfor %}</ul>
      </div>
    </li>
  {% endfor %}
  </ol>

  <div class="h-label">Education</div>
  <ol class="xp">
  {% for e in S.Education %}
    <li class="xp-row reveal">
      <div class="xp-when">{{ e.start_date | append: "-01" | date: "%Y" }} – {{ e.end_date | append: "-01" | date: "%Y" }}</div>
      <div class="xp-what">
        <h3>{{ e.institution }}</h3>
        <p class="xp-role">{{ e.studyType }}, {{ e.area }}</p>
        <ul>{% for h in e.highlights %}<li>{{ h }}</li>{% endfor %}</ul>
      </div>
    </li>
  {% endfor %}
  </ol>

  <div class="h-label">Competitions, leadership &amp; athletics</div>
  <ol class="xp xp-plain">
  {% for b in S["Competitions and Programs"] %}<li class="reveal">{{ b.bullet | markdownify | remove: '<p>' | remove: '</p>' }}</li>{% endfor %}
  {% for b in S.Leadership %}<li class="reveal">{{ b.bullet | markdownify | remove: '<p>' | remove: '</p>' }}</li>{% endfor %}
  {% for b in S.Athletics %}<li class="reveal">{{ b.bullet | markdownify | remove: '<p>' | remove: '</p>' }}</li>{% endfor %}
  </ol>

  <div class="h-label">Skills</div>
  <dl class="xp-skills">
  {% for k in S.Skills %}<div><dt>{{ k.name }}</dt><dd>{{ k.keywords | join: " · " }}</dd></div>{% endfor %}
  </dl>
  <p class="xp-cv"><a href="/cv/">Full CV →</a></p>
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
    <div class="b-cell"><strong data-count="37" data-prefix="+" data-suffix="%">+37%</strong><p>upside to our $395 Evercore target</p></div>
    <div class="b-cell"><strong>Top 10</strong><p>Crimson Global Case Competition</p></div>
    <div class="b-cell b-star" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M50 0 C53 40 60 47 100 50 C60 53 53 60 50 100 C47 60 40 53 0 50 C40 47 47 40 50 0Z"/></svg></div>
  </div>
</section>

<section class="h-sec" id="research">
  <div class="h-label">Research</div>
  <div class="h-inner">
{% include research_body.liquid %}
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

<section class="h-sec" id="writing">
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

<section class="h-sec" id="tools">
  <div class="h-label">Tools</div>
  <div class="h-inner">
{% include optimizer.liquid %}
  </div>
</section>

<section class="h-sec" id="daily">
  <div class="h-label">Daily</div>
  <div class="h-inner">
{% include daily_body.liquid limit=3 %}
    <p class="xp-cv" style="padding-left:0"><a href="/daily/">Every entry →</a></p>
  </div>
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
