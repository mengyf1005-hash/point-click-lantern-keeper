// The Lantern Keeper — tuning, layout and writing in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const PALETTE = {
  skyTop: '#1c2450',
  skyMid: '#4a3a6e',
  skyLow: '#c96f4a',
  horizon: '#e8a06a',
  seaDeep: '#16324a',
  seaLight: '#2e6b7a',
  cliff: '#5d4a3a',
  cliffDark: '#463729',
  lighthouse: '#f2e8d5',
  lighthouseBand: '#b3402e',
  lampGlass: '#ffd76a',
  cottageWall: '#e8d9b0',
  cottageRoof: '#8a4a3a',
  wood: '#6b4a2f',
  woodDark: '#4a3220',
  boat: '#7a4a2e',
  keeperCoat: '#3a5a7a',
  keeperSkin: '#e8b98a',
  keeperBeard: '#e8e2d2',
  panel: '#141824',
  panelEdge: '#3a4358',
  text: '#f2efe4',
  muted: '#a8a89e',
  gold: '#f2c94c',
  hotspot: '#ffd76a',
  dialogueName: '#ffd76a',
};

/**
 * Every clickable thing in the scene, in logical coordinates.
 * The lamp room is the goal; the keeper is talked to, not collected.
 * Order matters for the 1-8 keyboard shortcuts: boat, door, chest, lamp,
 * keeper, telescope, bell, ferryman. The ferryman's ring only answers
 * once he has rowed in; until then his hotspot stays out of the way.
 */
// Keys 9 and 0 answer the well and the cat, which sit after the first eight.
export const HOTSPOTS = [
  {
    id: 'boat',
    label: 'Old rowboat',
    hint: 'Something glints under the loose plank.',
    x: 946, y: 540, w: 268, h: 80,
    icon: 'key',
  },
  {
    id: 'door',
    label: 'Cottage door',
    hint: 'The keeper’s cottage. The door is shut tight.',
    x: 176, y: 508, w: 96, h: 112,
    icon: 'door',
  },
  {
    id: 'chest',
    label: 'Locked chest',
    hint: 'A sea chest by the lighthouse steps. It rattles.',
    x: 792, y: 512, w: 138, h: 84,
    icon: 'chest',
  },
  {
    id: 'lamp',
    label: 'Lamp room',
    hint: 'The great lamp, dark. The coast is waiting for its light.',
    x: 952, y: 128, w: 128, h: 96,
    icon: 'lamp',
  },
  {
    id: 'keeper',
    label: 'Old Maren, the keeper',
    hint: 'The keeper knows this cliff better than anyone.',
    x: 486, y: 420, w: 120, h: 196,
    icon: 'keeper',
  },
  {
    id: 'telescope',
    label: 'Brass telescope',
    hint: 'A cliff-top telescope, its bracket empty where the lens should sit.',
    x: 348, y: 322, w: 124, h: 96,
    icon: 'telescope',
  },
  {
    id: 'bell',
    label: 'Signal bell',
    hint: 'A brass bell on a post by the jetty. It calls the ferry.',
    x: 856, y: 408, w: 56, h: 100,
    icon: 'bell',
  },
  {
    id: 'ferryman',
    label: 'Tobin the ferryman',
    hint: 'The ferryman, come ashore with his oil can.',
    x: 636, y: 468, w: 112, h: 152,
    icon: 'ferryman',
  },
  {
    id: 'well',
    label: 'Old well',
    hint: 'A stone well behind the cottage, its bucket hanging ready.',
    x: 30, y: 458, w: 92, h: 122,
    icon: 'well',
  },
  {
    id: 'cat',
    label: 'Bramble the cat',
    hint: 'The keeper’s cat, hungry and watchful. She knows the cliff’s secrets.',
    x: 330, y: 556, w: 140, h: 64,
    icon: 'cat',
  },
];

/** The three inventory objects. The note is read, never carried. The lens
 * leaves the pocket once it is fitted into the telescope; the oil arrives
 * with the ferryman and is spent lighting the lamp. */
