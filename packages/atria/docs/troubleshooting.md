# Troubleshooting

One entry per message, with its cause and its fix. Errors from the core and the
server are an `AtriaError`: branch on its `code`. Its `path` names the value
when there is one, and `not-publishable` carries `issues`. The other messages
come from the viewer. The package writes nothing to the console.

## `Invalid tour: <path> must be ...`

Code `invalid-tour`. `parseTour` met a value of the wrong type or out of range;
`error.path` names it (`places[2].links[0].to`). Fix the value there. Common
causes: `null` for an optional field (leave it out), a link that is not `http:`
or `https:`, a photo URL that is neither `http(s)` nor a path starting with a
single `/`, an empty `variants` list or one not listed smallest first, an id or
a language used twice.

Values also have a largest size, and the message names it: a label holds at most
5,000 characters, an id or a language 200, a URL 4,096, a `blurKey` 65,536. A URL holds no space,
control character or backslash. A placeholder is a `data:image/` URL of a PNG,
JPEG, WebP, GIF or AVIF, never SVG, of at most 65,536 characters.

## `Photo not burnt: prepare the photo of place "<id>" again with its blurs`

Code `photo-not-burnt`. The place has blurs and the photo's `blurKey` is not
`blurKeyOf(blurs, photo)`: a blur, the `kind`, `hfov`, `vfov` or `centerPitch`
changed since the photo was prepared. Or the key is marked `'stale'`, which is
always refused (the editor marks it when the geometry changes, with or without
blurs). Prepare the photo
again from the original with the current blurs and geometry, and store what
`preparePhoto` returns, `blurKey` included.

## `Tour not publishable: fix <codes>`

Code `not-publishable`. `publishIssues` has errors, given in `error.issues` with
their place and item ids. The editor shows them. The message lists the codes of
the errors:

| Code | What to fix |
| --- | --- |
| `no-place` | the tour has no place: add one |
| `no-first-place` | `firstPlaceId` is missing or names no place |
| `unnamed-place` | a place has no name in the tour's `language` (any language without one) |
| `untitled-info` | an information point (`itemId`) has no title |
| `missing-link-target` | an arrow (`itemId`) leads to a place that is not there |
| `too-many-places` | more places than `maxPlaces` |
| `too-many-links` | more arrows in a place than `maxLinksPerPlace` |
| `too-many-infos` | more information points than `maxInfosPerPlace` |
| `too-many-blurs` | more blurs than `maxBlursPerPlace` |

`publishIssues` also gives two warnings, which never block publishing. They
exist only with two places or more:

| Code | What it means |
| --- | --- |
| `unreachable-place` | no arrow leads to this place (the first place needs none) |
| `dead-end` | no arrow leaves this place for another |

## `Unknown place: the tour has no place "<id>"`

Code `unknown-place`. An edit named a place that is not in the tour, for
instance one just removed. Use an id from `tour.places`.

## `Unknown arrow: place "<placeId>" has no arrow "<linkId>"`

Code `unknown-link`. `addReturnLink` needs the id of an arrow of that place.

## `Duplicate id: give the new place another id than "<id>"`

## `Duplicate id: give the new arrow another id than "<id>"`

Code `duplicate-id`. Make ids with `crypto.randomUUID()`.

## `Limit reached: remove a place, a tour holds N places`

## `Limit reached: remove an arrow, a place holds N arrows`

## `Limit reached: remove a blur, a place takes N`

Code `limit-reached`. The tour or place is full: the first two come from the
edits, the third from `preparePhoto`. Remove an item, or pass higher `limits`
to the edit or `preparePhoto`, to `publishIssues` and to `toPublicTour`.

## `Unsupported photo: send a JPEG, PNG or WebP file`

Code `unsupported-photo`. `inspectPhoto` or `preparePhoto` got another type:
SVG, GIF, HEIC, AVIF or no image at all. Convert it first; phones can be set to
take JPEG.

## `Damaged photo: the file is cut short or does not decode, send it again`

Code `damaged-photo`. An upload stopped half way, or the file is broken. Send it
again, or export it anew.

## `Photo too large: send at most N bytes`

