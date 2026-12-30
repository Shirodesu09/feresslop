# Masque of Blood · Premium symbol studies

Open [Premium-concepts.html](../../../outputs/Premium-concepts.html) in a WebGL browser. The viewer includes its fonts, textures, rigs, runtime and license. It runs offline. Select a symbol to loop it alone. Replay all starts the ensemble again. Reel size previews each symbol in an approximately 110 CSS pixel cell.

These are independent animation studies. The reel comparison now shows the supplied Blood Masquerade II set alongside the original game art.

The four Spine 4.3 JSON files share the adjacent `images/` directory. Each contains a `perform` animation. The viewer adds highlights anchored to the animated joints.

Masque Raven occupies the third position (ID 2). The head, throat, plumes and ruff share a weighted mesh. Two eyelid poses and a separate hinged pendant follow the skull.

From the `slot` directory, run `node artwork/concepts/build.mjs` to regenerate the plates, atlas, rigs, strip and viewer from `ideas.png` and `raven.png`. Run `node artwork/concepts/verify.mjs` to exercise playback in offline Edge and save captures in `artwork/concepts/checks`. After rebuilding the game, run `node tests/premium-preview.mjs` with the local server running. It checks art switching, matching payouts, the default demo and wallet isolation.
