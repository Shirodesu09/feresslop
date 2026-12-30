# Masque of Blood · Premium symbol studies

Open [Premium-concepts.html](../../../outputs/Premium-concepts.html) in a WebGL browser. The viewer includes its fonts, textures, rigs, runtime and license. It runs offline. Select a symbol to loop it alone. Replay all starts the ensemble again. Reel size previews each symbol in an approximately 110 CSS pixel cell.

In the [reel comparison](http://127.0.0.1:5188/?premiums=study), **Original** and **New** change the artwork, labels and animation for the same four IDs. Base recording 4770 shows all four symbols and two wins. The comparison is replay-only. The normal demo does not load the concept module.

The four Spine 4.3 JSON files share the adjacent `images/` directory. Each contains a `perform` animation. The viewer adds highlights anchored to the animated joints.

From the `slot` directory, run `node artwork/concepts/build.mjs` to regenerate the plates, atlas, rigs and viewer from `ideas.png`. Run `node artwork/concepts/verify.mjs` to exercise playback in offline Edge and save captures in `tests/idle-frames/concepts`. After rebuilding the game, run `node tests/premium-preview.mjs` with the local server running. It checks art switching, matching payouts, the default demo and wallet isolation.
