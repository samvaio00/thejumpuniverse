# Search and discovery operations

Public metadata is built from config/articles.json. Each release regenerates
sitemap.xml, robots.txt, feed.xml and llms.txt. The homepage exposes all ten
latest experiments, and ArticleArchive links every permanent article route.
The public gate checks all registered pages, discoverability files, truthful
structured data and ten visible scenes. Browser checks traverse the homepage
and every article on mobile and desktop, including shared and full-screen
controls and missing images/scripts/styles.

Each article uses a self-canonical URL, a real publication date, Article
metadata, share metadata, clear visible answers, model assumptions and cited
science. No invented ratings, authors, credentials, guaranteed rankings or
unsupported rich-result promises. llms.txt is a useful source index, not a
ranking mechanism. Do not use Google's restricted job/livestream Indexing API
for these ordinary articles.

## Google Search Console bootstrap

The GSC Wizard connector returned payment_required: its trial/subscription has
ended. Do not purchase it or make scheduled publishing depend on it. Native
Search Console inspection on December 7 confirmed the active Google profile is
a verified owner of `sc-domain:thejumpuniverse.com`. Retain existing verification
records; no new ownership/DNS setup is needed.

On December 7, 2026, after the new public XML passed validation, the existing
canonical sitemap `https://thejumpuniverse.com/sitemap.xml` was resubmitted once
through the verified owner session. Search Console showed **Success**, submission
and last-read date December 7, 2026, and **2 discovered pages**. The obsolete
`sitemap-video.xml` registration was removed; the canonical sitemap is the sole
registration. Ownership and verification records were preserved.

Google periodically rereads that registered URL. Subsequent weekly articles
update the same file through the catalog without per-article owner submissions.
The initial report's 207 retired-site pages are historical and do not describe
the new publication. The new two-page processing result is discovery evidence,
not a claim of indexing or rankings.

Google's decision to crawl/index and its timing remain separate from successful
submission. Use available supported API credentials for coverage monitoring
when configured. Public robots/sitemap/canonical/resource checks always run in
the cloud; no local computer or paid connector is required for those checks.

## Reproducible answers

Each gravity question in `src/gravity/answers.ts` supplies visible HTML,
Article hasPart entries and llms.txt. Include the model assumptions, units
and a citation with each answer. Link to the permanent article with the
specific dial value, notes and scene fragment so a reader can reproduce it.
Keep parameterized views canonical to the article. Check the rendered result
against the model and confirm all ten answers are readable without JavaScript.
These checks establish consistency and crawlability. Indexing, citations
in generated answers and search performance require separate evidence.

## Analytics access

Use OpenSEO Private for DataForSEO research and connected Search Console
reports. Confirm the project domain is thejumpuniverse.com before querying.
Use the approved 1Password service connection for OpenSEO when available.
Keep secrets out of Git, logs and chat. Check native Google Search Console
independently if a third-party connector fails. An expired GSC Wizard plan
does not establish the state of the Google property. Report the data source
and date range, and distinguish unavailable reports from zero traffic.
