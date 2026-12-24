# @softistx/atria

## 0.1.1

### Patch Changes

- [#19](https://github.com/softistx/atria/pull/19) [`5c439b5`](https://github.com/softistx/atria/commit/5c439b5c43198a705354af768f02361fa8e48672) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `TourEditor`: an ordinary place name such as « Bibliothèque » now stays on one
  line in the places column on wide screens, where it was cut inside the word.
  The thumbnails are a little narrower, and the column a little wider when the
  editor has the room. A word too
  long for the column still breaks. No change needed in your app.

- [#18](https://github.com/softistx/atria/pull/18) [`d840070`](https://github.com/softistx/atria/commit/d840070699207b32577edc57273e39676d0c272f) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `TourViewer`: the `action` button keeps its filled look. Its icon was invisible
  in the light theme, because the card surface meant for the see-through controls
  of the top bar was painted on it too. No change needed in your app, unless you
  restyled the button to work around it: remove that rule.

## 0.1.0

### Minor Changes

- [#14](https://github.com/softistx/atria/pull/14) [`2bf396f`](https://github.com/softistx/atria/commit/2bf396ff51ce71301134b04ac58e7fddeb4a4d78) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Tour data and rules in `@softistx/atria`: types, limits, texts per language, `parseTour`, the projection and blur geometry, publish checks, `toPublicTour` and the draft edits.
  
  `@softistx/atria/server`: `inspectPhoto` and `preparePhoto`, which turns a private original into WebP variants and a placeholder with the blurs pixelated into the pixels and every metadata gone.
  
  `TourViewer` in `@softistx/atria/viewer`, styled by `@softistx/atria/styles.css`: the visitor's side of a tour, with arrows, information points, a plan and a list of places, full keyboard use, French and English, and a gallery where WebGL is missing. three.js is bundled in a chunk of its own, loaded only in the browser.
  
  `TourEditor` in `@softistx/atria/editor`: a controlled editor where a person adds photos through the app, places arrows, information points and blurs with a pointer or the keyboard, sets the plan, previews as a visitor and publishes once faces are confirmed hidden.
