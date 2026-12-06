# The Lantern Keeper

A point-and-click mystery on a cliff at dusk. The lighthouse lamp has gone
dark, and the ships are coming in. Find the key, read the keeper's note,
take the glass lens, fit it in the telescope, ring the signal bell true,
fetch the lamp oil from the ferryman — and light the lamp before the tide
turns.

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
- **Old Maren, the keeper** — click her to talk. She remembers what you
  have done, and her lines change as you progress. Ring the bell, then
  tell her to listen: she judges whether the count was true.

The inventory strip at the bottom holds your three objects: the **Brass
Key**, the **Glass Lens** (until it is fitted in the telescope) and the
**Lamp Oil**. The torn note is read, never carried — its words stay in
the dialogue box.

## Controls

- Mouse: hover to inspect, click to use or talk.
- Keys `1`–`8`: pick a hotspot (boat, door, chest, lamp, keeper,
  telescope, bell, ferryman).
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
4. Fit the lens into the brass telescope on the cliff, then look through
   it: the far light answers with a number of flashes.
5. Ring the signal bell exactly that many times. Ring too many and the
   count is lost — the keeper will say so, and you start the tolls again.
6. Tell the keeper to listen. A true count brings Tobin the ferryman
   ashore with a brass can of Lamp Oil.
7. Carry the oil up to the lamp room and light the lamp.

Along the way, shooting stars cross the sky now and then, and the gulls
scatter whenever the bell tolls. Solve it in as few clicks as you can —
the win screen counts them.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (layout, writing, hotspots), `random.js` (seeded sky),
  `audio.js` (synth sounds), `input.js` (mouse and keyboard),
  `world.js` (puzzle state), `render.js` (the painted scene),
  `shots.js` (screenshot scenes), `main.js` (boot and loop).
- `main.ts` — hands `game/` and `screenshots/` in with a dossier.
- `serve.ts` — a tiny local static server for development.
- `screenshots/` — four real renders of the game's own code.

`?seed=N` fixes the stars, gulls and waves. `?shot=start|play|dialogue|end`
(with `&seed=N`) stages that scene for a screenshot.

## License

MIT. The art, music, names and story are original, drawn and written for
this game.
