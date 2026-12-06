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

Cloudflare Access approval is pending. The Worker currently serves a placeholder.
Keep review content private in the Cloud workspace until approval and access
verification are complete.

Before each approved review deployment, verify that Cloudflare Access requires
owner sign-in across the Worker, signed-out visitors cannot reach preview
content, preview aliases are disabled, and there are no public routes.
Check that the index and every earlier preview path still work, and validate the
new page on mobile. Repeat those route and access checks after deployment.
Review work leaves production routes and DNS alone.
