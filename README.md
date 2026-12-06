# The Lantern Keeper

A point-and-click mystery on a cliff at dusk. The lighthouse lamp has gone
dark, and the ships are coming in. Find the key, read the keeper's note,
take the glass lens — and light the lamp before the tide turns.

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
- **Lamp room** — the great lamp, dark. It needs its glass lens.
- **Old Maren, the keeper** — click her to talk. She remembers what you
  have done, and her lines change as you progress.

The inventory strip at the bottom holds your two objects: the **Brass Key**
and the **Glass Lens**. The torn note is read, never carried — its words
stay in the dialogue box.

## Controls

- Mouse: hover to inspect, click to use or talk.
- Keys `1`–`5`: pick a hotspot (boat, door, chest, lamp, keeper).
- `Enter` / `Space`: use the hovered hotspot, or talk to the keeper.
- `R`: restart. `M`: mute. Sound is WebAudio synthesis only; there are
  no audio files and the game makes no network requests.

## The puzzle

1. Search the rowboat to find the Brass Key.
2. Unlock the cottage door with the key and read the torn note.
3. Open the chest by the lighthouse steps (the note says: turn the wheel
   twice) to take the Glass Lens.
4. Carry the lens up to the lamp room and light the lamp.

Solve it in as few clicks as you can — the win screen counts them.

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
