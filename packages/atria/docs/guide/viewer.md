# Show a tour to visitors

`TourViewer` walks a published tour: drag to look around, follow the arrows,
open the information points, find a place on the plan or in the list.

## Set up

```sh
bun add @softistx/atria @softistx/material react react-dom
```

Import the styles after material's, and give the viewer a height:

```css
@import "@softistx/material/styles.css";
@import "@softistx/material/themes/lavande.css";
@import "@softistx/atria/styles.css";
```

```tsx
import type { PublicTour } from '@softistx/atria';
import { TourViewer } from '@softistx/atria/viewer';

export function Visit({ tour }: { tour: PublicTour }) {
	return (
		<div style={{ height: '70svh' }}>
			<TourViewer
				tour={tour}
				language="fr"
				action={{
					label: 'Candidater',
					icon: 'paper-plane',
					onPress: ({ placeId }) => location.assign(`/apply?from=${placeId}`),
				}}
				onEvent={(event) => console.log(event.type)}
			/>
		</div>
	);
}
```

`tour` is what `toPublicTour` made: never give visitors the draft.

The icons come from material: serve its Font Awesome sprites and set
`IconSpritesProvider`, as for any material icon.

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `tour` | | the published tour |
| `language` | material's `I18nProvider`, else `en` | the language of the texts |
| `fallbackLanguage` | `fr` | used for a tour text `language` lacks |
| `messages` | English or French | replaces any text of the interface (`viewerMessages` has both bundles) |
| `action` | | your button: `{ label, icon?, onPress({ placeId }) }`, shown over the tour and in information points |
| `onEvent` | | `tour-opened`, `place-seen`, `info-opened`, `action-pressed` |
| `onClose` | | shows a "Leave the tour" button that calls it |
| `initialPlaceId` | the first place | where the visit starts |
| `embedded` | `true` | the page keeps scrolling over the viewer |
| `className` | | on the viewer's root |

The viewer records nothing and sets no cookie: count visits from `onEvent` if
you want them.

## In a page or on the whole screen

With `embedded` (the default), a vertical swipe on a phone and the mouse wheel
scroll the page. Sideways drags turn the view, a pinch or Ctrl/⌘ and the wheel
zoom. In full screen, or with `embedded={false}`, the viewer takes every
gesture: use that for a route of its own.

## Keyboard and screen readers

Tab goes through the arrows and information points from left to right, and the
view turns to the one focused. On the view, the arrow keys turn and `+` and `-`
zoom. The place's name is announced when it changes. With
`prefers-reduced-motion`, moves are immediate.

## Devices without WebGL

The viewer shows the places as pictures, with the same information points and
links. It does the same when the graphics context is lost, and returns to the
360° view when it comes back.

## Server rendering

The component renders on a server and hydrates without change: it reads
`window` and loads three.js only once in the browser, in a chunk of its own.

## Photos and Content-Security-Policy

Photos are drawn by WebGL. Serve them from your own origin, or from one that
answers with CORS headers. The policy needs no `unsafe-*` and no worker:

```
script-src 'self' 'nonce-…'; style-src 'self' 'nonce-…'; img-src 'self' data:
```

`data:` in `img-src` is for the photos' placeholders.
