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

## Invariants

- Prepare again from the original when blurs, kind or field of view change.
- Originals are private. A public page receives `toPublicTour(tour)` only.
- The photos of a published tour are prepared again from the originals, with
  the blurs burnt in.
- `TourEditor` is controlled: save what `onChange` gives. `upload` answers an
  unblurred photo; `prepare(place)` answers one whose `blurKey` is
  `blurKeyOf(place.blurs)` (`docs/guide/editor.md`).
- The app owns storage, access, the share link and the counters.
