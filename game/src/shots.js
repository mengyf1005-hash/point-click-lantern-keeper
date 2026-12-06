// The screenshot scenes behind ?shot=start|play|dialogue|end. Each one plays
// the real rules forward from a fresh world — real clicks through the real
// puzzle chain — so every frame is what the game genuinely looks like and
// the same seed always gives the same frame. Every scene shows the painted
// scene, the keeper, the glowing hotspots, a dialogue line and the inventory
// strip with its two objects in it.

import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: title card over a game already three steps in (key + lens found).
 * play: mid-puzzle, key found, note read, lens taken, the telescope
 *   waiting with its ring glowing.
 * dialogue: the ferryman just ashore, oil in hand, his own line showing.
 * end: the lamp lit — the win screen, oil spent, lens in the telescope.
 * Every scene shows the painted scene, the keeper, the glowing hotspots,
 * a dialogue line and the inventory strip with two objects in it.
 */
export function stageShot(name, world) {
  world.reset();
  const click = (id) => world.clickHotspot(id);
  // The new thread, played forward through the real rules: fit the lens,
  // find it fogged with sea mist, draw a bucket from the well, wipe the
  // glass clean, count the flashes, ring the bell that many times, let
  // the keeper listen — the ferry answers with the oil.
  function playNewThread() {
    click('telescope');
    click('telescope');
    click('well');
    click('telescope');
    click('telescope');
    for (let i = 0; i < world.state.signalFlashes; i += 1) click('bell');
    click('keeper');
  }
  if (name === 'play') {
    click('boat');
    click('door');
    world.readNote();
    click('chest');
    world.state.hovered = 'telescope';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dialogue') {
    click('boat');
    click('door');
    click('chest');
    playNewThread();
    world.talkToFerryman();
    world.state.hovered = 'ferryman';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    click('boat');
    click('door');
    click('chest');
    playNewThread();
    click('lamp');
    // The win shot keeps the lamp room's ring glowing over the lit lamp.
    world.state.hovered = 'lamp';
    return { screen: SCREEN_WIN };
  }
  // start (and any other name): the cover. Title card over a game where the
  // keeper's greeting is showing and both inventory objects are carried.
  click('boat');
  click('door');
  click('chest');
  world.talkToKeeper();
  world.state.dialogue = '“Evening, traveller. The lamp went dark at dusk, and no ship can find the bay without it.”';
  world.state.speaker = 'Old Maren';
  return { screen: SCREEN_TITLE };
}
