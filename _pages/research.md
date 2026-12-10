---
layout: page
title: research
permalink: /research/
description: Investment memos, the asset pricing questions I'm working on, and how I think about markets.
nav: true
nav_order: 1
---

<h2 class="section-title">Investment memos</h2>
<div class="card-grid">
{% assign memos = site.memos | sort: "date" | reverse %}
{% for m in memos %}
  <a class="card-x" href="{{ m.url | relative_url }}">
    <img src="{{ m.img }}" alt="" loading="lazy">
    <div class="card-x-body">
      <div class="card-x-meta"><span class="pill pill-{{ m.rec | downcase }}">{{ m.rec }}</span> <span class="ticker">{{ m.ticker }}</span> · {{ m.date | date: "%b %Y" }}</div>
      <h3>{{ m.title }}</h3>
      <p>{{ m.summary }}</p>
      {% if m.target %}<div class="card-x-stats"><span>Price {{ m.price }}</span><span>Target {{ m.target }}</span><strong>{{ m.upside }}</strong></div>{% endif %}
    </div>
  </a>
{% endfor %}
</div>

<h2 class="section-title">Research agenda</h2>
<div class="card-grid">
{% for a in site.data.research.agenda %}
  {% if a.link %}<a class="card-x" href="{{ a.link | relative_url }}">{% else %}<div class="card-x">{% endif %}
    <img src="{{ a.img }}" alt="" loading="lazy">
    <div class="card-x-body">
      <div class="card-x-meta"><span class="pill">{{ a.status }}</span></div>
      <h3>{{ a.title }}</h3>
      <p>{{ a.question }}</p>
    </div>
  {% if a.link %}</a>{% else %}</div>{% endif %}
{% endfor %}
</div>

<h2 class="section-title">Working on now</h2>
<ul class="now-list">
{% for n in site.data.research.now %}
  <li>{% if n.link %}<a href="{{ n.link | relative_url }}">{{ n.text }}</a>{% else %}{{ n.text }}{% endif %}</li>
{% endfor %}
</ul>

<h2 class="section-title">How I think about markets</h2>
<p class="muted-note">Seven rules I wrote down after running about 240 backtests. Most of my ideas failed them.</p>
<div class="philosophy">
{% for p in site.data.research.philosophy %}
  {{ p | markdownify }}
{% endfor %}
</div>
