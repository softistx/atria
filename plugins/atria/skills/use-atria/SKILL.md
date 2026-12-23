---
name: use-atria
description: >-
  Wire and use @softistx/atria in an application: show a 360° virtual tour,
  let users build and publish one, and prepare the photos on the server with
  the faces pixelated for good. This is the index: the package ships the
  detail. Use when an app depends on @softistx/atria, when it adds a virtual
  tour, a panorama or a 360° photo, or when an error mentions atria or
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
