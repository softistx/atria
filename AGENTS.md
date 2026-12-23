# AGENTS.md

`atria` is an in-house **360° virtual tour** for React: a viewer, an editor and
the server-side preparation of its photos. It is a **public repository**,
published to registry.npmjs.org only, through CI's `publish.yml`.

The owner's global rules apply (worktrees, commits, integration branches,
merges and releases, questions); this file states only what is this
repository's own.

Read this file, then `docs/design.md` (the contract), then
`packages/atria/README.md`. The plan is `packages/atria/docs/roadmap.md`.

## One package, four entry points

```
.  <-  ./server                  (Bun, @napi-rs/canvas)
.  <-  ./viewer  <-  ./editor    (React, @softistx/material)
```

`src/index.ts` and what it imports have **no dependency and no DOM**. `./server`
never imports React; `./viewer` and `./editor` never import `./server`. An API
that installs the package gets neither React nor material: they are optional
peers.

## Invariants

- **`three` stays hidden**: a devDependency bundled into `dist/`
  (`nxgt.bundle`), behind a dynamic `import()`, absent from every public type.
  The lazy chunk stays under 200 KB gzip.
- **No clear face is published**: `toPublicTour` throws when a photo does not
  carry the blurs of its place, and its result holds no blur.
- **The geometry is written once**, in the core: the viewer, the editor and the
  burn use the same functions, so a blur lands where the person drew it.
- **Limits are checked before a photo is decoded.**
- **A text is a list per language**, never `fr` and `en` fields.
- **No storage, no cookie, no network** beyond the photo URLs given.
- Server rendering works: no `window` at import time.
- **No `snake_case`, anywhere**; Biome's `useNamingConvention` holds it.
- `@softistx/material` is a private package: this code may import it, and no
  file of it is copied here.

## Public repository

Never name a private application in any file, issue or commit. Fixtures hold no
real secret: tests make theirs at run time. `bun run check:public` scans the
tracked files for secret shapes and, with `PRIVATE_NAMES_FILE` set (a list kept
outside the repository), for private names.

## House rules

- Imports carry **no extension** (`moduleResolution: bundler`); generated code
  lives in a `generated/` folder.
- Files are split by responsibility, none grows large.
- Commits and PR titles are Conventional Commits (`type(scope): description`).
- Typecheck is `bun check`. `bun.lock` is committed.

## Verifying order

```sh
bun install
bun run lint            # biome lint (bun run fix to apply)
bun run build           # emits dist/, three.js bundled in
bun run typecheck
bun run verify:artifacts
bun run --filter @softistx/atria chunk-check   # three lazy, under 200 KB gzip
bun run changeset:private
bun run plugins:index   # then git diff --exit-code plugins
bun run check:public
bun run test
```

## Layout

- `packages/<name>/`: `src/`, `README.md` (API and Traps sections), `docs/`.
- `plugins/atria/`: the thin Claude Code plugin (`use-atria` skill,
  generated `references/packages.md`, `atria-upgrade-assistant` agent, no
  `version`), changed in the same PR as the code.
- `scripts/`: artifact checks, publish with retry, `affected.ts`.
- CI: `publish.yml` publishes from a tag. `ci.yml` runs on pull requests.
