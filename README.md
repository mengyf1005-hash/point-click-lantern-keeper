# The Lantern Keeper

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/mengyf1005-hash/point-click-lantern-keeper/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/mengyf1005-hash/point-click-lantern-keeper/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A point-and-click mystery on a cliff at dusk. The lighthouse lamp has gone
dark, and the ships are coming in. Find the key, read the keeper's note,
take the glass lens, fit it in the telescope, ring the signal bell true,
fetch the lamp oil from the ferryman — and light the lamp before the tide
turns. Along the way, the keeper's cat Bramble is hungry, the old well
behind the cottage holds the only water that will wipe the sea mist off
the telescope glass, and the keeper's logbook records every discovery
in her own words.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=fbe6x747&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>

## The story

Old Maren has kept this light for forty years. Tonight the lamp went
dark at dusk, the lens was locked in the chest, and the oil ran out —
three small disasters, one after the other, the way trouble always
comes to a lighthouse.

Across the bay, the far light still blinks its signal: a slow count of
flashes that only the cliff-top telescope can read. The bell by the
jetty knows the answer — ring it true, and Tobin the ferryman rows in
with a brass can of oil, as he has done for every keeper before Maren.
Ring it wrong, and the gulls scatter, the count is lost, and the bay
stays dark a little longer.

There is no villain here, only a dark lamp and a long night. Light it,
and the ships come home.

## How to play

Serve the game and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Click the glowing hotspots. Hovering one shows its name; the cursor turns
into a pointer over anything that answers back.

- **Old rowboat** — something glints under the loose plank.
- **Cottage door** — locked. The key must be somewhere near the water.
- **Locked chest** — the note says something about a wheel.
- **Brass telescope** — on the cliff, its bracket empty. The lens fits here.
- **Signal bell** — on a post by the jetty. It calls the ferry, but only
  when rung exactly as many times as the far light flashes.
- **Lamp room** — the great lamp, dark. It needs its lens fitted and oil.
- **Tobin the ferryman** — he rows in once the bell rings true, bringing
  lamp oil. Talk to him once he is ashore.
- **Old well** — behind the cottage. The fitted lens fogs with sea mist,
  and only a bucket of clean well water wipes it clear.
- **Bramble the cat** — the keeper's orange tabby. She is hungry; a fish
  from the rowboat wins her over, and a fed cat leads the way to a
  buried keepsake the keeper lost long ago.
- **Old Maren, the keeper** — click her to talk. She remembers what you
  have done, and her lines change as you progress. Ring the bell, then
  tell her to listen: she judges whether the count was true.

The inventory strip at the bottom holds four pockets: the **Brass
Key**, the **Glass Lens** (until it is fitted in the telescope), the
**Lamp Oil**, and — for a little while, on their way somewhere else — a
**Silver Fish**, a **Bucket** of well water, or the keeper's **Brass
Locket**. The torn note is read, never carried — its words stay in
the dialogue box.

## Controls

- Mouse: hover to inspect, click to use or talk.
- Keys `1`–`8`: pick a hotspot (boat, door, chest, lamp, keeper,
  telescope, bell, ferryman). `9`: the well. `0`: Bramble the cat.
- `L`: open the keeper's logbook, which records every discovery in her
  own words. `←` / `→`: turn its pages. Clicking while it is open only
  closes it.
- `T`: talk to the keeper — she judges the bell, so her ear is one key
  away. `Enter` / `Space`: use the hovered hotspot, or talk to the keeper.
- `R`: restart. `M`: mute. Sound is WebAudio synthesis only; there are
  no audio files and the game makes no network requests. The bell toll and
  the ferry horn are synthesized too.

## The puzzle

1. Search the rowboat to find the Brass Key.
2. Unlock the cottage door with the key and read the torn note.
3. Open the chest by the lighthouse steps (the note says: turn the wheel
   twice) to take the Glass Lens.
4. Fit the lens into the brass telescope on the cliff. Dusk fogs the new
   glass with sea mist, so draw a bucket from the old well behind the
   cottage and wipe it clean before you look.
5. Look through the telescope: the far light answers with a number of
   flashes.
6. Ring the signal bell exactly that many times. Ring too many and the
   count is lost — the keeper will say so, and you start the tolls again.
7. Tell the keeper to listen. A true count brings Tobin the ferryman
   ashore with a brass can of Lamp Oil.
8. Carry the oil up to the lamp room and light the lamp.

On the side, Bramble the keeper's cat is hungry: search the rowboat a
second time for a fish, feed her, and she will lead you to a buried
keepsake the keeper lost — a small brass locket — and carry it home to
her herself. A music-box lullaby plays on the title and win screens,
the moon climbs higher as the story progresses, and fireflies dance by
the cottage at dusk.

Along the way, shooting stars cross the sky now and then, and the gulls
scatter whenever the bell tolls. Solve it in as few clicks as you can —
the win screen counts them.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (layout, writing, hotspots), `random.js` (seeded sky),
  `audio.js` (synth sounds), `input.js` (mouse and keyboard),
  `world.js` (puzzle state), `render.js` (the painted scene),
  `shots.js` (screenshot scenes), `main.js` (boot and loop),
  `cat.js` (Bramble the cat), `logbook.js` (the keeper's logbook),
  `melody.js` (the music-box tune), `sky.js` (drifting clouds, fireflies,
  the rising moon).
- `main.ts` — hands `game/` and `screenshots/` in with a dossier.
- `serve.ts` — a tiny local static server for development.
- `screenshots/` — four real renders of the game's own code.

`?seed=N` fixes the stars, gulls and waves. `?shot=start|play|dialogue|end`
(with `&seed=N`) stages that scene for a screenshot.

## License

MIT. The art, music, names and story are original, drawn and written for
this game.
