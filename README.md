# Dette Inside

Dette Inside is a turn-based puzzle game for the browser, built as an
offline-first, static PWA with Svelte 5, Vite and TypeScript. The game design
lives in a separate Obsidian vault (`../obsi-dette-inside/`, in French).

## Quick start

Requirements: Node 26.13.1 (see `.nvmrc`) and npm.

```sh
npm install
npm run dev        # local development server
npm run verify     # type check, lint, format check and tests
```

## Scripts

| Script                      | Purpose                                                                       |
| --------------------------- | ----------------------------------------------------------------------------- |
| `dev` / `build` / `preview` | Vite development server, production build, build preview.                     |
| `check`                     | Svelte and TypeScript type checks.                                            |
| `lint`                      | ESLint, including the architecture boundaries.                                |
| `format` / `format:check`   | Prettier write / check.                                                       |
| `test` / `test:watch`       | Vitest.                                                                       |
| `test:e2e`                  | Browser smoke tests with Playwright (see [development](docs/development.md)). |
| `verify`                    | Everything a change must pass before review.                                  |
| `preview:server`            | The production build with the Cloudflare Worker and a local database.         |
| `game:cli`                  | Plays the engine in a terminal (see [development](docs/development.md)).      |

Generated sources (`src/generated/`) are rebuilt automatically before `dev`,
`build`, `check`, `test` and `game:cli`.

## Documentation

| Read                                             | When                                                     |
| ------------------------------------------------ | -------------------------------------------------------- |
| [Roadmap](docs/roadmap.md)                       | What is in scope for the current phase.                  |
| [Glossary](docs/glossary.md)                     | Project vocabulary (`Game`, run, shell, play, scene…).   |
| [Code organization](docs/code-organization.md)   | Where a file goes, how to name it, what may import what. |
| [Game engine](docs/game-engine.md)               | The deterministic core, commands and events.             |
| [Rulesets and saves](docs/rulesets-and-saves.md) | Game definitions, versioning, save format, validation.   |
| [Game client](docs/game-client.md)               | Run, scene, director and animations.                     |
| [Contributing](docs/contributing.md)             | Workflow, conventions and step-by-step recipes.          |
| [Development](docs/development.md)               | CLI, debug logs, local tooling and deployment.           |

## License

The code is under the [GNU AGPL v3](LICENSE). The game's name, logo and images are
not: all rights reserved. The sounds (`src/assets/audio/`) and the fonts keep the
licenses of their own authors.
