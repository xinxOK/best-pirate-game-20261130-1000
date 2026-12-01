# best-pirate-game-20261130-1000

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/xinxOK/best-pirate-game-20261130-1000/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/xinxOK/best-pirate-game-20261130-1000/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

Tide of the Black Gull: an original pirate game on a charted sea. You are the captain of the Black Gull, a black-sailed sloop hunting prizes under a living wind. Steer by the helm, mind the point of sail — running before the wind is fast, beating into it is slow — and fire broadsides along the dotted arc on the water. Hire crew to reload the guns faster, haul cargo aboard (it slows the ship but pays for every prize), sell it at Port Mercy, and keep the hull off the rocks while enemy sloops and brigs close in from the horizon.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Or open `game/index.html` from any static server — the game loads nothing over the network.

## Controls

- A / ← → helm — steer the Gull
- W / S trim the sails — full sail or shortened
- Mouse aims the broadside — the dotted arc on the water shows the fall of shot
- Click or Space fires a broadside
- 1 hire crew (25 gold, faster guns) · 2 repair the hull (20 gold) · 3 cargo note
- Enter set sail · R sail again after the Gull goes down

## How it plays

The sea is a chart: islands, rocks, floating cargo and a friendly port, all sailed over in any direction. The wind veers and gusts, so the fast line changes every minute. Enemy sails appear on the horizon and close to broadside range; sink one and its cargo spills into the sea. Gold buys crew and repairs; cargo sells at Port Mercy. The voyage ends when the hull gives out — the captain's log keeps the score, the gold and the prizes.

---

Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards
