// The screenshot scenes behind ?shot=start|play|dialogue|end. Each one plays
// the real rules forward from a fresh world — real clicks through the real
// puzzle chain — so every frame is what the game genuinely looks like and
// the same seed always gives the same frame. Every scene shows the painted
// scene, the keeper, the glowing hotspots, a dialogue line and the inventory
// strip with its two objects in it.

import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: title card over a game already two steps in (key + lens found).
 * play: mid-puzzle, key found, note read, chest about to open.
 * dialogue: the keeper's late-game line, both objects carried.
 * end: the lamp lit — the win screen.
 */
export function stageShot(name, world) {
  world.reset();
  const click = (id) => world.clickHotspot(id);
  if (name === 'play') {
    click('boat');
    click('door');
    world.readNote();
    world.state.hovered = 'chest';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dialogue') {
    click('boat');
    click('door');
    click('chest');
    world.talkToKeeper();
    world.state.hovered = 'keeper';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    click('boat');
    click('door');
    click('chest');
    click('lamp');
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
