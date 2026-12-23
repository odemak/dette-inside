# Development

## Engine CLI

`npm run game:cli` plays the engine in a terminal with a random seed. Pass a
seed to replay the same opening: `npm run game:cli -- 420042`. The CLI and
future bots live in `scripts/`, run on Node only and are not bundled.

## Browser smoke tests

`npm run test:e2e` starts the dev server and plays the real app in Chromium
(`e2e/*.e2e.ts`): several full turns and the fridge door, failing on any page
error or console warning. Three tests use a production build, made for
the run (into `dist/`): the shell-to-play transition, as the build rewrites some
CSS, offline play, and the statistics. Install the browser once with
`npx playwright install chromium`. Run it when a change affects what the
player sees; it is not part of `verify` because it takes longer.

## Cloudflare Worker

`npm run preview:server` builds the game and serves it with the Worker
(`server/worker.ts`) and a local database, as Cloudflare will; it needs no
account. To read what was stored:
`npx wrangler d1 execute dette-inside-stats --local --command "SELECT * FROM events"`.

## Deployment

The game is served at `dette-inside.com` by Cloudflare, which watches the `prod`
branch of the GitHub repository: merging a pull request from `main` into `prod`
builds and publishes it, and a failed check keeps the version online. Pushing to
`main` publishes nothing.

Settings kept in the Cloudflare dashboard (the Worker's Settings → Build):

| Setting        | Value                             |
| -------------- | --------------------------------- |
| Branch         | `prod`, preview builds off        |
| Build command  | `npm run verify && npm run build` |
| Deploy command | `npx wrangler deploy`             |

The rest is in `wrangler.jsonc` and `public/_headers`. The browser tests do not
run there: run `npm run test:e2e` before a pull request that changes what the
player sees. The questions to ask the statistics are in
`server/stats-queries.sql`.

## Debug logs

Development builds log run, engine, action and director traces in the browser
console. They are absent from production builds. To silence them, run
`localStorage.setItem('dette-inside.debug', 'off')`; remove the key to
re-enable them.

## Editor

Recommended VS Code extensions are listed in `.vscode/extensions.json`
(Svelte, ESLint, Prettier).
