# Release and recovery

Use **Actions → Deploy Distance Window**. A pull request to main or a manual run on a development branch runs verification only. Pushing to main or manually selecting main verifies, deploys and checks production. A superseded commit is skipped before publication. The production job uses the existing Cloudflare credentials only on steps that require them. Workflows use temporary Ubuntu runners and the project remains serverless.

## Verification

1. Run `python prepare_assets.py` after code or schema changes and commit the resulting public files. CI checks reproducibility, JavaScript syntax, API contracts, private support delivery and rollback guards.
2. The runner installs Chromium, prepares local D1 and starts a local Python Worker on port 18742. It checks the scheduler, the guide, room creation, live pairing, invitation acceptance, shared travel, reconnects and simulated rendering and network failures. All writes use local test data.
3. Production gets a fresh checkout of the verified commit. Only add backward-compatible schema changes. Take a D1 backup and plan a separate migration before removing columns, changing data formats or migrating Durable Objects.
4. The job records the previous Worker version, deploys and checks live bundles against the build. Chromium opens the anonymous home, closes the tutorial and opens the report form. Production smoke tests never register users, submit reports, or edit real rooms.
5. The live probe retries twice. On failure the job tries to restore the recorded version only if Cloudflare still routes all traffic to the candidate. It does not undo database writes or destructive migrations. Split traffic, missing release IDs, version conflicts, platform restrictions, loss of credentials or a terminated runner can prevent automatic rollback. The job stays red even after a successful recovery.

If automatic recovery cannot run, check **Workers & Pages → distance-window → Deployments**. Confirm the active version and last working version against the workflow log. If compatible, roll back to the previous version and run `python ops/smoke.py`. Correct the cause in Git before another deployment. Avoid manually deploying untested code.

## Owner alerts

- The Production monitor workflow checks the app, content hashes and database twice an hour. It also checks for recent crash signals or repeated delivery failures. GitHub can delay scheduled jobs or pause them after long repository inactivity. For a manual check select **Actions → Production monitor → Run workflow** on main.
- The Owner alerts workflow uses trusted main code after main deployment and monitor runs. Failure opens a generic issue assigned to the repository owner with a link to the Actions run. The next successful run of the same check closes it. A failed run also queues an email when D1 is available. Public issues never include customer reports or exception text. PR failures appear on the PR. Enable GitHub Actions notifications and assigned/mentioned issue notifications in your own account.
- The browser sends one coarse failure category and build per page failure. Events are unverified signals and are grouped by category and hour. They never trigger a rollback on their own. Normal input errors are not incidents. Device crashes, offline browsers and failures before the recovery script loads may produce no signal.
- The inline recovery screen can reload, switch to the existing simpler renderer with `?safe=1`, or report an issue. Open the normal URL to return to WebGL. Unsaved text can be lost on reload. Live sync retries reads, while failed writes need confirmation before repetition.

## Private support mail

1. Create a Resend account using the intended owner inbox. Create a sending-only API key for the Resend test sender. The default sender can only send to the account's own email. No customer email is sent using this key.
2. In Cloudflare, select **Workers & Pages → distance-window → Settings → Variables and Secrets**. Add two encrypted secrets, `REPORT_RESEND_KEY` and `REPORT_TO`. The second must be the exact owner address. Only its SHA-256 digest is committed in `services/support.py`. Save and deploy the secret update.
3. Check `/api/config`. The `reportSenderConfigured` flag verifies presence and recipient matching only. Use **••• → Report a bug** with a harmless test, record the reference, and verify delivery in Resend and the recipient inbox.
4. The scheduled Worker checks at minutes 07, 22, 37 and 52 UTC. It processes up to five messages at a time. The API acknowledges storage, not delivery. Messages use an idempotency key and retries back off after failures. Long outages can exceed the provider's deduplication window. Unsent items expire after 30 days. Successful sends clear the stored description. Delivered email is subject to mailbox retention.
5. To check the private queue, open the Cloudflare D1 console for distance-window-db. Avoid displaying user text on a shared screen. This query shows only operational counts.

```sql
SELECT kind, count(*) AS waiting, max(attempts) AS retries
FROM support_queue WHERE delivered IS NULL GROUP BY kind;
```

No public API reads these records. Reports are accepted before sign-in so login failures can be reported too. The service limits reports per network address and per day. The free owner-only sender is separate from the verified-domain setup for customer password resets.
