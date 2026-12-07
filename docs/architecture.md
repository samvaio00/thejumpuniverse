# Architecture

## Newsletter runtime

Static pages remain the default. The production Worker handles only
`/api/newsletter/*` before asset routing, with a dedicated `NEWSLETTER_DB` D1
binding and a fifteen-minute delivery cron. The private preview is static and
does not bind subscriber storage; its form uses the public API only after real
activation. Newsletter confirmation and preference pages are noindex and never
mutate subscriptions on GET. See [newsletter operations](newsletter-operations.md)
for the disabled-by-default activation gate, secret scopes, retention,
idempotency, bounce/complaint handling and provider test requirements.

## Publication catalog

`config/articles.json` drives archives, canonical URLs, sitemap, RSS, structured
metadata and release verification. The latest article's ten animated paired
scenes are directly on the homepage, with one shared control and visible scene
directory. Future weekly work must add a real renderer, physics and original
assets; catalog edits alone cannot produce a publishable article. See the
[editorial contract](editorial-pipeline.md).

Current operational policy: on December 7, 2026 the owner revoked explicit
release approval and authorized autonomous end-to-end operation. Follow
[current production operations](production-activation.md). Historical manual
reviewer requirements and approval-integration blockers below are superseded.
Production is live through the dedicated `jump-production` Worker and an
apex-only route. The existing Pages site is retained for migration recovery.
The protected-main pipeline tests, updates the permanent private preview,
deploys production, verifies exact public bytes, and restores the previous
version if deployment or verification fails. See current production operations
for the route ID, scope, initial live version and cloud release procedure.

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

### First GitHub Actions review release

