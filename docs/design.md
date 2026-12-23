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
  centerPitch: number;     // the photo covers centerPitch ± vfov / 2; sphere: 0
  variants: PhotoVariant[];// smallest first
  placeholder?: string;    // a data URL shown while the first variant loads
  blurKey?: string;        // blurKeyOf(blurs, photo) burnt into these variants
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
- **Links are `http:` or `https:` only**, and texts are plain text. A photo,
  plan or image URL is `http(s)` or a path starting with a single `/`; a
  placeholder is a `data:image/` URL of a PNG, JPEG, WebP, GIF or AVIF (never
  SVG) of at most 65,536 characters. A label holds at most 5,000 characters, an
  id or a language 200, a URL 4,096, a `blurKey` 65,536.
- `parseTour` copies the known fields only. An optional field is left out, never
  `null`. It refuses an id used twice (places among themselves; arrows, info
  points and blurs together within a place), a language twice in one list, a
  photo with no variant or variants not smallest first, a sphere that is not
  360 × 180 at 0, a flat `hfov` of 180 or more, a panorama or flat field
  reaching a pitch of ±90, and a blur size over 170°. An arrow to a missing
  place parses: it is a publish issue.

## Geometry

The viewer, the editor and the burn use the same functions.

| Kind | Projection | `u` follows | `v` follows |
| --- | --- | --- | --- |
| `sphere` | equirectangular | yaw | pitch |
| `panorama` | cylindrical | yaw | `tan(pitch)` |
| `flat` | rectilinear | `tan(yaw)` | `tan(pitch) / cos(yaw)` |

- `directionToPhoto(photo, direction)` gives `{ u, v }` (0 to 1, `v` down) or
  `null` off the photo; `photoToDirection` is its inverse.
- A blur draws the rectangle facing the viewer, `width` × `height` degrees,
  centred on `at`. `blurRects(photo, blur, widthPx, heightPx)` gives whole-pixel
  rectangles covering at least that: rounded outwards, clamped to the photo,
  widened by `1 / cos(pitch)` on a sphere or panorama, the whole width over a
  pole, two at the seam, none off the photo.
- `viewLimits(photo, { vfov, aspect })` gives the field of view and the yaw and
  pitch ranges that keep a view inside the photo.

## Limits

`DEFAULT_LIMITS`: 30 places, 30 MB and 100 million pixels per photo, 40 info
points and 12 arrows per place, 20 blurs per place. An app passes its own to
each function that checks.

## Publishing

1. The editor works on a draft `Tour`. Blurs are data there; the preview shows
   them pixelated.
2. `publishIssues(tour, { language, limits })` lists what is wrong, each with a
   `code`, a `severity` (`error` blocks, `warning` does not), and the place and
   item ids. Without `language`, a text in any language counts. Errors: no place, no first place, an unnamed place, an info point
   without a title, an arrow to a missing place, a limit passed. Warnings, for
   a tour of two places or more: a place no arrow leads to (the first place
   aside), a place without an arrow out.
3. The person confirms that faces and number plates are hidden. The editor
   calls `onPublish` only after that.
4. The server prepares a photo again from the **private original** with the
   place's blurs burnt in, and stores the result under a new key. The editor
   asks for it, `prepare(place)`, whenever a place's blurs, kind or fields of
   view change, so a draft is publishable only once its files are in step.
5. `toPublicTour(tour, { language, limits })` makes what the visitor's page
   receives, copying known fields only. It throws `photo-not-burnt` when a place
   has blurs and its photo's `blurKey` is not `blurKeyOf(blurs, photo)`, or when
   the key is the editor's mark of files to make again, so a clear face cannot
   be published by mistake, `not-publishable` when `publishIssues` has an error,
   and `invalid-tour` when the tour does not parse. `blurKeyOf` covers the blurs
   and the photo's `kind`, `hfov`, `vfov` and `centerPitch`; it ignores the
   order and ids of the blurs, and is `'none'` for no blur.

The original and the draft's clear variants stay behind the app's
authorization. Only burnt variants may be public.

## Photo preparation

- `inspectPhoto(bytes)` reads the header only: size, format, `kind`, fields of
  view. JPEG, PNG and WebP are taken. Width ÷ height from 1.9 to 2.1 is a
  sphere; more is a panorama (`vfov` 55, `hfov` = min(340, 55 × ratio));
  anything else is flat (`hfov` 75, `vfov` from the shape). The person can
  correct the kind and the fields of view, which `preparePhoto` then takes.
- `preparePhoto(bytes, { kind, hfov, vfov, centerPitch, blurs, widths })` checks the byte and pixel limits
  before decoding, applies the EXIF orientation, resizes, burns the blurs,
  writes WebP variants and a placeholder. Every byte is re-encoded, so GPS and
  other metadata are gone. It returns the bytes of each variant; the app stores
  them and gives them their URLs.
- A blur is a **pixelation** (the area, with a margin of 16 pixels, averaged to
  at most 8 × 8 cells), applied once on the largest variant, before the smaller
  ones and the placeholder are made. It cannot be undone from the file.
- `blurKey` names the blurs and the geometry they were burnt with: the same
  areas land elsewhere under another kind or field of view, so a key made for
  one geometry is refused for another.
- An area on a sphere widens by `1 / cos(pitch)` and may cross the seam.
- Photos are prepared one at a time in a process. The guide states the memory it
  needs.

## Viewer

- Shows the placeholder, the smallest variant, then the one the view's size and
  the device pixel ratio ask for, within its `MAX_TEXTURE_SIZE`.
- In a page (`embedded`, the default) a vertical swipe and the wheel scroll the
  page; Ctrl or ⌘ and the wheel zoom. Full screen takes every gesture.
- three.js is loaded by a dynamic import, in the browser only. The build emits
  no preload runtime: its URLs break once an app bundles the package again.
- Drag, pinch, wheel; arrow keys, `+` and `-`; every arrow and info point is a
  real button in the DOM, reachable with Tab, at least 44 px.
- No idle rotation. With `prefers-reduced-motion`, moves are immediate.
- Without WebGL, or when it is lost for good, a gallery of the places with the
  same info points and links. A "list of places" is always one press away.
  Following a link there makes that place the current one, so `place-seen` is
  emitted once per change, as in the WebGL view.
- A tour without a place renders nothing. The interface falls back to English
  for a language it has no messages for.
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

- A place's files are made again through `prepare(place)`, once the draft has
  rested. A change of kind or field of view is written as a `blurKey` that no
  set of blurs has, so the draft keeps the state across a reload.
- A late answer of `upload`, `uploadPlan` or `prepare` is dropped when the
  editor unmounted or was given another tour meanwhile. A removal is no longer
  offered to undo once the app gives another tour.
- The plan and information pictures are sent as chosen, metadata included: the
  app re-encodes them before it publishes them.
- The preview is `TourViewer` fed with `toPublicTour`, so it opens only on a
  draft that could be published; otherwise it lists what is missing.
- Text fields are material's `LocalizedTextFields`, which need no form
  library, rather than `LocalizedTextFormField`.

## Errors

`AtriaError` has a stable `code` and a message that says what to change. Each
has an entry in the package's `docs/troubleshooting.md`.
