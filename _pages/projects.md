---
layout: page
title: projects
permalink: /projects/
description: Research systems, models, studies and software.
nav: true
nav_order: 5
display_categories: [research, finance, software]
horizontal: false
---

{% for category in page.display_categories %}
{% assign items = site.projects | where: "category", category | sort: "importance" %}
<div class="pj-cat" id="{{ category }}"><h2>{{ category }}</h2><span>{{ items | size }} {% if items.size == 1 %}project{% else %}projects{% endif %}</span></div>
<ol class="pj-list">
{% for p in items %}
  <li class="reveal"><a class="{% unless p.img %}no-img{% endunless %}" href="{% if p.redirect %}{{ p.redirect | relative_url }}{% else %}{{ p.url | relative_url }}{% endif %}">
    <span class="pj-num">{{ p.importance | prepend: '0' | slice: -2, 2 }}</span>
    <div>
      <h3 class="pj-title">{{ p.title }}</h3>
      <p class="pj-desc">{{ p.description }}</p>
      <span class="pj-more">{% if p.redirect %}Open the tool{% else %}Read more{% endif %} →</span>
    </div>
    {% if p.img %}<img src="{{ p.img | relative_url }}" alt="" loading="lazy">{% endif %}
  </a></li>
{% endfor %}
</ol>
{% endfor %}