// The fish, the bucket and the keepsake join the strip for a little while, each on its way somewhere else.
export const ITEMS = [
  { id: 'key', name: 'Brass Key', blurb: 'Warm from the sun. It fits the cottage door.' },
  { id: 'lens', name: 'Glass Lens', blurb: 'A flawless lens, wrapped in oilcloth.' },
  { id: 'oil', name: 'Lamp Oil', blurb: 'A brass can of lamp oil, warm from the ferry.' },
  { id: 'fish', name: 'Silver Fish', blurb: 'A small silver fish, fresh from the morning’s catch.' },
  { id: 'bucket', name: 'Bucket', blurb: 'A wooden bucket, brimming with cold well water.' },
  { id: 'keepsake', name: 'Brass Locket', blurb: 'The keeper’s little brass locket, buried safe and sound.' },
];

/** What the keeper says, by how far the player has got. */
export const KEEPER_LINES = [
  '“Evening, traveller. The lamp went dark at dusk, and no ship can find the bay without it.”',
  '“A brass key! That opens my cottage door. The note inside will tell you where the lens is kept.”',
  '“You read the note — good. The chest by the steps holds the lens. Mind the wheel: turn it twice.”',
  '“The lens! Fit it into the telescope on the cliff — the far light will answer with its flashes, and the flashes are the bell’s orders.”',
  '“The glass is in. Look through it, traveller, and count the flashes slow — the bell must answer the same number.”',
  '“You counted them? Good. Ring the bell that many times — no more, no less — then come tell me, and I will listen for the ferry.”',
  '“Lamp oil! Tobin never fails a true count. Now light the lamp — the ships are waiting on us.”',
  '“Look at her shine! You lit the light, traveller. The bay is safe tonight.”',
];

/** What the ferryman says when he is talked to. He cycles through them,
 * starting after his arrival line, which the game speaks for him. */
export const FERRYMAN_LINES = [
  '“Evening, keeper. Evening, traveller. A true count on the bell, so here I am — and the oil with me.”',
  '“Forty years I have rowed this bay, and I have never once missed a bell that rang true.”',
  '“The lamp is thirsty work, friend. Mind the oil — spill it and the gulls will laugh at us both.”',
  '“When the light is back I will row out to the ships and tell them the bay is open again.”',
];

/** Lines the keeper keeps for things she has already seen the player do:
 * the bell miscounted, the ferry called, the oil in hand. `{n}` and `{m}`
 * are counts the game fills in. */
export const KEEPER_MEMORY = {
  bellOver: '“Too many! The bell has lost the count. Breathe, traveller — begin the tolls again, one by one.”',
  bellShort: '“That is {n} so far — and the far light blinked {m}. Not yet: ring it {m} times in all, then come back to me.”',
  bellComplete: '“The bell’s call is complete. Now, quiet — let me listen for the ferry’s horn.”',
  afterFerry: '“Tobin brought the oil himself. He only rows for a bell that rings true.”',
  afterOil: '“Oil in hand, and Tobin ashore — this is the closest the bay has been to light in a week.”',
  telescopeDone: '“The telescope remembers the far light. Count slow, traveller — the flashes do not hurry.”',
  fogged: '“Sea mist on the glass — it happens every dusk. Draw a bucket from the well behind the cottage and wipe it clean, then look through it again.”',
  bucketReady: '“You have the water — good. Now wipe the glass clean and look through it. The far light will not wait all night.”',
};

/** What the keeper says when the player clicks empty water or sky: a nudge
 * toward the next step, so nobody gets stuck staring at the moon. One
 * line per progress stage, in the same order as KEEPER_LINES. */
export const HINT_LINES = [
  '“Start with the rowboat — something glints under the loose plank.”',
  '“The key opens my cottage door. The note inside will tell you where the lens is kept.”',
  '“The note says the chest by the steps holds the lens. Mind the wheel: turn it twice.”',
  '“The lens goes in the telescope on the cliff. Fit it, then look through the glass.”',
  '“Look through the telescope and count the flashes — the bell must answer the same number.”',
  '“Ring the bell that many times, then come tell me to listen for the ferry.”',
  '“The oil is in hand. Carry it up to the lamp room and light the lamp.”',
  '“The light is back, traveller. The bay is safe tonight.”',
];

