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
 * Order matters for the 1-5 keyboard shortcuts.
 */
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
];

/** The two inventory objects. The note is read, never carried. */
export const ITEMS = [
  { id: 'key', name: 'Brass Key', blurb: 'Warm from the sun. It fits the cottage door.' },
  { id: 'lens', name: 'Glass Lens', blurb: 'A flawless lens, wrapped in oilcloth.' },
];

/** What the keeper says, by how far the player has got. */
export const KEEPER_LINES = [
  '“Evening, traveller. The lamp went dark at dusk, and no ship can find the bay without it.”',
  '“A brass key! That opens my cottage door. The note inside will tell you where the lens is kept.”',
  '“You read the note — good. The chest by the steps holds the lens. Mind the wheel: turn it twice.”',
  '“The lens! Quick, carry it up to the lamp room. The tide is turning and the ships are close.”',
  '“Look at her shine! You lit the light, traveller. The bay is safe tonight.”',
];

export const NOTE_TEXT =
  '“Lens is in the chest by the steps. Turn the wheel twice, lift the lid slow. — M.”';

export const INTRO_LINE =
  '“The lamp is dark, and the ships are coming in. Find the key, read my note, and bring the lens home.”';

export const WIN_LINE = 'The light is back! Ships turn toward the bay as the beam sweeps the sea.';

export const DIALOGUE = {
  boatEmpty: 'Under the loose plank: a brass key, still warm from the sun.',
  boatDone: 'The rowboat is empty now, save for rope and the smell of salt.',
  doorLocked: 'Locked. The key must be somewhere near the water.',
  doorOpen: 'The key turns! Inside, pinned to the table: a torn note.',
  chestLocked: 'Locked fast. The note said something about a wheel…',
  chestOpen: 'The wheel turns twice — click — and the lid lifts. A glass lens, wrapped in oilcloth.',
  lampDark: 'The lamp room is dark and cold. It needs its glass lens.',
  lampLit: 'The lens slides home. The lamp catches, flares, and the beam wakes.',
};

/** The inventory strip: two slots, shown even when empty. */
export const INVENTORY = { x: 884, y: 626, w: 376, h: 78, slot: 78 };

/** The dialogue box along the bottom. */
export const DIALOGUE_BOX = { x: 20, y: 626, w: 844, h: 78 };
