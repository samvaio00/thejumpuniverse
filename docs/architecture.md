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
paused playback. A physical iPhone running Safari showed “Invalid login
session.” The owner received steps to retry in a fresh Safari tab using an
email code. Physical iPhone access remains unverified.

### Private review release checklist

Cloudflare assigns each Worker version its own manifest of static asset paths.
Every approved release must build and upload one complete static bundle.
Include the root review index, every retained preview route and all of its
referenced assets, including `/lab/gravity/`, and the new preview and its assets.
An upload containing only the new page is incomplete.
[Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/#how-it-works)

1. **Before deployment**, verify Cloudflare Access requires owner sign-in across
   the Worker, signed-out visitors cannot reach preview content, preview aliases
   are disabled, and no public routes are attached. Record the last known good
   Worker version for rollback.
2. **Smoke-test the built bundle** by opening the index and following its links
   to every retained preview and the new preview. Check each route directly
   and confirm its assets load. Verify the new page and its controls on mobile.
3. **After deployment**, repeat the index, retained-route, and new-route checks
   against the permanent review address in an authorized session. In a separate
   signed-out session, verify the index, preview URLs, and direct asset URLs
   require sign-in and serve no preview content.
4. **Record the release** with the source commit, deployed Worker version,
   last known good Worker version for rollback, and smoke-test results.

Review work leaves production routes and DNS alone.

## First article

The ten-scene gravity article lives at `/articles/gravity/`. It uses the same
local gravity in both views of every scene. The usual view retains its Earth
setup. The adjusted view changes one named input to recover the Earth result
that the scene measures.

The model registry in `src/gravity/scenes.ts` provides trajectories, durations,
measurements and assumptions. `src/gravity/illustrate.ts` draws model results
over original editorial backgrounds. Separate illustration motion is described
in the notes where it is used to reveal equilibrium or threshold outcomes.
The article pauses offscreen animation, supports reduced motion, and shows
the measurement and setup in text. The review build retains `/lab/gravity/`
and links both routes from the root index.

### Release through GitHub Actions

In GitHub, configure the `cloudflare-review` environment to accept deployments
only from `main`. Protect `main` with a branch protection rule or ruleset
that limits changes to trusted maintainers. Review the release diff and confirm
in Cloudflare that Access still covers all traffic for the owner, Version URLs
are disabled, and Domains & Routes lists only the stable workers.dev address.

Set these values through the GitHub environment settings:

| Type | Name | Value |
| --- | --- | --- |
| Environment variable | `CLOUDFLARE_ACCOUNT_ID` | Account containing the review Worker |
| Environment secret | `CLOUDFLARE_API_TOKEN` | API token with Editor scoped only to the existing `jump-gravity-review` Worker |

Keep the token scoped to this Worker. Cloudflare documents the per-Worker
Editor role as sufficient for Wrangler deployment to an existing Worker.
[Cloudflare Workers roles and permissions](https://developers.cloudflare.com/workers/authorization/workers/#wrangler)

Run **Release private Cloudflare review** from **Actions** on protected
`main`. The first job tests the source and validates the static build.
The release job checks out the same commit and rebuilds on its runner.
GitHub supplies the token only to the Wrangler step. The job summary records
the source commit and the previous and new Worker versions. Use the previously
verified version as the rollback target.

After the workflow passes, sign in to the permanent review address in a
fresh Safari tab on iPhone. Open the index, every retained preview, and the
new article. Verify the Gravity Lab and article controls, including slider,
reset, and pause. The automated signed-out checks verify the Access redirect.
The Safari check verifies that an authorized reviewer can load and use the
deployed content.

If the signed-out or authorized checks fail after deployment, use the review
Worker’s **Deployments** screen to roll back to the last known good version.
Repeat the Access and Safari checks and record the restored version with the
release. Check the active version in Cloudflare if the workflow stopped before
it could record the new one.
