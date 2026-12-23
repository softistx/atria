# Preparing photos on the server

`@softistx/atria/server` turns an original photo into the files a visitor
receives: turned the right way up, made lighter, the faces pixelated into the
pixels themselves, and every piece of metadata (GPS included) gone.

It runs on **Bun** (`Bun.Image`). For the whole path, with the checks a server
must make, read [publishing safely](publishing-safely.md). Burning blurs in also needs
`@napi-rs/canvas`, an optional peer:

```sh
bun add @softistx/atria @napi-rs/canvas
```

## An upload, then every change of blurs

Keep the **original private**. Inspect it, store it, and prepare it again from
that original whenever the blurs of its place change.

```ts
import { AtriaError, type BlurArea, type Photo } from '@softistx/atria';
import {
	inspectPhoto,
	type PreparePhotoOptions,
	preparePhoto,
} from '@softistx/atria/server';

// Your own storage: a private bucket and a public one.
declare const originals: {
	put(key: string, bytes: Uint8Array): Promise<void>;
	get(key: string): Promise<Uint8Array>;
};
declare function publish(key: string, bytes: Uint8Array): Promise<string>;

export async function upload(request: Request): Promise<Response> {
	const bytes = new Uint8Array(await request.arrayBuffer());
	try {
		// Header only: refuses a file too large, cut short or of another type.
		await inspectPhoto(bytes);
		const key = crypto.randomUUID();
		await originals.put(key, bytes);
		// Remember which original these files come from.
		return Response.json(await prepare(key, []));
	} catch (error) {
		if (!(error instanceof AtriaError)) throw error;
		// `busy`: too many photos already wait, so the client tries again.
		const status = error.code === 'busy' ? 503 : 422;
		return Response.json({ code: error.code }, { status });
	}
}

export async function prepare(
	key: string,
	blurs: BlurArea[],
	choice: Pick<
		PreparePhotoOptions,
		'kind' | 'hfov' | 'vfov' | 'centerPitch'
	> = {},
): Promise<Photo> {
	const prepared = await preparePhoto(await originals.get(key), {
		...choice,
		blurs,
	});
	// A new key each time, so no cache serves the files of the last blurs.
	const run = crypto.randomUUID();
	const variants = await Promise.all(
		prepared.variants.map(async ({ width, height, bytes }) => ({
			width,
			height,
			url: await publish(`${run}/${width}.webp`, bytes),
		})),
	);
	const { variants: _, ...rest } = prepared;
	return { ...rest, variants };
}
```

Put a body limit on the upload route too: `preparePhoto` checks
`maxPhotoBytes`, but only once you hold the bytes.

Store the photo `prepare` returns as a whole: its `kind`, `hfov`, `vfov`,
`centerPitch` and `blurKey` belong together. The blurs are placed with those
fields of view, and `blurKey` covers both, so **prepare again when a blur, the
kind, a field of view or `centerPitch` changes**: `toPublicTour` refuses a photo
burnt with anything else.

A photo with blurs has clear variants only if you prepare it without them, for
instance for the editor. Keep those behind your authorization.

## Plan and information images

atria only strips metadata from the photos of places. A plan or an information
point's image keeps whatever its file holds, GPS position included: re-encode
those in your app before you store them, so that nothing of the source file's
metadata is left.

## `inspectPhoto(bytes, { limits })`

Reads the header: nothing is decoded. It returns `width` and `height` once the
EXIF orientation is applied, the `format` (`jpeg`, `png` or `webp`), and a
proposal for the geometry:

| Width ÷ height | `kind` | `hfov` × `vfov` |
| --- | --- | --- |
| 1.9 to 2.1 | `sphere` | 360 × 180 |
| above 2.1 | `panorama` | min(340, 55 × ratio) × 55 |
| below 1.9 | `flat` | 75 × from the shape |

A `sphere` is always 360 × 180 at `centerPitch` 0. A `flat` photo's `hfov` stays
under 180, and a `panorama` or `flat` photo stays under a pitch of ±90:
`preparePhoto` refuses other values.

A person can correct it: give `kind`, `hfov`, `vfov` or `centerPitch` to
`preparePhoto`.

## `preparePhoto(bytes, options)`

| Option | Default |
| --- | --- |
| `blurs` | none |
| `kind`, `hfov`, `vfov`, `centerPitch` | read from the shape |
| `widths` | `DEFAULT_WIDTHS`: 1024, 2048, 4096, 6144 |
| `limits` | `DEFAULT_LIMITS` |

It returns the geometry, the `variants` (smallest first, `width`, `height`,
`bytes`, `type: 'image/webp'`), a `placeholder` data URL and the `blurKey`.

A photo is never made wider: widths above its own give one variant at its own
width. No side passes 16 383 pixels, the most a WebP file holds.

## What a blur does

Each area, plus 16 pixels round it, is cut into **at most 8 × 8 cells**, each
filled with the mean of its pixels (a cell is at least 12 pixels). It is done
once, on the largest variant; the smaller ones and the placeholder are made
from that result. The files hold nothing finer than the cells, so no tool can
bring a face back from them.

It hides what is **inside the area drawn**: a face larger than its blur stays
partly visible. Check the preview.

## Memory and time

One photo at a time per process: other calls wait their turn. At most 16 photos
run or wait; the next call is refused at once with an `AtriaError` of code
`busy`. Answer it with a 503 and a `Retry-After` header. Run one preparing
process per machine, or count the figures below for each.

Peak resident memory of the whole process, for a 12000 × 6000 sphere (JPEG),
widths 1024, 2048 and the top one, measured in a Linux container
(`oven/bun:1.5.0`, 2 CPUs, 2 GB, arm64):

| Top width | No blur | 5 blurs |
| --- | --- | --- |
| 4096 | 309 MB, 1.0 s | 455 MB, 3.0 s |
| **6144** (default) | 539 MB, 1.1 s | 618 to 674 MB, 5.4 to 6.0 s |
| 8192 | 641 MB, 3.9 s | 693 MB, 10.5 s |

The largest photo the default limits allow by pixels (11547 × 8660, a flat
photo, 5 blurs) peaked at 484 MB for a top width of 4096 and 611 MB for 6144.
Give the process 1 GB at least; if it has less, pass
`widths: [1024, 2048, 4096]`.

On macOS `Bun.Image` uses the system's own routines, so its files differ a
little from those made on Linux. Set `Bun.Image.backend = 'bun'` yourself if
you need the same bytes on both; the package leaves that setting alone.

## Limits of the checks

A JPEG, PNG or WebP cut short is refused. A JPEG whose data is damaged in the
middle may decode with grey blocks instead, which `Bun.Image` does not report.
