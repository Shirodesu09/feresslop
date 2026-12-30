# Arlequina · Masque of Blood

## Playing the performance

Open [the offline rehearsal](../../outputs/Arlequina.html) in a WebGL browser. Blood beam cycles through three flight paths. Slow cast stretches the approach to impact by 2.8×. Close-up brings the face and wrist forward. Moth and Encore can interrupt the current gesture. The rehearsal contains the art, fonts and runtime and makes no game requests.

In the game, tap Arlequina between rounds to call the moth. The [base replay](http://127.0.0.1:5188/?replay=true&mode=base&event=1472) shows a beam, a Wild merge and the answering recoil. The Rules menu includes the maximum win sequence.

## Spine source

The editable interchange file is [Arlequina.json](../artwork/arlequina/Arlequina.json) with the adjacent images folder. It was authored programmatically for Spine 4.3. Use Import Data in Spine with the JSON and set the images directory to the adjacent images folder. Save editor changes separately before regenerating from the scripts.

The illustration plates include the costume behind the supporting arm, the original head, a separate smile and five glove poses. Her costume draws on the theatre backdrop, the original masked hostess and the diamond patterns in [Lorenzi’s Arlequine costume design](https://www.metmuseum.org/art/collection/search/735969). No third-party character art is bundled. The slot uses the [official Spine PixiJS runtime](https://esotericsoftware.com/spine-pixi). The runtime notice is in [Spine-LICENSE.txt](../public/sprites/Spine-LICENSE.txt).

| Clip | Action | Timing |
| --- | --- | --- |
| vigil | Weight transfer, breathing, drifting curls and train | 8 s loop beneath other cues |
| blink | Independent upper lids cover the irises, hold briefly and reopen. The brows and painted tear stay fixed. | 231 ms on its own clock, including in Turbo |
| beckon | Palm lifts and closes around the drop, then reopens | 2.68 s, starting 2 s into the 16 s idle cycle |
| blood-moth | Dip, toss, follow the moth and catch it | 4.95 s, starting at 8 s or on request |
| blood-lash | Plant, draw back, clench, extend, point, recover | Cup at 4.6%, fist at 12.4%, unfurl at 24.6%, point at 33.9%, impact at 100% of the cast duration |
| encore | Raise the arm, laugh in three beats and settle | 1.6 s per visible win tier |

The 41-bone skeleton uses separate layers for the bodice, skirt, resting arm, forearm, hand, head, lids and mouth. Passing poses keep their speed. The planted boots, knees, pelvis and waist carry the change of weight. Hair and silk settle after the motion reverses.

The WebGL skeleton and Canvas beam sample the same animation frame. The muzzle follows the palm, knuckles and fingertips in sequence. Impact is clocked independently of render speed. The reel renderer owns the separate collision that updates the merge multiplier. No character code selects outcomes or delays a spin. Reduced motion holds a resting pose and keeps the contact callback.

See [the import guide](../artwork/Spine-import.md) for the four skeletons and their roles.

## Rebuilding from the slot directory

1. Run `npm run art` for the audience, butterfly, drop and symbol sheet. Run `npm run rig` to slice the original plates and generate the editor images, skeleton, atlas and WebP page.
2. Run `node tests/reliquary.mjs` to verify the new props and compare the paytable art with the butterfly setup pose. Run `node tests/arlequina.mjs` to sample all six clips through Spine Core and check the arm lengths, hand poses and mesh coordinates. Run `node tests/blink.mjs` to inspect ten frames and verify that both irises disappear and return.
3. Run `npm run rehearsal` to bundle the standalone page, then `node artwork/arlequina/poster.mjs` for the fallback still.
4. Run `npm run check` and `npm run build`. With the preview server running, use `node tests/idle.mjs`, `node tests/fusion.mjs` and `node tests/reactions.mjs` for browser coverage.


