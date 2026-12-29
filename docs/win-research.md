# Major wins and maximum payouts

## What the screenshots show

- **Hacksaw Gaming, Wanted Dead or a Wild.** In the [Big Win capture](https://d274lpn1cqr5ro.cloudfront.net/blog/wp-content/uploads/2021/10/Wild-West-Wins-in-New-Game-Wanted-Dead-or-a-Wild-Slot_special-image_03.png), a short title sits above very large outlined numerals. The darkened reels remain readable. [Mega and Super Mega captures](https://timelesstech.io/en/news/wanted-dead-or-wild-high-stakes-wild-west-adventure) add a large illustrated figure, radiating marks and flying debris. Super Mega uses two title lines. The [Epic still](https://static.casino.guru/pict/234512/wanted-dead-or-a-wild-big-win.png?imageDataId=280579&timestamp=1653476762000) uses a vivid green field behind the figure. The amount stays central and the bottom HUD remains visible.
- **Nolimit City, San Quentin 2.** A [studio screenshot](https://fan-cdn.nolimitcity.com/bigwin_screenshot_01f288d43f.jpeg) puts large yellow digits low in the center, beneath a group of faces. A [separate captured win](https://slotgods.co.uk/online-slots/san-quentin-2-death-row) shows a ways count under the amount and a separate running total at the bottom. The [studio’s Kitchen Drama retrospective](https://nolimitcity.com/posts/old-but-gold-2-the-kitchen-drama-series) describes giving different win levels their own thematic exclamations.

The large monetary figures in these stills have no leading plus. A still can capture a running count at any point. It cannot establish a threshold, animation duration, sequence of transitions or eventual award. I inspected stills only and did not retrieve or evaluate audio.

## Published timing and thresholds

The [Stake Math SDK defaults](https://github.com/StakeEngine/math-sdk/blob/main/src/config/config.py) and [Ways sample presentation settings](https://github.com/StakeEngine/web-sdk/blob/main/apps/ways/src/game/winLevelMap.ts) give a public example. The table aligns them by level. The two threshold columns use the math configuration’s input units.

| Sample level | Standard start | End of feature start | Configured presentation |
| --- | ---: | ---: | ---: |
| 6 · Big | 15 | 50 | 6 s |
| 7 · Super | 30 | 100 | 18 s |
| 8 · Mega | 50 | 500 | 20 s |
| 9 · Epic | 100 | 2,000 | 26 s |
| 10 · Max | cap | cap | 32 s |

These settings belong to SDK examples. They establish neither provider’s timing and give no reason to sum every duration on the way to Max.

## How the maximum is reached

| Path | Published mechanic |
| --- | --- |
| Accumulated round total | [Nolimit City’s Duck Hunters](https://nolimitcity.com/games/duck-hunters) grows position multipliers through repeated wins and carries them through free spins. The rules end the round at a payout ceiling of 30,000× base bet. |
| Distinct feature prize | [Nolimit City’s Home of the Brave](https://nolimitcity.com/games/home-of-the-brave) separates entry to a prize machine from its Yellow Cap maximum prize of 61,446×. |
| Conditional symbol | [Valkyrie’s Waylanders Forge](https://valkyriestudio.gg/game/waylanders-forge) awards 80,085× when its special maximum Wild connects with a symbol. |
| Named collection prize | [Stake’s rules for Valkyrie’s Odin’s Vault](https://stake.com/casino/games/valkyrie-odins-vault) identify a 500,000× maximum coin in a collection game. |

The rules describe possible routes. They do not establish the probability or RTP contribution of each route.

## Recommendations for Masque of Ink

Keep a single, stable amount throughout the count. Use a small title above, a brief explanation below and the cumulative total in its own position. Reserve a plus sign for additions such as extra spins. Escalate from darkened reels to original mask art and finally an ivory/red reversal. Keep the center clear of particles.

Use the book’s price-relative checkpoints as absolute count targets. Give a confirmed maximum priority even when an expensive purchase puts it below a normal tier. A skip should settle the current count exactly once. Test the longest currency string, Turbo and reduced motion. If a new maximum route is proposed, model its contribution against the existing weighted control before adding it to playable books.
