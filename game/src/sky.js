// More life in the sky: a second layer of drifting clouds above the
// ones the painter already draws, fireflies blinking by the cottage
// once the evening deepens, and a moon that climbs a little higher
// with every step of the story — low over the bay at dusk, high above
// the cliff by the time the lamp is lit. Clouds and fireflies are
// placed by the seeded random generator when the world is made, so
// one seed always shows the same sky; after that they only drift and
// blink with time, and no randomness is spent while they move.

/** How many clouds in the high layer, and how many fireflies. */
export const DRIFT_CLOUD_COUNT = 5;
export const FIREFLY_COUNT = 12;

/** The patch of ground the fireflies dance over, by the cottage. */
export const FIREFLY_FIELD = { x: 90, y: 480, w: 240, h: 120 };

/**
 * The seven milestones the moon climbs past: key, note, lens, glass,
 * signal, ferry, lamp. Each one lifts the moon a little higher over
 * the bay.
 */
export function moonStage(state) {
  let stage = 0;
  if (state.hasKey) stage += 1;
  if (state.noteRead) stage += 1;
  if (state.hasLens) stage += 1;
  if (state.lensFitted) stage += 1;
  if (state.signalSeen) stage += 1;
  if (state.ferrymanHere) stage += 1;
  if (state.lampLit) stage += 1;
  return stage;
}

/**
 * Where the moon hangs tonight. It starts low over the bay at dusk
 * and rises sixteen pixels to the right and seven pixels up for every
 * milestone, so by the win it stands high above the cliff.
 */
export function moonPosition(state) {
  const stage = moonStage(state);
  return { x: 150 + stage * 16, y: 96 - stage * 7 };
}

/** Place the high clouds and the fireflies for one seeded sky. */
export function createSkyExtras(random) {
  const clouds = [];
  for (let i = 0; i < DRIFT_CLOUD_COUNT; i += 1) {
    clouds.push({
      x: random.range(0, 1280),
      y: random.range(36, 240),
      speed: random.range(4, 11),
      scale: random.range(0.7, 1.35),
      alpha: random.range(0.1, 0.22),
    });
  }
  const fireflies = [];
  for (let i = 0; i < FIREFLY_COUNT; i += 1) {
    const bx = random.range(FIREFLY_FIELD.x, FIREFLY_FIELD.x + FIREFLY_FIELD.w);
    const by = random.range(FIREFLY_FIELD.y, FIREFLY_FIELD.y + FIREFLY_FIELD.h);
    fireflies.push({
      bx,
      by,
      x: bx,
      y: by,
      phase: random.range(0, 6.28),
      speed: random.range(0.8, 2.1),
      size: random.range(1.4, 2.6),
    });
  }
  return { clouds, fireflies };
}

/**
 * Let the sky move: clouds drift to the right and come back around
 * from the left when they have crossed the whole field, and fireflies
 * wander in small circles around their home spots, blinking as they
 * go. Nothing here spends randomness — the motion is only time.
 */
export function updateSkyExtras(state, dt) {
  for (const cloud of state.clouds) {
    cloud.x += cloud.speed * dt;
    // A cloud is wider than it looks — it only leaves once its whole
    // puff has crossed, and only comes back once it is fully off the
    // left edge, so it never pops in or out half-drawn.
    if (cloud.x > 1520) cloud.x = -260;
  }
  for (const fly of state.fireflies) {
    fly.phase += dt * fly.speed;
    fly.x = fly.bx + Math.sin(fly.phase * 0.9) * 7;
    fly.y = fly.by + Math.cos(fly.phase * 1.3) * 5;
  }
}

/** How bright one firefly glows right now, between a dim ember and a flare. */
export function fireflyGlow(fly, time) {
  const blink = Math.abs(Math.sin(time * fly.speed + fly.phase));
  return 0.2 + 0.75 * blink * blink;
}
