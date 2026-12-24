---
"@softistx/atria": patch
---

`TourViewer`: the `action` button keeps its filled look. Its icon was invisible
in the light theme, because the card surface meant for the see-through controls
of the top bar was painted on it too. No change needed in your app, unless you
restyled the button to work around it: remove that rule.
