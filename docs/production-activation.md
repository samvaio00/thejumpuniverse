# Autonomous production operations

## Authority and current status

On December 7, 2026, the owner revoked the explicit release approval rule and
authorized end-to-end autonomous project operation. This supersedes historical
manual gates and reviewer-integration prerequisites in the architecture history.
Routine production releases require automated verification, not a human review.
Main branch protection and narrow credential scopes remain in place.

The dedicated production Worker `jump-production` exists with immutable ID
`929705567f9147c3a369e15735d652f0`. Initial API creation disabled both workers.dev
and version preview URLs. It initially has no deployments, custom domains or
zone routes. The release script pins this identity in
`config/production-target.json`; it cannot select an arbitrary Worker.

Activation is in progress. Production credential entry, closed rehearsal,
initial candidate preparation, domain cutover and final live checks are still
pending. Do not describe the project as production-ready until these pass.

### Verified setup and first pipeline run

The `cloudflare-production` required-reviewer rule has been removed. Independent
GitHub readback confirmed main is its only allowed branch, main is protected,
and administrator bypass remains false. The account ID is configured and
automatic publication remains disabled during setup.

[Run 47864395492](https://github.com/samvaio00/thejumpuniverse/actions/runs/47864395492)
passed on `334c7d9fea4406c49dcb0b4845019222fc2524b3`, including 23 tests,
390px and 1280px browser controls, public build/dry run, the permanent private
preview deployment, and signed-out page/asset checks. Its production publication
step was correctly skipped while activation was disabled. The CI public artifact
digest was `44bf7dd5b219ae8bbda148ffcd6329c7fbbcb72b1f711e40d1083aba88c6443e`.

The actual closed production rehearsal
[47864842300](https://github.com/samvaio00/thejumpuniverse/actions/runs/47864842300)
passed preflight and preview, then stopped at its fixed Worker identity check
with HTTP 403 before any upload. A subsequent metadata-only secret-list read
confirmed the production environment has no secrets. GitHub supplied the legacy
repository review token as a fallback; its narrow scope correctly denied access
to the new Worker. The owner must save the new production token in the exact
production environment to override that fallback. Do not broaden the review
token. Local Chrome is prepared at the new token's review screen, with only
Individual Workers Editor on `jump-production`, and final creation untouched.

The read-only hosting inspection confirmed Pages has no connected Git source,
production branch main, and the retained deployment ID recorded below. The apex
is an active Pages custom domain with a proxied, Auto-TTL CNAME to
`thejumpuniverse.pages.dev`. The www host has proxied, Auto-TTL A record
`192.0.2.1` and an existing 301 redirect to the apex. Preserve that record and
redirect during migration. No domain binding, route or DNS cutover has occurred.

## Pipeline

`production-worker.yml` runs on pushes to main and supports manual operations
`rehearse`, `prepare`, and `release`. It requires protected main and runs science
and rollback tests, builds the public-only bundle, tests mobile/desktop browser
controls, compiles the deployment, and records its SHA and artifact digest.
It updates the permanent private review through the existing review workflow
before entering the production deployment job.
The deployment job rebuilds and matches that digest before its one credential
step. Superseded main revisions skip deployment.

The `cloudflare-production` environment keeps a main-only branch policy. Its
`CLOUDFLARE_ACCOUNT_ID` variable and `JUMP_PRODUCTION` secret belong to the
dedicated production Worker. The token must be Individual Workers Editor only
for `jump-production`, never reused from staging or private review. The owner
enters new credentials under the native computer-use policy. Token values never
enter source code, chat, reports or the Cloud workspace.

The owner selected secret name `jump_production`; GitHub normalizes names to
uppercase. The workflow reads `secrets.JUMP_PRODUCTION` and supplies it to
Wrangler as `CLOUDFLARE_API_TOKEN`. This distinct name also prevents fallback to
the legacy repository review token. Historical handoff notes above describe
the earlier name and are superseded by this naming choice.

`PRODUCTION_RELEASE_ENABLED` remains absent or false during closed setup. After
domain cutover and exact-byte checks pass, set it to `true` in this environment.
Then each protected-main push can deploy automatically. Setting it to `false`
stops automatic publication; tests and build identification continue to run.

## Initial activation

1. Complete the scoped production credential handoff and confirm the main-only
   environment no longer requires a human reviewer, as the owner instructed.
2. Dispatch `rehearse`: deploy a closed baseline and public candidate, then
   restore and verify the baseline version and disabled URL flags.
3. Dispatch `prepare`: deploy the tested candidate to the closed Worker and
   record its version. Leave public release activation false.
4. Record live Pages custom-domain bindings and DNS before any cutover. Retain
   Pages project `thejumpuniverse` and production deployment
   `f92352c3-efc0-4fb8-849a-e598ce332c45` for hosting rollback.
5. Move the existing `thejumpuniverse.com` binding to the prepared Worker using
   the one-time authorized administrative session. Preserve unrelated DNS,
   mail, and any existing www redirect. Verify certificate and domain status.
6. Run the exact-byte public bundle check against `https://thejumpuniverse.com`,
   confirm the lab is excluded, and verify mobile/desktop controls on the live
   site. On failure, restore the recorded Pages binding and DNS configuration,
   verify its public baseline, and leave activation false.
7. Enable automatic releases in the environment. Dispatch a live release to
   prove the routine cloud pipeline, then record all version IDs and checks.

The Pages hostname `thejumpuniverse.pages.dev` remains the retained old site.
It cannot become a Worker hostname; do not require its bytes to match the new
custom-domain site. Keep the private review URL
`https://jump-gravity-review.samvaio.workers.dev/` unchanged.

## Routine release and recovery

`scripts/release-production.mjs --release` records the prior version and public
responses before upload. It checks the tested artifact digest, pinned Worker
identity and disabled alternate URLs. After upload it verifies the deployed
version and exact public pages/assets, including a real 404 and excluded lab.
An upload or public-check failure restores the previous version once, checks
its identity and previous public content, and fails the workflow. If rollback
verification fails too, the workflow reports both errors for investigation.

Routine recovery uses Worker version rollback. Restoring the retained Pages
domain is the initial hosting migration's rollback, not a routine release.
All continuing tests, builds, deployment credentials and releases run in the
cloud; the Mac is only used for initial administrative setup and handoff.
