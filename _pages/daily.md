---
layout: page
title: daily
permalink: /daily/
description: One entry a day. What I'm thankful for, and what I'm writing about.
nav: true
nav_order: 4
---

<div class="daily-list">
{% assign days = site.daily | sort: "date" | reverse %}
{% for d in days %}
  <article class="daily-entry">
    <div class="daily-date">
      <span class="daily-day">{{ d.date | date: "%d" }}</span>
      <span class="daily-month">{{ d.date | date: "%b %Y" }}</span>
      <span class="daily-weekday">{{ d.date | date: "%A" }}</span>
    </div>
    <div class="daily-body">
      {% if d.img %}<img src="{{ d.img }}" alt="" loading="lazy">{% endif %}
      <div class="daily-cols">
        {% if d.thankful and d.thankful.size > 0 %}<div>
          <h3>Thankful for</h3>
          <ul>{% for t in d.thankful %}<li>{{ t }}</li>{% endfor %}</ul>
        </div>{% endif %}
        <div>
          <h3>Writing about</h3>
          <p>{{ d.writing }}</p>
        </div>
      </div>
    </div>
  </article>
{% endfor %}
</div>