## `Photo too large: send at most N pixels`

## `Photo too large: send at most 32767 pixels on a side`

Code `photo-too-large`. Over `maxPhotoBytes`, over `maxPhotoPixels`, or a side
over 32767 pixels, all checked before decoding. Send a smaller file, or pass
higher `limits` if your server has the memory.

## `Invalid photo options: photo.<field> must be ...`

Code `invalid-photo-options`. `preparePhoto` was given a `kind`, `hfov`, `vfov`
or `centerPitch` the photo cannot take; `error.path` names it. `hfov` is 1 to
360 and `vfov` 1 to 180. A sphere is 360 × 180 at `centerPitch` 0. A flat photo
stays under 180 across. Other photos stay under a pitch of ±90.

## `Invalid photo options: widths must be a non-empty list of whole numbers above 0`

Code `invalid-photo-options`. Leave `widths` out to take `DEFAULT_WIDTHS`.

## `Invalid photo options: a blur needs a width and a height above 0`

Code `invalid-photo-options`. Drop the blur, or give it a size.

## `` Canvas missing: install it with `bun add @napi-rs/canvas` to burn blurs in ``

Code `canvas-missing`. The photo has blurs and `@napi-rs/canvas` does not load.
Install it. In a container, install inside the image, so the native binary
matches its system. `error.cause` holds what the loader said; log it on the
server, and do not send it to a client, as it may name a path. Nothing is
produced, so no clear photo can slip through.

## `Busy: too many photos are waiting to be prepared`

Code `busy`. `preparePhoto` already holds 16 photos, running or waiting, in this
process. Nothing is wrong with this one. Answer 503 and let the client retry:

```ts
import { AtriaError } from '@softistx/atria';

export function refusal(error: unknown): Response {
	if (!(error instanceof AtriaError)) throw error;
	const { code } = error;
	if (code !== 'busy') return Response.json({ code }, { status: 422 });
	return Response.json(
		{ code },
		{ status: 503, headers: { 'Retry-After': '30' } },
	);
}
```

The editor offers Retry for an upload refused this way.

## `A link typed in “<place>” is not an address: correct or empty it.`

The editor lists this among what blocks publishing: the text typed as an
information point's link is not an `http:` or `https:` URL, so the draft does not
hold it. Correct it, or empty the field. It is the editor's own check:
`publishIssues` has no code for it.

## `A photo has at least one variant.`

A `RangeError` from the viewer: a photo has an empty `variants` list. Give it
the variants `preparePhoto` made. `parseTour` refuses such a photo, so read
stored data through it.

## `Could not load <url>`

The viewer catches it and shows the next message.

## `This photo could not be loaded.`

The viewer shows this with a Retry button when no variant of a place's photo
loads. Open the variant's `url` in the browser: a 404, an expired address or a
missing authorization is the usual cause. From another origin, the answer needs
`Access-Control-Allow-Origin`, else the browser refuses the image to WebGL.

## `This device cannot show the 360° view. Here are the places.`

The browser gave no WebGL context, or lost it: hardware acceleration is off, the
device blocks WebGL, or the graphics process restarted. The gallery is the
intended fallback; the view returns by itself if the context does.

## `The prepared photo does not match its place`

The editor raises and catches this itself, then shows "The photo could not be
prepared. Publishing waits for it.". Your `prepare(place)` answered a photo
whose `blurKey` is not the one of the place's blurs and geometry. Answer the
photo `preparePhoto` made with them, with its `blurKey`.

## `useEditor: outside a TourEditor`

Internal to the editor, which renders its parts itself. If you see it, check that
one copy of `@softistx/atria` is installed, then report it.

## The viewer is only 24rem high

It fills its parent, and never goes below 24rem. Give the parent a height:

```tsx
<div style={{ height: '70svh' }}>
	<TourViewer tour={tour} />
</div>
```

## The photo stays grey and the console says `Refused to load the image 'data:...'`

The Content-Security-Policy refuses the photo's placeholder. Add `data:` to
`img-src`.

## The icons are blank

The viewer draws material's icons: serve the Font Awesome sprites and set
`IconSpritesProvider`'s `base` to their address.
