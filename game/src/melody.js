// The music-box melody: a slow lullaby in C major, written for the
// title screen and the win screen, played on soft sine tones with a
// faint octave shimmer, the way a little brass music box sounds. Each
// entry is one note: its pitch in hertz and how many beats it lasts.
// The tune rises, answers itself, and comes home to C — four short
// phrases, twenty-nine notes, then a breath of quiet before it plays
// again. Nothing is fetched; the notes are only numbers here, and the
// audio layer turns them into sound.

/** One beat, in seconds: slow enough to feel like a lullaby. */
export const MUSIC_BOX_BEAT = 0.42;

/** The quiet between one playing of the tune and the next, in beats. */
export const MUSIC_BOX_REST_BEATS = 5;

// The notes, by name, so the tune can be read as music:
// G4 392.00, C5 523.25, D5 587.33, E5 659.25, G5 783.99, A5 880.00,
// B5 987.77, C6 1046.50.
export const MUSIC_BOX_MELODY = [
  // Phrase one: the tune climbs out of the dark, hopeful.
  [659.25, 1], // E5
  [783.99, 1], // G5
  [880.0, 1.5], // A5, held
  [783.99, 0.5], // G5
  [659.25, 1], // E5
  [587.33, 1], // D5
  [523.25, 2], // C5, resting
  // Phrase two: it climbs higher, to the top of the scale.
  [659.25, 1], // E5
  [783.99, 1], // G5
  [1046.5, 1.5], // C6, held
  [987.77, 0.5], // B5
  [880.0, 1], // A5
  [783.99, 1], // G5
  [659.25, 2], // E5, resting
  // Phrase three: it walks back down, gentle as the tide going out.
  [880.0, 1], // A5
  [783.99, 1], // G5
  [659.25, 1], // E5
  [587.33, 1], // D5
  [523.25, 1], // C5
  [587.33, 1], // D5
  [659.25, 2], // E5, resting
  // Phrase four: it comes home, and the lamp is lit.
  [587.33, 1], // D5
  [659.25, 1], // E5
  [783.99, 1.5], // G5, held
  [659.25, 0.5], // E5
  [587.33, 1], // D5
  [523.25, 2], // C5, home
  // Coda: one low step down and home again, the way a lullaby ends.
  [392.0, 1], // G4, the low fifth
  [523.25, 2], // C5, home for good
];

/** How long one full playing of the tune lasts, in seconds. */
export function musicBoxLengthSeconds() {
  let total = 0;
  for (const [, beats] of MUSIC_BOX_MELODY) total += beats;
  return total * MUSIC_BOX_BEAT + MUSIC_BOX_REST_BEATS * MUSIC_BOX_BEAT;
}

/** The highest note in the tune, for tests that check the range. */
export function musicBoxHighestNote() {
  let highest = 0;
  for (const [frequency] of MUSIC_BOX_MELODY) {
    if (frequency > highest) highest = frequency;
  }
  return highest;
}
