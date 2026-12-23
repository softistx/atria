# Design

A school, a hotel or a museum builds its own virtual tour inside an app and
publishes it. This page is the contract the four entry points share. When code
and this page disagree, change one of them in the same pull request.

## Entry points

| Entry | Runs | Holds | Needs |
| --- | --- | --- | --- |
| `@softistx/atria` | anywhere | types, limits, geometry, labels, publish checks, `toPublicTour` | nothing |
| `@softistx/atria/server` | Bun server | `inspectPhoto`, `preparePhoto` | `@napi-rs/canvas` |
| `@softistx/atria/viewer` | browser, SSR-safe | `TourViewer` | `react`, `@softistx/material` |
| `@softistx/atria/editor` | browser, SSR-safe | `TourEditor` | `react`, `@softistx/material` |
| `@softistx/atria/styles.css` | browser | styles of both | |

`three` is an implementation detail: bundled, tree-shaken, loaded with a dynamic
`import()` when a tour opens, and never named in a public type. The lazy part
stays under 200 KB gzip.

The package stores nothing and calls no network but the photo URLs it is given.
The app owns storage, access, the share link and the counters.

## Data

Angles are degrees. `yaw` is -180 to 180, 0 at the photo's centre, growing to
the right. `pitch` is -90 to 90, growing upwards.

```ts
interface Label { language: string; label: string }
interface Direction { yaw: number; pitch: number }
type PhotoKind = 'sphere' | 'panorama' | 'flat';

interface PhotoVariant { width: number; height: number; url: string }
interface Photo {
  kind: PhotoKind;
  hfov: number;            // sphere: 360
  vfov: number;            // sphere: 180
  centerPitch: number;     // where the horizon sits; sphere: 0
  variants: PhotoVariant[];// smallest first
  placeholder?: string;    // a data URL shown while the first variant loads
  blurKey?: string;        // blurKeyOf(blurs) burnt into these variants
}

interface PlaceLink { id: string; to: string; at: Direction }
interface InfoPoint {
  id: string; at: Direction;
  titles: Label[]; texts?: Label[];
  image?: { url: string; alts?: Label[] };
  link?: { url: string; labels: Label[] };
}
interface BlurArea { id: string; at: Direction; width: number; height: number } // degrees
interface Place {
  id: string; names: Label[]; photo: Photo; start: Direction;
  planPosition?: { x: number; y: number };  // 0 to 1
  north?: number;                           // yaw that points to the plan's top
  links: PlaceLink[]; infos: InfoPoint[]; blurs: BlurArea[];
}
interface Tour {
  firstPlaceId?: string;
  plan?: { url: string; width: number; height: number };
  places: Place[];
}
type PublicTour = /* Tour, firstPlaceId required, no `blurs` and no `blurKey` */;
```

- **A text is a list per language**, never one field per language. One language
  is required, the tour's default. `labelOf(labels, language, fallback)` falls
  back to the default language, then to the first label.
- **Unknown data is parsed, not trusted**: `parseTour(value)` returns a `Tour` or
  throws an `AtriaError` that names the path (`places[2].links[0].to`).
- **Links are `http:` or `https:` only**, and texts are plain text.

## Limits

`DEFAULT_LIMITS`: 30 places, 30 MB per photo, 40 info points and 12 arrows per
place, 20 blurs per place. An app passes its own to each function that checks.

## Publishing

1. The editor works on a draft `Tour`. Blurs are data there; the preview shows
   them pixelated.
2. `publishIssues(tour, { language, limits })` lists what is wrong, each with a
   `code`, a `severity` (`error` blocks, `warning` does not), and the place and
   item ids. Errors: no place, no first place, an unnamed place, an info point
   without a title, an arrow to a missing place, a limit passed. Warnings: a
   place no arrow leads to, a place without an arrow out.
3. The person confirms that faces and number plates are hidden. The editor
   calls `onPublish` only after that.
4. The server prepares each photo again from the **private original** with the
   place's blurs burnt in, and stores the result under a new key.
5. `toPublicTour(tour)` makes what the visitor's page receives. It throws
   `photo-not-burnt` when a place has blurs and its photo's `blurKey` is not
   the one of those blurs, so a clear face cannot be published by mistake.

The original and the draft's clear variants stay behind the app's
authorization. Only burnt variants may be public.

## Photo preparation

- `inspectPhoto(bytes)` reads the header only: size, `kind`, fields of view.
  Width ÷ height of about 2 is a sphere; more is a panorama
  (`vfov` 55, `hfov` = min(340, 55 × ratio)); anything else is flat (`hfov` 75).
  The person can correct the kind.
- `preparePhoto(bytes, { kind, blurs, widths })` checks the byte and pixel limits
  before decoding, applies the EXIF orientation, resizes, burns the blurs,
  writes WebP variants and a placeholder. Every byte is re-encoded, so GPS and
  other metadata are gone.
- A blur is a **pixelation** (the area averaged to at most 8 × 8 cells, then
  scaled up), applied once on the largest variant, before the smaller ones are
  made. It cannot be undone from the file.
- An area on a sphere widens by `1 / cos(pitch)` and may cross the seam.
- Photos are prepared one at a time in a process. The guide states the memory it
  needs.

## Viewer

- Shows the placeholder, the smallest variant, then the largest one the device
  and its `MAX_TEXTURE_SIZE` can take.
- Drag, pinch, wheel; arrow keys, `+` and `-`; every arrow and info point is a
  real button in the DOM, reachable with Tab, at least 44 px.
- No idle rotation. With `prefers-reduced-motion`, moves are immediate.
- Without WebGL, or when it is lost for good, a gallery of the places with the
  same info points and links. A "list of places" is always one press away.
- `onEvent` emits `tour-opened`, `place-seen`, `info-opened`, `action-pressed`.
  Nothing else is recorded, and the package sets no cookie.
- `action` is the app's own button ("Apply"), and `messages` its texts.
- Frees its textures, geometry and context on unmount.

## Editor

Controlled: `value` and `onChange`. Add a photo (through the app's `upload`),
place arrows and return arrows, info points, blurs, the start view and the
plan positions; reorder and remove places with undo; preview as a visitor;
publish, unpublish and copy the share link through the app's callbacks.
Forms follow the house rules of `@softistx/material`: its own fields, one text
field per language, no native control.

## Errors

`AtriaError` has a stable `code` and a message that says what to change. Each
has an entry in the package's `docs/troubleshooting.md`.
