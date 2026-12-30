import type { DiatonicPitch, DurationCode, NoteLetter } from './types';

export const TICKS_PER_MEASURE = 16; // 4/4 time measured in sixteenth-note units
export const TICKS_PER_BEAT = 4;
export const MEASURES_PER_SYSTEM = 4;
export const SYSTEMS_PER_PAGE = 4;
export const MEASURES_PER_PAGE = MEASURES_PER_SYSTEM * SYSTEMS_PER_PAGE; // 16

export const MIN_BPM = 60;
export const MAX_BPM = 140;
export const DEFAULT_BPM = 100;

export const DURATION_TICKS: Record<DurationCode, number> = {
  h: 8,
  q: 4,
  '8': 2,
  '16': 1,
};

export const DURATION_LABELS: Record<DurationCode, string> = {
  h: 'Half (1/2)',
  q: 'Quarter (1/4)',
  '8': 'Eighth (1/8)',
  '16': 'Sixteenth (1/16)',
};

export const DURATION_SHORT_LABELS: Record<DurationCode, string> = {
  h: '1/2',
  q: '1/4',
  '8': '1/8',
  '16': '1/16',
};

export const DURATION_BEATS: Record<DurationCode, number> = {
  h: 2,
  q: 1,
  '8': 0.5,
  '16': 0.25,
};

export const ALLOWED_DURATIONS: DurationCode[] = ['h', 'q', '8', '16'];

// Ordered lowest to highest allowed diatonic pitches (C4 through G5)
export const ALLOWED_PITCHES: DiatonicPitch[] = [
  'C4',
  'D4',
  'E4',
  'F4',
  'G4',
  'A4',
  'B4',
  'C5',
  'D5',
  'E5',
  'F5',
  'G5',
];

// Equal temperament frequencies (A4 = 440 Hz)
export const PITCH_FREQUENCIES: Record<DiatonicPitch, number> = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

// VexFlow key format ("c/4", "g/5")
export const PITCH_TO_VEX_KEY: Record<DiatonicPitch, string> = {
  C4: 'c/4',
  D4: 'd/4',
  E4: 'e/4',
  F4: 'f/4',
  G4: 'g/4',
  A4: 'a/4',
  B4: 'b/4',
  C5: 'c/5',
  D5: 'd/5',
  E5: 'e/5',
  F5: 'f/5',
  G5: 'g/5',
};

/**
 * Staff line offset in treble clef relative to top line F5 (line 0).
 * Each integer is one full staff line; each 0.5 is a space.
 * F5 = 0, E5 = 0.5, D5 = 1, C5 = 1.5, B4 = 2, A4 = 2.5, G4 = 3, F4 = 3.5, E4 = 4, D4 = 4.5, C4 = 5.
 * G5 = -0.5 (space directly above the top line F5).
 */
export const PITCH_TO_STAFF_LINE: Record<DiatonicPitch, number> = {
  G5: -0.5,
  F5: 0,
  E5: 0.5,
  D5: 1,
  C5: 1.5,
  B4: 2,
  A4: 2.5,
  G4: 3,
  F4: 3.5,
  E4: 4,
  D4: 4.5,
  C4: 5,
};

// Standard classroom Boomwhacker colors (exact hex codes from spec)
export const BOOMWHACKER_COLORS: Record<NoteLetter, string> = {
  C: '#E53935', // Red
  D: '#FB8C00', // Orange
  E: '#FDD835', // Yellow
  F: '#7CB342', // Light Green
  G: '#00897B', // Teal / Dark Green
  A: '#5E35B1', // Purple / Violet
  B: '#D81B60', // Pink / Magenta
};

// High-contrast foreground text color paired with each Boomwhacker background
// Verified against WCAG relative luminance thresholds for crisp legibility
export const BOOMWHACKER_TEXT_COLORS: Record<NoteLetter, string> = {
  C: '#FFFFFF',
  D: '#111827',
  E: '#111827',
  F: '#111827',
  G: '#FFFFFF',
  A: '#FFFFFF',
  B: '#FFFFFF',
};

export function getPitchLetter(pitch: DiatonicPitch): NoteLetter {
  return pitch.charAt(0) as NoteLetter;
}

export function getBoomwhackerColor(pitch: DiatonicPitch): string {
  return BOOMWHACKER_COLORS[getPitchLetter(pitch)];
}

export function getBoomwhackerTextColor(pitch: DiatonicPitch): string {
  return BOOMWHACKER_TEXT_COLORS[getPitchLetter(pitch)];
}

// QWERTY keyboard mapping for the 12 diatonic keys (C4–G5)
// Home row = lower octave C4–B4, Top row = upper fifth C5–G5
export interface PianoKeyDef {
  pitch: DiatonicPitch;
  letter: NoteLetter;
  octave: 4 | 5;
  shortcutKey: string; // Display label
  shortcutCode: string; // KeyboardEvent.code
  hasBlackKeyAfter: boolean; // For authentic keyboard geometry
}

export const PIANO_KEYS: PianoKeyDef[] = [
  { pitch: 'C4', letter: 'C', octave: 4, shortcutKey: 'A', shortcutCode: 'KeyA', hasBlackKeyAfter: true },
  { pitch: 'D4', letter: 'D', octave: 4, shortcutKey: 'S', shortcutCode: 'KeyS', hasBlackKeyAfter: true },
  { pitch: 'E4', letter: 'E', octave: 4, shortcutKey: 'D', shortcutCode: 'KeyD', hasBlackKeyAfter: false },
  { pitch: 'F4', letter: 'F', octave: 4, shortcutKey: 'F', shortcutCode: 'KeyF', hasBlackKeyAfter: true },
  { pitch: 'G4', letter: 'G', octave: 4, shortcutKey: 'G', shortcutCode: 'KeyG', hasBlackKeyAfter: true },
  { pitch: 'A4', letter: 'A', octave: 4, shortcutKey: 'H', shortcutCode: 'KeyH', hasBlackKeyAfter: true },
  { pitch: 'B4', letter: 'B', octave: 4, shortcutKey: 'J', shortcutCode: 'KeyJ', hasBlackKeyAfter: false },
  { pitch: 'C5', letter: 'C', octave: 5, shortcutKey: 'Q', shortcutCode: 'KeyQ', hasBlackKeyAfter: true },
  { pitch: 'D5', letter: 'D', octave: 5, shortcutKey: 'W', shortcutCode: 'KeyW', hasBlackKeyAfter: true },
  { pitch: 'E5', letter: 'E', octave: 5, shortcutKey: 'E', shortcutCode: 'KeyE', hasBlackKeyAfter: false },
  { pitch: 'F5', letter: 'F', octave: 5, shortcutKey: 'R', shortcutCode: 'KeyR', hasBlackKeyAfter: true },
  { pitch: 'G5', letter: 'G', octave: 5, shortcutKey: 'T', shortcutCode: 'KeyT', hasBlackKeyAfter: false },
];

export const CODE_TO_PITCH: Record<string, DiatonicPitch> = PIANO_KEYS.reduce(
  (acc, key) => {
    acc[key.shortcutCode] = key.pitch;
    return acc;
  },
  {} as Record<string, DiatonicPitch>
);

// Stem direction standard engraving rule: B4 and above stem down, A4 and below stem up
export function getStemDirection(pitch: DiatonicPitch): 1 | -1 {
  const line = PITCH_TO_STAFF_LINE[pitch];
  // B4 is line 2 (middle line). Notes on or above middle line stem down (-1)
  return line <= 2 ? -1 : 1;
}
