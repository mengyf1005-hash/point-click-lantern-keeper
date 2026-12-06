// The game state and its one puzzle chain. Nothing here draws or listens:
// it only answers what a click means, so the same logic drives the live
// game and the screenshot scenes.
//
// Chain: rowboat -> Brass Key -> cottage door -> Torn Note -> chest ->
// Glass Lens -> lamp room -> the light is back. The keeper remembers
// every step, so her lines change as the player progresses.

import { DIALOGUE, HOTSPOTS, INTRO_LINE, KEEPER_LINES, NOTE_TEXT, WIN_LINE } from './config.js';

/** Sound events the boot layer turns into audio. */
export const SFX_CLICK = 'click';
export const SFX_PICKUP = 'pickup';
export const SFX_LOCKED = 'locked';
export const SFX_DOOR = 'door';
export const SFX_PAGE = 'page';
export const SFX_FANFARE = 'fanfare';

export function createWorld(seedRandom) {
  const random = seedRandom;
  // Deterministic dressing: stars and gulls are fixed per seed.
  const stars = [];
  for (let i = 0; i < 70; i += 1) {
    stars.push({ x: random.range(0, 1280), y: random.range(0, 300), r: random.range(0.6, 2.2), tw: random.range(0, 6.28) });
  }
  const gulls = [];
  for (let i = 0; i < 4; i += 1) {
    gulls.push({ x: random.range(80, 1200), y: random.range(60, 200), speed: random.range(12, 26), phase: random.range(0, 6.28) });
  }

  const state = {
    screen: 'title', // 'title' | 'play' | 'win'
    started: false,
    hasKey: false,
    noteRead: false,
    chestOpen: false,
    hasLens: false,
    lampLit: false,
    steps: 0,
    dialogue: INTRO_LINE,
    speaker: 'Old Maren',
    hovered: null,
    hoveredAt: 0,
    time: 0,
    beamAngle: 0,
    stars,
    gulls,
    log: [],
  };

  function say(speaker, line) {
    state.speaker = speaker;
    state.dialogue = line;
  }

  function progress() {
    if (state.lampLit) return 4;
    if (state.hasLens) return 3;
    if (state.noteRead) return 2;
    if (state.hasKey) return 1;
    return 0;
  }

  function talkToKeeper() {
    say('Old Maren', KEEPER_LINES[progress()]);
    return { sfx: SFX_CLICK };
  }

  function clickHotspot(id) {
    state.steps += 1;
    state.log.push(id);
    if (id === 'keeper') return talkToKeeper();
    if (id === 'boat') {
      if (state.hasKey) {
        say('You', DIALOGUE.boatDone);
        return { sfx: SFX_CLICK };
      }
      state.hasKey = true;
      say('You', DIALOGUE.boatEmpty);
      return { sfx: SFX_PICKUP, got: 'key' };
    }
    if (id === 'door') {
      if (state.noteRead) {
        say('Old Maren', '“The note is yours to keep. The lens is what matters now.”');
        return { sfx: SFX_CLICK };
      }
      if (!state.hasKey) {
        say('Old Maren', DIALOGUE.doorLocked);
        return { sfx: SFX_LOCKED };
      }
      state.noteRead = true;
      say('Old Maren', DIALOGUE.doorOpen);
      return { sfx: SFX_DOOR, got: 'note' };
    }
    if (id === 'chest') {
      if (state.hasLens) {
        say('You', 'The chest stands open, its oilcloth folded neatly inside.');
        return { sfx: SFX_CLICK };
      }
      if (!state.noteRead) {
        say('Old Maren', DIALOGUE.chestLocked);
        return { sfx: SFX_LOCKED };
      }
      state.chestOpen = true;
      state.hasLens = true;
      say('You', DIALOGUE.chestOpen);
      return { sfx: SFX_PICKUP, got: 'lens' };
    }
    if (id === 'lamp') {
      if (state.lampLit) {
        say('Old Maren', KEEPER_LINES[4]);
        return { sfx: SFX_CLICK };
      }
      if (!state.hasLens) {
        say('Old Maren', DIALOGUE.lampDark);
        return { sfx: SFX_LOCKED };
      }
      state.lampLit = true;
      state.screen = 'win';
      say('Old Maren', DIALOGUE.lampLit);
      return { sfx: SFX_FANFARE, won: true };
    }
    return { sfx: SFX_CLICK };
  }

  return {
    state,
    progress,
    /** The hotspot under a logical point, or null. Lamp room is last: it is small and high. */
    hotspotAt(x, y) {
      for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
        const h = HOTSPOTS[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
      }
      return null;
    },
    clickHotspot,
    talkToKeeper,
    readNote() {
      if (!state.noteRead) return null;
      say('Old Maren', NOTE_TEXT);
      return { sfx: SFX_PAGE };
    },
    start() {
      if (state.started) return;
      state.started = true;
      state.screen = 'play';
      say('Old Maren', INTRO_LINE);
    },
    reset() {
      state.screen = 'title';
      state.started = false;
      state.hasKey = false;
      state.noteRead = false;
      state.chestOpen = false;
      state.hasLens = false;
      state.lampLit = false;
      state.steps = 0;
      state.time = 0;
      state.beamAngle = 0;
      state.hovered = null;
      state.log = [];
      say('Old Maren', INTRO_LINE);
    },
    /** Advance waves, gulls and the lamp beam. */
    step(dt) {
      state.time += dt;
      if (state.lampLit) state.beamAngle += dt * 0.5;
      for (const gull of state.gulls) {
        gull.x += gull.speed * dt;
        if (gull.x > 1300) gull.x = -40;
      }
    },
    inventory() {
      const items = [];
      if (state.hasKey) items.push('key');
      if (state.hasLens) items.push('lens');
      return items;
    },
    winLine: WIN_LINE,
  };
}
