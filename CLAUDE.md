# Daniel Chang's personal site

An academic homepage built on the [al-folio](https://github.com/alshedivat/al-folio) Jekyll template (v1.x), plus a blog of equity write-ups. Daniel updates it by telling Claude what they're working on; Claude edits the content files, builds, checks the page, and commits/pushes only when asked. Pushing to `main` deploys through `.github/workflows/deploy.yml` (GitHub Pages, served from the `gh-pages` branch).

This is a personal site made from the template, not the al-folio starter repo itself, so local overrides of theme files are allowed (al-folio's `docs/ARCHITECTURE.md`, "Local overrides").

## Where things live

| What | File |
| --- | --- |
| Name, URL, footer, feature flags | `_config.yml` |
| Homepage header (role line, sub-line, focus, email, text links) | `subtitle:` in `_pages/about.md` (`intro-line` / `intro-sub` / `intro-contact` / `intro-links` spans) |
| Bio on the homepage | body of `_pages/about.md` |
| News items (short dated updates: "what I'm working on") | `_news/YYYY-MM-DD-slug.md`, one per update |
| Blog posts (equity write-ups) | `_posts/YYYY-MM-DD-slug.md`; template in `_posts/_template-equity-note.md.txt` |
| Projects | `_projects/N_slug.md` (`category`: finance or software; `importance` sets order) |
| Email / GitHub / LinkedIn / CV link icons | `_data/socials.yml` |
| CV page content | `_data/cv.yml`, written from Daniel's résumé (Dec 2026). Leave off home address and phone number; it's a public site |
| GitHub repos page | `_data/repositories.yml` |
| Photo | `assets/img/prof_pic.jpg`, then set `image: prof_pic.jpg` in `_pages/about.md` |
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

Black-and-white base with one blue accent (`--pop-accent`) plus green/red pills for long/short, color photos on cards (Daniel asked for "poppy"), Times New Roman throughout, no dark mode (`enable_darkmode: false`). Keep the al-folio layout; change look only through the override block in `assets/css/main.scss`.

## Build and preview

Needs Homebrew Ruby and a UTF-8 locale:

```bash
export PATH="/opt/homebrew/opt/ruby/bin:$PATH" LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
bundle install                      # once (gems go to vendor/bundle)
bundle exec jekyll serve --port 4000  # http://localhost:4000, rebuilds on change
```

Config changes (`_config.yml`) need a server restart. Always build and look at the changed page before saying it's done. After `bundle update`, run `bundle exec al-folio upgrade overrides audit` to see whether `assets/css/main.scss` drifted from the gem's version.
