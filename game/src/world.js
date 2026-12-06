// The game state and its one puzzle chain. Nothing here draws or listens:
// it only answers what a click means, so the same logic drives the live
// game and the screenshot scenes.
//
// Chain: rowboat -> Brass Key -> cottage door -> Torn Note -> chest ->
// Glass Lens -> telescope (fit the lens, count the far light's flashes)
// -> bell (ring exactly that many times, ask the keeper to listen) ->
// ferryman (brings Lamp Oil) -> lamp room -> the light is back. The
// keeper remembers every step, so her lines change as the player
// progresses, and she judges the bell's count when asked.

import { DIALOGUE, FERRYMAN_LINES, HINT_LINES, HOTSPOTS, INTRO_LINE, KEEPER_LINES, KEEPER_MEMORY, NOTE_TEXT, SIGNAL_MAX_FLASHES, SIGNAL_MIN_FLASHES, WIN_LINE, telescopeLookLine } from './config.js';
import { CAT_DIG_SPOT, CAT_LINES, createCat, resetCat, updateCat } from './cat.js';
import { logbookLatestPage, syncLogbook } from './logbook.js';
import { createSkyExtras, updateSkyExtras } from './sky.js';

/** Sound events the boot layer turns into audio. */
export const SFX_CLICK = 'click';
export const SFX_PICKUP = 'pickup';
export const SFX_LOCKED = 'locked';
export const SFX_DOOR = 'door';
export const SFX_PAGE = 'page';
export const SFX_FANFARE = 'fanfare';
export const SFX_BELL = 'bell';
export const SFX_HORN = 'horn';
export const SFX_GLASS = 'glass';
export const SFX_MEOW = 'meow';
export const SFX_PURR = 'purr';
export const SFX_SPLASH = 'splash';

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
  // The far light's signal for this world: how many flashes the telescope
  // will show, and so how many tolls the bell must answer with. Fixed per
  // seed, so one seed always asks for the same count.
  const signalFlashes = SIGNAL_MIN_FLASHES + Math.floor(random.next() * (SIGNAL_MAX_FLASHES - SIGNAL_MIN_FLASHES + 1));
  // The first shooting star is scheduled from the same seeded stream, so a
  // given seed's sky keeps the same shooting-star rhythm.
  const firstShootingAt = 9 + random.next() * 18;
  // The high clouds and fireflies come last from the seeded stream, so
  // the stars, gulls and signal drawn before them never change.
  const skyExtras = createSkyExtras(random);

  const state = {
    screen: 'title', // 'title' | 'play' | 'win'
    started: false,
    hasKey: false,
    noteRead: false,
    chestOpen: false,
    hasLens: false,
    lampLit: false,
    // The new thread: lens fitted in the telescope, signal counted, bell
    // rung, ferryman ashore with oil.
    lensFitted: false,
    signalSeen: false,
    signalFlashes,
    bellRings: 0,
    ferrymanHere: false,
    ferrymanTalks: 0,
    hasOil: false,
    // Sky life: a shooting star when one is crossing, and the gulls'
    // startle after a bell toll (seconds left of their panic).
    shooting: null,
    nextShooting: firstShootingAt,
    gullStartle: 0,
    bellSwing: 0,
    // Which progress stage the keeper last spoke about, so a second talk
    // at the same stage gets a line that remembers what has happened.
    lastKeeperProgress: -1,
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
    // The cat thread: Bramble the keeper's cat, her hunger, and the
    // keepsake she will lead the player to once she has been fed.
    cat: createCat(),
    hasFish: false,
    catFed: false,
    catLeading: false,
    keepsakeFound: false,
    hasKeepsake: false,
    keepsakeShown: false,
    // The well thread: the lens fogs with sea mist once it is fitted,
    // and only clean well water wipes it clear enough to count the
    // far light's flashes. The bucket is carried until it is used.
    hasBucket: false,
    lensFogged: false,
    lensClean: false,
    // The keeper's logbook: one page per discovery, in her own voice.
    logbook: [],
    logbookOpen: false,
    logbookPage: 0,
    // More sky: seeded drifting clouds and fireflies by the cottage.
    clouds: skyExtras.clouds,
    fireflies: skyExtras.fireflies,
  };

  function say(speaker, line) {
    state.speaker = speaker;
    state.dialogue = line;
    // Whatever was just said happened because something changed, so the
    // logbook files any page whose moment has come.
    syncLogbook(state);
  }

  function progress() {
    if (state.lampLit) return 7;
    if (state.hasOil) return 6;
    if (state.signalSeen) return 5;
    if (state.lensFitted) return 4;
    if (state.hasLens) return 3;
    if (state.noteRead) return 2;
    if (state.hasKey) return 1;
    return 0;
  }

  function talkToKeeper() {
    // The keeper remembers what has already happened, and she is the one
    // who judges the bell: ring first, then come and tell her to listen.
    // A true count calls the ferry; a short count gets her count back.
    if (state.lampLit) {
      say('Old Maren', KEEPER_LINES[7]);
      return { sfx: SFX_CLICK };
    }
    // A fogged lens comes before any other talk: the keeper will not
    // count flashes she cannot see, and she knows where the water is.
    if (state.lensFitted && state.lensFogged) {
      if (state.hasBucket) {
        say('Old Maren', KEEPER_MEMORY.bucketReady);
      } else {
        say('Old Maren', KEEPER_MEMORY.fogged);
      }
      return { sfx: SFX_CLICK };
    }
    if (state.signalSeen && state.bellRings > 0 && !state.ferrymanHere) {
      if (state.bellRings === state.signalFlashes) {
        state.ferrymanHere = true;
        state.hasOil = true;
        say('Ferryman Tobin', DIALOGUE.ferryArrives);
        return { sfx: SFX_HORN };
      }
      say('Old Maren', KEEPER_MEMORY.bellShort
        .replace('{n}', String(state.bellRings))
        .replace('{m}', String(state.signalFlashes)));
      return { sfx: SFX_CLICK };
    }
    // A second talk at the same stage: a line that remembers what the
    // player has already done, instead of the stage line twice.
    const stage = progress();
    if (stage === state.lastKeeperProgress) {
      if (stage === 4) {
        say('Old Maren', KEEPER_MEMORY.telescopeDone);
        return { sfx: SFX_CLICK };
      }
      if (stage === 6) {
        say('Old Maren', state.ferrymanTalks === 0 ? KEEPER_MEMORY.afterFerry : KEEPER_MEMORY.afterOil);
        return { sfx: SFX_CLICK };
      }
    }
    state.lastKeeperProgress = stage;
    say('Old Maren', KEEPER_LINES[stage]);
    return { sfx: SFX_CLICK };
  }

  /** The ferryman, once ashore, cycles through his lines. */
  function talkToFerryman() {
    if (!state.ferrymanHere) {
      say('You', DIALOGUE.ferryEmpty);
      return { sfx: SFX_CLICK };
    }
    const line = FERRYMAN_LINES[1 + (state.ferrymanTalks % (FERRYMAN_LINES.length - 1))];
    state.ferrymanTalks += 1;
    say('Ferryman Tobin', line);
    return { sfx: SFX_CLICK };
  }

  /** A click on empty water or sky: the keeper nudges the player toward
   * the next step, so a lost traveller is never left guessing. */
  function hint() {
    // A fogged lens has its own nudge: the well, not the telescope.
    if (state.lensFitted && state.lensFogged) {
      say('Old Maren', DIALOGUE.wellHint);
      return { sfx: SFX_CLICK };
    }
    say('Old Maren', HINT_LINES[progress()]);
    return { sfx: SFX_CLICK };
  }

  /** The old well behind the cottage: its bucket is only worth drawing
   * once the fitted lens has fogged with sea mist. Before that the
   * well waits; after the wipe, its work is done for the night. */
  function drawFromWell() {
    if (!state.lensFitted) {
      say('Old Maren', DIALOGUE.wellEarly);
      return { sfx: SFX_CLICK };
    }
    if (!state.lensFogged) {
      say('You', DIALOGUE.wellDone);
      return { sfx: SFX_CLICK };
    }
    if (state.hasBucket) {
      say('You', DIALOGUE.wellAgain);
      return { sfx: SFX_CLICK };
    }
    state.hasBucket = true;
    say('You', DIALOGUE.wellDraw);
    return { sfx: SFX_SPLASH, got: 'bucket' };
  }

  /** Bramble the cat, in the order she warms to a stranger: wary, then
   * hungry for a fish, then fed and grateful, then leading the way to
   * the buried keepsake, and at last carrying it home to the keeper
   * herself. Each visit moves her one step along. */
  function petTheCat() {
    if (!state.catFed) {
      if (state.hasFish) {
        state.hasFish = false;
        state.catFed = true;
        state.cat.mood = 'fed';
        say('You', CAT_LINES.fed);
        return { sfx: SFX_PURR, got: 'fed' };
      }
      if (state.cat.mood === 'wary') {
        state.cat.mood = 'hungry';
        say('You', CAT_LINES.wary);
        return { sfx: SFX_MEOW };
      }
      say('Old Maren', CAT_LINES.hungry);
      return { sfx: SFX_MEOW };
    }
    if (!state.catLeading) {
      state.catLeading = true;
      state.cat.mood = 'leading';
      say('You', CAT_LINES.leads);
      return { sfx: SFX_MEOW };
    }
    if (!state.keepsakeFound) {
      // She only digs once she has actually arrived at the loose earth:
      // until then she is still trotting, and the player should follow.
      if (Math.abs(state.cat.x - CAT_DIG_SPOT) >= 8) {
        say('You', CAT_LINES.waiting);
        return { sfx: SFX_MEOW };
      }
      state.keepsakeFound = true;
      state.hasKeepsake = true;
      state.cat.mood = 'found';
      say('You', CAT_LINES.digs);
      return { sfx: SFX_PICKUP, got: 'keepsake' };
    }
    if (state.hasKeepsake) {
      state.hasKeepsake = false;
      state.keepsakeShown = true;
      state.cat.mood = 'delivered';
      say('Old Maren', CAT_LINES.delivers);
      return { sfx: SFX_PAGE };
    }
    say('You', CAT_LINES.after);
    return { sfx: SFX_PURR };
  }

  function clickHotspot(id) {
    state.steps += 1;
    state.log.push(id);
    if (id === 'keeper') return talkToKeeper();
    if (id === 'boat') {
      if (state.hasKey) {
        // A second search of the rowboat finds what the tide left
        // behind: a small silver fish, meant for a hungry cat.
        if (!state.hasFish && !state.catFed) {
          state.hasFish = true;
          say('You', DIALOGUE.boatFish);
          return { sfx: SFX_PICKUP, got: 'fish' };
        }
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
    if (id === 'telescope') {
      if (state.lensFitted) {
        if (state.ferrymanHere) {
          say('You', DIALOGUE.telescopeAfterFerry);
          return { sfx: SFX_CLICK };
        }
        // The fitted lens fogs with sea mist at dusk: it must be wiped
        // with clean well water before the far light can be counted.
        if (state.lensFogged) {
          if (state.hasBucket) {
            state.hasBucket = false;
            state.lensFogged = false;
            state.lensClean = true;
            say('You', DIALOGUE.telescopeWipe);
            return { sfx: SFX_GLASS };
          }
          say('Old Maren', DIALOGUE.telescopeFogged);
          return { sfx: SFX_CLICK };
        }
        if (!state.signalSeen) {
          state.signalSeen = true;
          say('You', telescopeLookLine(state.signalFlashes));
          return { sfx: SFX_GLASS };
        }
        say('You', DIALOGUE.telescopeLookAgain);
        return { sfx: SFX_CLICK };
      }
      if (!state.hasLens) {
        say('Old Maren', DIALOGUE.telescopeNoLens);
        return { sfx: SFX_LOCKED };
      }
      state.lensFitted = true;
      // The glass fogs with sea mist the moment it is fitted at dusk.
      state.lensFogged = true;
      say('You', DIALOGUE.telescopeFit);
      return { sfx: SFX_GLASS };
    }
    if (id === 'bell') {
      if (state.ferrymanHere) {
        say('You', DIALOGUE.bellDone);
        return { sfx: SFX_CLICK };
      }
      if (!state.signalSeen) {
        say('Old Maren', DIALOGUE.bellBlind);
        return { sfx: SFX_LOCKED };
      }
      state.bellRings += 1;
      // Every toll startles the gulls and sets the bell swinging.
      state.gullStartle = 2.5;
      state.bellSwing = 1.2;
      if (state.bellRings > state.signalFlashes) {
        state.bellRings = 0;
        say('Old Maren', KEEPER_MEMORY.bellOver);
        return { sfx: SFX_BELL };
      }
      if (state.bellRings === state.signalFlashes) {
        say('You', KEEPER_MEMORY.bellComplete);
        return { sfx: SFX_BELL };
      }
      say('You', DIALOGUE.bellToll);
      return { sfx: SFX_BELL };
    }
    if (id === 'ferryman') return talkToFerryman();
    if (id === 'lamp') {
      if (state.lampLit) {
        say('Old Maren', KEEPER_LINES[7]);
        return { sfx: SFX_CLICK };
      }
      if (!state.lensFitted) {
        say('Old Maren', DIALOGUE.lampDark);
        return { sfx: SFX_LOCKED };
      }
      if (!state.hasOil) {
        say('Old Maren', DIALOGUE.lampNoOil);
        return { sfx: SFX_LOCKED };
      }
      state.lampLit = true;
      state.screen = 'win';
      say('Old Maren', DIALOGUE.lampLit);
      return { sfx: SFX_FANFARE, won: true };
    }
    if (id === 'well') return drawFromWell();
    if (id === 'cat') return petTheCat();
    return { sfx: SFX_CLICK };
  }

  return {
    state,
    progress,
    /** The hotspot under a logical point, or null. Lamp room is last: it is small and high.
     * The ferryman answers no click before he has rowed in. */
    hotspotAt(x, y) {
      for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
        const h = HOTSPOTS[i];
        if (h.id === 'ferryman' && !state.ferrymanHere) continue;
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
      }
      return null;
    },
    clickHotspot,
    talkToKeeper,
    talkToFerryman,
    hint,
    readNote() {
      if (!state.noteRead) return null;
      say('Old Maren', NOTE_TEXT);
      return { sfx: SFX_PAGE };
    },
    /** Open the keeper's logbook on its latest page, or close it. */
    toggleLogbook() {
      state.logbookOpen = !state.logbookOpen;
      if (state.logbookOpen) state.logbookPage = logbookLatestPage(state);
      return { sfx: SFX_PAGE };
    },
    /** Turn the logbook a page, staying inside the pages written so far. */
    turnLogbook(dir) {
      if (!state.logbookOpen) return null;
      const last = logbookLatestPage(state);
      state.logbookPage = Math.min(last, Math.max(0, state.logbookPage + dir));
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
      state.lensFitted = false;
      state.signalSeen = false;
      state.bellRings = 0;
      state.ferrymanHere = false;
      state.ferrymanTalks = 0;
      state.hasOil = false;
      state.hasFish = false;
      state.catFed = false;
      state.catLeading = false;
      state.keepsakeFound = false;
      state.hasKeepsake = false;
      state.keepsakeShown = false;
      state.hasBucket = false;
      state.lensFogged = false;
      state.lensClean = false;
      state.logbook = [];
      state.logbookOpen = false;
      state.logbookPage = 0;
      resetCat(state.cat);
      state.shooting = null;
      state.nextShooting = firstShootingAt;
      state.gullStartle = 0;
      state.bellSwing = 0;
      state.lastKeeperProgress = -1;
      state.steps = 0;
      state.time = 0;
      state.beamAngle = 0;
      state.hovered = null;
      state.log = [];
      say('Old Maren', INTRO_LINE);
    },
    /** Advance waves, gulls, the lamp beam, the bell's swing and the sky's
     * shooting stars. A startled gull flies three times as fast. */
    step(dt) {
      state.time += dt;
      // Bramble walks her patch, and the clouds and fireflies drift and blink.
      updateCat(state, dt);
      updateSkyExtras(state, dt);
      if (state.lampLit) state.beamAngle += dt * 0.5;
      if (state.gullStartle > 0) state.gullStartle = Math.max(0, state.gullStartle - dt);
      if (state.bellSwing > 0) state.bellSwing = Math.max(0, state.bellSwing - dt * 0.8);
      const gullBoost = state.gullStartle > 0 ? 3.2 : 1;
      for (const gull of state.gulls) {
        gull.x += gull.speed * gullBoost * dt;
        if (gull.x > 1300) gull.x = -40;
      }
      // Shooting stars: one crosses now and then, then another is due.
      if (!state.shooting && state.time >= state.nextShooting) {
        state.shooting = {
          x: random.range(240, 1040),
          y: random.range(40, 150),
          vx: -260,
          vy: 130,
          life: 1,
        };
        state.nextShooting = state.time + 18 + random.next() * 25;
      }
      if (state.shooting) {
        state.shooting.x += state.shooting.vx * dt;
        state.shooting.y += state.shooting.vy * dt;
        state.shooting.life -= dt * 0.9;
        if (state.shooting.life <= 0 || state.shooting.x < -20) state.shooting = null;
      }
    },
    inventory() {
      const items = [];
      if (state.hasKey) items.push('key');
      // The lens leaves the pocket once it is fitted in the telescope.
      if (state.hasLens && !state.lensFitted) items.push('lens');
      // The fish is carried only until Bramble eats it; the bucket only
      // until the glass is wiped; the locket only until it is home.
      if (state.hasFish) items.push('fish');
      if (state.hasBucket) items.push('bucket');
      if (state.hasOil) items.push('oil');
      if (state.hasKeepsake) items.push('keepsake');
      return items;
    },
    winLine: WIN_LINE,
  };
}
