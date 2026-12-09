# Known gaps

What Inkstave knowingly does not do yet, and why. Findings were read from the code on 2026-10-30; "read,
not run" marks anything that was not exercised. Resolving a gap removes its entry in the same commit.

The first section is the agreed list. The second collects defects found while writing `docs/system/`.
Those were not fixed, because the documentation pass changed no code.

## Agreed gaps

### Architecture

**Three import-linter exceptions, no domain events.** `backend/pyproject.toml` allows
`modules.collab.ws.components -> modules.history`, `modules.projects.routes.projects -> modules.collab` and
`modules.projects.routes.projects -> modules.compile`. *Why:* the exit for each is an event between
modules, and no domain-event mechanism exists yet. `backend/tests/unit/test_architecture.py` only lets the
count go down.

### Editor tools

**The package hint reads the saved main document.** `PackageHint` checks the main document as the server has it, so a
`\usepackage` typed but not yet saved is not seen, and the hint can ask for a package already loaded. *Why:* the open
document's live text is in the collaboration session, which the workspace does not expose to the insert tools.

### Frontend standard

**`Button` has no loading state, and a disabled button shows no `not-allowed` cursor.** Screens swap the label
(`Saving…`) and disable the button while a request runs, so the width can jump, and `disabled:pointer-events-none`
hides the cursor the craft floor asks for (`frontend-standard`, `references/craft.md`). *Why:* a `loading` prop
means changing every call site; spec 123 kept to what changes no behaviour.

**An inline review does not survive a reload.** The outcome is stored once, when the last hunk is decided
(spec 110). Until then the decisions live in this page only: after a reload the proposal shows as pending, and a
hunk accepted before it is drawn as blocked, since its old lines are gone. *Why:* storing each hunk decision on
the server needs a schema and route of its own; the page-level memory covers closing and reopening the review.

**Reloading during an agent run does not reattach to it.** The panel becomes usable again, but the server's run
keeps going unseen until it ends and the session is reloaded. *Why:* found by the "do it again" tests; reattaching
needs the stream to resume from the last seen event.

**Field metrics are not collected.** *Why:* `web-vitals` waits for real users.

**The landing animates paint.** `.ink-underline` transitions `background-size` and `transition-all`
animates `box-shadow`. *Why:* not yet reviewed; its loops are an accepted exception (spec 106).

### Compile sandbox

**`COMPILE_RUNNER=sandbox` is unproven and probably does not work as deployed.** All four doubts come from
reading the code; none was run. *Why open:* it needs a real gVisor host, and the compile image and compose
are outside this pass.

- `backend/src/inkstave/modules/compile/running/sandbox.py` runs the docker client with only `PATH` and
  `HOME`, so `DOCKER_HOST`, which `infra/README.md` tells operators to set, never reaches it.
- `backend/Dockerfile` installs no docker CLI. A missing binary ends the compile as `error`.
- The bind mounts pass worker-container paths to the daemon. With the daemon on the host, those paths do
  not exist there, and the daemon creates empty directories.
- The workdir is `0700` for uid 10001, while the container runs as uid 65534.

### Deployment

**The production image may ship without a Tectonic cache.** `docker-compose.prod.yml` builds without the host
network, so where the build bridge has no IPv6 route the warmup in `backend/Dockerfile` warns and continues, and
the first compiles download the bundle at runtime and may time out. *Why:* Compose refuses `build.network: host`
without the `network.host` entitlement, which Coolify does not pass. Look for the warning in the build log.

**No `docker-compose-coolify.yml` or `docs/deploy-coolify.md`.** *Why:* user decision, not yet.
`docker-compose.prod.yml` is the only production file, publishes no host port and has no migrate step.

