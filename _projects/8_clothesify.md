---
layout: page
title: "Clothesify: a closet catalog and outfit generator"
description: A Flask web app that scores outfits with color theory, built with Brandon Chang.
img: /assets/img/charts/clothesify_wheel.svg
importance: 8
category: software
---

Built with Brandon Chang. You catalog your clothes (category, color, formality, weather) and pick a mood: lazy day, class, going out or dressed up. The app tries every allowed top, bottom and shoes combination and ranks them with a color-wheel score: complementary and analogous pairs or a neutral with a color score highest, two bright colors or a clash are penalized.

**Why rules instead of an AI stylist?** We made outfit selection deterministic on purpose. The same closet always gives the same answer, it costs nothing to run, and every score can be explained. An optional LLM layer only fills in item details from a photo and powers a stylist chat.

Other features: a drag-and-drop outfit builder that uses the same scorer, wear and laundry tracking, cost-per-wear stats, a social feed, and a procedurally built 3D mannequin in three.js that wears the outfit.

**Stack:** Python, Flask, SQLite (seven tables), Jinja, Bootstrap, three.js, OpenRouter API, deployed with gunicorn on Render.