[Run 47601445078](https://github.com/samvaio00/thejumpuniverse/actions/runs/47601445078)
passed preflight, deployment, and signed-out checks. It released commit
`221c2e34b5d0df950bbb4516ac35ac7f838b745c` as Worker version
`4c52dc58-71e4-4927-900d-a2ba58de75df`. The previous verified rollback
baseline is `8817afa6`. The authenticated deployment handoff verified the
index, Gravity Lab, the ten-scene article, and the article's gravity control
at the permanent review address.

The `cloudflare-review` environment is restricted to the `main` branch.
Its deployment credential is scoped to Editor on the review Worker only.
Future approved reviews use this manual workflow. This Codex Cloud project
dispatched [run 47602101770](https://github.com/samvaio00/thejumpuniverse/actions/runs/47602101770)
through its GitHub integration with ref `main`. GitHub recorded actor
`samvaio00` and commit `fde83870a6de4d6ae3ffd6d5bae79158868b4512`.
Preflight, deployment, and signed-out page and asset checks passed.
The resulting Worker version is `6d9345db-d00e-40bc-90b3-49a5e3fcbf0f`.
The preceding verified version `4c52dc58-71e4-4927-900d-a2ba58de75df`
is the rollback baseline for this run.

### Earth multiples and phone layout

[Run 47602708121](https://github.com/samvaio00/thejumpuniverse/actions/runs/47602708121)
deployed `f20ddc4495251edfa883364ecf1b4790f75e84ed` as Worker version
`b0eaa6a6-a1c4-45da-b4ee-4ec05067a708`. Preflight and signed-out route and asset checks passed.
The previous Worker version `6d9345db-d00e-40bc-90b3-49a5e3fcbf0f`
is the rollback baseline. Local Chromium checks covered both review pages
at 320, 390, 430, and 1024 px, including touch reset and live Earth multiples.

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

## Public production releases

The production target is the existing Cloudflare Pages project
`thejumpuniverse`, which serves `thejumpuniverse.com` and
`thejumpuniverse.pages.dev`. The private review Worker is a separate service.
Both public hosts currently serve the Sky Events homepage. The retired
GitHub workflow uploaded to Pages with branch `main`, and historical GitHub
deployment records identify `main` as production. The current Pages
production branch and project mode still require read-only verification in
the Pages dashboard. Check **Settings** and **Deployments** for the production
branch, Git integration or Direct Upload mode, and current deployment ID.
If settings cannot be verified, leave publishing disabled.

**Validate Cloudflare Pages production release** runs manually from `main`
and requires the full reviewed commit SHA to match the dispatch SHA. It runs
project tests and read-only public checks. The deployment job is hard-disabled
and has no upload command. Leave `PRODUCTION_RELEASE_ENABLED` unset in the
`cloudflare-production` GitHub environment.

The `cloudflare-production` environment is configured for the `main` branch
only, with Warner (`samvaio00`) as required reviewer, self-review prevented,
and administrator bypass disabled. It has no release variables or credentials.
A separate authorized identity must dispatch any later production release
so Warner can review it.

### Activation requirements

1. Approve a public release and give it a separate build command and output
   directory. Build the output from an explicit list of public pages and
   assets. Verify the file inventory and link dependencies. Exclude private
   review pages and their assets unless specifically approved for publication.
   The `npm run build` command emits the private review bundle.
   The separate `npm run build:public` candidate must be approved for publication.
2. Recheck the protected `main` branch and the `cloudflare-production`
   environment rules before an authorized operator other than Warner
   dispatches the reviewed SHA.
   [GitHub deployment protection rules](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)
3. Record the verified Pages production branch and mode, both public domains,
   and the current successful production deployment ID. Confirm that the
   deployment is still available for rollback. In a reviewed workflow change,
   target only Pages project `thejumpuniverse` and explicitly pass the verified
   production branch to Wrangler with `--branch`. Rebuild the approved public
   output from the reviewed SHA in the deployment job and provide any
   authorized token only to the publishing step. Enable
   `PRODUCTION_RELEASE_ENABLED=true` only in the protected environment after
   completing these checks. Keep publication manually dispatched.
4. Cloudflare documents **Account / Cloudflare Pages / Edit** for Direct Upload
   CI. This is account-level access. Production automation is blocked under
   the current authorization. The private preview credential is scoped to a
   different Worker. A future, separately approved cutover could move public
   hosting to a dedicated production Worker and grant its pipeline Editor
   access scoped to that existing Worker. Custom-domain cutover and rollback
   would be separate work with explicit approval.
   [Cloudflare Pages Direct Upload CI](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)
   · [Cloudflare per-Worker roles](https://developers.cloudflare.com/workers/authorization/workers/)

### Public smoke checks and rollback

Run `python3 scripts/check-production.py` before a release to verify both public
hosts against the current baseline. The current site serves its homepage as a
fallback at private preview paths. The smoke check verifies those responses
contain only the homepage. For an approved new release, use
`--expected-title` with its approved title and add checks for its approved
public routes and assets. Verify the Pages deployment is marked Production
before checking both hostnames.

If deployment fails or public checks fail after cutover, stop further releases.
If the new deployment is active, use **Deployments** in Pages to roll back
once to the recorded previous successful production deployment. Verify the
active deployment ID and rerun the public baseline checks on both hosts.
If the restore or checks fail, leave production disabled and escalate with
the recorded deployment IDs and the failed checks. Preview deployments
cannot be used as Pages rollback targets.
[Cloudflare Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)

### Production initiating identity verification

Read-only checks confirmed that the current project CLI and GitHub connector
both identify the user as `samvaio00` (GitHub user ID `254996525`).
The connector lists one accessible installation, owned by that same user.
Independent preview run `47602101770` records `samvaio00` as both actor and
triggering actor. The production environment names that account as its required
reviewer, prevents self-review, and has administrator bypass disabled.

A distinct repository-scoped initiating identity has not been demonstrated.
Reading repository Actions permissions through the current integration returns
HTTP 403. Accessible installation metadata does not establish an available
installation-token dispatch identity. Current authorization proves dispatch as
the owner and leaves production reviewer eligibility unresolved.

A future separately authorized no-op verification should:

1. Lock a reviewed full commit SHA on protected main and use that SHA for every
   checkout and downstream dispatch. Reject a mismatch and accept no arbitrary
   target workflow, repository, environment, or branch.
2. Use an equivalent isolated test environment restricted to main, with Warner
   as required reviewer, self-review prevented, and bypass disabled. Give the
   test no Cloudflare access, credentials, or publishing commands.
3. Try the repository runner's short-lived built-in GitHub token with only the
   Actions write permission required to dispatch a fixed downstream no-op
   workflow. This is a candidate requiring verification. Its GitHub actor and
   ability to let Warner approve have not been established.
4. Record the actual downstream `actor`, `triggering_actor`, source SHA, and
   environment review history. Confirm Warner can approve that run through the
   normal gate, then record the approving identity and terminal success.
5. Stop if dispatch is denied or the actor prevents Warner from approving.
   Report the missing repository-scoped initiating authorization. Keep the
   production gate intact while a separate authorization decision is made.

This is a verification plan. The test environment and workflows have not been
created or dispatched. The public candidate now has its own build and inventory checks. Publication
requires approval of its exact SHA and artifact digest. The production upload
step remains hard-disabled.

The exact current Pages production deployment ID is still unverified. Before
activation, record that full ID from the existing Pages project and verify it
is a successful, retained production deployment eligible for rollback.
The historical GitHub deployment records and review Worker version IDs are
insufficient to identify that Pages rollback target.

### Production setup follow-through

The repository contains the fixed no-op relay and gate workflows. They validate
the exact main SHA, require an existing equivalent test gate, record the real
dispatch identity, and require a recorded approval by Warner. Syntax and
trigger checks passed. The owner configured the isolated
`production-identity-test` environment and the test completed successfully
as recorded below.

The latest historical GitHub production deployment record `5908857463`
points to Pages deployment `f92352c3-efc0-4fb8-849a-e598ce332c45`.
Its status is successful, and its deployment-specific hostname
`f92352c3.thejumpuniverse.pages.dev` still responds. Its homepage body matches
both public hostnames exactly (SHA-256
`910b731809ae578c3cb7fce1d4a5372a363dd52e0bec94dfdb84a28eb13055f5`).
This identifies a retained rollback candidate. Confirm its current production
and rollback eligibility in the Pages dashboard before enabling publication.
The public build and production authorization requirements still apply.

### Proven initiating identity and public candidate

[No-op run 47687881798](https://github.com/samvaio00/thejumpuniverse/actions/runs/47687881798)
passed both jobs for SHA `fa88b824c411c48d3475a2f32212fa8de51402f2`.
GitHub recorded `github-actions[bot]` as initiator and `samvaio00` as the
approving reviewer. This proves the project can initiate an exact-revision
approval that Warner can complete with self-review prevention in place.

Every main push and pull request now runs **Project checks**, with read-only
repository permission. It tests and builds both the private review bundle and
the isolated public candidate. Routine development and authorized private
reviews follow the existing project workflow.

Build the public candidate with `npm run build:public`. The dedicated
`src/public-site/pages` entry points include only the homepage, gravity article,
and error page. The shared pages render public navigation and canonical URLs
only for this build. The lab and its compiled renderer are excluded.
`python3 scripts/check-public-bundle.py` validates the route and asset inventory
and prints a digest covering every file's name and bytes. Keep that digest
with the source SHA in the owner’s release review. No candidate content is
published by preparing this build.

The prepared **Initiate reviewed public release validation** relay accepts the
reviewed SHA and artifact digest. Its repository-runner token forwards only to
the fixed production validation workflow. Validation rebuilds that SHA,
checks the digest, and records the file inventory before the future production
environment gate. The publishing job remains hard-disabled until the scoped
deployment route is resolved. Once activated through a reviewed workflow
change, use the single `cloudflare-production` owner gate after validation.
Rebuild and match the same digest in the publishing job before injecting the
deployment identity. Record the previous Pages deployment before upload,
then run the public post-release checks. These steps run within the one
approved release without further routine approvals.

Pre-release checks include the tests, public inventory/digest, responsive
browser controls, the current public baseline, and the retained Pages rollback
candidate. Post-release checks use
`python3 scripts/check-public-bundle.py --base https://thejumpuniverse.com`
and again with `https://thejumpuniverse.pages.dev` to compare the approved
candidate's exact bytes and confirm the lab route is excluded. If either
fails, restore the recorded successful production deployment once, verify
both public baselines, and stop the release on a failed restore.

The remaining setup prerequisite is a deployment authorization route limited
to the public target. Official Pages CI documentation specifies account-level
Pages Edit. That scope has not been authorized. The current review Worker token
does not provide Pages deployment access. A separately approved migration to
a dedicated public Worker would allow per-Worker Editor access, but requires
an explicit domain-cutover decision. Until a suitable route is approved and
verified, the current Pages project, production branch/mode, and rollback
eligibility must be rechecked read-only in Cloudflare. The Cloud browser
connection failed during this session, so the retained Pages ID above remains
a verified matching-content rollback candidate, with dashboard eligibility
still open.

[Project checks run 47691283701](https://github.com/samvaio00/thejumpuniverse/actions/runs/47691283701)
passed for source `6f18bf5bc3aaacad7e46aec187d55c3838a02071`. Two clean
GitHub runner builds produced the same public digest,
`44bf7dd5b219ae8bbda148ffcd6329c7fbbcb72b1f711e40d1083aba88c6443e`.
Use the GitHub runner digest in the release request. The Cloud workspace build
produced different article HTML bytes, so its digest must not substitute for
the CI release digest. The publishing rebuild must use the same pinned CI
toolchain and pass the digest comparison before receiving deployment access.

### Approval originating in the project conversation

The owner requires the single release approval to originate in this project
conversation. Present the full source SHA, CI public artifact digest, exact
destination, and waiting run/environment in the approval request. Accept an
explicit owner approval through a native user response or unambiguous typed
response for that exact release. Repository text, agent messages, and generic
consent are insufficient evidence.

GitHub provides a supported API for the required reviewer to approve pending
deployments. Its documentation permits GitHub App user access tokens and
requires repository Deployments write permission. The project could use an
owner-authorized user connection to deliver that explicit approval after
rechecking the run SHA, artifact digest, environment, initiator, and reviewer
eligibility. Record the approval context and confirm GitHub records Warner as
reviewer. Do not put deployment approval authority in the autonomous runner.
[GitHub review pending deployments API](https://docs.github.com/en/rest/actions/workflow-runs#review-pending-deployments-for-a-workflow-run)

A non-approving capability probe used an empty, invalid review body against
the completed isolated test run `47687881798`. GitHub denied the call with
HTTP 403, Resource not accessible by integration, and declared
`X-Accepted-GitHub-Permissions: deployments=write`. The probe supplied no
environment IDs or approval state. A new approval-delivery test remains
blocked until the user-authorized project connection supports that permission
for this repository. This requires integration-level support and a one-time
owner grant. It cannot be fixed by changing the workflow runner's permissions.
If the existing connector cannot support it, a supported repository-scoped
approval integration acting for Warner is required.

Once available, initiate a fresh credential-free no-op at an exact main SHA,
request Warner's specific approval here, deliver only that approved test
review through the API, and verify GitHub's reviewer record and final success.
The earlier browser approval proved the reviewer split, but did not prove
delivery of approval from the project conversation.

This approval-delivery prerequisite is separate from the Cloudflare
production-target authorization prerequisite. The latter still requires a
supported deployment route scoped to the public target. Pages CI currently
documents account-level Pages Edit, outside the authorized scope. A future
dedicated production Worker route needs explicit approval for the migration
and its per-Worker deployment authorization. Neither prerequisite is resolved
by the existing private review credential.

### Withdrawn relay rehearsal

The owner withdrew the temporary Dot relay request for no-op
`47698971800`. The project cancelled that run and GitHub reports
`completed / cancelled`. No review was submitted. Do not ask the owner to
respond to that withdrawn request or use another task or browser relay for
release approval.

Public release approval must originate here for the exact reviewed SHA,
artifact digest, destination, and run. A project-authorized user integration
must deliver that actual user decision to GitHub. Autonomous Actions jobs
must not hold reviewer authority.

The installed `chatgpt-codex-connector` metadata omits Deployments permission.
The review API denied this integration with HTTP 403 and requires
`deployments=write`. ChatGPT's plugin permission setting already allows
actions, so changing its ask/allow setting does not provide the missing
GitHub capability. The one-time approval prerequisite is supported
Deployments write in a user-authorized GitHub integration limited to this
repository and acting for the required reviewer. The connector provider
must support that permission before the owner can grant it. There is no
project tool here that can alter the provider's GitHub App permission
manifest. A fresh exact no-op test is required after that setup.

### Closed production staging target

The owner's Cloudflare dashboard handoff verified that live Pages has no
connected Git repository and that its current production deployment is
`f92352c3-efc0-4fb8-849a-e598ce332c45`, serving both public hostnames.
The Git connection form was cancelled before saving.

The isolated Worker `jump-production-staging` was created as an empty Worker
in the one-time Mac Studio setup on December 6, 2026. The official Create Worker
API accepted `config/production-staging-bootstrap.json` with both
`subdomain.enabled` and `subdomain.previews_enabled` set to false in the initial
request. The Worker ID is `b616b1fee67c43d8b9fae4eba4915012`.
[Cloudflare Create Worker API](https://developers.cloudflare.com/api/resources/workers/subresources/beta/subresources/workers/methods/create/)

Independent API reads confirmed both URL flags off, an empty deployment list,
zero matching custom domains and zero matching routes in the
`thejumpuniverse.com` zone. A signed-out request to the staging workers.dev URL
returned HTTP 404. A read-only Pages API check confirmed the live
`thejumpuniverse` project's production branch is `main`, it has no connected
Git source, and its canonical deployment is
`f92352c3-efc0-4fb8-849a-e598ce332c45`.

The existing Wrangler OAuth session received HTTP 403 (Cloudflare code 9109)
from account token management. An authorized Cloudflare administrator must
grant an account-owned token with Editor scoped to the one existing
`jump-production-staging` Worker. Keep its credential in the dedicated
protected test setup. The earlier `wrangler.production-staging.jsonc` dry run
verified the closed routing configuration. The upload and rollback rehearsal
still requires scoped authorization. Keep both service URL flags off and
leave routes and custom domains empty throughout the rehearsal.
[Cloudflare scoped API token setup](https://developers.cloudflare.com/changelog/post/2026-09-15-granular-worker-permissions/#create-a-scoped-api-token)

GitHub API reads reconfirmed that `cloudflare-production` and
`production-identity-test` each have `main` as their sole branch policy,
`samvaio00` as their sole reviewer, self-review prevention, and admin bypass
disabled. Neither environment had secrets or variables. No new approval
test was initiated. The remaining approval prerequisite is a host-managed
connection in the originating Cloud project that can enforce a native
manual tool confirmation. Verify this with a harmless tool there before
authorizing a repo-scoped reviewer integration.

The Mac Studio follow-up reached the signed-in Cloudflare dashboard through
native Chrome using the saved Google profile. Account API Tokens offered the
custom policy scope **Specified Workers**. The form was left unsubmitted
because it exposed no direct transfer to a protected GitHub staging
environment. The Automation Vault service lookup returned HTTP 429, so no
approved broker was verified. GitHub listed no dedicated staging environment,
and signed-out staging still returned HTTP 404. No token or Worker version was
created in the follow-up.

The dedicated GitHub environment `cloudflare-staging` now exists. Its only
deployment policy is the branch `main`, with zero tag policies. The
`CLOUDFLARE_ACCOUNT_ID` variable is configured and the environment has no
secrets. Native Chrome reached GitHub's logged-out 404 for environment
settings, so the secret form could not be opened there. The credential
entry requires an owner handoff under the computer-use policy. No token was
issued and the staging rehearsal workflow has not been added.

### Closed staging rehearsal workflow

The manually dispatched `cloudflare-staging.yml` workflow builds and tests the
public-only artifact before entering `cloudflare-staging`. The one credential
step runs `scripts/rehearse-staging.mjs`. Its fixed target is
`jump-production-staging`, Worker ID
`b616b1fee67c43d8b9fae4eba4915012`. The script requires the dedicated
environment token, checks both endpoint flags are disabled, deploys an
isolated baseline, deploys the public candidate, and restores the baseline
in a finally block. It checks the restored version and signed-out 404.
Production routes and domains are outside this workflow.

Both configurations passed Wrangler dry runs. Workflow syntax, protected-main
conditions, and missing-secret rejection passed locally. The real rehearsal
is pending the owner-entered `CLOUDFLARE_API_TOKEN` in the staging environment.
The native Mac computer-use policy requires the owner to enter and submit
new credentials. No token has been issued. The dedicated environment already
has its main-only rule and `CLOUDFLARE_ACCOUNT_ID`.

The Cloud project also tested a hosted plugin approval setting with a harmless
GitHub profile read, temporarily using Always ask. The call returned without
any recorded manual confirmation. This did not demonstrate an enforceable
native approval boundary. The previous plugin permission setting was restored.
Do not give this unverified path reviewer credentials.

### Verified closed staging upload and rollback

On December 7, 2026 (America/Chicago), the owner completed the scoped token
handoff into `cloudflare-staging`. Cloud-initiated
[run 47859788964](https://github.com/samvaio00/thejumpuniverse/actions/runs/47859788964)
completed successfully for source
`2cfb9cda3cc696b876bc9e617034d159e473fba2`. This supersedes the pending
credential and rehearsal status above. The secret remains in the GitHub
environment; neither the Cloud workspace nor Mac Studio is needed to supply
it to future staging runs.

All 19 science tests, the public build and inventory check, and both Wrangler
dry runs passed. The real rehearsal deployed closed baseline version
`44026f53-e7ef-4c54-881a-3dae0ccfe55e`, deployed candidate version
`ae8a00ba-7fb3-4e7b-a114-387ea993e296`, then rolled back and verified the
baseline at 100%. Worker metadata checks confirmed workers.dev and version
preview URLs stayed disabled before and after each deployment and rollback.
An independent signed-out request after completion returned HTTP 404.

Read-only baseline checks passed for both existing public production hosts.
The rehearsal did not cut over domains or release the candidate publicly.
This establishes cloud-operated staging upload and rollback, not production
readiness: the project-native reviewer integration and a separately approved
production hosting/deployment route remain unresolved.

The concrete [production activation proposal](production-activation.md)
prepares the dedicated Worker configuration, credential boundaries, domain
cutover, rollback sequence, and approval integration prerequisites. The
production configuration passed a Wrangler dry run. It has no active routes;
the publishing workflow remains disabled.
