# Funglr (Learning)

This is a blog I'm making to mimic tumblr. I feel that website is complex enough yet simple enough to emulate on a small scale.

Funglr is a local-only AngularJS app. All data (users, posts, comments, likes, reblogs, follows and the
session) is kept in the browser's `localStorage`; there is no server, no account and no API key.

## Setup

Requires Node 24 (npm 11).

```sh
npm ci              # install the pinned dependencies from package-lock.json
npm run serve       # build, then serve the app at http://localhost:8080/
```

## Scripts

| command | what it does |
|---|---|
| `npm run build` | concatenates `app/**/*.module.js` and then every other `app/**/*.js` (specs excluded) into `build/js/main.js`; compiles `styles/sass/main.scss` into `build/css/main.css`. Fails on any sass warning or deprecation. |
| `npm run serve` | `build`, then `http-server -p 8080 -c-1 .` |
| `npm test` | runs the vitest specs (`app/**/*.spec.js`, `test/**/*.spec.js`) in jsdom. Some specs read `build/`, so build first. |
| `npm run lint` | ESLint (flat config, `eslint.config.mjs`) |
| `npm run gate` | lint, then build, then test |
| `npm run check:ownership -- <ids joined by +> <baseRef>` | fails if the branch changes a path outside the given rows' globs in `scripts/ownership.json` |

## Layout

- `index.html` loads AngularJS, ui-router, ui-bootstrap and Bootstrap from `node_modules/`, plus the two build outputs.
- `app/app.module.js` declares module `funglr`; each feature lives in `app/<feature>/` with its own
  `<feature>.module.js` and registers its own states in `<feature>.routes.js`.
- `app/core/` holds the shared services (`fgStore`, `fgUsers`, `fgPosts`, `fgPostTypes`, `fgFeed`, `fgNav`, `FgError`) and the layout states.
- Specs import their helpers only from `@test/ng` (`test/helpers/ng.js`).

## Notes

- AngularJS 1.8 reached end of life in January 2022 and gets no security fixes. That is accepted here
  because this is a local-only learning app that is never deployed.
- The original version used a hosted backend service, Bower and gulp; all three are gone.
