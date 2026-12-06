# Architecture
See PROJECT_HANDOVER.md for authoritative architecture and operational requirements. Proposed static-first TypeScript/Astro, React islands, SVG/Canvas, pure scientific models, shared slider state, Vitest and Playwright. Validate cloud tooling and Cloudflare integration before implementation. No local dependencies.

The first implementation uses Astro for static pages and a React island for the
gravity prototype at `/lab/gravity/`. The projectile model in
`src/science/basketball.ts` supplies the paths and measurements to both views.
Rendering uses Canvas with a shared playback clock. The laboratory route is
excluded from search indexing while the full article is in development.
