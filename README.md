# The Jump Universe
Interactive scientific satire: one altered law, ten animated everyday scenarios, one shared slider.
Start with [PROJECT_HANDOVER.md](PROJECT_HANDOVER.md) and [design guide](docs/design/SKILL.md). Cloud-only development with autonomous tested releases from protected main. See [production operations](docs/production-activation.md) for activation status.

Live site: [thejumpuniverse.com](https://thejumpuniverse.com/).
Owner preview: [permanent private review](https://jump-gravity-review.samvaio.workers.dev/).
Pushes to protected main run science and rollback tests, mobile/desktop browser
checks, the private review release, and production deployment with exact-byte
verification and automatic rollback on failure. Credentials stay in GitHub;
routine operations have no Mac dependency or per-release human approval.

## Cloud development

Use the Node version in `.nvmrc`. Run `npm ci`, `npm test`, and `npm run build`.
Run `npm run dev -- --host 0.0.0.0` to work on the Cloud preview.
The complete gravity issue lives at `/articles/gravity/`. Try placing the cup, adjusting the basketball release and landing the long jump, or open `#quick-answers` to reproduce each result.

For the permanent owner review address and deployment checks, see
[Private review](docs/architecture.md#private-review).

The homepage exposes all ten live comparisons, beginning with Jo’s coffee,
under one shared control and an always-visible scene directory. The permanent
article adds complete model notes and direct scientific answers.
The catalog drives the library, sitemap, RSS and discovery metadata.
Weekly production follows [the editorial pipeline](docs/editorial-pipeline.md).

The weekly Cloud publisher runs Mondays at 8 a.m. America/Chicago, beginning
December 14, 2026. Search discovery updates automatically with the article catalog;
the domain's existing verified GSC property already has the canonical sitemap.
See [search operations](docs/search-operations.md) for actual processing status.

The [newsletter integration](docs/newsletter-operations.md) is live: double opt-in,
unsubscribe/deletion, durable cloud delivery and signed bounce/complaint handling.
Real Gmail inbox receipt, confirmation, suppression and deletion were verified.
Credentials and the owner-authorized footer address remain in encrypted Worker
secrets. W2's Resend integration was researched read-only; its subscribers,
credentials and settings were not changed.

### Exploring the gravity issue

Start at the coffee comparison, choose a gravity preset or drag the dial.
Tap either animation for synchronized full screen, individual views, frame
steps and slow motion. Open the physics notes and copy the link to reproduce
that experiment. For example, `/articles/gravity/?g=14.71&notes=1#coffee`.
Saved settings stay in this browser. The closing summary offers sharing and
a printable sheet. See docs/editorial-pipeline.md for the reader experience
checks and aggregate measurement definitions.

The Daily link opens a new model-derived target each UTC day. Readers adjust
the shared dial and check their result. Only the most recent solved day is
remembered locally. This rotation works independently of weekly publishing.

## Universe Passport

Gravity visitors can keep playing as guests or opt into email sign-in to carry progress across browsers. See [Passport operations](docs/passport-operations.md) for storage, recovery and verification.
