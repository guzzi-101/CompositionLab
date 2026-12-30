export type DurationCode = 'h' | 'q' | '8' | '16';

export type NoteLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

export type DiatonicPitch =
  | 'C4'
  | 'D4'
  | 'E4'
  | 'F4'
  | 'G4'
  | 'A4'
  | 'B4'
  | 'C5'
  | 'D5'
  | 'E5'
  | 'F5'
  | 'G5';

export type ToolMode = 'select' | 'note' | 'rest' | 'eraser';

export interface SelectedEventRef {
  measureIndex: number;
  eventIndex: number;
}

export interface NoteEvent {
  id: string;
  duration: DurationCode;
  isRest: boolean;
  pitch: DiatonicPitch | null;
}

export interface MeasureData {
  events: NoteEvent[];
}

export interface CursorPosition {
  measureIndex: number; // global 0-based index across all pages
  tick: number; // 0..15 within measure (in sixteenth-note units)
}

export interface ScoreDocument {
  title: string;
  composer: string;
  studentClass: string;
  bpm: number;
  measures: MeasureData[]; // Always a multiple of MEASURES_PER_PAGE (16)
}

export interface MeasureLayoutBox {
  measureIndex: number;
  localIndex: number; // 0..15 on current page
  systemIndex: number; // 0..3
  colIndex: number; // 0..3
  staveX: number;
  staveY: number;
  staveWidth: number;
  noteStartX: number;
  noteEndX: number;
  topLineY: number; // F5 (line 0)
  bottomLineY: number; // E4 (line 4)
  lineSpacing: number; // px between adjacent staff lines
  pitchYs: Record<DiatonicPitch, number>;
  eventLayouts: EventLayout[];
}

export interface EventLayout {
  event: NoteEvent;
  eventIndex: number;
  startTick: number;
  durationTicks: number;
  x: number; // Notehead center X
  y: number; // Notehead center Y (middle line for rests)
  headWidth?: number;
  headHeight?: number;
}

export interface RubricCheckItem {
  id: 'start' | 'end' | 'rhythm' | 'completeness';
  title: string;
  status: 'pass' | 'tip' | 'empty';
  summary: string;
  detail: string;
  targetMeasure?: number; // 0-based measure index to jump to
}

export interface RubricReport {
  items: RubricCheckItem[];
  passedCount: number;
  totalCount: number;
  hasAnyNotes: boolean;
  usedDurations: DurationCode[];
  emptyMeasures: number[]; // 1-based measure numbers
  firstNote: { pitch: DiatonicPitch; measureNumber: number } | null;
  lastNote: { pitch: DiatonicPitch; measureNumber: number } | null;
  overallHeadline: string;
  overallMessage: string;
}
