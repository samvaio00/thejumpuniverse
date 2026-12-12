# Universe Passport operations

Guest progress lives in browser storage. On the production gravity page, visitors can request a Resend link and confirm in the requesting browser within 15 minutes. A code works in the original tab if an email client opens a different browser. Readers on shared devices can uncheck the guest transfer option before confirming. A transfer merges compatible best attempts and daily dates, keeps existing account settings on conflicts and removes the transferred guest data after success.

Signed-in sessions last 30 days. Check for **Synced** before closing the page or changing devices. Signed-in edits pending a retry live in memory. Active pages refresh every minute and offer **Sync now**. Signing out ends the current session. Deleting a Passport removes its progress and invalidates account sessions. Newsletter consent is independent.

## Hosting and recovery

The production Worker serves the same-origin API under /api/passport/ and initializes separate passport_ tables on NEWSLETTER_DB. Preserve passport_settings and its lookup_key together with the account data during backups and restores. Losing that key breaks the mapping from emails to accounts. Never log codes, full links, cookies or key values. The existing scheduled Worker handles expiry cleanup. Sign-ins share the Resend sending budget with the newsletter.

Keep /articles/gravity/ and the Passport link handler available across releases. Preview sends readers to production for sign-in. New articles need separate, validated progress keys before joining sync.

## Verification

Run npm test and the public build followed by node scripts/check-browser.mjs. The Passport browser test uses isolated SQLite, intercepted email and separate browser contexts. It checks transfer, link and code entry, cross-device saves, clearing stamps, sign-out and account deletion. For a production smoke check use a fresh dedicated test alias and delete only the account created by that test.
