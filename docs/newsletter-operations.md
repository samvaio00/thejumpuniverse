# Jump Universe email operations

December 7, 2026: backend and visitor flow implemented and tested; provider
activation is **pending**. `config/newsletter.json` remains `enabled: false`.
The public form appears only when the real API reports a complete connection.
RSS is available without an account. Do not claim real delivery has been tested.

## Provider selection and isolation

The owner requested investigation of the sibling W2 Agent service. Read-only
inspection of `samvaio00/thew2agent` identified Resend in `src/drip/drip.py`.
It uses a Ghost/custom-drip integration, not a reusable Jump subscription list.
Do not modify W2, read or transfer its private subscribers, reuse its sender or
copy its API key. Its recovery notes informed the durable outbox below.

Resend's current free tier supports three verified domains per team, with
shared sending quotas. An existing team may be suitable if a free domain slot
and capacity are available. This is not yet verified: the one-time Mac Chrome
handoff reached the Resend sign-in wall. The owner must finish that sign-in;
agents must not enter new credentials. Do not buy a plan automatically.
See <https://resend.com/changelog/three-domains-on-the-free-tier>.

## Concrete activation checklist

1. In the existing Resend team, inspect Domains and Usage without changing W2.
   Confirm available free capacity, then add `thejumpuniverse.com` as a separate
   sending domain. Use the provider's exact DNS records; preserve existing MX,
   TXT, Google domain verification and all unrelated Cloudflare records.
2. Verify the domain. Create a **sending-only**, Jump-domain-restricted key.
   Transfer it directly into the production Worker's `RESEND_API_KEY` secret,
   never chat, source, CLI arguments, screenshots or logs. Do not reuse the W2 key.
3. Configure a separate Resend webhook to
   `https://thejumpuniverse.com/api/newsletter/events`, subscribed to
   `email.bounced` and `email.complained`. Store its signing secret in
   `NEWSLETTER_WEBHOOK_SECRET` on the production Worker. Signature and timestamp
   checks reject untrusted events; only identifiers in Jump's outbox affect Jump.
4. Generate distinct high-entropy Worker secrets `NEWSLETTER_SIGNING_KEY` and
   `NEWSLETTER_PUBLISH_TOKEN` through a secret-safe channel. Put the latter also
   in the GitHub `cloudflare-production` environment. No personal computer is
   required for subsequent deployments, sends or delivery retries.
5. Obtain the real operator's postal address for the email footer. Do not infer
   it from W2's identity. Set `postalAddress` in newsletter configuration and
   assess free-tier remaining capacity before setting a conservative daily cap.
   The current cap is 90 unique deliveries/day, below Resend's per-team daily
   free cap but not a reservation against other publications' shared usage.
6. Initialize/verify the dedicated D1 schema and scoped Worker binding:
   database `jump-newsletter`, ID `455a370e-776f-4243-bd65-3a8e94088981`.
   The database was created empty in the authorized one-time Cloudflare setup.
   Do not create a second database or bind the preview to subscriber storage.
7. Change `enabled` to true, run all checks, release through protected main,
   and verify the public status endpoint. Test with an owner-controlled address:
   receive confirmation, confirm deliberately, receive one welcome, unsubscribe,
   confirm suppression, then delete the test data. Verify the provider event
   signature path and a test complaint before declaring the flow operational.

## Delivery and recovery

Subscription requires explicit consent and a signed confirmation valid for
48 hours. Opening the page does not confirm: the reader clicks a button.
Tokens travel in URL fragments on the landing page and are removed from browser
history before API submission. Landing pages are noindex and no-referrer.
RFC 8058 POST one-click unsubscribe is also supported. Suppression is immediate;
an already-in-flight provider request cannot be recalled. Unsubscribe retains a
suppression record; explicit deletion cascades through delivery records.

Pending signups expire after seven days. Salted network hashes for abuse limits
expire after one day. No newsletter tracking pixel is inserted. Confirmed data
is retained until deletion; the privacy page explains provider log limits.

The production release enqueues article notifications only **after** exact-byte
live verification. A notification failure does not roll back a healthy site or
subscriber state. Rerun the cloud release workflow to resume idempotently.
The Worker cron drains five pending messages every fifteen minutes, applying
an atomic daily budget. Provider quotas may further delay delivery. Inspect
provider usage before changing limits; do not purchase capacity silently.

Each delivery has a persisted payload and stable Resend idempotency key.
Mark `sending` and uncertainty before contacting the provider. Retries within
24 hours use the same key and bytes. An ambiguous acceptance older than the
provider's idempotency window enters `reconcile`; do not blindly resend.
Use Resend's delivery evidence to reconcile the stored provider identifier.
Successful payloads are cleared; event bodies and addresses are never logged
by our code. Never restore the subscriber/outbox database to roll back a site
version. Back up and migrate subscriber data independently of static artifacts.

Tests use in-memory SQLite and a mock provider: consent, confirmation expiry,
forgery, suppression/deletion, acceptance uncertainty, crash recovery, abuse
limits, signed complaints, and responsive browser interaction. These prove
implementation behavior, not an authenticated real-provider delivery.
