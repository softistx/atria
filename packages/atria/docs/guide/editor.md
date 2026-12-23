# The editor

`TourEditor` lets your users make a tour: send photos, correct their kind, add
arrows, information points and blurs, set the starting view and the plan,
preview and publish.

It needs `@softistx/material`, React and `@softistx/atria/styles.css`, under
material's providers (theme and icon sprites): the setup is
[the viewer's](viewer.md#set-up).

```tsx
import type { Photo, Place, Tour } from '@softistx/atria';
import { TourEditor } from '@softistx/atria/editor';
import { useState } from 'react';

// Your calls to your server.
declare const api: {
	addPhoto(file: File): Promise<Photo>;
	preparePhoto(place: Place): Promise<Photo>;
	publish(tour: Tour): Promise<void>;
};

export function Edit({ initial }: { initial: Tour }) {
	const [draft, setDraft] = useState(initial);
	return (
		<TourEditor
			value={draft}
			onChange={setDraft}
			upload={(file) => api.addPhoto(file)}
			prepare={(place) => api.preparePhoto(place)}
			onPublish={(tour) => api.publish(tour)}
		/>
	);
}
```

The editor is controlled. It holds no copy of the draft and saves nothing: save
what `onChange` gives you. It calls no network but the photo URLs it shows.

## Props

| Prop | Required | What it does |
| --- | --- | --- |
| `value`, `onChange` | yes | the draft `Tour` |
| `upload(file)` | yes | sends one photo and answers its `Photo` |
| `prepare(place)` | yes | makes a place's files again, see below |
| `onPublish(tour)` | yes | puts the tour online |
| `onUnpublish()` | no | takes it offline; shows the button |
| `published` | no | `{ url, outdated? }`: the link to share, and whether the draft moved on |
| `uploadPlan(file)` | no | sends the plan's picture; without it no plan is added |
| `language` | no | the page's language, the one names must be written in |
| `textLanguages` | no | the languages the text fields offer (`fr`, `en`) |
| `messages` | no | your own words over the French and English ones |
| `limits` | no | yours over `DEFAULT_LIMITS` |
| `className` | no | on the root |

`published` is yours to keep: set it once `onPublish` resolves, and set
`outdated` when the draft changes after that.

## Sending photos

Files go to `upload` one at a time. A file over `limits.maxPhotoBytes`, or over
the number of places left, is refused before it is sent. A rejected upload stays
listed with its reason, and the others go on. Reject with an `AtriaError` (or any
error with its `code`: `photo-too-large`, `unsupported-photo`,
`damaged-photo`) and the editor words it; any other error, `busy` included,
offers Retry.

`upload` answers a `Photo` made from the private original, with no blur: the
geometry, the `variants` with their URLs, the `placeholder` and the `blurKey`
that `preparePhoto` returned. [Publishing safely](publishing-safely.md) shows
the server side. The new place is named from the file's name.

## One editor per tour

The editor keeps state of its own (the selection, uploads, preparations). Key it
by tour, so that opening another tour starts afresh:

```tsx
import type { Tour } from '@softistx/atria';
import { TourEditor, type TourEditorProps } from '@softistx/atria/editor';

type Calls = Pick<TourEditorProps, 'onChange' | 'upload' | 'prepare' | 'onPublish'>;

export const Editor = ({ id, tour, ...calls }: Calls & { id: string; tour: Tour }) => (
	<TourEditor key={id} value={tour} {...calls} />
);
```

`id` is your app's own id for the tour.

A late answer of `upload`, `uploadPlan` or `prepare` is dropped when the editor
was unmounted or given another tour meanwhile.

## Preparing again

A change of blurs, kind, field of view or `centerPitch` makes a place's
published files out of date. Once the draft has rested for a moment, the editor calls `prepare(place)`.
Prepare from the **private original** with `place.blurs` and the place's
geometry, and answer the photo `preparePhoto` made from them, with the
`blurKey` it returned (it covers both):

```ts
import type { Place } from '@softistx/atria';
import { preparePhoto } from '@softistx/atria/server';

export function remake(original: Uint8Array, place: Place) {
	const { kind, hfov, vfov, centerPitch } = place.photo;
	return preparePhoto(original, {
		kind,
		hfov,
		vfov,
		centerPitch,
		blurs: place.blurs,
	});
}
```

`upload` runs before the place exists, so find the original from the photo, for
instance by its variants' URLs. While a place waits, or when `prepare` rejects,
the editor says so and publishing is blocked. The state is in the draft
(`blurKey`), so it holds after a reload.

## Publishing

Every error `publishIssues` finds, and every photo still sending or preparing,
blocks publishing and is listed with a button to the place to fix. So does a
link typed in an information point that is not an `http:` or `https:` address:
the draft does not hold it, and the person corrects or empties it. The person
must tick that faces and number plates are hidden. `onPublish` receives the
draft. Turn it into the visitor's copy on the server, and do not trust the
browser's photos: follow [publishing safely](publishing-safely.md).

**Preview** shows the draft in the visitor's viewer. It needs a draft that could
be published; otherwise it lists what is missing.

## Keyboard and phone

Every drag has another way. On the photo, a focused arrow, information point or
blur moves with the arrow keys and is removed with Delete; its panel has move
buttons and "put at the middle of the view". Places are reordered from their
menu, and the plan's dot has move buttons. Removals can be undone, the floor
plan's included: removing it also takes the places off it. The offer to undo
goes once the app gives the editor another tour. Unpublishing asks first.

Without WebGL the photo cannot be shown; names, texts, order and publishing
still work.
