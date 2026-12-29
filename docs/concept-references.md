# Concept research

Valkyrie Studio, Nolimit City and [Shady Lady](https://stake.com/casino/group/shady-lady) are providers. *Duck Hunters* is a Nolimit City title. The references below distinguish published rules and reported play volume from design interpretations.

## What is popular, and where?

Stake ranked *Waylanders Forge* second in its exclusive games by wager count in [September 2026](https://stake.com/blog/september-casino-sports-betting-highlights-stats) and first in [October 2026](https://stake.com/blog/october-casino-sports-betting-highlights-stats) with 80.6 million bets. The October report also records 54.8 million launch bets for Valkyrie’s horror-themed *Altar of Souls*. The brightly themed *Hooked* led [November’s new games](https://stake.com/blog/november-casino-sports-betting-highlights-stats).

Those are operator-reported bets. A single person can place many. The reports do not measure unique players, repeat visits, player satisfaction or the impact of any individual feature. I found no comparable evidence establishing a worldwide ranking for *Duck Hunters* or Shady Lady’s games.

## Mechanics and design tradeoffs

| Published example | Design inference | Risk to address |
| --- | --- | --- |
| In [Waylanders Forge](https://valkyriestudio.gg/game/waylanders-forge), a hammer strike introduces an effect such as a shower of Wilds. [Altar of Souls](https://stake.com/blog/october-casino-sports-betting-highlights-stats) connects collected souls to multiplier progress. | Tie one unmistakable gesture to a real state change. Show the source, destination and new value. | Replaying a long spectacle for every small increment obscures the result. |
| [Duck Hunters](https://nolimitcity.com/games/duck-hunters) removes wins of eight or more matching symbols anywhere. Multipliers stay on vacated positions and can grow on subsequent drops. Higher bonus tiers bring more upgrades to the same rules. | Keep one visible element stationary as other pieces move. Let an upgrade change a rule players have already seen. | Too many per-cell values compete with the symbols. Distinguish a marked space from a held piece. |
| In [Dead, Dead or Deader](https://nolimitcity.com/posts/dead-dead-or-deader-now-live), moving a stacked Wild raises its value, then it remains through a respin. | Make movement explain the increment. A persistent silhouette can teach the next spin without a modal. | Repetitive respins slow the round. Show why the sequence continues and when it ends. |
| In [Shady Lady’s interview about Devil’s Finger](https://www.olbg.com/slots/articles/marla-singer), the studio explains that a blocking object also builds a column multiplier. Its paid Highlight Reels mode selects and orders outcomes from a batch. | One object carrying both a cost and a potential benefit gives a feature a memorable identity. | Blocked space and accumulated value must both be legible. A curated sequence cannot represent normal hit frequency. |

**Original concept test.** After one ordinary activation with sound off, a viewer should be able to point to what moved, what stayed, what changed in value and why another reveal is happening. Introduce a single new rule in the bonus and test it on the same board before adding more modifiers.

**Evidence limits.** These are descriptions from public rules, an interview and operator reports. No reference audio was retrieved or evaluated, and no frame timing was measured. The [Duck Hunters release post](https://nolimitcity.com/posts/duck-hunters-now-live) and current game page disagree about the lowest tier’s starting spin count. Only the shared progression is used here. The examples provide no validated math for a new title.
