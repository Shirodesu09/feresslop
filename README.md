# Masque of Blood

Double-click **Play Masque of Blood.cmd** on Windows. The launcher selects Python 3.14 with `py -3.14` and opens http://127.0.0.1:5188. Keep the server window open while playing. The preview uses local demo credits.

## Try the animation controls

The chalice spills from the rim and splashes on its foot. Run `node tests/chalice.mjs` for sampled frames of the spill and landing. Reduced motion and the paytable use still art.

[Compare the four premium studies on the reels](http://127.0.0.1:5188/?premiums=study). Switch between **Original** and **New** while the board is idle. Play runs the same recorded 1.3× round for either design, without opening a wallet session. The ordinary demo still uses the original symbol set. See [the concept viewer](artwork/concepts/README.md) for the standalone animation controls and source files.

Tap the performer while the reels are idle to invite a blood moth. Tap again to call the moth back to her hand. The next spin takes priority immediately. Hover a symbol or focus it with the keyboard to animate it. Tapping also shows its details. The system's reduced-motion setting suppresses these idle effects.

In **Rules → Preview max win**, tap once during the count to show the final amount, then tap anywhere to close it. If the amount has already landed, a single tap closes the screen. **Continue** still works.

The reel symbols have liquid interiors. The surface responds to reel landings, inspections and wins. The butterfly uses four Spine wing joints and the liquid follows its moving wing gems. The masks have separate eye, jaw and cheek motion.

### Recorded reactions

Open a link with the local server running and press **Play**. Replays use recorded outcomes and leave the demo wallet untouched.

- [Two Scatters, no bonus](http://127.0.0.1:5188/?replay=true&mode=base&event=2541) and [two Scatters, late bonus](http://127.0.0.1:5188/?replay=true&mode=base&event=10405) start with the same Scatter positions. Watch the eye in her palm through the last reel.
- [Downward merge](http://127.0.0.1:5188/?replay=true&mode=base&event=1472) and [upward merge](http://127.0.0.1:5188/?replay=true&mode=feature&event=1483) show the cast reaching the loose mask, then the mask moving into the lock. The new multiplier appears at contact.
- [Two merges on one drop](http://127.0.0.1:5188/?replay=true&mode=base&event=807) and [a 16× merge](http://127.0.0.1:5188/?replay=true&mode=feature&event=3226) demonstrate the timing with several Wilds. Turn Turbo on before pressing Play for a faster version.
- [Big win](http://127.0.0.1:5188/?replay=true&mode=base&event=4170) shows the performer presenting the award. The Rules menu also has a maximum preview.

After loading, let the reels rest for ten seconds. Arlequina beckons, closes her hand around the blood drop and releases a moth. Hover the Wild to see its fangs. For the Regular and Super reveals, open the [Regular trigger](http://127.0.0.1:5188/?replay=true&mode=base&event=10) or [Super trigger](http://127.0.0.1:5188/?replay=true&mode=base&event=0) and choose Play.

See [the motion timeline](docs/performer-motion.md). Run `node tests/arlequina.mjs` in Node 24 to check the Spine poses, arm lengths and attachment changes. With the preview running, run `node tests/fusion.mjs`, `node tests/reactions.mjs`, `node tests/idle.mjs` and `node tests/count-skip.mjs` to check the reactions and controls in Edge.

## Share the math

The main demo uses [the current tables](math/main/fixtures/index.json). [Masque-of-Blood-Main-Tables.zip](Masque-of-Blood-Main-Tables.zip) contains the index and all twelve referenced files. See the [main build notes](math/main/README.md) and [SDK summary](math/main/stats_summary.json). The old Masque-of-Blood-Math.zip and math/fixtures are the original comparison set.

## Watch a win

Open **Rules → Watch full max round** to replay a recorded Feature Spin through its last reveal and crown. The replay neither charges nor credits the wallet. **Preview big win** and **Preview max win** jump straight to the award presentations. Skip win advances the current count. Tap anywhere on the completed maximum or choose Continue to close it.

In Rules, **Watch six-Wild Super** and **Watch three 16× Wilds** replay two other eligible maximum outcomes. These examples do not affect the wallet. [Win research](docs/win-research.md) covers the visual references and their limits.

## Demo controls

[Replay a recorded Feature Spin](http://127.0.0.1:5188/?replay=true&game=masque&version=1&mode=feature&event=43&amount=1250000&currency=XSC&social=true) or [inspect the social demo](http://127.0.0.1:5188/?social=true&currency=XGC). Replay uses a read-only event and offers Play Again. The replay URL amount uses millionths of a unit. The local demo closes zero returns immediately and settles open wins after playback.

Open **Rules → Preview two Scatters** to watch a recorded example without spending credits. Reels 2 and 4 stay locked. Reels 1, 3 and 5 shatter and refill one after another. The Moth and Chalice awards appear over their matching symbols. A third Scatter ends anticipation. Turbo shortens the sequence and reduced motion removes the delay.

The demo starts with unlimited virtual credits (∞). Prices and payouts remain visible. To test balance deductions and low funds instead, start the server with `python preview.py --finite`.

In **Rules**, choose **Preview big win** to watch a recorded base round’s staged count without placing a wager or changing the credited total. Choose **Wild guide** for a free, scripted walkthrough of the 1× → 2× → 4× → 8× → 16× merge and separate lock. It never places a wager. Tap an idle symbol for its role or paytable. During a count-up, click or tap anywhere to show the final amount. Tap anywhere again or press **Continue** to close a maximum win. Turbo shortens playback.

Open the round mask at the bottom right. Choose a mode in the full-screen menu, check the price, then press **Spin** to confirm. The first selection costs nothing. The next Spin buys that mode again at the displayed cost. Use the × beside the price or change your bet to return to base. Autoplay works in Base and Bonus Enhancer. Choose 0 to stay off, 10, 25, 50, 100, 250 or ∞. Finite runs show the total price. Infinite runs have no spending limit. Stop or Esc cancels the queue. A bonus, sticky respins, a return of at least 10× base or a connection failure also stops autoplay. Insufficient balance stops the run before another charge. Reloading a pending purchase replays its book and then clears the mode.

Sound starts on a player gesture and respects the saved mute preference. The score and effects are stored in public/audio. The page fades them out while hidden.

## Play rules

- Picture symbols rank Drowned Crown, Moth, Chalice, Key, then Heart, Spade, Club and Diamond. The porcelain mask is Wild, red eyes are Scatters and wax seals add blood.
- A base or enhanced sticky Wild starts a sequence. The 20× Feature Spin starts with two 2× Wilds. New Wilds earn another reveal up to eight total. A new Wild above or below a locked mask melts into it and doubles its multiplier. The source refills with a paying symbol before evaluation. An adjacent 16× takes precedence and makes the new mask stick separately. Otherwise, if both neighbors qualify, the upper one receives the merge. Wild increments add on each winning path. Nothing carries between paid rounds.
- Two eyes hold both of their reels for one retry. Every symbol on the remaining three reels breaks away before those reels refill in order. Three start Regular and four start Super. Buying Regular or Super reveals the corresponding Scatters on a nonpaying entry board. Each bonus starts with 10 free spins. Regular costs 100× and has sticky Wilds with no meter. Super costs 250×. Both open with a Wild. Only Super collects drops from Wild arrivals and Wax Seals. Three drops remove the lowest remaining symbol from subsequent boards, add two spins and summon a Wild on the following spin. The order is Diamond, Club and Spade. After these three removals the meter stops. Wilds persist until the bonus ends and can reach 16×. The 30,000× cap ends any mode immediately.
- Extreme costs 1,000× for one reveal with three 16× masks and the three lowest symbols removed.
- Regular and Super can land two Wilds on different reels in one free spin. Both settle before the award is scored. Each arrival adds one drop while Super's vial is active.

## Bonus and Extreme previews

Use the local replay links for [Regular](http://127.0.0.1:5188/?replay=true&mode=regular&event=1634), [Super with all removals](http://127.0.0.1:5188/?replay=true&mode=super&event=1207) and [Extreme at 500.4×](http://127.0.0.1:5188/?replay=true&mode=extreme&event=446). Press Play to hear the effects. Each replay reads a recorded event sequence with no wallet activity.

The mask's eye traces the recipient of a merge. At bonus entry the seal opens, the awarded spins and bonus rules arrive, then the blood wash reveals the bonus scene. The timing comes from the presentation layer and the values come from bonusStart. Reduced motion shows the seal without the traveling blood. The [seal illustration](artwork/seal-reveal.png) was created with the built-in imagegen tool using the [saved prompt](artwork/seal-prompt.md).

## Round presentation

The Python generator adds a nonpaying entryBoard to purchased bonusTrigger events. The entry uses a separate random stream to preserve the weighted payouts. The renderer reads winInfo.ways and total, plays the spinEnd and banish events, and presents a free-spin summary. Sticky respin totals stay under the grid unless they reach a major tier. Only winInfo contributes to book accounting. Amounts in a book are hundredths of the base bet.

The generator sets `finalWin.presentation` and includes a `steps` list for major results. Outside Extreme, Big Win, Mega Win and Epic Win start at 25×, 100× and 250× **the full cost of the round**. Extreme displays the total and full price at 500× base or above. Its Big, Mega and Epic thresholds are 3,000×, 5,000× and 10,000× base. The maximum of 30,000× the base bet overrides the last label. Each step carries an absolute target in the same units as the final award. The counter can fast-forward to the final value without skipping events. Ordinary hits display each symbol’s award and ways count directly over its winning positions. The Win meter carries the running total. A result below cost receives no profit fanfare.

The server supplies each activation value in finalWin.milestones. The running total already displayed determines the pace of subsequent reveals. From half the cap onward, the moving reels release individually and the progress indicator compares the amount already earned to the maximum. An identical prior total, moving reel set and motion preference give identical pacing regardless of the new board. A prior paid total carries into the last count.

## Scope and audit

The local Python wallet draws from 69,713 pre-generated books using positive integer weights. The server holds active rounds and virtual credits in memory. Reload to replay an interrupted book from its beginning. Restarting the server clears sessions. No real wagers or remote services are involved.

The original demo cycled 48 books per mode with uniform placeholder weights. Its base pool contained 12 free-spin bonuses, five paying zero. Of 48 Regular and 48 Super buys, respectively 18 and 17 paid zero.

The new offline sampler builds complete candidate books, excludes zero-paying free-spin features, and tilts their relative weights to fit payout budgets. No win is added during playback. A positive payout can still be far below the price of a buy. Feature Spin and Extreme can still pay zero. Every mode contains 20 different maximum grids. The high-paying paths use deliberately sampled and weighted stacks. This prototype uses sampled boards and correlated stacks, not finalized reel strips.

See [main results](math/main/results.json) for weighted metrics and 20 million seeded draws per mode. The simulations resample the finite lookup tables. Weighted RTP equals 96.60% for each mode. Rare cap awards can move finite samples well away from it.

Production work includes Stake SDK and RGS integration, final strips and outcome diversity review, independent math certification, jurisdiction controls, replay conformance and device performance testing. Do not submit the demo artifacts to Studio.

## Development

Use Python 3.14 and Node 24. Run these commands from the project root.

- `npm ci` installs the locked dependencies.
- `npm run art` encodes the original artwork as WebP for the browser.
- `python math/experiments/publish_main.py` builds the main demo from the frozen v3 set. Restart the server after changing books or the paytable. The older scripts directly in math/ operate on the original control.
- `python math/experiments/test_main.py` checks ticket parity, double arrivals and merge direction. `node tests/crown.mjs` checks all three previews against the main server.
- `python math/pricing.py` checks the selected prices, three matched alternatives and 20 million draws per configuration with NumPy.
- `node tests/controls.mjs` checks long presses, Turbo toggles and finite and infinite enhanced autoplay.
- `python math/audit.py` recalculates the exact table statistics and 12 million draws.
- `python math/test_math.py` checks aggregate ways, fresh-symbol filtering, cap arithmetic and the outcome files.
- `npm run check` runs Svelte and TypeScript diagnostics.
- `npm run build` refreshes the frontend in dist.
- `py -3.14 preview.py` serves the build on Windows. Use `npm start` if `python` already selects 3.14.
- `node tests/tease-timing.mjs` compares natural and purchased entries using identical Scatter positions. It also checks Turbo, reduced motion and Second Chance.
- `node tests/play.mjs` exercises the running demo in headless Edge and writes responsive and feature screenshots to tests.

- `node tests/purchase.mjs` checks the selection and repeat flow with a mock wallet.
- `node tests/presentation.mjs` replays complete precomputed rounds against a test wallet to check awards, triggers and the meter.

- `node tests/spin-count.mjs` checks the free-spin counter and the timing of respin announcements.
- `node tests/banishment.mjs` checks the three removals, sticky-only Regular and a five-reveal maximum.
- `node tests/preview.mjs` checks the three-stage win preview, skip and absence of wallet charges.
- `python math/pace.py` reruns the independent comparisons. `python math/tail_audit.py --save` verifies the count-up checkpoints and payout coverage.

## The masquerade theatre

The [stage artwork](artwork/stage-prompts.md) is encoded by stage-assets.mjs. Arlequina uses a Spine 4.3 skeleton with weighted meshes for her gown, head and glove. The beam travels from her closed fist to her extended fingertips as she casts. A shared clock drives the arm, splash and contact. The curve varies with destination, merge direction, multiplier and cast order. Spectators move independently behind balcony rails and chair backs. No character animation determines a result. Reduced motion keeps the pose still.

The original music and Foley are packaged under public/audio. Base uses velvet, the second visible Scatter switches to breath, Regular uses dance and Super uses court. Feature and Extreme keep the base track running between spins. Naturally triggered Blood Respins switch after the first Wild locks. A third Scatter sustains the tease until the remaining reels land. The organ plays once at bonus entry. The mix responds only to visible contacts and paid events. Run `node tests/audio.mjs` against the local game to verify the actual Web Audio loop transitions and mute recovery. The optional `artwork/score.py` editor takes the original session WAV folder as its argument. The game already includes the edited MP3 assets.

## Artwork

The new [title](artwork/masque-of-blood.png) uses this [imagegen prompt](artwork/brand-prompt.md). The original reel sheet is artwork/press-sheet.png. The four premiums come from [blood-premiums.png](artwork/blood-premiums.png), created with the built-in imagegen tool using the [recorded prompt](artwork/premium-prompt.md). The separate heart and wax seal are artwork/heart.svg and artwork/press-seal.svg. Adjust the sprite bounds in encode.mjs and rebuild with `npm run art` and `npm run build`. The round publisher button uses the mask as a temporary emblem in src/Purchase.svelte.

The four original [award emblems](artwork/awards-prompts.md) were produced with built-in imagegen. The two transparent sheets live in artwork/awards-0.png and artwork/awards-1.png. See [animation timeline](docs/animation_timeline.json) for the normal sequence.

## Review notes

See the [release review and remaining device checks](docs/release-pass.md).

The [review snapshot](docs/star-math.md) predates the rebalance. Use the [current weighted figures](math/main/results.json) for this build. [Control specification](docs/slot_ux_spec.json) covers the main states and interaction targets. Inspect the screenshots in tests at 1024×576, 800×450, 400×225 and 425×812. The small desktop popout uses compact pointer controls. Local tests do not establish Studio approval or production wallet compatibility.

