# A-List Talks website (GitHub Pages)

Static site for **https://adamarmbruster26.github.io/** (user-site repo `adamarmbruster26.github.io`). Plain HTML/CSS/JS with no build step. Push the contents of this folder to the repo root.

## Contents
- `index.html`: show overview and a searchable, filterable episode list. Search ranks results with a weighted TF-IDF score: guest ×6, title ×4, organization ×4, topic ×3, keywords ×3, summary ×2, transcript ×1. It supports `/?q=...` and shows a "Go to this episode" link when the top result is a strong match.
- `episodes/<date>-<slug>/index.html`: one page per episode, with a unique title and meta description, facts, an embedded player, per-episode platform links, keywords, and the full transcript in a collapsible `<details>` section (the text is in the HTML).
- `guests/<slug>/index.html`: one page per guest. `guests/index.html` lists all guests.
- `about/index.html`
- `episodes.json`: search index
- `sitemap.xml`, `robots.txt` (allows all crawlers, including GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot and Google-Extended; links the sitemap)
- `llms.txt`, `llms-full.txt`
- `.nojekyll`
- IndexNow key: `314b7b037b721c796a9079634cf5daee` in `/314b7b037b721c796a9079634cf5daee.txt`

## Structured data
Every page has JSON-LD with the PodcastSeries "A-List Talks with Adam Armbruster" (host Adam Armbruster, publisher WWSB ABC7, sameAs Podbean, mysuncoast and Spotify) and a BreadcrumbList. Episode pages add a PodcastEpisode with partOfSeries, datePublished, description, guest Person, associatedMedia and transcript. Guest pages add a Person with affiliation. The index adds a WebSite with a SearchAction pointing to `/?q={search_term_string}`.

Every listen/watch link on an episode page points to that episode's own page on the platform, never to a show home page.

Regenerate from the database with: `python3 /workspace/alist-db/finalize.py && python3 /workspace/alist-db/build_site.py`
