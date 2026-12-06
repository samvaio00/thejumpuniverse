# Architecture
See PROJECT_HANDOVER.md for authoritative architecture and operational requirements. Proposed static-first TypeScript/Astro, React islands, SVG/Canvas, pure scientific models, shared slider state, Vitest and Playwright. Validate cloud tooling and Cloudflare integration before implementation. No local dependencies.

The first implementation uses Astro for static pages and a React island for the
gravity prototype at `/lab/gravity/`. The projectile model in
`src/science/basketball.ts` supplies the paths and measurements to both views.
Rendering uses Canvas with a shared playback clock. The laboratory route is
excluded from search indexing while the full article is in development.

## Private review

Use `https://jump-gravity-review.samvaio.workers.dev/` as the permanent base for
owner review. The root path is the preview index. Give each preview a stable
path, retain earlier paths, and keep Gravity Lab at `/lab/gravity/`. Use
the Cloudflare review base for primary review links.

The first private review deployment was verified on December 5, 2026
(America/Chicago). Worker version `8817afa6` is Ready at 100% and serves
the index and Gravity Lab from snapshot
`0e14c7c5681615ec1b12966f3a55c7ad8236e356`. The deployment handoff
confirmed Access requires sign-in for all traffic and allows one owner identity.
Preview aliases are disabled. The Worker has no custom domains or attached routes.

Signed-out requests to the index, Gravity Lab, and its JavaScript bundle
redirected to Cloudflare Access. An authorized browser session opened the index
and Gravity Lab, moved the slider to 14.71 m/s², reset it to 9.81 m/s², and
paused playback. Testing on a physical iPhone remains open.

Before each approved review deployment, verify that Cloudflare Access requires
owner sign-in across the Worker, signed-out visitors cannot reach preview
content, preview aliases are disabled, and there are no public routes.
Check that the index and every earlier preview path still work, and validate the
new page on mobile. Repeat those route and access checks after deployment.
Review work leaves production routes and DNS alone.
