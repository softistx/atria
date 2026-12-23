# @softistx/atria

360° virtual tours for React: a viewer for visitors, an editor for the people
who make the tour, and server-side photo preparation that pixelates faces into
the pixels and removes all metadata from the photos of places (not from plan or
information images: see the traps).

A tour is plain data (places, arrows, information points, a plan). Your app
stores it and the photos: atria has no storage, no account and no counter.

## Subpaths

| Import | What it holds | Runs on |
| --- | --- | --- |
| `@softistx/atria` | the tour's data, rules and edits | anywhere, no DOM |
| `@softistx/atria/server` | `inspectPhoto`, `preparePhoto` | Bun |
| `@softistx/atria/viewer` | `TourViewer` | React |
| `@softistx/atria/editor` | `TourEditor` | React |
| `@softistx/atria/styles.css` | the viewer's and editor's styles | your CSS |

## Install

```sh
bun add @softistx/atria
```

| Subpath | Peers you need |
| --- | --- |
| core | none |
| server | none; `@napi-rs/canvas` (^1.1.0) to burn blurs |
| viewer, editor | `@softistx/material` (^5.5.0), `react` and `react-dom` (^19.3.0), `@types/react` for TypeScript |

`typescript` (^6.0.3 or ^7.0.0) is also declared as a peer. The server subpath
uses `Bun.Image`; it is tested with Bun 1.5.0.

```sh
# server
bun add @napi-rs/canvas
# viewer and editor
bun add @softistx/material react react-dom tailwindcss tw-animate-css
```

`@softistx/material` is a **restricted package on npm**: installing it needs
an npm account that has access to it, with its token configured. Without that
access you can use the core and the server subpaths, not the viewer or the
editor. Material has peers of its own (`react-router`, `react-hook-form`,
`@reduxjs/toolkit`, `react-redux`, `@tanstack/react-table`, `react-use`). Bun
installs them by default.

