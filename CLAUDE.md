# Daniel Chang's personal site

An academic homepage built on the [al-folio](https://github.com/alshedivat/al-folio) Jekyll template (v1.x), plus a blog of equity write-ups. Daniel updates it by telling Claude what they're working on; Claude edits the content files, builds, checks the page, and commits/pushes only when asked. Pushing to `main` deploys through `.github/workflows/deploy.yml` (GitHub Pages, served from the `gh-pages` branch).

This is a personal site made from the template, not the al-folio starter repo itself, so local overrides of theme files are allowed (al-folio's `docs/ARCHITECTURE.md`, "Local overrides").

## Where things live

| What | File |
| --- | --- |
| Name, URL, footer, feature flags | `_config.yml` |
| Homepage (strip, hero, ticker tape, name, About, Record bento, WORK index, Recently, contact) | `_pages/about.md` (`layout: home` = `_layouts/home.liquid`, full width), interactions in `assets/js/home.js`, styles in the "Homepage" block of `assets/css/main.scss`. Bio = the `<p class="reveal">` paragraphs; Record = `.b-cell` divs (only real, sourced numbers). WORK lists every memo and project automatically. Ticker tape reads `assets/data/tape.json` (written by `scripts/fetch_prices.py`; `--tape-only` rebuilds it from prices.json). |
| One-page layout: top menu items scroll to homepage sections | `_data/sections.yml` (order + ids), menu in the local `_includes/header.liquid`, scrolling in `assets/js/site.js`. Section bodies shared with the standalone pages: `_includes/research_body.liquid`, `optimizer.liquid`, `daily_body.liquid`. Experience on the homepage renders from `_data/cv.yml` |
| Live paper book on the Footnote Alpha page | `scripts/fetch_paper.py` (read-only GETs to Alpaca paper) → `assets/data/paper.json` → `assets/js/paper.js`. Needs GitHub secrets `ALPACA_API_KEY` and `ALPACA_SECRET_KEY`; without them the section hides itself. Never commit keys |
| Site-wide scroll reveals and the contrast toggle | `assets/js/site.js`, loaded from the local copy `_includes/scripts.liquid` |
| Charts (memos, projects, cards) | `scripts/make_charts.py` writes SVGs to `assets/img/charts/`; run it locally with a Python that has matplotlib, pandas and scipy, and commit the SVGs (CI does not redraw them) |
| News items (short dated updates: "what I'm working on") | `_news/YYYY-MM-DD-slug.md`, one per update |
| Blog posts (equity write-ups) | `_posts/YYYY-MM-DD-slug.md`; template in `_posts/_template-equity-note.md.txt` |
| Projects | `_projects/N_slug.md` (`category`: research, finance or software; `importance` sets order; `img` is the card and WORK preview) |
| Email / GitHub / LinkedIn / CV link icons | `_data/socials.yml` |
| CV page content | `_data/cv.yml`, written from Daniel's résumé (Dec 2026). Leave off home address and phone number; it's a public site |
| GitHub repos page | `_data/repositories.yml` |
| Photo | `assets/img/prof_pic.jpg` (shown in the homepage About section) |
| Investment memos (Research tab cards + own page at /research/<name>/) | `_memos/<name>.md`; copy `_memos/evercore.md` (front matter: ticker, rec, price, target, upside, date, summary, img) |
| Research agenda, "working on now", philosophy | `_data/research.yml` |
| Daily entries (thankful for / writing about) | `_daily/YYYY-MM-DD.md` (front matter: `date`, `thankful` list, `writing`, optional `img`) |
| Portfolio optimizer (Tools tab): CAPM betas + Markowitz frontier on real data | `_pages/tools.md` + `assets/js/optimizer.js`; data `assets/data/prices.json` built by `scripts/fetch_prices.py` (yfinance: S&P 500 + `EXTRAS`, weekly returns, 5 years). `deploy.yml` reruns it every weekday at 23:30 UTC before building; if Yahoo fails it keeps the committed snapshot. To add tickers outside the S&P 500, add them to `EXTRAS`. |
| Black & white + Times New Roman styling, plus the "poppy" layer (cards, pills, one blue accent) | bottom block of `assets/css/main.scss` (the rest is a copy of `al_folio_core`'s file) |

## How to handle common requests

- **"Update the site with what I'm working on."** Add a `_news/` item (front matter: `layout: post`, `date`, `inline: true`, `related_posts: false`; one or two sentences of body, first person, Daniel's voice). Also update `_pages/about.md` or `_projects/` if it's a lasting change (new role, new project).
- **New blog post.** Copy the template to `_posts/<date>-<slug>.md`. Fill `title`, `date`, `description`, `tags` (include the ticker), and the **Position / Price when written** line. Ask what Daniel holds if the notes don't say. Write from Daniel's notes in Daniel's voice; never invent numbers, prices, or claims. Keep the "Not investment advice" line at the end.
- **"Add today's daily."** Create `_daily/<today>.md` with what Daniel says they're thankful for and writing about. Filler images are from picsum.photos until Daniel sends real ones.
- **New investment memo.** Copy `_memos/evercore.md`; never invent numbers. Don't publish teammates' names unless Daniel says to.
- **Edit a published post.** Keep the original date; add an "**Update (date):**" paragraph rather than silently rewriting a thesis.

## Design rules

Black-and-white base with one Harvard crimson accent (`--pop-accent: #a51c30`; charts use the same `ACCENT` in `make_charts.py`) plus green/red pills for long/short, color photos on cards (Daniel asked for "poppy"), Times New Roman throughout, no dark mode (`enable_darkmode: false`; the homepage contrast button inverts the page instead). The homepage takes its structure from wodniack.dev (boxed strip, animated hero, tapes, giant type, bento, scroll-driven WORK) but never its fonts or colors. Other pages keep the al-folio layout; change their look only through `assets/css/main.scss`. Memo charts go in `<img class="memo-hero" src="/assets/img/charts/....svg">` and are never cropped.

## Build and preview

Needs Homebrew Ruby and a UTF-8 locale:

```bash
export PATH="/opt/homebrew/opt/ruby/bin:$PATH" LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
bundle install                      # once (gems go to vendor/bundle)
bundle exec jekyll serve --port 4000  # http://localhost:4000, rebuilds on change
```

Config changes (`_config.yml`) need a server restart. Always build and look at the changed page before saying it's done. After `bundle update`, run `bundle exec al-folio upgrade overrides audit` to see whether `assets/css/main.scss` drifted from the gem's version.
