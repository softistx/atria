# Publishing safely

The whole path of a photo, from a person's upload to a visitor's screen. The
rule behind it: **the browser is never trusted**. It holds the draft, so it can
send back any URL, any `blurKey` and any geometry.

1. Store the original privately.
2. Inspect it, then prepare the files to show.
3. Keep, on the server, a record of every set of files you made.
4. Prepare again when the blurs or the geometry change.
5. On publish, rebuild the tour from your records and check it.
6. Serve only the published tour and its files, through your app.

## Upload and prepare

```ts
import { AtriaError, type BlurArea, type Photo } from '@softistx/atria';
import {
	inspectPhoto,
	type PreparePhotoOptions,
	preparePhoto,
} from '@softistx/atria/server';

/** Your storage. `originals` has no route that serves it. */
declare const originals: {
	put(key: string, bytes: Uint8Array): Promise<void>;
	get(key: string): Promise<Uint8Array>;
};
declare const files: {
	put(path: string, bytes: Uint8Array): Promise<void>;
};
/** One record per set of files made, found again by any of its URLs. */
declare const records: {
	add(record: {
		tourId: string;
		originalKey: string;
		photo: Photo;
	}): Promise<void>;
};

export type Geometry = Pick<
	PreparePhotoOptions,
	'kind' | 'hfov' | 'vfov' | 'centerPitch'
>;

export async function prepare(
	tourId: string,
	originalKey: string,
	blurs: readonly BlurArea[],
	geometry: Geometry = {},
): Promise<Photo> {
	const made = await preparePhoto(await originals.get(originalKey), {
		...geometry,
		blurs,
	});
	// A new path each time, so no cache serves the files of the last blurs.
	const run = crypto.randomUUID();
	const variants = await Promise.all(
		made.variants.map(async ({ width, height, bytes }) => {
			const path = `/media/${tourId}/${run}/${width}.webp`;
			await files.put(path, bytes);
			return { width, height, url: path };
		}),
	);
	const { variants: _, ...rest } = made;
	const photo: Photo = { ...rest, variants };
	await records.add({ tourId, originalKey, photo });
	return photo;
}

export async function upload(
	tourId: string,
	request: Request,
): Promise<Response> {
	// Check first that this person may edit this tour.
	const bytes = new Uint8Array(await request.arrayBuffer());
	try {
		// Header only: refuses a file too large, cut short or of another type.
		await inspectPhoto(bytes);
		const originalKey = crypto.randomUUID();
		await originals.put(originalKey, bytes);
		return Response.json(await prepare(tourId, originalKey, []));
	} catch (error) {
		if (!(error instanceof AtriaError)) throw error;
		const { code } = error;
		// Too many photos already wait: nothing is wrong with this one.
		if (code === 'busy') {
			return Response.json(
				{ code },
				{ status: 503, headers: { 'Retry-After': '30' } },
			);
		}
		return Response.json({ code }, { status: 422 });
	}
}
```

The answer is a whole `Photo`, which the editor's `upload` expects. A photo
prepared without blurs shows faces: serve it to the people who edit the tour,
not to visitors (see below).

Bound the upload route. `inspectPhoto` checks `maxPhotoBytes`, but only once
you hold the bytes, so set a request body limit (for `Bun.serve`,
`maxRequestBodySize`) and a rate limit.

`preparePhoto` holds at most 16 photos, running or waiting, in one process. The
next call is refused at once with an `AtriaError` of code `busy`: answer 503 and
let the client retry. Your `prepare` route can meet it too.

## When to prepare again

A place's files are out of date when its blurs moved, changed size, were added
or removed, or when its photo's `kind`, `hfov`, `vfov` or `centerPitch`
changed, because blurs are placed with those. `blurKey` covers all of it.

The editor calls `prepare(place)` then. Your route finds the original from the
photo's URL in your records, after checking that the record belongs to a tour
this person may edit, and calls `prepare` with `place.blurs` and the place's
geometry. It never takes an original's key from the browser.

## Plan and information images

atria strips metadata from place photos only. A plan or an information point's
image can carry the GPS position and more: **re-encode it in your app** before
you store it, serve only that copy, and keep the record that the server side of
publishing checks (`ownsImage` below).

## Publish

Read the draft with `parseTour`, then **replace every photo by the one you
recorded**. `toPublicTour` then compares the recorded `blurKey` with the blurs
and geometry of the tour you give it, so a forged key cannot pass. The geometry
is compared first, so that a change the person made is not silently replaced by
your record's.

