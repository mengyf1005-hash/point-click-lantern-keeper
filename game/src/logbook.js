// The keeper's logbook: one page per discovery, written in Old Maren's
// own voice, in the order the night unfolds. Pages appear as the player
// finds things — never before — so the logbook is a record of the night
// as it actually happened, not a list of what to do next. The game
// calls syncLogbook whenever anything is said, and the sync only adds
// pages whose moment has come, so a page can never be written twice and
// the order is always the story's order, whatever order the player
// wandered in.

/**
 * Every page, in the story's order. `when` reads the world and says
 * whether the page's moment has come; `text` may be a function of the
 * world, for the page that has to name the far light's count.
 */
export const LOGBOOK_ORDER = [
  {
    id: 'key',
    when: (s) => s.hasKey,
    title: 'The Brass Key',
    text: 'The traveller found my brass key beneath the rowboat’s loose plank, still warm from the sun. It opens the cottage door, and the door has not been opened in a week.',
  },
  {
    id: 'fish',
    when: (s) => s.hasFish || s.catFed,
    title: 'A Fish for Bramble',
    text: 'Under the same plank, tucked where the key had been: a small silver fish, fresh from the morning’s catch. Bramble has been hungry all day, and a hungry cat knows more than she tells.',
  },
  {
    id: 'note',
    when: (s) => s.noteRead,
    title: 'The Torn Note',
    text: 'Pinned to the cottage table, in my own hand: the lens is in the chest by the steps, and the wheel turns twice. I wrote it the night the lamp went dark, in case I forgot.',
  },
  {
    id: 'lens',
    when: (s) => s.hasLens,
    title: 'The Glass Lens',
    text: 'The chest gave up its lens, wrapped in oilcloth and flawless as the day it was ground. A lens is no good in a chest — it belongs in the telescope, looking out to sea.',
  },
  {
    id: 'fit',
    when: (s) => s.lensFitted,
    title: 'The Lens, Fitted',
    text: 'The glass slid into the telescope bracket with a soft click, the way it used to when I was young. The far light waits beyond it, patient as ever.',
  },
  {
    id: 'fog',
    when: (s) => s.lensFogged || s.lensClean,
    title: 'Sea Mist on the Glass',
    text: 'Dusk fogged the new glass before we could count a single flash. The mist comes off the water every evening, and only clean well water will wipe it away.',
  },
  {
    id: 'bucket',
    when: (s) => s.hasBucket || s.lensClean,
    title: 'Water from the Well',
    text: 'The traveller drew a bucket from the old well behind the cottage, brimming and cold. Well water has washed this glass for forty years, and it has never failed yet.',
  },
  {
    id: 'wipe',
    when: (s) => s.lensClean,
    title: 'The Glass, Wiped Clear',
    text: 'One wipe, and the far light snapped into focus, sharp as a star. Now we can count its flashes — and the bell can answer them.',
  },
  {
    id: 'signal',
    when: (s) => s.signalSeen,
    title: 'The Far Light’s Count',
    text: (s) => `The far light answered through the glass: ${s.signalFlashes} flashes, slow and steady. ${s.signalFlashes} tolls on the bell will call the ferry — no more, no less.`,
  },
  {
    id: 'bell',
    when: (s) => s.signalSeen && s.bellRings === s.signalFlashes,
    title: 'The Bell, Rung True',
    text: 'The bell tolled the true count, deep and slow, and the gulls scattered from the cliff. Now I only have to listen for the ferry’s horn.',
  },
  {
    id: 'ferry',
    when: (s) => s.ferrymanHere,
    title: 'The Ferry Answers',
    text: 'A horn sounded across the water, and Tobin rowed in with his oil can, forty years to the day since he first answered my bell. He never misses a bell that rings true.',
  },
  {
    id: 'oil',
    when: (s) => s.hasOil,
    title: 'Lamp Oil',
    text: 'A brass can of lamp oil, warm from the ferry. The lamp has been thirsty for a week — tonight, at last, it will drink.',
  },
  {
    id: 'lamp',
    when: (s) => s.lampLit,
    title: 'The Light Is Back',
    text: 'The oil caught, the lens flared, and the beam woke and swept the sea. The ships are turning toward the bay, and the bay is safe tonight.',
  },
  {
    id: 'catfed',
    when: (s) => s.catFed,
    title: 'Bramble Eats',
    text: 'The traveller gave Bramble the fish, and she ate it in three bites, purring like a kettle. A fed cat is a grateful cat — and a grateful cat keeps her promises.',
  },
  {
    id: 'leading',
    when: (s) => s.catLeading,
    title: 'Bramble Leads the Way',
    text: 'Bramble trotted off toward the cliff’s edge, looking back over her shoulder until we followed. She has something to show us, and cats do not lead the way for nothing.',
  },
  {
    id: 'keepsake',
    when: (s) => s.keepsakeFound,
    title: 'The Keepsake, Found',
    text: 'Where Bramble pawed at the loose earth, we found my little brass locket, buried safe from the storms. I lost it the winter the lamp first faltered, and I had given it up for gone.',
  },
  {
    id: 'returned',
    when: (s) => s.keepsakeShown,
    title: 'The Keepsake, Home',
    text: 'Bramble carried the locket to my feet, and it is back in my pocket where it belongs. Some lights are kept in lamps, and some are kept in small brass lockets.',
  },
];

/**
 * Add every page whose moment has come and is not yet written. Runs
 * in the story's order, so a page is always filed behind the pages
 * before it, and a page already written is never written twice.
 */
export function syncLogbook(state) {
  for (const page of LOGBOOK_ORDER) {
    if (page.when(state) && !state.logbook.includes(page.id)) {
      state.logbook.push(page.id);
    }
  }
}

/** The written pages, oldest first, with their titles and words. */
export function logbookPages(state) {
  return state.logbook
    .map((id) => LOGBOOK_ORDER.find((page) => page.id === id))
    .filter((page) => page !== undefined)
    .map((page) => ({
      id: page.id,
      title: page.title,
      text: typeof page.text === 'function' ? page.text(state) : page.text,
    }));
}

/** The page the logbook opens on: the latest thing that happened. */
export function logbookLatestPage(state) {
  return Math.max(0, state.logbook.length - 1);
}

/** How much of the night has been written down, and how much there is. */
export function logbookProgress(state) {
  return { written: state.logbook.length, total: LOGBOOK_ORDER.length };
}
