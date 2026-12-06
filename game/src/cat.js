// Bramble, the keeper's cat: a small orange tabby who roams the path by
// the cottage, follows the keeper once she has been fed, and knows where
// the keeper's lost keepsake is buried. She never leaves her patch of
// the cliff — she only walks it, back and forth, the way cats do — so
// her hotspot is the patch itself, and she is always somewhere inside
// it. Her waypoints are fixed, so two runs of the same seed show her in
// the same place at the same time, and no randomness is spent while she
// wanders.

/** Where the keepsake is buried, on the path by the telescope mound. */
export const CAT_DIG_SPOT = 380;

/** The patch of path Bramble walks, and the ground she walks it on. */
export const CAT_ROAM = { minX: 350, maxX: 460, y: 598 };

/** The sunny spots she wanders between, in the order she visits them. */
export const CAT_WAYPOINTS = [362, 428, 386, 448, 372, 436, 404];

/** How fast she walks: a stroll while wandering, a trot when leading. */
export const CAT_WALK_SPEED = 46;
export const CAT_LEAD_SPEED = 74;

/** What is said when the player meets Bramble, in each mood. */
export const CAT_LINES = {
  wary: 'A small orange cat winds around your ankles, mews once, and looks up at you with hungry green eyes. She has not eaten today.',
  hungry: '“That is Bramble, and she is hungry as a gull. A fish would win her over — and she knows this cliff better than I do, if she can be bothered to tell.”',
  fed: 'Bramble takes the fish in three quick bites, purring like a kettle, then rubs her head against your hand. A fed cat is a grateful cat.',
  leads: 'Bramble trots toward the cliff’s edge, looking back over her shoulder until you follow. She stops by the telescope mound and paws at the loose earth.',
  waiting: 'Bramble is still trotting toward the cliff’s edge, looking back to be sure you are following. Give her a moment — she knows the way.',
  digs: 'Bramble paws at the loose earth — and there it is: a small brass locket, the keeper’s keepsake, buried safe from the storms. She sits beside it, very pleased with herself.',
  delivers: '“Bramble! You clever, clever cat.” Old Maren kneels, laughing, and slips the little brass locket back into her pocket, where it belongs.',
  after: 'Bramble curls up in a sunny spot by the cottage steps and purrs, her work for the night done.',
};

/** A fresh cat: wary, on her patch, heading for her first sunny spot. */
export function createCat() {
  return {
    x: 400,
    y: CAT_ROAM.y,
    targetX: CAT_WAYPOINTS[0],
    waypoint: 0,
    mood: 'wary',
    facing: 1,
    tailPhase: 0,
  };
}

/** Put a cat back to the start of the night, wary and on her patch. */
export function resetCat(cat) {
  cat.x = 400;
  cat.y = CAT_ROAM.y;
  cat.targetX = CAT_WAYPOINTS[0];
  cat.waypoint = 0;
  cat.mood = 'wary';
  cat.facing = 1;
  cat.tailPhase = 0;
}

/**
 * Walk Bramble toward whatever she is after. A fed cat stays close to
 * the keeper's feet; a leading cat trots to the dig spot and waits
 * there, tail up, for the player to come and look. A wary or hungry
 * cat wanders between her sunny spots. She turns to face where she
 * is going, and her tail keeps its own slow time.
 */
export function updateCat(state, dt) {
  const cat = state.cat;
  cat.tailPhase += dt * 2.2;
  let target = cat.targetX;
  let speed = CAT_WALK_SPEED;
  if (cat.mood === 'leading') {
    target = CAT_DIG_SPOT;
    speed = CAT_LEAD_SPEED;
  } else if (cat.mood === 'fed' || cat.mood === 'found' || cat.mood === 'delivered') {
    target = 452;
  }
  const gap = target - cat.x;
  if (Math.abs(gap) < 4) {
    if (cat.mood === 'wary' || cat.mood === 'hungry') {
      cat.waypoint = (cat.waypoint + 1) % CAT_WAYPOINTS.length;
      cat.targetX = CAT_WAYPOINTS[cat.waypoint];
    }
    return;
  }
  const step = Math.sign(gap) * Math.min(Math.abs(gap), speed * dt);
  cat.x += step;
  cat.facing = gap > 0 ? 1 : -1;
}

/** Where Bramble's next sunny spot is, for tests that watch her walk. */
export function catNextWaypoint(cat) {
  return CAT_WAYPOINTS[cat.waypoint];
}