The viewer and the editor need Tailwind 4, material's styles, a theme and its
icon sprites: see [the viewer guide](https://github.com/softistx/atria/blob/develop/packages/atria/docs/guide/viewer.md#set-up).

## Core

```ts
import {
	type PublicTour,
	parseTour,
	publishIssues,
	toPublicTour,
} from '@softistx/atria';

export function toVisitorTour(body: unknown): PublicTour {
	const draft = parseTour(body);
	for (const issue of publishIssues(draft, { language: 'en' })) {
		console.log(issue.severity, issue.code, issue.placeId);
	}
	// Throws when a photo is not burnt with its blurs and geometry, or on any error.
	return toPublicTour(draft, { language: 'en' });
}
```

On a server, do not trust the photos the browser sends back: see
[publishing safely](https://github.com/softistx/atria/blob/develop/packages/atria/docs/guide/publishing-safely.md).

The edits never change the tour given, and take ids from you:

```ts
import { addLink, addReturnLink, type Tour } from '@softistx/atria';

export function linkBothWays(tour: Tour): Tour {
	const id = crypto.randomUUID();
	const linked = addLink(tour, 'hall', {
		id,
		to: 'library',
		at: { yaw: 40, pitch: -10 },
	});
	// Put behind the other place's start view: let a person check it.
	return addReturnLink(linked, 'hall', id, { id: crypto.randomUUID() });
}
```

## Server

```ts
import { inspectPhoto, preparePhoto } from '@softistx/atria/server';

const original = await Bun.file('hall.jpg').bytes();
const info = await inspectPhoto(original); // header only
console.log(info.kind, info.width, info.height);

const { variants, blurKey } = await preparePhoto(original, {
	blurs: [{ id: 'face', at: { yaw: 10, pitch: 0 }, width: 8, height: 10 }],
});
for (const variant of variants) {
	await Bun.write(`hall-${variant.width}.webp`, variant.bytes);
}
console.log(blurKey); // store it on the photo
```

[The server guide](https://github.com/softistx/atria/blob/develop/packages/atria/docs/guide/server.md)
has the options and the memory needed.

## Viewer

```tsx
import type { PublicTour } from '@softistx/atria';
import { TourViewer } from '@softistx/atria/viewer';
import { IconSpritesProvider } from '@softistx/material/components';

export function Visit({ tour }: { tour: PublicTour }) {
	return (
		<IconSpritesProvider base="/sprites/" edition="free">
			<div style={{ height: '70svh' }}>
				<TourViewer tour={tour} language="en" />
			</div>
		</IconSpritesProvider>
	);
}
```

## Editor

```tsx
import type { Photo, Place, Tour } from '@softistx/atria';
import { TourEditor } from '@softistx/atria/editor';
import { useState } from 'react';

async function answer(response: Response): Promise<Photo> {
	if (response.ok) return (await response.json()) as Photo;
	const { code } = (await response.json()) as { code: string };
	throw Object.assign(new Error(code), { code });
}

const upload = (file: File) =>
	fetch('/api/photos', { method: 'POST', body: file }).then(answer);

const prepare = ({ photo, blurs }: Place) =>
	fetch('/api/photos/prepare', {
		method: 'POST',
		body: JSON.stringify({ photo, blurs }),
	}).then(answer);

const publish = async (tour: Tour) => {
	const response = await fetch('/api/tour', {
		method: 'PUT',
		body: JSON.stringify(tour),
	});
	if (!response.ok) throw new Error('refused');
};

export function Edit({ initial }: { initial: Tour }) {
	const [draft, setDraft] = useState(initial);
	return (
		<TourEditor
			value={draft}
			onChange={setDraft}
			upload={upload}
			prepare={prepare}
			onPublish={publish}
		/>
	);
}
```

Save `draft` yourself: the editor does not. See
[the editor guide](https://github.com/softistx/atria/blob/develop/packages/atria/docs/guide/editor.md).

## API

### `@softistx/atria`

| Export | What it does |
| --- | --- |
| `parseTour(value)` | unknown data to a `Tour` holding known fields only |
| `publishIssues(tour, { language, limits })` | errors and warnings, with place and item ids |
| `toPublicTour(tour, { language, limits })` | the visitor's copy, without blurs |
| `blurKeyOf(blurs, geometry)` | the key a photo burnt with its blurs and geometry carries |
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
| `AtriaError` | the package's errors, with a stable `code` |

Types: `Tour`, `PublicTour`, `Place`, `PublicPlace`, `Photo`, `PublicPhoto`,
`PhotoGeometry`, `PhotoKind`, `PhotoVariant`, `PlaceLink`, `InfoPoint`,
`BlurArea`, `Plan`, `Label`, `Direction`, `PhotoPoint`, `PixelRect`, `Range`,
`ViewRequest`, `ViewLimits`, `Limits`, `EditOptions`, `PublishIssue`,
`PublishIssueCode`, `PublishOptions`, `AtriaErrorCode`, `AtriaErrorOptions`.
`MIN_VIEW_VFOV` and `MAX_VIEW_VFOV` bound the zoom.

### `@softistx/atria/server`

| Export | What it does |
| --- | --- |
| `inspectPhoto(bytes, { limits })` | size, format, kind and fields of view; refuses too large, cut short or unsupported files |
| `preparePhoto(bytes, options)` | oriented WebP variants and a placeholder, blurs pixelated in, metadata gone |
| `DEFAULT_WIDTHS` | 1024, 2048, 4096, 6144 |

Types: `PhotoInfo`, `InspectOptions`, `PhotoFormat`, `PreparePhotoOptions`,
`PreparedPhoto`, `PreparedVariant`, `Limits`, `BlurArea`, `PhotoGeometry`,
`PhotoKind`.

### `@softistx/atria/viewer`

`TourViewer`, `viewerMessages` (French and English), and the types
`TourViewerProps`, `TourViewerAction`, `TourViewerEvent`, `ViewerMessages`,
`ViewerIconName`, `Label`.

### `@softistx/atria/editor`

`TourEditor`, `editorMessages` (French and English), and the types
`TourEditorProps`, `EditorMessages`, `Label`.

## Limits

| Limit | Default |
| --- | --- |
| `maxPlaces` | 30 |
| `maxPhotoBytes` | 30 MiB |
| `maxPhotoPixels` | 100 000 000 |
| `maxInfosPerPlace` | 40 |
| `maxLinksPerPlace` | 12 |
| `maxBlursPerPlace` | 20 |

Pass your own as `limits`. A photo side may not pass 32 767 pixels. Photos are
JPEG, PNG or WebP. One photo is prepared at a time per process, and at most 16
run or wait: the next is refused with `busy`.

`parseTour` also caps what it reads: a label at 5,000 characters, an id or a
language at 200, a URL at 4,096, a `blurKey` at 65,536, a placeholder at 65,536
(raster types only).

## Traps

- `toPublicTour` checks that `blurKey` matches the blurs and the geometry, not
  the pixels. Only keep the `blurKey` `preparePhoto` returned, with the variants
  it made.
- Only place photos are stripped of metadata. Re-encode plan and information
  images in your app, or their GPS position is published.
- Give visitors the `toPublicTour` result only, never the draft: its photos
  may show faces.
- `parseTour` refuses `null` for an optional field: leave the field out before
  parsing data that stores `null`.
- Keep the original private and prepare from it again when the blurs, the kind,
  a field of view or `centerPitch` change.
- Pass the same `limits` to `publishIssues` and `toPublicTour`.

## Guides

- [Publishing safely](https://github.com/softistx/atria/blob/develop/packages/atria/docs/guide/publishing-safely.md)
- [Preparing photos on the server](https://github.com/softistx/atria/blob/develop/packages/atria/docs/guide/server.md)
- [Showing a tour](https://github.com/softistx/atria/blob/develop/packages/atria/docs/guide/viewer.md)
- [The editor](https://github.com/softistx/atria/blob/develop/packages/atria/docs/guide/editor.md)
- [Troubleshooting](https://github.com/softistx/atria/blob/develop/packages/atria/docs/troubleshooting.md)
- [Roadmap](https://github.com/softistx/atria/blob/develop/packages/atria/docs/roadmap.md)
