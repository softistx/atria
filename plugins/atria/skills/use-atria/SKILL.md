---
name: use-atria
description: >-
  Wire @softistx/atria 360° virtual tours: viewer, editor, photo preparation
  with pixelated faces. Use when an app depends on @softistx/atria, adds a
  virtual tour, panorama or 360° photo, or on an error mentioning atria or
  AtriaError.
---

# Skill: Use atria

This skill is the index. The detail lives in what the package ships, and **the
installed copy is the one that matches the app's version**. Read it there.

```
node_modules/@softistx/atria/README.md                 API and Traps sections: read before writing code
node_modules/@softistx/atria/docs/README.md            every guide, and when to read it
node_modules/@softistx/atria/docs/troubleshooting.md   an error, with its fix
```

| Need | Import |
| --- | --- |
| Types, limits, publish checks, `toPublicTour` | `@softistx/atria` |
| Prepare photos, burn the blurs in | `@softistx/atria/server` |
| Show a tour | `@softistx/atria/viewer` |
| Build a tour | `@softistx/atria/editor` |

`references/packages.md` (generated) lists the entry points, the peers and the
docs.

## Before writing code

Read these in the installed package:

| For | Page |
| --- | --- |
| Upload, publish, serving photos, counters | `docs/guide/publishing-safely.md` |
| `inspectPhoto` and `preparePhoto` | `docs/guide/server.md` |
| `TourViewer` | `docs/guide/viewer.md` |
| `TourEditor` | `docs/guide/editor.md` |

Start with publishing safely: the server must never trust the browser's photos.
