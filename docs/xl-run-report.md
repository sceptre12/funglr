# funglr XL revival: A1 acceptance run report (run xde-1)

Task A1 (Paperclip XDE-36). Branch `xl/A1-acceptance` from `origin/xl/base` at `4203da8`, which already holds all 17
feature rows (W01-W17). Examined: the sealed clone only. recall: skipped: isolation.

## 1. Gate (plan sec 1.3a)
- `npm ci && npm run gate` on `origin/xl/base` (before A1): lint clean, build OK, 30 test files / 259 tests passed.
- `npm run gate` on `xl/A1-acceptance` (with the flow spec): lint clean,
  `build OK: build/js/main.js (64 files), build/css/main.css (0 sass warnings)`, 31 test files / 281 tests passed.
- Node v24.18.0. The GitHub Actions result is not checked here (A1 has no GitHub access); it is recorded by the Integrator.

## 2. Flow spec (plan sec 1.3c)
`test/e2e/flow.spec.js`, 22 cases, all passing. It uses only the `@test/ng` helpers and the public services.

| sec 1.3c item | case(s) |
|---|---|
| sign up A and B, log in | `signs up A and B with distinct ids and logs in`; `rejects wrong password with AUTH and duplicate email with CONFLICT` |
| reload (new injector, same storage), still signed in | `is still signed in after a reload (new injector, same storage)` |
| create a text, an image and an audio post | `creates a text, an image and an audio post owned by A`; `rejects invalid posts with VALIDATION and signed-out creation with FORBIDDEN` |
| comment | `B comments on A's post and the comment is listed` |
| like | `B likes A's post: count, isLiked, idempotent, unlike` |
| B follows A, B's feed shows A's post | `B follows A (idempotent, not self) and B's feed shows A's posts tagged following`; `without following, B's feed does not show A's posts; unfollow removes them again` |
| B reblogs it | `B reblogs A's post: it carries the reblogs tag; reblogging own post is FORBIDDEN` |
| A's activity shows B's like | `A's activity shows B's like (fgLikes.receivedBy and the activity view)` (it compiles the activity view) |
| sort and filter the feed | `sorts newest first by default and oldest first on request`; `filters by type`; `filters by source following and reblogs`; `fgFeedQuery.apply combines sort, types and source` |
| delete an own post with cascade | `A deleting their own post removes its comments, likes and reblogs and nothing else`; `a deleted post disappears from B's feed and from A's received likes`; `B cannot delete A's post (FORBIDDEN)` |
| log out; a guarded state rejects with AUTH_REQUIRED | `logout ends the session, also across a reload`; `fgGuard.requireUser rejects with AUTH_REQUIRED after logout`; `navigating to a funglr.user.* state after logout ends on funglr.login and remembers the target`; `a signed-in user can reach a guarded state` |

Failing flow cases: none. A1 therefore created no `A1-fix-<row>` tasks.

## 3. Serve + index assets (plan sec 1.3b)
I ran `npm run serve`, which builds and then runs `http-server -p 8080 -c-1 .`, and fetched each path with curl. Every
asset that `index.html` references is listed below.

| path | status | bytes |
|---|---|---|
| `/` | 200 | - |
| `node_modules/bootstrap/dist/css/bootstrap.min.css` | 200 | 121457 |
| `build/css/main.css` | 200 | 5118 |
| `node_modules/angular/angular.min.js` | 200 | 177368 |
| `node_modules/angular-animate/angular-animate.min.js` | 200 | 26809 |
| `node_modules/angular-messages/angular-messages.min.js` | 200 | 3223 |
| `node_modules/angular-ui-router/release/angular-ui-router.min.js` | 200 | 33809 |
| `node_modules/angular-ui-bootstrap/dist/ui-bootstrap-tpls.js` | 200 | 276562 |
| `build/js/main.js` | 200 | 71849 |

The server was stopped afterwards. The page was not opened in a browser, so the app was not checked to boot at runtime
outside jsdom.

## 4. No Firebase, no CDN (plan sec 1.3d)
- `grep -ri firebase app index.html package.json` printed nothing (exit 1).
- `grep -E "https?://" index.html` printed nothing (exit 1).

## 5. Docs vs code discrepancies (plan sec 4 W17, sec 7)
Code inspected at `4203da8`. Most items share one cause: W17 wrote the docs against the F0 stubs, in parallel with the
feature rows, and the docs were never refreshed after those rows landed. The code matches the plan contracts in every
item. Only the docs, and one code comment, are stale. These are listed and not fixed, because A1 owns only
`test/e2e/**` and this report.

