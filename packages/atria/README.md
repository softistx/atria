# @softistx/atria

360° virtual tours for React. Not released yet: see [the design](../../docs/design.md) and [the roadmap](docs/roadmap.md).

```sh
bun add @softistx/atria
```

## API

### `@softistx/atria`

The tour's data and rules: no dependency, no DOM, usable in a browser and on a
server.

```ts
import { parseTour, publishIssues, toPublicTour } from '@softistx/atria';

const draft = parseTour(await request.json());
const issues = publishIssues(draft, { language: 'en' });
if (issues.every((issue) => issue.severity === 'warning')) {
	// Prepare each photo with its place's blurs first, then:
	const visitorTour = toPublicTour(draft, { language: 'en' });
}
```

| Export | What it does |
| --- | --- |
| `parseTour(value)` | unknown data to a `Tour` holding known fields only |
| `publishIssues(tour, { language, limits })` | errors and warnings, with place and item ids |
| `toPublicTour(tour, { language, limits })` | the visitor's copy, without blurs |
| `blurKeyOf(blurs)` | the key a photo burnt with these blurs carries; `'none'` for none |
| `labelOf(labels, language, fallback)` | the text to show; `''` when none is written |
| `hasLabel(labels, language?)` | whether a text is written |
| `directionToPhoto(photo, direction)` | `{ u, v }` on the photo (`v` down), or `null` |
| `photoToDirection(photo, point)` | the inverse |
| `blurRects(photo, blur, widthPx, heightPx)` | the pixel rectangles to pixelate |
| `viewLimits(photo, { vfov, aspect })` | zoom, turn and tilt limits of a view |
| `wrapYaw(yaw)` | a yaw within -180..180 |
| `addPlace`, `removePlace`, `movePlace`, `placeById` | edits of the places |
| `addLink`, `addReturnLink` | edits of the arrows |
| `DEFAULT_LIMITS`, `resolveLimits(limits?)` | the limits, and yours over them |
| `AtriaError` | every error, with a stable `code` |

Types: `Tour`, `PublicTour`, `Place`, `PublicPlace`, `Photo`, `PublicPhoto`,
`PhotoGeometry`, `PhotoKind`, `PhotoVariant`, `PlaceLink`, `InfoPoint`,
`BlurArea`, `Plan`, `Label`, `Direction`, `PhotoPoint`, `PixelRect`, `Range`,
`ViewRequest`, `ViewLimits`, `Limits`, `EditOptions`, `PublishIssue`,
`PublishIssueCode`, `PublishOptions`, `AtriaErrorCode`, `AtriaErrorOptions`.
`MIN_VIEW_VFOV` and `MAX_VIEW_VFOV` bound the zoom.

The edits never change the tour given, and take ids from you:

```ts
import { addLink, addReturnLink } from '@softistx/atria';

const linked = addLink(tour, 'hall', {
	id: crypto.randomUUID(),
	to: 'library',
	at: { yaw: 40, pitch: -10 },
});
const id = linked.places.find((place) => place.id === 'hall')?.links.at(-1)?.id;
const both = addReturnLink(linked, 'hall', id ?? '', { id: crypto.randomUUID() });
```

The return arrow is put behind the other place's start view: let the person
check it.

### `@softistx/atria/server`

Photo preparation, on Bun. Burning blurs needs the optional peer
`@napi-rs/canvas` (`bun add @napi-rs/canvas`).

```ts
import { inspectPhoto, preparePhoto } from '@softistx/atria/server';

const info = await inspectPhoto(original); // header only
const { variants, placeholder, blurKey } = await preparePhoto(original, {
	blurs: place.blurs,
});
```

| Export | What it does |
| --- | --- |
| `inspectPhoto(bytes, { limits })` | size, format, kind and fields of view; refuses too large, cut short or unsupported files |
| `preparePhoto(bytes, options)` | oriented WebP variants and a placeholder, blurs pixelated in, metadata gone |
| `DEFAULT_WIDTHS` | 1024, 2048, 4096, 6144 |

Types: `PhotoInfo`, `InspectOptions`, `PhotoFormat`, `PreparePhotoOptions`,
`PreparedPhoto`, `PreparedVariant`. See
[the guide](docs/guide/server.md) for an upload handler and the memory needed.

### `@softistx/atria/viewer`

The visitor's side. Needs `@softistx/material` and React, and
`@softistx/atria/styles.css`.

```tsx
import { TourViewer } from '@softistx/atria/viewer';

<div style={{ height: '70svh' }}>
	<TourViewer tour={visitorTour} language="fr" />
</div>;
```

Keyboard and screen reader use, a gallery without WebGL, server rendering and a
strict CSP: see [the viewer guide](docs/guide/viewer.md).

### `@softistx/atria/editor`

The maker's side. Same needs as the viewer.

```tsx
import { TourEditor } from '@softistx/atria/editor';

<TourEditor
	value={draft}
	onChange={setDraft}
	upload={upload}
	prepare={prepare}
	onPublish={publish}
/>;
```

| Export | What it does |
| --- | --- |
| `TourEditor` | the controlled editor: photos, arrows, information points, blurs, plan, preview, publish |
| `editorMessages` | its French and English words |

Types: `TourEditorProps`, `EditorMessages`, `Label`. See
[the guide](docs/guide/editor.md) for `upload`, `prepare` and publishing.

## Traps

- `toPublicTour` checks that `blurKey` matches, not the pixels. Only set
  `blurKey` on variants prepared from the original with those blurs.
- Give visitors the `toPublicTour` result only, never the draft: its photos
  show faces.
- `parseTour` refuses `null` for an optional field: leave the field out before
  parsing data that stores `null`.
- Keep the original private and prepare from it again when the blurs, the kind
  or a field of view change.
- Pass the same `limits` to `publishIssues` and `toPublicTour`.
- Errors are listed in [troubleshooting](docs/troubleshooting.md).
