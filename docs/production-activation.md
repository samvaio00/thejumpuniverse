# Production activation proposal

Status: prepared configuration, not activated. No domain change or public
release is authorized by this document.

## Recommended destination

Use a dedicated `jump-production` Worker for `thejumpuniverse.com`. Keep
`jump-gravity-review` and its permanent review address unchanged. Keep the
existing Pages project and deployment
`f92352c3-efc0-4fb8-849a-e598ce332c45` available for cutover rollback.
The `thejumpuniverse.pages.dev` hostname remains the retained Pages site; it
cannot become the Worker's production hostname.

`wrangler.production.jsonc` prepares the public-only asset build with both
workers.dev and preview URLs disabled and no routes. It does not create a
Worker, authorize a domain, or enable the publishing workflow.
Wrangler 4.171.0 successfully compiled this configuration in a deployment
dry run on December 7, 2026. No upload or Worker creation occurred.

## One-time activation sequence

1. Obtain the owner's explicit agreement to the Worker hosting migration.
2. Create the dedicated Worker with both URL flags disabled in its initial
   API request, using the already verified staging bootstrap pattern. Record
   its immutable Worker ID and verify it has no domains or routes.
3. Have the owner issue Editor access restricted to this Worker and enter it
   into the protected `cloudflare-production` environment. Do not reuse the
   staging or review credential. Preserve main-only deployment, required
   reviewer `samvaio00`, self-review prevention, and no administrator bypass.
4. Implement a bounded production uploader pinned to the recorded Worker ID.
   Verify the SHA and CI artifact digest before injecting its credential.
   Rehearse upload and version rollback on the closed production Worker before
   assigning domains. Record the baseline and restored version IDs.
5. Inspect the live Pages domain bindings and DNS read-only. Record the exact
   existing domain configuration, certificate status, and restoration steps.
   Prepare the explicit domain cutover and rollback operations for owner review.
   Do not change DNS or detach the Pages domain during this inspection.
6. Resolve approval delivery as described below. Then review the publishing
   workflow change, retaining its hard lock until all prerequisites pass.
7. Present the exact release SHA, CI artifact digest, destination, waiting
   run, and domain cutover for the owner's release approval. Deploy and verify
   only that release. If cutover checks fail, restore the recorded Pages domain
   configuration and verify the retained site's baseline on the public domain.

After migration, public checks must distinguish the Worker custom domain from
the retained Pages host. Do not require the Pages host to match Worker bytes.
Routine releases roll back Worker versions; restoring Pages is the initial
hosting cutover rollback, not a routine release operation.

## Approval delivery requirement

The project must deliver the owner's actual approval of the exact release,
not infer it from general project ownership. The current GitHub connector's
installation permissions omit Deployments write. Changing an Actions runner's
permissions or ChatGPT's ask/allow setting cannot add it.

Use a supported user-authorized connection acting as `samvaio00`, limited to
this repository, with Deployments write and credentials held outside the
agent shell and Actions runner. Its host must enforce the required native
confirmation boundary. Verify that boundary with a harmless operation before
granting reviewer authority, then prove delivery using a fresh credential-free
no-op and verify GitHub records the actual owner as reviewer. Never reuse the
withdrawn relay request or silently remove the GitHub required-reviewer gate.

On December 7, 2026, plugin discovery returned no Cloudflare plugin and no
verified alternative review integration. The Automation Vault service lookup
returned HTTP 429, so a broker route is not currently verified. This is an
external connection prerequisite, not a source-code fix. Production remains
disabled until the supported connection is established and tested.