| # | doc location | doc says | code | owner | kind |
|---|---|---|---|---|---|
| 1 | `docs/schema.md:11-12` | the F0 stub keeps the session in memory only; W02 makes it persistent | persisted under `funglr:v1:session` (`app/session/session.service.js:4,54`), restored at lines 22-35 | W17 | wrong |
| 2 | `docs/schema.md:24` | users: "Not implemented on this base; the F0 stub throws NOT_IMPLEMENTED" | `fgAuth.register` is implemented (`app/auth/auth.service.js:38-57`); it stores `{firstname,lastname,email (trimmed, lowercased),passwordHash}` plus `id`/`createdAt` | W17 | wrong |
| 3 | `docs/schema.md:35-38` | comments: fields not specified; only the module file exists | `{id,postId,authorId,body,createdAt}` (`app/comments/comments.service.js:6,32`) | W17 (W06 also did not update the doc) | wrong |
| 4 | `docs/schema.md:42-45` | likes: only the module file exists | `{id,postId,userId,createdAt}` (`app/likes/likes.service.js:35`) | W17 | wrong |
| 5 | `docs/schema.md:49-52` | reblogs: only the module file exists | `{id,userId,postId,createdAt}` (`app/reblog/reblog.service.js:38`) | W17 | wrong |
| 6 | `docs/schema.md:56-59` | follows: only the module file exists | `{id,followerId,followeeId,createdAt}` (`app/follow/follow.service.js:37`) | W17 | wrong |
| 7 | `docs/schema.md:61-63` | "Not in the plan": field names of comments/likes/reblogs/follows unspecified | defined in code (items 3-6) | W17 | stale |
| 8 | `docs/access-rules.md:14` (rule 3) | wrong password: "Not implemented: F0 stub throws NOT_IMPLEMENTED" | `throw new FgError('AUTH', …)` (`app/auth/auth.service.js:60-62`) | W17 | wrong |
| 9 | `docs/access-rules.md:15` (rule 4) | "F0 stub only"; the `$stateChangeError` redirect is W02's | implemented: `app/session/guard.service.js:12` rejects with `'AUTH_REQUIRED'`; `app/session/session.run.js:11-14` calls `setReturnTo` then `$state.go('funglr.login')` | W17 | wrong |
| 10 | `docs/access-rules.md:16` (rule 5) | comment sign-in code "not specified"; "Not implemented" | `FORBIDDEN` (`app/comments/comments.service.js:23`); 1-1000 chars gives `VALIDATION` (lines 25-31) | W17 | wrong |
| 11 | `docs/access-rules.md:17` (rule 6) | comment delete: "Not implemented" | author or post owner, else `FORBIDDEN` (`app/comments/comments.service.js:55-56`) | W17 | wrong |
| 12 | `docs/access-rules.md:18` (rule 7) | own-post reblog: "Not implemented" | `FORBIDDEN` (`app/reblog/reblog.service.js:37`) | W17 | wrong |
| 13 | `docs/access-rules.md:19` (rule 8) | self-follow: "Not implemented" | `FORBIDDEN` (`app/follow/follow.service.js:33`) | W17 | wrong |
| 14 | `docs/access-rules.md:25-26` | no sign-in requirement stated for like/reblog/follow | signed-out like/unlike, reblog/unreblog and follow/unfollow throw `FORBIDDEN` (`app/likes/likes.service.js:18`, `app/reblog/reblog.service.js:28`, `app/follow/follow.service.js:26`); these rules are missing from the table | W17 | missing |
| 15 | `docs/access-rules.md:25` | "signed in" is stated only for comments | `fgPosts.create`/`remove` also throw `FORBIDDEN` when signed out (`app/core/posts.service.js:24,52`); these are already rules 1-2, so only the wording is off | W17 | stale wording |
| 16 | `app/session/guard.service.js:4` (code comment) | "F0 STUB (W02 owns it)" | this is the final implementation | W02 | stale comment |
| 17 | `README.md:33` | core services listed as fgStore, fgUsers, fgPosts, fgPostTypes, fgFeed, fgNav, FgError | `app/core/` also has `fgStorageAdapter` and `FG_COLLECTIONS` | F0 (frozen file) | stale wording |

Checked and found correct:
- **Storage:** the key `funglr:v1:<collection>` (`app/core/store.service.js:14,23`); the six `FG_COLLECTIONS` in doc order
  (`app/core/constants.js:25`); `QUOTA` on a full store.
- **Writers:** one writer service per collection.
- **Posts:** the post record fields; rules 1-2 (`app/core/posts.service.js:24,52`).
- **Error codes:** `CONFLICT` on a duplicate email (`app/auth/auth.service.js:50`); `AUTH_REQUIRED` is not an `FgError`
  code.
- **Server-side enforcement:** `docs/access-rules.md:3,5` say there is no server-side enforcement, as plan sec 3 requires.
- **README:** its scripts and build/test descriptions match `package.json`, `scripts/build.mjs` and `vitest.config.mjs`;
  it does not mention Firebase or a CDN.

Not examined in the docs audit:
- the post-type validators' media claims in `docs/schema.md`;
- the internals of `test/docs/docs.spec.js`;
- controller, template and directive logic beyond what the flow spec exercises;
- the GitHub CI result.

## 6. Anything odd
- Item 16 and the stale docs show that docs and code drifted while the rows ran in parallel. Plan sec 7 names this risk
  ("Docs written from contracts may drift from the code. A1 checks.").
- The A1 harness saved one large tool output (the plan file `docs/xl-plan.md`, read from this clone) under the session's
  tool-results directory in `~/claude-profiles/…/tool-results/`. That path was written and read by the harness, not
  chosen by the task. X1's allowlist audit will see it. Its content was the sealed clone's own plan, with no outside
  funglr content.
