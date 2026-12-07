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

Production is live at `https://thejumpuniverse.com/`. The production credential,
closed upload/rollback rehearsal, initial candidate and route cutover are
verified. `PRODUCTION_RELEASE_ENABLED=true` is configured in the main-only
production environment. Pushes run the cloud release workflow automatically;
the latest workflow summary records the current source, digest and versions.

The initial successful live version was `962dbf52-a321-4ec4-be86-2ea93d6cce50`,
prepared by [run 47871869127](https://github.com/samvaio00/thejumpuniverse/actions/runs/47871869127)
from `a632e08d790526d6c2f9660fcc19940d754d58bb`. Its full artifact digest is
`cba9ae4fe7c5e8157700d5a059e8f75d9044385d68c163bac1cbfe4c77a4f5fa`.
All 17 served files matched the downloaded CI artifact byte for byte. The
configuration file is not served; both it and the private lab return 404.
Live Chromium checks passed at 390px and 1280px, including shared controls,
Earth multiples, reset, reduced motion and full-screen open/close.

The sole production route is `thejumpuniverse.com/*` to `jump-production`, ID
`e9e78fc18f654ff8aa774d94387d9022`. Pages and DNS remain unchanged, and www
continues redirecting to the apex. Both workers.dev and preview URL flags are
disabled. Initial cutover recovery is removal of this one route through the
zone's Workers Routes API, returning the retained Pages site. Routine failed
releases instead use Worker version rollback and public-content verification.

The optional exact-URL purge was denied by the existing setup OAuth session;
bounded propagation checks passed without it. No broader cache or DNS grant
was added. The setup Mac is no longer required for routine builds or releases.

The owner initially entered `JUMP_PRODUCTION` in the staging environment. A
one-time protected cloud job sealed its value directly for the production
environment's GitHub public key. The administrative setup submitted only the
ciphertext to GitHub, then verified the production secret's name metadata.
No plaintext was returned to the agent, Mac, logs or repository. The duplicate
staging secret was deleted after the production credential passed its real
deployment rehearsal. The one-time transfer workflow was then removed.

[Production rehearsal 47867749236](https://github.com/samvaio00/thejumpuniverse/actions/runs/47867749236)
passed for `c7cbe74405cc71f1e24bd508e5bc98c53eedee65`. It deployed baseline
`2e9740ad-1b61-4ce9-8470-081990f042d5`, deployed candidate
`01791337-ded3-48a3-a0aa-9aa5b25dda2e`, and verified rollback to the baseline.
Both alternate URL flags stayed disabled. This verifies the dedicated token
can perform cloud uploads and version rollback on the pinned production Worker.

The later animation update `62a3eb4` was preserved. Preparation run
`47869537665` tested source `5acb78e5409298931e6cd3970a5048db89d53e40`
and artifact `bfe8cef8cc3889387aa7d0e0176adb1ea714825655800bfaca630f4aab4027da`,
then deployed candidate `b973127b-9786-4fb3-bf94-4367c623deae` while closed.
Its first apex route trial failed exact-byte checks and removed route
`4f693eefadae4b9e823303fb4fd8e66d`. Before/after recovery checks matched the
retained Pages body SHA-256
`910b731809ae578c3cb7fce1d4a5372a363dd52e0bec94dfdb84a28eb13055f5`.
No DNS or Pages binding was changed. Automatic production remains disabled.

The public response policy now includes `no-transform`, preventing Cloudflare
from rewriting the tested payload. Cloudflare documents that this also prevents
automatic analytics beacon injection. The `_headers` configuration is part of
the artifact digest but is consumed by Workers rather than served as an asset.
Live checks require this cache policy, genuine 404s for configuration and lab
paths, and exact bytes for all public files. Allow bounded routing propagation
and preserve response bodies/headers if a subsequent trial needs diagnosis.
[Cloudflare Web Analytics response policy](https://developers.cloudflare.com/web-analytics/get-started/)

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
The preflight preserves its public-only bundle as a seven-day Actions artifact.
Download that artifact for initial exact-byte live checks: Cloud workspace
build bytes differ from the pinned CI build and must not substitute for it.
`node scripts/check-browser.mjs --live` checks the fixed production hostname.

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

This bootstrap sequence has been completed. Retain it for disaster recovery.

1. Complete the scoped production credential handoff and confirm the main-only
   environment no longer requires a human reviewer, as the owner instructed.
2. Dispatch `rehearse`: deploy a closed baseline and public candidate, then
   restore and verify the baseline version and disabled URL flags.
3. Dispatch `prepare`: deploy the tested candidate to the closed Worker and
   record its version. Leave public release activation false.
4. Record live Pages custom-domain bindings and DNS before any cutover. Retain
   Pages project `thejumpuniverse` and production deployment
   `f92352c3-efc0-4fb8-849a-e598ce332c45` for hosting rollback.
5. Attach the prepared Worker using only route `thejumpuniverse.com/*`, leaving
   the Pages domain and DNS in place for recovery. Preserve unrelated DNS,
   mail, and the existing www redirect. The one-time administrative setup owns
   this route. Wrangler has no configured routes to mutate during routine
   version deployment. If route attachment is unsupported, stop and retain
   Pages rather than detaching its domain without a restoration procedure.
6. Run the exact-byte public bundle check against `https://thejumpuniverse.com`,
   confirm the lab is excluded, and verify mobile/desktop controls on the live
   site. On failure, remove only the new Worker route to restore Pages,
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
domain by removing the Worker route is the initial migration's rollback, not a routine release.
All continuing tests, builds, deployment credentials and releases run in the
cloud; the Mac is only used for initial administrative setup and handoff.
