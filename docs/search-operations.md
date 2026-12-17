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

## Weekly evidence

Before choosing a topic, compare a small US English keyword batch spanning
the editorial queue using DataForSEO through OpenSEO or the official connector.
Keep search estimates separate from actual Google impressions. Include a
reader suggestion when it can support ten independent experiments. The first
sample on December 12, 2026 suggested researching sound propagation and friction
first. The final decision depends on the models and scene quality.

Read Search Console through OpenSEO Private for sc-domain:thejumpuniverse.com.
Use comparable complete weeks, disclose data lag and report missing rows as
unavailable. Inspect each published URL, including its latest crawl and canonical.
A crawl before a change cannot demonstrate discovery of that change.

Run `node scripts/reading-report.mjs` in the trusted Cloud workspace for the last
two complete UTC weeks and campaign queue states. Report only in the private task.
These counters are events, capped once per action per page load. They cannot
measure unique people or prove retention. Sent means provider acceptance. A
campaign without recipients is not an inbox test. Never print the signing key,
send the report to CI logs or commit private metrics. A dedicated Ed25519
verifier in src/content/report.ts accepts proofs for one minute and allows
only aggregate reads. If the workspace key is lost, generate a replacement
in the private shared workspace and deploy only its public verifier.

## Searchable physics tools · 14 December 2026

The calculator catalog in config/calculators.json drives the private and public routes, the tools directory, XML sitemap and source index. Keep CalculatorLinks and the calculators anchor on each future homepage. Link from relevant scenes to a worked calculator state. The wavelength and fall examples pass the local parameter to the tool. The temperature model uses real dry air and keeps the fictional speed dial separate.

The small US English DataForSEO sample through OpenSEO pointed to demand for wavelength, frequency, free-fall and sound-speed calculations. A single reversible tool serves the two inverse wave questions. These are search estimates. The final Search Console query window from 4–10 December supplied no matching evidence for these choices. Review impressions, clicks and canonical states by calculator URL in subsequent weekly reviews. No traffic lift is assumed.

Each page renders a default solution, assumptions and a worked example in HTML. Fragments restore calculator inputs without generating indexable URL variants. Pins last only until navigation or reset. These tools have WebApplication metadata and do not enter the article feed or newsletter queue. The release browser suite checks both widths, arithmetic, input validation, links, comparisons and keyboard access.

## Relativity and recurring tools · 14 December 2026

The second tool set responds to the owner's request for illustrated relativity and practical repeat use. Track /calculators/relativity/, /calculators/pace/ and /calculators/metronome/ separately. Daily use is a design goal. Search clicks alone cannot establish repeat visits.

The comparison uses an inertial platform for speed alone and a static ground clock on a spherical, nonrotating Earth for altitude and circular orbits. With k = GM/c² and r = R + h, the static squared clock ratio minus one is 2kh/(rR(1−2k/R)). The circular result is k(2h/R−1)/(r(1−2k/R)). For each difference z, compute z/(√(1+z)+1) to avoid cancellation for small heights and everyday speeds. A 3,185.5 km orbit is the crossover in this idealization. The clock hands use the actual ratio. The labelled gap scale spans the final difference. Artwork and replay time are illustrative.

Reference checks include OpenStax University Physics Volume 3 sections 5.3 and 5.4, NIST's 2010 aluminium clock experiment and Neil Ashby's Relativity in the Global Positioning System. The page links these directly. GPS corrections in real hardware include further effects.

Save on device is voluntary for pace and rhythm. Neither is uploaded or synced through Passport. The metronome uses the audio clock with short lookahead, stops on document hiding and never starts automatically. The plan shows cumulative times and rounds at each marker. The browser gate tests all six clock choices, shared links, a partial-distance split, saved preferences and playback. To refresh social art, serve dist-public on Cloud loopback port 3188, run node scripts/capture-tools.mjs and rebuild.

## Pace checkpoints

A watch split gives the runner a new target for the rest of a route. Divide
remaining seconds by remaining distance in the selected unit. The signed gap
compares elapsed time to the original constant-speed plan. This assumes a
constant average over the remainder and makes no claim about feasibility.
See the OpenStax speed reference on the pace page. Checkpoint entries stay
in component memory. Changing units clears them to avoid relabelling numbers.

Test whether runners can find the required pace for a 25-minute 5K after
2 km in 10:30 without help in under 30 seconds. Review Search Console
impressions for the existing pace URL separately. Neither measure establishes
repeat visits. Keep the existing canonical and exclude the tool from RSS.

## Sound opening experiment · 15 December 2026

The original lead described the half-speed result even after a change of speed. The new prompt asks the reader to sync the clap. The usual trial supplies a signed offset that guides the next adjustment. Within one millisecond the prompt offers the echo scene. Check the opening at both endpoints, near the target and after reset.

Compare the sound dial / opened and explored / dial event ratios over complete UTC weeks after release. Collect a baseline across multiple weeks before interpreting sparse counts. Homepage and article events share an article slug. Reset alone does not count as dial input, and a second scene in view does not prove the link was used. No person-level retention inference is possible.