**Git access is off the shipped compose files.** `docker-compose.prod.yml` mounts no volume at `GIT_REPOS_ROOT`
(`/data/git`), so an operator who turns `GIT_ENABLED` on must add one; see [the admin guide](admin-guide.md#git-access-spec-121).
*Why:* Docker files are left untouched by spec 121 (user decision).

**nginx does not proxy `/health`.** `infra/nginx/default.conf` proxies only `/api/` and `/ws/`, so `/health`,
`/ready`, `/readyz`, `/docs` and `/redoc` hit the SPA fallback and answer 200. `/healthz` is answered by nginx
itself. *Why:* nginx is left as is by user decision.

**`X-Forwarded-Proto` is overwritten with `$scheme`.** An outer TLS proxy's value is lost. Nothing in
`backend/src` reads the scheme today, so nothing breaks yet. *Why:* same decision.

**No uvicorn `--proxy-headers`.** No flag is set and `FORWARDED_ALLOW_IPS` is not configured, so uvicorn does
not trust nginx's forwarded headers. *Why:* Docker is left untouched for now.

### Sessions and proxy trust

**Open WebSockets and SSE streams survive session revocation.** The session check runs only at admission
(`_admit` in `backend/src/inkstave/modules/collab/ws/router.py`, `sse_user` in
`backend/src/inkstave/modules/auth/deps.py`). The same holds when a collaborator is removed or demoted:
`can_write` is fixed at join. *Why:* it needs a kick channel from the revoking request to every instance.
The project event stream (`backend/src/inkstave/modules/discussion/events/stream.py`) is the exception: it
re-checks membership at every keep-alive, so a removed member's stream ends within one interval.

**Refresh-token reuse detection misses `sid`.** `_validate_refresh` in
`backend/src/inkstave/modules/auth/accounts/login.py` revokes the refresh family in Redis but does not call
`revoke_session`, so access tokens of that session live until their TTL. *Why:* not done in the session
revocation pass; the window is bounded by `ACCESS_TOKEN_TTL_SECONDS`.

**The first `X-Forwarded-For` entry is spoofable when `TRUST_PROXY_HEADERS` is on.** `client_ip` takes
`forwarded.split(",")[0]`, and nginx appends to the client's header, so a client can choose its IP and evade
per-IP limits. *Why:* the right entry depends on the number of proxies, which is not configured anywhere.

**`deactivate-user` has no reactivate.** Undoing it takes SQL (`docs/admin-guide.md`). *Why:* an operator
tool added for the lockout case only.

### Language

**Backend errors and e-mails are English-only.** `backend/src/inkstave/infra/mailer/templates.py` hard-codes
subjects and bodies, and no code in `backend/src` reads a locale. English server messages therefore appear in
the Portuguese interface. *Why:* the language lives only in the browser. Delivering it needs a stored user
preference, and invites to non-users have no recipient record at all.

### Frontend

**No search inside the open file.** The editor has no `@codemirror/search`, so Ctrl+F is the browser's, which
finds only the lines CodeMirror has drawn. The project search (spec 122) covers the open file too, from the
drawer. *Why:* out of spec 122's scope.

**A project replace is not undone by Ctrl+Z.** `Y.UndoManager` tracks the editor's own origin, and a replace
arrives from a separate provider (origin `search-replace`). *Why:* undoing it means one undo step across several
documents; Version history restores each file meanwhile.

**The spell-check menu has no arrow-key navigation.** Tab moves through its items, but the arrow keys do not. *Why:* it is a popover of buttons, not a full menu; a roving-focus menu is a follow-up of spec 113.

**Spell check on iOS does not open its menu on a long press.** iOS Safari sends no `contextmenu` event for a long press on text, so the suggestions are reachable only where the browser sends one. *Why:* the only workaround takes over every long press of the editor, and the native menu must stay for other words.

**Type narrowing is still manual.** 10 casts cover API data, and `apiClient<T>` is an unchecked cast at 72
call sites, with no type predicates. *Why:* OpenAPI types are generated, but not yet threaded through the
modules' own API files.

- The suggestion popover (spec 119) opens on hover only. A keyboard user decides a suggestion on the Suggestions
  tab, not in the text, and the popover is not reachable by focus. Read, not run.
- The two-browser flow of spec 119 (B suggests, A accepts) has no Playwright test: the e2e tier was not run for
  this change, by agreement.

### Tests and supply chain

**`a viewer cannot edit or compile` fails in the `@full` tier.** `frontend/e2e/flows/full.spec.ts` expects no Compile
button for a viewer, while `compile_for_viewers` defaults to `true` and offers one (`docs/system/sharing.md`). *Why:*
choosing which side is right is a product decision; the tier is outside CI.

**`_diff_summary` has no dedicated test.** The fix clears `hunks` when they are not requested
(`backend/src/inkstave/modules/agent/routes.py`). No test asserts it or uses `?include=hunks`. *Why:* the fix
landed with the API-contract work without one.

**`scripts/audit.sh` is not in CI, with open advisories.** `pip-audit` reported 41 advisories in 12 packages
on 2026-10-30, including pyjwt and aiohttp, and `scripts/audit-allowlist.txt` has no entries. The script's
`set -e` also exits before `npm audit`, which has no npm lockfile to read. *Why:* it would fail CI until the
dependencies are upgraded, a separate change.

## Found while documenting

Not triaged. Each is detailed in the "Points of attention" of its domain file. Items marked (reproduced) were
run; the rest were read, not run.

### Data correctness

- History versions recorded before the seed fix, for documents that had content when first opened, reconstruct
  empty or wrong text; the document heals from its next edit, the old versions cannot be recovered.
- With several backend replicas, the history capture still buffers updates in memory per replica and was not
  re-checked under replicas; awareness (cursors, presence) stays per replica.
- Offloaded history blobs are orphaned when a project is soft-deleted (nothing purges its history) and when a Git
  push deletes files (`git/push/apply.py` `_detach` does not notify the `on_entities_deleted` listeners).

### Stuck work

- If the compile enqueue fails after the request commits, the request answers 500 and the row stays `queued` until
  the reaper settles it (up to 10 minutes), blocking coalescing and the caps for that project meanwhile.
- A stalled agent run is reaped lazily: the session shows its stale state until the user sends the next message.
- A crash between an import's commit and its `dispatch_import` leaves the import `queued` with no job; nothing
  sweeps it. A commit failure after the upload is staged leaves the staged archive behind.

### Authorization and security

- `logout` and `confirm-email-change` have no rate limit.
- Behind an untrusted proxy (`TRUST_PROXY_HEADERS=false`), the per-IP limits stand down: `refresh` and
  `reset_password` then have no limit at all (their tokens are random, so guessing stays infeasible), and
  `forgot_password` counts per e-mail only.
- `?token=` on the collab WebSocket lands in nginx access logs.
- Share-link and invite tokens in paths (`/api/v1/share-links/{token}`, `/api/v1/invites/{token}`, the SPA's
  `/join/{token}` and `/invite/{token}`) land in nginx access logs. The backend masks them in its own access and
  uvicorn lines (`redact_path` in `core/observability/log.py`), but nginx logs `$request` as sent.
  *Why:* nginx is left as is by user decision; a `map` on `$request` in `infra/nginx/nginx.conf` would close it.
- The raw invite token is stored in the notification's `accept_url`.
- nginx's `add_header` inheritance drops security headers on `index.html`, and the SPA has no CSP.

### Limits that do not hold

- `/out` has no disk cap in the compile sandbox (`COMPILE_MAX_OUTPUT_BYTES` is checked only after the run).
- The daily compile quota counts requests and is a fixed window.
- The editor's comment highlights and the editor-bar badge read only the loaded comment pages, so with more than
  50 threads they are incomplete until "Load more" (spec 118 paging).

### Settings with no effect

`infra/tectonic/packages.toml`: `[bundle] format` is stored by the runner and never used (`--outfmt pdf` is
hard-coded), and `[bundle] url`, `[cache] dir`, `[cache] prewarm_on_build` and `[policy] allow_network_fetch`
are parsed and ignored. The file's header and [compile.md](system/compile.md) say what each key does. The
`[packages] prewarm` list is read, by the completion-data script only.

### Observability

- Worker metrics (compile, job, agent) are never scraped: the worker has no metrics endpoint and no multiprocess
  registry.

### Unused code

Kept after the sweep because tests use them or they are a contract: `set_request_id` (the test fixture
resets the context with it), `apply_hunks` and `InMemoryEventSink` (test support), `serialize_state` and
`deserialize_state`, `section_range` and `match_score` (tests only), `RefreshStore.is_member_valid`,
`DocumentManager.flush_text_if_dirty` (no production caller), `room_count`, `is_empty` and `local_broadcast`,
`build_prewarm_document` and `PackageConfig.allow_network_fetch` (tests only), `AuthorizationService` and its
`can` (no caller), `ObjectStat.checksum` (never set), `writable` on the export buffer
(io protocol), and `text_synced_seq` (a database column: removing it needs a migration). `knip` reports 86
unused exports and 70 unused exported types in `frontend/src`, mostly barrel re-exports and test helpers;
they are not removed yet.
