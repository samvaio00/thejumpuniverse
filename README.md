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
The first playable comparison is at `/lab/gravity/`. It is a one-scene prototype.

For the permanent owner review address and deployment checks, see
[Private review](docs/architecture.md#private-review).

The review homepage opens with Jo’s two-setting coffee experiment, calculated
from the article’s coffee model. The story and shot lab share the site navigation.
