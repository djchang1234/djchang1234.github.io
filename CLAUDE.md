# Daniel Chang's personal site

An academic homepage built on the [al-folio](https://github.com/alshedivat/al-folio) Jekyll template (v1.x), plus a blog of equity write-ups. Daniel updates it by telling Claude what they're working on; Claude edits the content files, builds, checks the page, and commits/pushes only when asked. Pushing to `main` deploys through `.github/workflows/deploy.yml` (GitHub Pages, served from the `gh-pages` branch).

This is a personal site made from the template, not the al-folio starter repo itself, so local overrides of theme files are allowed (al-folio's `docs/ARCHITECTURE.md`, "Local overrides").

## Where things live

| What | File |
| --- | --- |
| Name, URL, footer, feature flags | `_config.yml` |
| Homepage (stock-line hero field, name + interactive chart, tape, About facts, Experience timeline, black Record band, WORK index, Recently, contact) | `_pages/about.md` (`layout: home` = `_layouts/home.liquid`, full width), interactions in `assets/js/home.js`, styles in `assets/css/main.scss`. The hero field and chart read `assets/data/hero.json` (the `HERO` list in `scripts/fetch_prices.py`; the first 14 are chart chips). Experience is a tabbed box (Roles timeline, Education, Competitions, Leadership, Skills) rendered from `_data/cv.yml`; tabs and the WORK filter buttons (All, Memos, Research, Finance, Software, With PDF) are at the bottom of home.js. Pattern for "sectioned with buttons": `.tabs` + `.tabs-bar` + `role="tab"` buttons. Record = `.b-cell` divs (only real, sourced numbers). WORK lists every memo and project automatically. Ticker tape reads `assets/data/tape.json` (`--tape-only` rebuilds hero.json and tape.json from prices.json). Keep it graphic-heavy and short on words; detail lives on the subpages. |
| Homepage extras | One long scroll, opened by a full-screen black intro (`.landing` in `_pages/about.md`, scroll-linked curtain lift at the bottom of home.js; the menu bar stays hidden until it's gone; crimson line = EVR's real path). Order (Dec 2026; About + CV first because most visitors come from Daniel's résumé or LinkedIn): stock-line field (very top, jiggles; the line under the cursor is held still) → name + chart → one ticker tape → About (bio + résumé tabs) → Record → live paper account vs S&P 500 (hidden until there is data) → Research → Projects → Lab → Tools → Writing/Daily as two link rows (`.h-more`, ids `writing` and `daily`) → Recently → contact. Design-pass rules Daniel approved: sections open with a sentence-case `h2.h-head` (no all-caps label bars); the name is big once (the intro), smaller under the stock lines, and not repeated in the footer; no scroll fade-ins, count-ups or letter animations (site.js just marks `.reveal` elements visible); no decorative stars; Projects has no running numbers; keep small text at WCAG AA contrast against the darkening background. Each `<section>` has a `data-bg` gray; home.js paints one continuous vertical gradient through those grays at each section's real position (white at the top, darker down the page, black from Contact) and recomputes it when the page height changes; the navbar takes the color under it (`html.bg-dark` flips its text to white). Keep it grayscale: Daniel wants black and white, not colors. About box (`#about`, alias `#experience` opens its Experience tab) = bio + liquid smear photo reveal (`figure[data-liquid]`: base `prof_pic.jpg`, revealed `about_alt.jpg` = Daniel's headshot wearing the real Harvard hoodie cut from a product photo Daniel sent, made by `scripts/make_hoodie.py headshot hoodie-photo out`; small, instant brush, no per-pixel work so it stays smooth) + résumé tabs from `_data/cv.yml`. Lab (`assets/js/lab.js`): Market map, Noise machine, Since the pitch, Risk cloud (3D). Logo `assets/img/logo-dc.svg` and favicon `favicon-dc.svg` (white DC on black; rename the file when changing it, browsers cache logos hard). Script URLs carry `?v=<build time>` so visitors don't get stale JS |
| Top menu | `_data/sections.yml`: items with `id` scroll to a homepage section; items with `url` (Research, Writing, Tools, Daily) are their own pages. Rendered by the local `_includes/header.liquid`, scrolling in `assets/js/site.js`. Page bodies live in `_includes/research_body.liquid`, `optimizer.liquid`, `daily_body.liquid` |
| Attached documents (pitch decks, papers, reports) | PDFs in `assets/pdf/` with a same-name `.png` first-page thumbnail; embed with `{% include doc.liquid file="/assets/pdf/x.pdf" title="..." pages=N note="..." %}` (inline viewer on desktop, thumbnail on mobile). Before adding one: remove teammates'/classmates' names and photos, phone, home address, and confidential deal material; set the PDF author to Daniel Chang. Never post employer material (e.g. the Ariel pitch) or licensed data files. The Footnote Alpha report is the project page printed with Chrome headless (`--print-to-pdf`; print CSS hides the nav, footer and viewers) |
| Live paper book on the Footnote Alpha page | `scripts/fetch_paper.py` (read-only GETs to Alpaca paper) → `assets/data/paper.json` → `assets/js/paper.js`, which renders into every `.paper-book` (also on the homepage after the Record: `section.h-paper#paper`, `data-compact`, account vs SPY as growth of $100 with a hover readout; the whole section removes itself while paper.json is empty). Needs GitHub secrets `ALPACA_API_KEY` and `ALPACA_SECRET_KEY`; without them the section hides itself. Never commit keys |
| Site-wide scroll reveals and the contrast toggle | `assets/js/site.js`, loaded from the local copy `_includes/scripts.liquid` |
| Charts (memos, projects, cards) | `scripts/make_charts.py` writes SVGs to `assets/img/charts/`; run it locally with a Python that has matplotlib, pandas and scipy, and commit the SVGs (CI does not redraw them) |
| News items (short dated updates: "what I'm working on") | `_news/YYYY-MM-DD-slug.md`, one per update |
| Blog posts (equity write-ups) | `_posts/YYYY-MM-DD-slug.md`; template in `_posts/_template-equity-note.md.txt` |
| Projects | `_projects/N_slug.md` (`category`: research, finance or software; `importance` sets order; `img` is the card and WORK preview) |
| Email / GitHub / LinkedIn / CV link icons | `_data/socials.yml` |
| Résumé PDF (every CV button links here) | `assets/pdf/daniel-chang-resume.pdf`, a web copy of Daniel's résumé with the home address and phone replaced by "Cambridge, MA • email • LinkedIn". When Daniel sends a new résumé, make the same redaction before replacing it |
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

Black-and-white base with one Harvard crimson accent (`--pop-accent: #a51c30`; charts use the same `ACCENT` in `make_charts.py`) plus green/red pills for long/short; no rounded corners, grayscale photos, editorial lists instead of cards (Daniel dislikes rounded "AI-looking" cards), Times New Roman throughout, no dark mode (`enable_darkmode: false`; the homepage contrast button inverts the page instead). The homepage takes its structure from wodniack.dev (boxed strip, animated hero, tapes, giant type, bento, scroll-driven WORK) but never its fonts or colors. Other pages keep the al-folio layout; change their look only through `assets/css/main.scss`. Memo charts go in `<img class="memo-hero" src="/assets/img/charts/....svg">` and are never cropped.

## Build and preview

Needs Homebrew Ruby and a UTF-8 locale:

```bash
export PATH="/opt/homebrew/opt/ruby/bin:$PATH" LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
bundle install                      # once (gems go to vendor/bundle)
bundle exec jekyll serve --port 4000  # http://localhost:4000, rebuilds on change
```

Config changes (`_config.yml`) need a server restart. Always build and look at the changed page before saying it's done. After `bundle update`, run `bundle exec al-folio upgrade overrides audit` to see whether `assets/css/main.scss` drifted from the gem's version.
