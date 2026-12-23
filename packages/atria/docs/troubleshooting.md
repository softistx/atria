# Troubleshooting

One entry per error message, with its cause and its fix. Every error is an
`AtriaError`: branch on its `code`.

## `Invalid tour: <path> must be ...`

Code `invalid-tour`. `parseTour` or `toPublicTour` met a value of the wrong type
or out of range; `error.path` names it (`places[2].links[0].to`). Fix the value
there. Common causes: `null` for an optional field (leave it out), a link that
is not `http:` or `https:`, a photo URL that is neither `http(s)` nor a path
starting with a single `/`, an id or a language used twice.

## `Photo not burnt: prepare the photo of place "<id>" again with its blurs`

Code `photo-not-burnt`. The place has blurs and its photo's `blurKey` is not
theirs: a blur was added, moved or resized since the photo was prepared. Prepare
the photo again from the original with the current blurs and store the new
variants with `blurKey: blurKeyOf(place.blurs)`.

## `Tour not publishable: fix <codes>`

Code `not-publishable`. `publishIssues` has errors, given in `error.issues` with
their place and item ids. Show them in the editor and fix them.

## `Unknown place: the tour has no place "<id>"`

Code `unknown-place`. An edit named a place that is not in the tour, for
instance one just removed. Use an id from `tour.places`.

## `Unknown arrow: place "<id>" has no arrow "<id>"`

Code `unknown-link`. `addReturnLink` needs the id of an arrow of that place.

## `Duplicate id: give the new ... another id than "<id>"`

Code `duplicate-id`. Make ids with `crypto.randomUUID()`.

## `Limit reached: remove ...`

Code `limit-reached`. The tour or place is full. Remove an item, or pass higher
`limits` to the edit, to `publishIssues` and to `toPublicTour`.

## `This photo could not be loaded.`

The viewer shows this with a Retry button when no variant of a place's photo
loads. Open the variant's `url` in the browser: a 404, an expired address or a
missing authorization is the usual cause. From another origin, the answer needs
`Access-Control-Allow-Origin`, else the browser refuses the image to WebGL.

## `This device cannot show the 360° view. Here are the places.`

The browser gave no WebGL context, or lost it: hardware acceleration is off, the
device blocks WebGL, or the graphics process restarted. The gallery is the
intended fallback; the view returns by itself if the context does.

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
