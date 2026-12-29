# Masque of Ink · Release review

28 December 2026. This is a local readiness pass. No submission, distribution selection, marketing activity or change to wager probabilities was made.

## Evidence and decisions

- Red Comet's [six-week article](https://x.com/PlayRedComet/status/2123362102316351746) was available via its [public article mirror](https://api.fxtwitter.com/PlayRedComet/status/2123362102316351746). The [author's Reddit post](https://www.reddit.com/r/StakeEngine/comments/1y06aly/what_6_weeks_on_stake_engine_actually_paid_me/) links the same ID. The reported mobile crash, audio drift and changing reviewer feedback support small, measurable changes to one game. The title drip and eye glint use existing textures and stop while playing or when reduced motion is requested. Idle Pixi rendering is limited to 12 fps and active rendering to 60 fps. Short effects load before the score. No video or frame sequences were added.
- The [first CAPONE release](https://www.reddit.com/r/StakeEngine/comments/1xkbpir/my_first_engine_slot_built_in_3_days_passed_with/) and [developer diary](https://x.com/PlayRedComet/status/2116533379508146269) describe review failures around the real server's level list, decimals, social language, rules and replays. The demo now validates levels, honors the default and normalizes the resumed selection. A removed level remains the basis for settling that open round, then the next spin uses a valid level. Decimal presentation is shared across the interface. The demo server rejects unrepresentable prizes before charging.
- [Vinny’s Pawn portrait notes](https://www.reddit.com/r/StakeEngine/comments/1xsjqz3/what_we_learned_making_vinnys_pawn_work_in/) highlight reach, readable symbols and popups on narrow screens. The game keeps the main controls at the bottom in portrait. Long values scale with available space. The rules explain the left-to-right win method before the detailed feature notes, and the close control stays accessible when scrolling.
- The [post-launch comparison](https://www.reddit.com/r/StakeEngine/comments/1xh4dlz/stake_engine_devs_and_slot_studios_lets_compare/) reports substantial differences in early traffic between titles. There is no controlled evidence for changing RTP, buying traffic or promising a particular return. The [below-threshold feedback thread](https://www.reddit.com/r/StakeEngine/comments/1xqhukw/why_did_our_game_receive_a_rating_below_69/) contains subjective suggestions about giving players more control. No cosmetic choice was added that could imply influence over the result.

Old star-based visibility and revenue claims are time-sensitive, personal reports. Check the current [review criteria](https://studio.engine.io/docs/approval-guidelines/game-quality-rankings) and actual Studio terms before committing to a distribution route. Keep versioned builds, compare regressions, and avoid submitting a revision solely to chase a score.

## Local checks and limits

The [Engine self-check](https://studio.engine.io/docs-content/prompt.md) informed the following checks. Local auth uses the project's own demo contract. No live RGS credentials or production wallet were used.

| Area | Evidence |
| --- | --- |
| Outcome integrity | Compared every file in math/fixtures with the rollback archive. All were byte-identical. The [current report](../math/pace.md) covers all six modes, hit rate, recovery, pacing, weighted RTP and tail coverage. |
| Replay | Read-only GET. A 0.05 USD base amount returning 0.10× displayed $0.005. Two plays of the same recording and an invalid replay made no wallet calls. A feature at 1.25 SC displayed 80× and 100.00 SC. |
| Controls | A simulated 75-level list opened at the configured amount and stepped to the next valid level. Space with zero balance sent no play request. Checked cancellation and repeated feature activation separately. |
| Rendering | Headless Edge with desktop and phone viewports, including 400×225 and 425×812. The local build went from 7,187,010 to 6,183,039 bytes. These are build directory sizes, not first-load transfer or measured device memory. |

## Before actual release

1. Run full bonuses and replays with sound on a physical iPhone and Android. Check heat, WebGL recovery, foregrounding, audio latency and reduced motion on device.
2. Integrate the authorized RGS for ordinary sessions. Run Studio's Play Game with every intended bet template, operator restrictions, social configuration, actual replay URLs and supported locales. The local demo's social theme is a wording preview. Validate legally required text and branding with the operator.
3. Review the limited book pools, final strips, repetition, distribution terms, mobile tile and release permissions. Compare against the rollback version before submitting. No review score is guaranteed.
