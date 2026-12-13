# makefun-fishing-game

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yuw-io/makefun-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yuw-io/makefun-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Tideledger** — you keep the harbour ledger, and the harbour fee is 600 coins a day.
Fish dawn to dark across three painted spots (Dawn Pier, Reed Bank, Deep Reef), write
every catch in the book, and settle the day before dark. Twelve species with their own
spots, hours, depths and tastes; five baits, four rods, three lines in the tackle shop;
a fish journal that fills as you go.

## How to play

- **Hold** mouse / SPACE to charge a cast, **release** in the gold for a perfect cast.
- Watch the bobber: nibbles tease, the plunge is the bite — **click / SPACE** to hook.
- **Hold** to reel, **release** through the surge. Keep line tension in the green:
  slack lets it shake free, strain snaps the line.
- **1 / 2 / 3** travel between spots (25 minutes), **Tab** cycles bait, **X** reels in.
- **B** tackle shop, **L** fish journal, **P** pause, **M** mute.
- Dawn and dusk bite best; some fish only feed at night, deep, on a glow grub.
- The day ends at 22:00 with the ledger closed and graded. Gear, coins and the
  journal carry over to the next day.

All art is original generated illustration, cut out and composited in canvas;
every sound is synthesised with WebAudio. No network requests, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8419
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

Hand in / verify the dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
