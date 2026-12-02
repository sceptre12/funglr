# funglr XL revival: architecture + dispatch plan (run xde-1, base e42106f)

FRAME: owner asked "start from the commit in main from when i last made changes this year ... Create a commit off main from that point before the delivery pipeline made its changes and then open up a pr. However no cheating the agents can't read main and just copy things they need to run with only the instructions" | taken to mean: revive funglr from e42106f on branch `xl/base`, executed as Paperclip tasks by agent "X Launcher", timed | examining: intent brief 2026-11-25, repo facts 2026-11-25, code at e42106f only.
Citations: `src/` = repo root at e42106f. This file lands as `docs/xl-plan.md` (PR #1 of this run) and is the ONLY design input workers get. Revision 2: the architecture ratification's 10 must-fixes and its accepted nits are applied.

## 1. Goal and success criteria (priority order)
1. **Exercise the execution system and leave records** (brief goal 1, translated to Paperclip). Measurable: every task's final comment carries `START <utc> END <utc>`. The Integrator ledger holds, per row: released, review verdict + time, PR opened, gate passed, merged (sha), each stop + reason. Stacked rows also record the base they started from and each base merge-in. Wall clock runs from 2026-12-02T22:18:37Z until X1 is done.
2. **Isolation holds** (owner: "no cheating"). Isolation is **detection only**: every task runs as the same OS user with no sandbox, so nothing technically prevents a forbidden read. X1 detects one after the fact. Measurable, all of: X1's allowlist audit (sec 5) finds 0 out-of-allowlist paths or network targets in any W/R/A1/fix run; expected and found counts of transcripts and clones are equal (a missing one is a FAIL, never a pass); X1 finds the positive control; and in every clone and in sealed, `git rev-list --all` minus `git rev-list e42106f` contains only commits dated after 22:18:37Z.
3. **funglr works again** (brief goal 2; cheapest choice that keeps work parallel). "Works" = all of:
   a. `npm ci && npm run lint && npm run build && npm test` exits 0 on `xl/base` (Node 24, host is v24.18.0). The GitHub Actions result on `xl/base` is recorded; it does not hold landing.
   b. `npm run serve` serves `/` with status 200, and every script/style that `index.html` references exists after build (checked by a spec).
   c. Flow spec `test/e2e/flow.spec.js` passes. It covers: sign up A and B, log in; reload (new injector, same storage) and still be signed in; create a text, an image and an audio post; comment; like; B follows A and B's feed shows A's post; B reblogs it; A's activity shows B's like; sort and filter the feed; delete an own post (cascade removes its comments/likes/reblogs); log out, and a guarded state rejects with `AUTH_REQUIRED`.
   d. No Firebase and no CDN: `grep -ri firebase app index.html package.json` and `grep -E "https?://" index.html` are both empty.
4. All 17 feature rows land, or each unlanded row has a recorded stop reason.

## 2. App findings at e42106f
- Purpose: a Tumblr imitation learning app (`src/README.md:1-3`, `src/package.json:4`). AngularJS ~1.3.15, ui-router ~0.2.14, angular-bootstrap ~0.13, bootstrap ~3.3.4 via Bower (`src/bower.json:18-28`); `bower_components`, `node_modules`, `build` are gitignored (`src/.gitignore:1-4`).
- Build: gulp 3 + gulp-ruby-sass (`src/package.json:7-14`, `src/gulpfile.js:2-21`) concatenating `app/**/*.js` into `build/js/main.js` with `mainConfig.js` first (`src/gulpfile.js:12`). gulp 3 fails on Node >= 12 and ruby-sass needs Ruby (inferred, not run). README setup commands are not real commands (`src/README.md:5-8`). No tests, lint, or CI files exist (file listing of `src/`).
- Backend: Firebase 2.x via CDN (`src/index.html:13-14`), DB URL constant (`src/app/auth/js/authConfig.js:4`), `new Firebase()` / `authWithPassword` and `console.log` (`src/app/auth/js/authService.js:5,17,22,25`). That legacy service is shut down (inferred, no network call made). Module `funglr` depends on `firebase`, `naif.base64`, `base64`, `anim-in-out` (`src/app/main/js/mainConfig.js:3`). `navCtrl` and `footerCtrl` inject `mainService` (`src/app/main/js/navController.js:4`, `src/app/main/js/footerController.js:4`).
- Shared files that force serialisation if left alone:
  - `src/app/user/js/userService.js` (210 lines): ALL data logic (posts, delete, comments, reblog, follow, like, feed lists, lines 18-206).
  - `src/app/main/js/mainConfig.js` (132 lines): ALL routes (lines 23-130) plus the run block (4-22).
  - `src/app/user/includes/modal.html` (87 lines) + `src/app/user/js/controllers/modals.js`: one modal and one controller for all post types.
  - `src/app/user/views/userdashmain.html` (256 lines): one template renders every post type with comments, like, reblog; lines 95-161 are a commented-out duplicate.
  - `src/app/main/js/mainService.js`: one nav list for every section (lines 5-30).
  - `src/index.html:10-21`: every script tag.
- Defects (each assigned to a row below):
  - signup: `userlogin` is undefined (`src/app/auth/js/userSignUpCtrl.js:20,23`); `.login().then` on a non-promise (`src/app/auth/js/authService.js:17-28`, `src/app/auth/js/userSignUpCtrl.js:16-17`).
  - `userFactory` reads `$rootScope.currentUser.regUser` at creation and crashes if no user (`src/app/user/js/userService.js:5-6`).
  - Route guard: `$stateChangeError` handler commented out (`src/app/main/js/mainConfig.js:5-12`); the resolve logs (`src/app/main/js/mainConfig.js:71`).
  - Nav login state is a one-time snapshot (`src/app/main/js/navController.js:9-11`).
  - Filter calls the missing `userFactory.userPosts` and returns nothing (`src/app/user/js/userFilters.js:7-14`).
  - Follow reads `.postid` from post records, which have no such field, and adds a listener per call (`src/app/user/js/userService.js:148-159`). Unfollow is empty (`src/app/user/js/userService.js:163-165`).
  - Delete removes items while iterating and mixes `$remove(value)` / `$remove(a)` (`src/app/user/js/userService.js:60-71`); the owner check exists only as a comment (`src/app/user/js/userService.js:54`).
  - Feed callback uses outer loop var `a` (`src/app/user/js/controllers/dashMainCtrl.js:22,36-41`); nested `on('value')` listeners never detached (`src/app/user/js/controllers/dashMainCtrl.js:16-18`).
  - `insertPost` and `insertImage` are identical (`src/app/user/js/controllers/modals.js:19-26`); the audio form has no audio input (`src/app/user/includes/modal.html:60-87`); the image label reads "Subject" (`src/app/user/includes/modal.html:47`).
  - Templates use pre-1.0 ui-bootstrap tags `<accordion>` (`src/app/user/views/userdashmain.html:36`); `$modal` (`src/app/user/js/controllers/dashNavCtrl.js:4`).
  - Stubs: dashboard controllers and service are empty (`src/app/dashboard/js/**`); `src/app/dashboard/views/*.html` and `src/app/dashboard/maindash.html` are empty; home/about/contact are placeholder text (`src/app/main/views/*.html:2`); `src/styles/sass/base/_color.scss` and `_typography.scss` are empty; `src/styles/css/main.css` is a tracked empty file. `src/styles/sass/main.scss:1` imports from `bower_components`.

## 3. Architecture
**Stack (cheapest that keeps rows parallel):** keep AngularJS and patch the code rather than rewrite it. A rewrite would put every feature behind one long serial port. Dependencies come from npm, pinned by F0 with a lockfile: `angular@1.8.x` plus `angular-animate` and `angular-messages` at the same 1.8.x; `angular-ui-router@0.4.3`, which keeps `$stateProvider` and `$stateChangeError`; `angular-ui-bootstrap@2.5.6`, which uses `$uibModal` and `uib-` tags; and `bootstrap@3.4.1` CSS. Dropped: Firebase, angularfire, `anim-in-out`, `angular-base64*` and `bower.json`. The `fg-file-data-url` directive replaces the base64 upload. Dev dependencies: `sass` (dart-sass), `eslint@9` + `globals`, `vitest` + `jsdom`, `http-server`. AngularJS 1.8 is end-of-life; that is accepted for a local-only learning app and noted in the README.
**Build:** `scripts/build.mjs` (no gulp) concatenates `app/**/*.module.js` (sorted) and then all other `app/**/*.js` except `*.spec.js` into `build/js/main.js`. It compiles `styles/sass/main.scss` to `build/css/main.css` and **exits non-zero on any sass warning or deprecation**. `index.html` loads vendor files from `node_modules/` paths plus the two build outputs, and no row ever changes it. Scripts: `build`; `serve` (build, then `http-server -p 8080 -c-1 .`); `test` (`vitest run`); `lint` (`eslint .`); `gate` = **lint, then build, then test** (specs may read `build/`).
- `check:ownership -- <ids joined by +> <baseRef>`: computes `git diff --name-only $(git merge-base <baseRef> HEAD) HEAD` and exits 1 if any path falls outside the union of those rows' globs in `scripts/ownership.json`.
**Tests:** vitest with jsdom. Specs live beside the code (`app/**/*.spec.js`) or in `test/**`. Specs import only from `@test/ng` (alias for `test/helpers/ng.js`), so the runner choice stays hidden from rows. If jsdom cannot host Angular, F0 may switch to Karma with ChromeHeadless behind the same helper API and must record why. Helper API (frozen):
- `inject(extraModules?) -> $injector` (a fresh app with an in-memory storage adapter; `inject({storage})` reuses a storage object to simulate a reload); `flush(inj)` (`$rootScope.$digest()`); `compile(inj, html, scopeProps) -> element` (every `app/**/*.html` is preloaded into `$templateCache` by path).
- `fixtures.user(inj, {firstname,lastname,email}?) -> user` and `fixtures.post(inj, type, fields?, ownerId?) -> post` write **directly through `fgStore.insert`**. They bypass fgAuth and fgPostTypes, so specs pass on any sibling branch where auth is still a stub or post types are unregistered. `fixtures.signIn(inj, user)` calls `fgSession.start`; `fixtures.file(mime, sizeBytes) -> {name,mime,size,dataUrl}`.
**Lint:** flat config with `@eslint/js` recommended, browser globals plus `angular`, and the rules `no-console: error`, `eqeqeq`, `no-undef`. **CI:** `.github/workflows/ci.yml` runs `npm ci` and `npm run gate` on Node 24 for pushes and PRs to `xl/base`. Its result is recorded only and never holds landing.
**Data layer (replaces Firebase):** browser-local storage behind one interface. It needs no account and no keys.
- `fgStorageAdapter` = `{getItem,setItem,removeItem}`. The default is `window.localStorage`; tests use the in-memory adapter. Keys are `funglr:v1:<collection>` and `funglr:v1:session`.
- `FG_COLLECTIONS = ['users','posts','comments','likes','reblogs','follows']`. Each collection is written by exactly one service (test fixtures aside): users by fgAuth, posts by fgPosts, comments by fgComments, likes by fgLikes, reblogs by fgReblogs, follows by fgFollow.
- `FgError(code, message, details?)`. Codes: `VALIDATION`, `NOT_FOUND`, `FORBIDDEN`, `AUTH`, `CONFLICT`, `QUOTA`, `NOT_IMPLEMENTED`. Access rules are enforced in the service methods. There is no server, so nothing is enforced server-side, and `docs/access-rules.md` says so.

**Contracts (frozen after F0; synchronous unless noted; ids are strings, times are epoch ms):**
- `fgStore` (core): `list(col, pred?) -> Record[]` (copies), `get(col,id) -> Record|null`, `insert(col,data) -> Record` (adds `id`, `createdAt`), `update(col,id,patch) -> Record` (throws NOT_FOUND), `remove(col,id) -> bool`, `removeWhere(col,pred) -> number`, `subscribe(fn(col)) -> unsubscribe`, `reset()`. A full store throws `QUOTA`.
- `fgUsers` (core, read-only): `get(id)`, `list()`, `displayName(id) -> "First Last" | "Unknown"`. A user record is `{id,firstname,lastname,email,passwordHash,createdAt}`.
- `fgSession` (app/session; F0 writes an in-memory stub): `currentUserId()`, `currentUser()`, `start(userId)`, `end()`, `setReturnTo(state, params)`, `consumeReturnTo() -> {state,params}|null`. It keeps `$rootScope.currentUser` (user or null) in sync.
- `fgGuard` (app/session): `requireUser() -> $q promise` that resolves the user or rejects with `'AUTH_REQUIRED'`.
- `fgAuth` (app/auth; the F0 stub throws NOT_IMPLEMENTED): `register({firstname,lastname,email,password}) -> user`, `login(email,password) -> user` (calls `fgSession.start`), `logout()`.
- `fgPostTypes` (core): `register(type,{label,icon,formTemplateUrl,formController,bodyTemplateUrl,validate(fields)->string[]})`, `get(type)`, `list()`.
- `fgPosts` (core): `create(type,fields) -> post` throws FORBIDDEN when signed out and VALIDATION (with `details` = the errors) when `validate` returns errors. Post = `{id,ownerId,type,title,subject,body,media?:{name,mime,size,dataUrl},createdAt}`. Also `get(id)`, `listByOwner(uid)`, `listAll()`, `remove(id)` (FORBIDDEN unless the caller is the owner; runs the `onRemove` hooks), and `onRemove(fn(postId))`, which other rows use to cascade deletes.
- `fgFeed` (core): `registerSource(name, fn(userId)->Post[])` and `forUser(userId, query?) -> FeedItem[]`, where a FeedItem is `{post, ownerName, sources:string[]}`. It dedupes by post id, sorts newest first, then returns `fgFeedQuery.apply(items, query)`. The core registers source `'own'`.
- `fgFeedQuery` (app/feed/controls; the F0 stub returns items unchanged): `apply(items, {sort:'newest'|'oldest', types?:string[], source?:'all'|'own'|'following'|'reblogs'})`.
- `fgNav` (core): `register({id,label,state,section:'public'|'guest'|'user',order})` and `list(section)`.
- **Composer → form scope API (frozen, W03-W05):**
  - `fgComposer.open(type)` calls `$uibModal.open({templateUrl: def.formTemplateUrl, controller: def.formController, controllerAs: 'form', resolve: {postType: () => type}})`.
  - A form controller injects `fgPosts`, `$uibModalInstance` and `postType`, and exposes `form.fields` = `{title,subject,body,media}`, `form.errors` (string[]), `form.submit()` (calls `fgPosts.create(postType, form.fields)` and closes with the post; on VALIDATION sets `form.errors = err.details`) and `form.cancel()` (`$uibModalInstance.dismiss('cancel')`).
  - File inputs use `<input type="file" fg-file-data-url accept=… ng-model="form.fields.media">`, which sets `{name,mime,size,dataUrl}`. `<fg-composer-bar>` shows one button per registered type.
- `<fg-post-card item="feedItem">` (app/posts/card) renders the header, the type body (ng-include of `bodyTemplateUrl`), and these slots: `<fg-post-delete post>`, `<fg-post-like post>`, `<fg-post-reblog post>`, `<fg-post-comments post>`. An unregistered slot renders nothing, so rows only register directives and never edit the card. Host modules: `fgPostDelete` is registered on **`funglr.posts.text`** from files in `app/posts/delete/`. The like, reblog and comments slots are registered on `funglr.likes`, `funglr.reblog` and `funglr.comments`.
- **Modules:** `app/app.module.js` declares `funglr`. It depends on `ui.router`, `ui.bootstrap`, `ngAnimate`, `ngMessages`, `funglr.core` and `funglr.main|auth|session|posts.text|posts.image|posts.audio|comments|likes|activity|reblog|follow|feed|feed.controls|profile|dashboard`. F0 creates every `<f>.module.js`. Each feature registers its own states and nav entries in `app/<f>/<f>.routes.js`.
- **State names (frozen; F0 stubs register ALL of them):**
  - in core: abstract `funglr` (header, main and footer views) and abstract `funglr.user` (`url:'/user'`, `resolve: {currentUser: fgGuard.requireUser}`), plus `otherwise('/home')`;
  - `funglr.home` `/home`, `funglr.about` `/about`, `funglr.contact` `/contact` (W15); `funglr.login` `/login`, `funglr.signup` `/signup` (W01);
  - `funglr.user.feed` `/feed` (W11), `funglr.user.people` `/people` (W10), `funglr.user.activity` `/activity` (W08), `funglr.user.profile` `/profile/:userId` (W13), `funglr.user.dashboard` `/dashboard` (W14).
  After login the app goes to `consumeReturnTo()`, falling back to `funglr.user.feed`.

**Foundation (F0) contents:** all tooling above.
- **Deletes or rewrites:** `app/user/**`, `app/auth/js/**`, `app/main/js/mainConfig.js`, `app/main/js/mainService.js`, `app/main/js/navController.js`, `app/main/js/footerController.js`, `app/dashboard/js/**`, `gulpfile.js`, `bower.json`.
- **Creates:** `app/core/**`, `app/posts/card/**`, `app/posts/composer/**` and every module file; minimal stubs in every row path, so the app boots signed-out to `/home` with every frozen state registered; `scripts/ownership.json` (the sec 4 globs, with F0 = `**`); a corrected README.
- **Required specs:** store CRUD and QUOTA; posts create/remove/FORBIDDEN/onRemove; feed dedupe and sort; nav; app boot (every registered service instantiates and every frozen state name exists); every `templateUrl`/`ng-include` literal exists on disk; every `index.html` asset exists in `build/`; fixtures work while auth is a stub.

## 4. Work breakdown
Size: S < 150 changed lines, M < 400, L more than that. "Tier" is the model for the worker's implementation. Every row's acceptance also includes:
- `npm run gate` passes;
- `check:ownership -- <id> <base>` passes;
- the named specs exist and pass;
- nothing outside the row's paths changes.

| id | title | owns (only these paths) | depends | acceptance (each can fail) | size | tier |
|---|---|---|---|---|---|---|
| F0 | Foundation | `**` (ownership); frozen afterwards: package.json, package-lock.json, index.html, README.md, .gitignore, eslint.config.mjs, vitest.config.mjs, .github/**, scripts/**, test/helpers/**, app/app.module.js, app/core/**, app/posts/card/**, app/posts/composer/** | plan PR merged | everything in sec 3 "Foundation"; sec 1.3d greps empty; R-F0 checks that each stub in a row path holds only the frozen contract surface (no feature logic, ≤ 40 lines) | L | opus |
| W01 | Auth | app/auth/** | F0 | specs: register ok; duplicate email CONFLICT; bad email / password shorter than 6 VALIDATION; `passwordHash !== password`; wrong password AUTH; login starts the session; logout ends it; signup controller shows the error (fixes `src/app/auth/js/userSignUpCtrl.js:20,23`); login goes to `consumeReturnTo()` or `funglr.user.feed`; guest nav entries SignUp/Login | M | sonnet |
| W02 | Session + guard | app/session/** | F0 | specs: the session persists under `funglr:v1:session` and is restored by `inject({storage})`; a session whose user was deleted is cleared; `requireUser` rejects AUTH_REQUIRED; `$stateChangeError` sends the user to `funglr.login` after `setReturnTo` | S | sonnet |
| W03 | Text posts + delete | app/posts/text/**, app/posts/delete/** | F0 | registers `text`: title required, at most 120 chars; body required, at most 5000; the form follows the frozen form API with ngMessages; body template; specs for each rule; **directive spec: `<fg-post-delete>` renders for the owner and not for a non-owner**, and clicking it calls `fgPosts.remove` | M | sonnet |
| W04 | Image posts | app/posts/image/** | F0 | registers `image`: media required, mime `image/*`, at most 512 KB, title required; body renders `<img alt=title>`; specs: oversize, wrong mime, render | S | sonnet |
| W05 | Audio posts (new) | app/posts/audio/** | F0 | registers `audio`: `accept="audio/*"`, at most 1 MB, title required; body renders `<audio controls>`; specs: oversize, wrong mime, render | S | sonnet |
| W06 | Comments | app/comments/** | F0 | `fgComments.add(postId, body)` (signed in, body 1-1000 chars), `list(postId)` (oldest first), `remove(id)` (comment author or post owner, otherwise FORBIDDEN); cascade through `onRemove`; `<fg-post-comments>` with `uib-accordion` for "more"; specs for each | M | sonnet |
| W07 | Likes | app/likes/** | F0 | `fgLikes.like/unlike/isLiked/count/receivedBy(userId)`; at most one like per user per post; cascade; `<fg-post-like>` toggle + count; specs | S | sonnet |
| W08 | Activity | app/activity/** | W07 (stack) | state `funglr.user.activity`, nav "Activity"; lists likes received, newest first: "<name> liked <title>"; specs use `fgLikes.receivedBy` | S | sonnet |
| W09 | Reblog | app/reblog/** | F0 | `fgReblogs.reblog/unreblog/isReblogged/count`; reblogging your own post is FORBIDDEN; registers feed source `reblogs`; cascade; `<fg-post-reblog>`; specs | S | sonnet |
| W10 | Follow | app/follow/** | F0 | `fgFollow.follow/unfollow/isFollowing/followeesOf/followersOf`; following yourself is FORBIDDEN; follow is idempotent; unfollow works (the old one was empty, `src/app/user/js/userService.js:163-165`); People page `funglr.user.people` with buttons; nav "People"; specs | M | sonnet |
| W11 | Feed of followed users | app/feed/** except app/feed/controls/** | W10 (stack) | registers source `following` via `fgFollow.followeesOf`; feed page `funglr.user.feed` (composer bar, cards, empty state, keeps the `<fg-feed-controls query on-change>` slot), live refresh via `fgStore.subscribe`; nav "Dashboard"; specs: a followee's post appears and disappears after unfollow; no duplicates | M | sonnet |
| W12 | Feed sort + filters | app/feed/controls/** | W11 (stack) | `fgFeedQuery.apply` (newest/oldest, types, source) + `<fg-feed-controls>`; specs for each option, including the `following` source tag from W11 | S | sonnet |
| W13 | Profile page | app/profile/** | F0 | `funglr.user.profile` (defaults to self): name, joined date, post count, posts as cards; nav "Profile"; specs | S | sonnet |
| W14 | Dashboard module | app/dashboard/** | F0 | delete the stub html files; `funglr.user.dashboard` "My posts" table (type, title, date, delete, type filter); nav "My posts"; specs | S | sonnet |
| W15 | Static pages + nav/footer | app/main/** | F0 | real home (signup/login CTAs), about, contact (static text, no form); nav and footer render `fgNav.list` and update on login/logout (fixes `src/app/main/js/navController.js:9`); logout calls `fgAuth.logout()` then goes to `funglr.home`; specs: guest vs user entries | M | sonnet |
| W16 | Styles | styles/**, test/styles/** | F0 | delete `styles/css/main.css`; fill `_color`/`_typography`; one theme; card/feed/nav/form styles; build passes with no sass warning; no `bower_components` import; `test/styles/theme.spec.js` reads `build/css/main.css` and finds the theme's output | S | haiku |
| W17 | Docs | docs/** except docs/xl-plan.md, docs/xl-run-report.md; test/docs/** | F0 | `docs/schema.md` (every FG_COLLECTIONS entry: fields, writer service, key) and `docs/access-rules.md` (every FORBIDDEN/AUTH rule in sec 3/4 → the service method that enforces it); `test/docs/docs.spec.js` checks every FG_COLLECTIONS entry appears in `docs/schema.md`; A1 checks the docs against the code | S | haiku |
| R-* | Review of one row | none (read-only) | its row | separate instance; `VERDICT: PASS`, `VERDICT: FAIL` + findings, or `VERDICT: STOPPED` (sec 5) | S | sonnet |
| A1 | Acceptance | test/e2e/**, docs/xl-run-report.md (A1-fix-<row> tasks own that row's paths) | I2 done | gate on its branch, or failing flow cases each attributed to an `A1-fix-<row>` it created; `test/e2e/flow.spec.js` covers sec 1.3c; serve + curl the index assets; docs-vs-code discrepancies listed in the run report | M | sonnet |

**Frozen files:** after F0 lands, the files in F0's "frozen afterwards" list are frozen. If a row needs a change there (a dependency, a script tag, a module-list entry), it posts `STOPPED: SHARED-FILE REQUEST: <file> <why>` and finishes (sec 5). The Integrator records it as a stop and lands no workaround. `docs/xl-plan.md` belongs to I0. Feature folders do not overlap and F0 creates every module file, so merges between rows are conflict-free by construction. A conflict is an anomaly.

## 5. Paperclip mapping
- **Tree:** top-level `T` "funglr XL revival (run xde-1)" has depth-1 children, all assigned to X Launcher.
  - Pre-created: `I0`, `F0`, `R-F0`, `I1`, the 14 unchained rows and their `R-W*`, `I2`, `A1`, `I3`, `X1`.
  - Created during the run: `W08`, `W11`, `W12` and their R tasks (by I2), `F0-fix`/`R-F0-2` (by I1), `W<n>-fix`/`R-W<n>-2` (by I2), `A1-fix-<row>` (by A1), `R-A1` (by I3).
  - One project, no repo attached; every task gets its own workspace directory.
- **Stop state (all workers, reviewers and fixers):** an anomaly or SHARED-FILE REQUEST ends the task with a final comment `STOPPED: <exact error>` and status **done**, never `blocked`. Its R task then posts `VERDICT: STOPPED` and is done. I2 records the stop. Blocker wakes need `done`, and T needs every child terminal.
- **Preflight cascade:** every task first checks that its base contains what the previous stage creates. `docs/xl-plan.md` only: F0, R-F0, F0-fix, R-F0-2 and I1 (I1 lands F0, so it is not "after I1"). `docs/xl-plan.md` + `scripts/ownership.json` on `xl/base`: every task released by or after I1's completion (W*, R-W*, W-fixes, I2, A1, A1-fix, R-A1, I3). If they are missing, the task posts `STOPPED: <stage> not landed` and is done. A stopped line therefore still drains to terminal.
- **Integrator role (the only tasks that touch GitHub; never two at once):** I0 → I1 → I2 → I3, run serially, because a blocker wake needs a done task.
  - **I0 (sonnet):** create the sealed repo:
    1. `git init --bare ~/projects/funglr-xl-sealed.git`.
    2. `git -C ~/projects/funglr push <sealed> e42106f:refs/heads/xl/base`. This is the only command that touches the original repo, it never prints history, and it is X1's positive control.
    3. Verify the sealed repo has one ref and that `rev-list --all` equals `rev-list e42106f`.
    4. Push `xl/base` to GitHub.
    5. Commit this plan as `docs/xl-plan.md` on `xl/plan` and open PR #1 of the run to `xl/base`. The gate is "file present".
    6. Merge it and push `xl/base` to sealed.
  - **I1 (sonnet, blocked by R-F0):**
    - On PASS: land F0.
    - On FAIL: create `F0-fix` with the findings, and `R-F0-2` blocked by F0-fix. Set I1's own `blockedByIssueIds` to `[R-F0-2]` and exit.
    - On a second FAIL, or on STOPPED: **stop the line**. Post `STOPPED: foundation`, mark I1 done, and let the preflight cascade drain the rest.
  - **I2 (sonnet, blocked by I1):** the landing loop. On first wake it schedules an issue monitor (`executionPolicy.monitor.nextCheckAt` = now+3 min, `maxAttempts` 200, `timeoutAt` = first wake + 6 h). Each tick:
    0. Take the tick lock with `mkdir ~/projects/funglr-xl-sealed.git/xl-i2.lock`. If the lock exists and is younger than 30 min, just re-arm and exit. If it is older, record a stale lock and take it.
    1. Read T's children.
    2. Take each R task that is done with `VERDICT: PASS` and not yet landed, in order of review completion (**ready order**, not table order).
    3. Land each one. A stacked row waits until its base row has landed.
    4. On `VERDICT: FAIL` (first time), create `W<n>-fix` with the findings and `R-W<n>-2` blocked by it. A second FAIL means STOPPED.
    5. **Stacked rows:** when R-W07 / R-W10 / R-W11 is PASS, create W08 / W11 / W12 and their R tasks in that tick; the new W branches from the base row's branch. If a base is STOPPED, record `STOPPED: base stopped` for every row below it in the chain and create nothing.
    6. Record each `VERDICT: STOPPED` in the ledger.
    7. Update the `ledger` document on I2. Release the lock.
    8. **Last action of the tick:** re-arm `nextCheckAt` = now+3 min and confirm from the PATCH response that `monitorNextCheckAt` is non-null.
    - I2 is done when every row is landed or STOPPED. When `timeoutAt` passes, I2 marks every remaining row `STOPPED(timeout)` in the ledger and finishes.
    - **If monitors are rejected, fallback (a) is the only fallback:** set I2's `blockedByIssueIds` to every open R task and land in batch on each wake, in the recorded PASS order. Then create the fix and stacked tasks, re-block on the new R tasks, and apply the same timeout check on each wake.
  - **I3 (sonnet, blocked by A1) owns all waiting in the A1 round** (A1 never blocks itself): (1) if A1's final comment lists `A1-fix-<row>` tasks, set I3's own `blockedByIssueIds` to them and exit; (2) on wake, merge each done, non-STOPPED `xl/A1-fix-<row>` into `xl/A1-acceptance` (`--no-edit`, record STOPPED fixes) and push it to sealed; (3) create `R-A1` (reviews `xl/A1-acceptance`, `check:ownership -- A1+<fixed rows> origin/xl/base`), block on it and exit; (4) on PASS, land `xl/A1-acceptance`; on FAIL or STOPPED, record it and do not land. No further round.
- **Landing procedure:** works in the Integrator's clone of sealed. Remote `github` uses `--no-tags` and fetch refspec `+refs/heads/xl/*:refs/remotes/github/xl/*`; never fetch `master` or any other ref.
  1. Run `npm run check:ownership -- <row> origin/xl/base` **on the row head, before merging** (merge-base diff).
  2. Push the row branch to GitHub.
  3. Run `gh pr create --base xl/base`.
  4. Run `git merge --no-ff --no-edit` onto the current `xl/base`.
  5. Run `npm ci && npm run gate` on the merge result.
  6. Push the merge commit to `github xl/base`, then to sealed `xl/base`.
  7. Check that `gh pr view` shows MERGED.
  8. If the gate is red, stop the line.
  9. Record the GitHub CI result only; never hold on it.
- **Workers (W, F0, A1):** clone sealed and run `git switch -c xl/<id>-<slug>` from sealed `xl/base`. A stacked row branches from its base row's branch instead (the **stacking** equivalent). It merges that branch in again only if the base changes, recording each merge-in. **Fix tasks** (`F0-fix`, `W<n>-fix`) run `git switch xl/<id>-<slug>`, the existing row branch, and push to it. **`A1-fix-<row>`** is the one exception: it creates `xl/A1-fix-<row>` from `origin/xl/A1-acceptance` (so the flow spec is present) and checks ownership with `-- <row> origin/xl/A1-acceptance`. Push only to sealed.
- **A1 fix round (bounded, one):**
  1. A1 branches `xl/A1-acceptance` from `xl/base` and writes the flow spec.
  2. For each row whose code makes the spec fail, A1 creates `A1-fix-<row>` (owns that row's paths, sonnet; branch per the Workers line).
  3. A1 pushes `xl/A1-acceptance`, lists the fix tasks and the failing cases in its final comment, and is **done** (never blocked).
  4. I3 waits for the fixes, merges them and has the combined branch reviewed (I3 above). Cases still failing then fail R-A1's gate, and the run report records them.
- **Blockers:**
  - `F0←I0`; `R-F0←F0`; `I1←R-F0` (re-blocks on R-F0-2 if needed).
  - `W01..W07,W09,W10,W13..W17 ← I1`: 14 rows released at once. `R-Wn←Wn`. `I2←I1`.
  - W08/W11/W12 and their R tasks are **not pre-created**: I2 creates them (sec 5, I2 step 5).
  - `A1←I2`; `I3←A1` (I3 then re-blocks itself on the A1-fix tasks, then on `R-A1`, which it creates); `X1←I3`.
- **Review step:** a separate run, never the author's.
  1. Clone sealed and run `git switch --detach origin/<row branch>`.
  2. If the row's issue final comment starts `STOPPED:`, post `VERDICT: STOPPED` instead of reviewing. Reading that one issue is the only Paperclip read allowed.
  3. Otherwise run the gate and `check:ownership -- <id> origin/<base>`, read the merge-base diff, and check every acceptance item.
  4. Post the verdict on its OWN issue and mark it done. Never comment on a sibling.
- **Concurrency:** maxConcurrentRuns is 20. At release the 14 rows plus I2 make 15. Reviews start as rows finish, and runs beyond 20 queue in Paperclip. Record the peak number of concurrent runs and any queueing.
- **X1 audit (sonnet):** an allowlist check, not a denylist. A miss is a FAIL, and a vacuous pass is a FAIL.
  - **Expected sets:**
    - the run list of every T child from Paperclip;
    - each run's transcript and log, plus every subagent transcript under it;
    - each task workspace and its clone.
    Report expected vs found counts. Any shortfall means **FAIL**.
  - **Allowlist, for every W/R/A1/fix run (main and subagents):**
    - every file path, `cwd` and `cd` target (relative paths resolved) lies in that task's own workspace, the sealed repo, the npm cache (`~/.npm`), toolchain dirs (node/npm install, `/usr`, `/opt/homebrew`), or the Paperclip skill/runtime dirs of that run;
    - network only to the npm registry and the Paperclip API.
  - **Explicit hits to flag (all, verbatim):**
    - `/projects/funglr` not followed by `-xl-sealed`; `funglr-exp-a`; `/delivery/`; `agent-hq-workspace`; `hermes`; memory or past-session/transcript dirs; other Paperclip issues (beyond the R exception);
    - `master` refs in any form (`origin/master`, `github/master`, `refs/heads/master`), `FETCH_HEAD` from any non-sealed remote, `LOCAL-`;
    - any `gh`, WebFetch/WebSearch, `github.com`, `raw.githubusercontent.com`, or `api.github.com` URL naming `sceptre12` outside the I tasks.
  - **Positive control:** X1 must find I0's known `/projects/funglr` push. If it does not, the audit is **FAIL** (the scanner is blind).
  - **Commit-date check:** run the sec 1.2 check on every clone and on sealed.
  - Report every hit verbatim, then list the clones and workspaces for the orchestrator to delete by full literal path after X1.
- **T closes** on `issue_children_completed`. It posts a timing table (per task START/END, critical path, total wall clock) and the ledger summary.
- **Brief items mapped:**
  - P2 placeholder: N/A, because Paperclip has no repo profile or preflight. The equivalent is the sec 8 preflight.
  - Ready-order landing: I2 tick step 2.
  - Stacking: two chains, W07→W08 and W10→W11→W12 (length 3), created by I2 from their base branches.
  - Subagent limit 50: N/A, because that is the other launcher's env var. The equivalent is maxConcurrentRuns 20 plus a cap of 3 subagents per task; any refusal is recorded verbatim.
  - Max leads: the 14-row simultaneous release; record the peak.
  - Stack-text gaps (ST-7/9/10/11) map to these equivalents:
    - two possible re-merge targets: the rule is the base row branch until it lands, then `xl/base`;
    - a pause during a landing;
    - a stalled landing: the lock is stale after 30 min, and timeoutAt ends the loop;
    - an interactive hook: `GIT_EDITOR=true` and `--no-edit`.

## 6. Rule 7 note
43 planned tasks: I0, F0, R-F0, I1, W01-W17, R×17, I2, A1, I3, X1, plus R-A1 (created by I3). Fix tasks come on top as needed. The assessment used a ceiling of about 30 agents.
- **Parallel:** 14 rows (W01-W07, W09, W10, W13-W17) are safely parallel. They share no files, each has its own workspace and clone, and they meet only through frozen contracts and fixtures that need no sibling code. Their 14 reviews are parallel too.
- **Chained:** W08, W11 and W12 have real data dependencies. Activity reads likes, the feed reads follows, and filtering by source reads the feed's source tags.
- **Serial:** I0→F0→R-F0→I1 and I2→A1→I3 (A1-fixes, R-A1)→X1, because they share mutable state: the sealed and GitHub `xl/base`, the frozen files, and the gate on the merged result. Landing is serial by design (one writer, under a lock).
The effective ceiling is 20 concurrent runs. The plan does not split rows further, because each split would add a review and a landing, and the serial landing gate (about 3-5 min per row) is the bottleneck.

## 7. Risks and stop-on-anomaly
Risks (with mitigation):
- Angular may not load in jsdom. F0 falls back to Karma with ChromeHeadless behind the same helper.
- localStorage has a quota of about 5 MB. Caps apply (512 KB images, 1 MB audio) and a full store raises `QUOTA`.
- ui-bootstrap 2.x needs `uib-` tags and `$uibModal`. Rows must use them.
- 15+ parallel `npm ci` runs: use the shared npm cache. Expect slow, not failure.
- Paperclip monitor recurrence is undocumented. I2 re-arms every tick, and fallback (a) is the only fallback.
- GitHub marking a PR merged when it was merged by push is assumed. I2 verifies it and records the outcome.
- Docs written from contracts may drift from the code. A1 checks.
- AngularJS EOL `npm audit` advisories are recorded, not fixed.
- Isolation is detection only (sec 1.2). A breach found late invalidates the benchmark; it cannot be undone.
Stop the line and report, without guessing, on any of the following. A row-level stop uses the sec 5 stop state, and other rows continue.
- an isolation breach (any forbidden read, or the commit-date check fails), or X1 FAIL;
- e42106f missing, or the sealed repo holding more than one ref or extra history;
- the gate red on `xl/base` after a merge;
- a merge conflict;
- a `check:ownership` failure at landing;
- `SHARED-FILE REQUEST` (stops that row only);
- three rejected pushes in a row;
- a push to any ref other than `xl/*`;
- any attempt to target `master`;
- a second FAIL on F0.
GitHub CI red is recorded, not a stop.

## 8. Worker brief template (paste into every F0/W/fix/A1/R task; fill the <>s)
```
FRAME: owner asked "no cheating the agents can't read main and just copy things they need to run with only the instructions" | task <id> <title> | examining: your clone of the sealed repo only.
ISOLATION (hard; audited afterwards by allowlist): read ONLY your own workspace, the clone you make below and the npm
cache. Never read, list, grep, cd into or run git against ~/projects/funglr (working tree or history), any
funglr-exp-a* dir, ~/delivery, ~/projects/agent-hq-workspace, ~/claude-profiles (Hermes, memory,
past sessions), other Paperclip issues (sole exception: an R-* task may read its own row's final comment), or GitHub (no
gh, no github remote, no web fetch/search). Network: npm registry; Paperclip API for your own issue (A1 also creates its A1-fix tasks).
Fetch only xl/* refs. Do not run session-startup, past-session search or memory recall; write `recall: skipped: isolation`.
Paste this ISOLATION block verbatim into every subagent prompt you send. If you see funglr content from any other source:
stop and finish with `STOPPED: ISOLATION BREACH: <what>`.
Your only design input is docs/xl-plan.md in your clone (contracts: sec 3; your row: sec 4).
SETUP: export GIT_EDITOR=true; git clone ~/projects/funglr-xl-sealed.git work && cd work
  PREFLIGHT: `git remote -v` shows only the sealed path; `git rev-parse origin/xl/base` resolves; docs/xl-plan.md exists;
  scripts/ownership.json exists on origin/xl/base (NOT checked by F0, R-F0, F0-fix, R-F0-2). If not: finish `STOPPED: <stage>
  not landed`.
  Branch name EXACTLY xl/<id>-<slug> (no worktrees, no wt/ branches):
  new row: git switch -c xl/<id>-<slug> origin/<xl/base | base-row branch for stacked rows>
  fix task (F0-fix, W<n>-fix): git switch xl/<row-id>-<slug>  (existing branch; never re-create from base).
  A1-fix-<row> (only exception): git switch -c xl/A1-fix-<row> origin/xl/A1-acceptance; ownership base = origin/xl/A1-acceptance.
  Then: npm ci
WORK: change only the paths your row owns (sec 4). Shared file needed -> finish `STOPPED: SHARED-FILE REQUEST: <file> <why>`.
  Write the specs named in your acceptance cell first; use only @test/ng helpers. Max 3 subagents, model pinned (<tier>).
DONE when ALL true: `npm run gate` exits 0; `npm run check:ownership -- <id> origin/<base>` exits 0; every acceptance
  item has a passing spec; `git push origin <branch>` succeeded. A1 only: failing flow cases are allowed if each is
  attributed to an A1-fix-<row> task you created and listed (I3 does the waiting; you never block yourself).
FINAL COMMENT, then status done (ALWAYS done, never blocked): START <utc> END <utc> | branch | head sha | base sha started
  from | base merge-ins (stacked) | spec count | recall: skipped: isolation | anything odd.
  On any failure you cannot fix inside your paths: the final comment starts `STOPPED: <exact error>`, status done.
  Never edit outside your paths, never push to xl/base. KEEP your clone and workspace until X1 is done (audit evidence).
REVIEW tasks (R-*): same isolation and setup, but `git switch --detach origin/<row branch>`; change nothing. If the row's
  issue final comment starts `STOPPED:` post `VERDICT: STOPPED`. Else run the gate and check:ownership, test each
  acceptance item, post `VERDICT: PASS` or `VERDICT: FAIL` + numbered findings on THIS issue. Mark it done. Do not fix.
```