/** How many flashes the far light may give, and how the telescope counts
 * them. The count is fixed when the world is made, so one seed always
 * asks for the same number of tolls. */
export const SIGNAL_MIN_FLASHES = 2;
export const SIGNAL_MAX_FLASHES = 5;

export const NOTE_TEXT =
  '“Lens is in the chest by the steps. Turn the wheel twice, lift the lid slow. — M.”';

export const INTRO_LINE =
  '“The lamp is dark, and the ships are coming in. Find the key, read my note, fit the lens — and mind the bell, for the ferry only answers a true count.”';

export const WIN_LINE = 'The light is back! Ships turn toward the bay as the beam sweeps the sea.';

export const DIALOGUE = {
  boatEmpty: 'Under the loose plank: a brass key, still warm from the sun.',
  boatDone: 'The rowboat is empty now, save for rope and the smell of salt.',
  doorLocked: 'Locked. The key must be somewhere near the water.',
  doorOpen: 'The key turns! Inside, pinned to the table: a torn note.',
  chestLocked: 'Locked fast. The note said something about a wheel…',
  chestOpen: 'The wheel turns twice — click — and the lid lifts. A glass lens, wrapped in oilcloth.',
  lampDark: 'The lamp room is dark and cold. It needs its glass lens fitted in the telescope first.',
  lampNoOil: 'The lens is set and the glass is true, but the lamp is dry. It needs oil — and only the ferry brings oil.',
  lampLit: 'The oil catches, the lens flares, and the beam wakes — the light is back!',
  telescopeNoLens: 'The telescope stands empty, its brass bracket waiting for glass. The lens must go in here first.',
  telescopeFit: 'The lens slides into the telescope bracket with a soft click. The far light waits beyond the glass.',
  telescopeLookAgain: 'The far light blinks again, patient as ever — the same count as before. The bell must match it.',
  telescopeAfterFerry: 'The glass shows the far light still blinking, patient as ever. The ferry has already answered — no more counting needed.',
  bellBlind: 'The bell hangs silent. The keeper says to look through the telescope first — the flashes tell you how many tolls.',
  bellToll: 'The bell tolls, deep and slow, and the gulls scatter from the cliff.',
  bellTooMany: 'The bell tolls once too often — the note dies flat, and the count is lost. The keeper shakes her head.',
  bellDone: 'The bell has done its work. The ferry is already here.',
  ferryEmpty: 'The jetty stands empty, the water flat and waiting. No ferry yet — the bell has not called it.',
  ferryArrives: 'A horn sounds across the water! The ferry draws in, and Tobin steps ashore with a brass can of lamp oil.',
  boatFish: 'Under the loose plank, tucked where the key had been: a small silver fish, fresh from the morning’s catch. Bramble will want this.',
  wellEarly: 'The old well stands quiet behind the cottage, its bucket hanging ready. There is no call for water yet — the glass is still dry.',
  wellDraw: 'You lower the bucket and draw it up, brimming and cold. The sea mist will not stand against clean well water.',
  wellAgain: 'The bucket is already in your hand, sloshing gently. One bucket is all the glass needs.',
  wellDone: 'The well rope sways, empty. Its work is done for tonight.',
  telescopeFogged: 'The glass is fogged with sea mist — the far light is only a smudge. The keeper says to draw a bucket from the well and wipe it clean.',
  telescopeWipe: 'You wipe the glass with clean well water, and the far light snaps into focus, sharp as a star. Now it can be counted.',
  wellHint: '“The telescope glass is fogged — draw a bucket from the well behind the cottage and wipe it clean, then look again.”',
};

/** The telescope's answer, with the count written out as a number so the
 * player can count the tolls against it. */
export function telescopeLookLine(flashes) {
  return `Through the glass the far light answers: ${flashes} flashes, slow and steady — ${flashes} tolls will call the ferry.`;
}

/** The inventory strip: two slots, shown even when empty. */
export const INVENTORY = { x: 852, y: 626, w: 408, h: 78, slot: 130 };

/** The dialogue box along the bottom. It stops short of the inventory strip. */
export const DIALOGUE_BOX = { x: 20, y: 626, w: 820, h: 78 };