```ts
import {
	AtriaError,
	type Photo,
	type Place,
	parseTour,
	publishIssues,
	type PublicTour,
	type Tour,
	toPublicTour,
} from '@softistx/atria';

declare const records: {
	byUrl(url: string): Promise<{ tourId: string; photo: Photo } | undefined>;
	/** Plan and information point images this tour was given. */
	ownsImage(tourId: string, url: string): Promise<boolean>;
};
declare const published: {
	put(tourId: string, tour: PublicTour): Promise<void>;
	delete(tourId: string): Promise<void>;
};

class Refused extends Error {}

const geometryOf = ({ kind, hfov, vfov, centerPitch }: Photo) =>
	[kind, hfov, vfov, centerPitch].join();

async function recorded(tourId: string, place: Place): Promise<Place> {
	const url = place.photo.variants[0]?.url ?? '';
	const record = await records.byUrl(url);
	if (!record || record.tourId !== tourId) throw new Refused('unknown photo');
	if (geometryOf(record.photo) !== geometryOf(place.photo)) {
		throw new Refused('prepare the photo again');
	}
	return { ...place, photo: record.photo };
}

async function trusted(tourId: string, body: unknown): Promise<Tour> {
	const draft = parseTour(body);
	const images = [
		draft.plan?.url,
		...draft.places.flatMap((place) =>
			place.infos.map((info) => info.image?.url),
		),
	];
	for (const url of images) {
		if (url && !(await records.ownsImage(tourId, url))) {
			throw new Refused('unknown image');
		}
	}
	const places = await Promise.all(
		draft.places.map((place) => recorded(tourId, place)),
	);
	return { ...draft, places };
}

export async function publish(
	tourId: string,
	request: Request,
): Promise<Response> {
	// Check first that this person may publish this tour.
	try {
		const tour = await trusted(tourId, await request.json());
		const options = { language: 'en' };
		const warnings = publishIssues(tour, options).filter(
			(issue) => issue.severity === 'warning',
		);
		await published.put(tourId, toPublicTour(tour, options));
		return Response.json({ warnings });
	} catch (error) {
		if (error instanceof Refused) {
			return Response.json({ code: error.message }, { status: 422 });
		}
		if (!(error instanceof AtriaError)) throw error;
		const { code, path, issues } = error;
		return Response.json({ code, path, issues }, { status: 422 });
	}
}

export async function unpublish(tourId: string): Promise<void> {
	// Check first that this person may unpublish this tour.
	await published.delete(tourId);
}
```

Store and serve **only the `toPublicTour` result**. It holds no blur and no
`blurKey`, and only the fields it names, so what a draft gains later stays
private.

Pass the same `language` and `limits` to `publishIssues` and `toPublicTour`,
and the same `limits` as the editor.

## Serve the files

Serve photos through your own app, on your own origin, and decide on each
request:

- a visitor gets a file only if the **published** tour names its URL;
- a person who may edit the tour also gets its draft's files;
- an original is never served: no route and no URL leads to it.

This matters because files made before a blur was added still exist, with the
faces clear. A visitor must not be able to ask for them.

Unpublishing deletes the published tour, so the same check refuses its files.
Keep cache lifetimes modest: a browser or a proxy that already holds a file
keeps it until it expires.

## Memory

Plan for 540 to 675 MB of peak memory to prepare one large sphere at the default
widths, and about 455 MB with a top width of 4096: see
[the measurements](server.md#memory-and-time). `preparePhoto` runs one photo at
a time per process. Calls that wait still hold their bytes: at most 16 photos
run or wait, and the next is refused with `busy`. Sixteen large originals still
take memory, so keep the request body limit and the rate limit. Run one
preparing process per machine, or count the figure for each.

## Counting visits

The viewer records nothing and sets no cookie. Its `onEvent` is enough for
anonymous counters: send the event, add one to a total, keep no visitor id and
no address.

```tsx
import type { PublicTour } from '@softistx/atria';
import { TourViewer, type TourViewerEvent } from '@softistx/atria/viewer';

const count = (event: TourViewerEvent) =>
	navigator.sendBeacon('/api/visits', JSON.stringify(event));

export const Visit = ({ tour }: { tour: PublicTour }) => (
	<TourViewer tour={tour} onEvent={count} />
);
```

On the server, accept only ids the published tour holds, and rate-limit the
route. Without WebGL the viewer shows a gallery: following a link there makes
that place the current one, so `place-seen` is sent once per change.
`action-pressed` carries the place shown, or, from an information point's panel,
the place of that point.
