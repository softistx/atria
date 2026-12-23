# @softistx/atria

## 0.1.0

### Minor Changes

- [#14](https://github.com/softistx/atria/pull/14) [`2bf396f`](https://github.com/softistx/atria/commit/2bf396ff51ce71301134b04ac58e7fddeb4a4d78) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Tour data and rules in `@softistx/atria`: types, limits, texts per language, `parseTour`, the projection and blur geometry, publish checks, `toPublicTour` and the draft edits.
  
  `@softistx/atria/server`: `inspectPhoto` and `preparePhoto`, which turns a private original into WebP variants and a placeholder with the blurs pixelated into the pixels and every metadata gone.
  
  `TourViewer` in `@softistx/atria/viewer`, styled by `@softistx/atria/styles.css`: the visitor's side of a tour, with arrows, information points, a plan and a list of places, full keyboard use, French and English, and a gallery where WebGL is missing. three.js is bundled in a chunk of its own, loaded only in the browser.
  
  `TourEditor` in `@softistx/atria/editor`: a controlled editor where a person adds photos through the app, places arrows, information points and blurs with a pointer or the keyboard, sets the plan, previews as a visitor and publishes once faces are confirmed hidden.
