import {
  DEFAULT_BPM,
  DURATION_TICKS,
  MEASURES_PER_PAGE,
  TICKS_PER_BEAT,
  TICKS_PER_MEASURE,
} from './constants';
import type { Locale } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  DiatonicPitch,
  DurationCode,
  MeasureData,
  NoteEvent,
  RubricCheckItem,
  RubricReport,
  ScoreDocument,
} from './types';

let idCounter = 1;

export function createEventId(): string {
  idCounter += 1;
  return `ev-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export function createNoteEvent(
  duration: DurationCode,
  pitch: DiatonicPitch | null,
  isRest: boolean
): NoteEvent {
  return {
    id: createEventId(),
    duration,
    isRest,
    pitch: isRest ? null : pitch,
  };
}

/**
 * Decomposes any tick gap (1..16) into clean beat-aligned rests using ONLY
 * the allowed durations: Half (8), Quarter (4), Eighth (2), Sixteenth (1).
 */
export function decomposeTicksToRests(startTick: number, lengthTicks: number): NoteEvent[] {
  const rests: NoteEvent[] = [];
  let cursor = startTick;
  let remaining = lengthTicks;

  while (remaining > 0) {
    const posInMeasure = cursor % TICKS_PER_MEASURE;
    const posInBeat = cursor % TICKS_PER_BEAT;

    // Prefer a half rest only when starting on Beat 1 (0) or Beat 3 (8) and remaining >= 8
    if (remaining >= 8 && (posInMeasure === 0 || posInMeasure === 8)) {
      rests.push(createNoteEvent('h', null, true));
      cursor += 8;
      remaining -= 8;
    } else if (remaining >= 4 && posInBeat === 0) {
      rests.push(createNoteEvent('q', null, true));
      cursor += 4;
      remaining -= 4;
    } else if (remaining >= 2 && posInBeat % 2 === 0) {
      rests.push(createNoteEvent('8', null, true));
      cursor += 2;
      remaining -= 2;
    } else {
      rests.push(createNoteEvent('16', null, true));
      cursor += 1;
      remaining -= 1;
    }
  }

  return rests;
}

/**
 * Creates a default empty 4/4 measure filled with four quarter rests
 * so students have clear Beat 1, 2, 3, 4 targets.
 */
export function createEmptyMeasure(): MeasureData {
  return {
    events: [
      createNoteEvent('q', null, true),
      createNoteEvent('q', null, true),
      createNoteEvent('q', null, true),
      createNoteEvent('q', null, true),
    ],
  };
}

export function createEmptyPageMeasures(): MeasureData[] {
  return Array.from({ length: MEASURES_PER_PAGE }, () => createEmptyMeasure());
}

export function createInitialScore(): ScoreDocument {
  return {
    title: '',
    composer: '',
    studentClass: '',
    bpm: DEFAULT_BPM,
    measures: createEmptyPageMeasures(),
  };
}

export function getMeasureTickSum(measure: MeasureData): number {
  return measure.events.reduce((sum, ev) => sum + DURATION_TICKS[ev.duration], 0);
}

/**
 * Returns the start tick of every event inside a measure.
 */
export function getEventTickRanges(
  measure: MeasureData
): Array<{ event: NoteEvent; index: number; startTick: number; endTick: number; durationTicks: number }> {
  let tick = 0;
  return measure.events.map((event, index) => {
    const durationTicks = DURATION_TICKS[event.duration];
    const entry = {
      event,
      index,
      startTick: tick,
      endTick: tick + durationTicks,
      durationTicks,
    };
    tick += durationTicks;
    return entry;
  });
}

/**
 * Finds the valid event index covering a given tick, or null.
 */
export function findEventAtTick(measure: MeasureData, targetTick: number): {
  event: NoteEvent;
  index: number;
  startTick: number;
  endTick: number;
} | null {
  const ranges = getEventTickRanges(measure);
  return ranges.find((r) => targetTick >= r.startTick && targetTick < r.endTick) ?? null;
}

/**
 * Cleans up consecutive rests strictly inside the same quarter-note beat
 * (or two quarter rests forming a clean half rest on beat 1/3 is avoided so
 * empty bars remain beat-by-beat approachable).
 */
function mergeAdjacentSmallRestsInMeasure(events: NoteEvent[]): NoteEvent[] {
  const result: NoteEvent[] = [];
  let tick = 0;

  for (const ev of events) {
    const dur = DURATION_TICKS[ev.duration];
    const prev = result[result.length - 1];

    if (ev.isRest && prev && prev.isRest) {
      const prevDur = DURATION_TICKS[prev.duration];
      const prevStart = tick - prevDur;
      const sameBeat = Math.floor(prevStart / TICKS_PER_BEAT) === Math.floor((tick + dur - 1) / TICKS_PER_BEAT);

      if (sameBeat && prevDur === 1 && dur === 1 && prevStart % 2 === 0) {
        result[result.length - 1] = createNoteEvent('8', null, true);
        tick += dur;
        continue;
      }
      if (sameBeat && prevDur === 2 && dur === 2 && prevStart % 4 === 0) {
        result[result.length - 1] = createNoteEvent('q', null, true);
        tick += dur;
        continue;
      }
    }

    result.push(ev);
    tick += dur;
  }

  return result;
}

export type InsertResult =
  | {
      ok: true;
      measure: MeasureData;
      nextTick: number; // relative to this measure (may equal 16 -> advance to next bar)
      insertedEventId: string;
    }
  | {
      ok: false;
      reason: 'overflow';
      remainingTicks: number;
      neededTicks: number;
    };

/**
 * Inserts a note or rest cleanly inside a measure WITHOUT crossing the barline.
 * Preserves alignment of all surrounding beats by filling any split leftover
 * fragment with exact equivalent rests.
 */
export function insertEventInMeasure(
  measure: MeasureData,
  startTick: number,
  duration: DurationCode,
  pitch: DiatonicPitch | null,
  isRest: boolean
): InsertResult {
  const neededTicks = DURATION_TICKS[duration];
  const clampedStart = Math.max(0, Math.min(TICKS_PER_MEASURE - 1, startTick));

  if (clampedStart + neededTicks > TICKS_PER_MEASURE) {
    return {
      ok: false,
      reason: 'overflow',
      remainingTicks: TICKS_PER_MEASURE - clampedStart,
      neededTicks,
    };
  }

  const endTick = clampedStart + neededTicks;
  const ranges = getEventTickRanges(measure);
  const newEvents: NoteEvent[] = [];
  const inserted = createNoteEvent(duration, pitch, isRest);
  let insertedPlaced = false;

  for (const r of ranges) {
    // Entirely before replacement region
    if (r.endTick <= clampedStart) {
      newEvents.push(r.event);
      continue;
    }

    // Entirely after replacement region
    if (r.startTick >= endTick) {
      if (!insertedPlaced) {
        newEvents.push(inserted);
        insertedPlaced = true;
      }
      newEvents.push(r.event);
      continue;
    }

    // Overlaps replacement region
    if (r.startTick < clampedStart) {
      // Preserve leading fragment as equivalent rest(s) so alignment never shifts
      const leadTicks = clampedStart - r.startTick;
      newEvents.push(...decomposeTicksToRests(r.startTick, leadTicks));
    }

    if (!insertedPlaced) {
      newEvents.push(inserted);
      insertedPlaced = true;
    }

    if (r.endTick > endTick) {
      // Preserve trailing fragment as equivalent rest(s) so subsequent beats stay locked
      const trailTicks = r.endTick - endTick;
      newEvents.push(...decomposeTicksToRests(endTick, trailTicks));
    }
  }

  if (!insertedPlaced) {
    newEvents.push(inserted);
  }

  // Normalize tiny fragmented rests within the same beat while keeping our newly inserted event intact
  // (Never merge a rest that the user just explicitly placed? Actually keeping exact rests avoids surprises)
  const finalEvents = isRest ? newEvents : mergeAdjacentSmallRestsInMeasure(newEvents);

  return {
    ok: true,
    measure: { events: finalEvents },
    nextTick: endTick,
    insertedEventId: inserted.id,
  };
}

/**
 * Smart Measure Fill: Replaces the event at eventIndex with an equivalent rest
 * of the EXACT same duration so subsequent notes and measures never shift out of alignment.
 */
export function eraseEventInMeasure(measure: MeasureData, eventIndex: number): MeasureData {
  const target = measure.events[eventIndex];
  if (!target) return measure;
  if (target.isRest) return measure;

  const updated = measure.events.map((ev, idx) =>
    idx === eventIndex ? createNoteEvent(ev.duration, null, true) : ev
  );

  return {
    events: updated,
  };
}

/**
 * Repairs any measure whose total tick sum is not 16 (defensive safety for localStorage loads).
 */
export function normalizeMeasure(measure: MeasureData): MeasureData {
  const valid = measure.events.filter((ev) => DURATION_TICKS[ev.duration] !== undefined);
  let sum = 0;
  const trimmed: NoteEvent[] = [];

  for (const ev of valid) {
    const dur = DURATION_TICKS[ev.duration];
    if (sum + dur <= TICKS_PER_MEASURE) {
      trimmed.push({
        id: ev.id || createEventId(),
        duration: ev.duration,
        isRest: ev.isRest || !ev.pitch,
        pitch: ev.isRest ? null : ev.pitch,
      });
      sum += dur;
    } else {
      break;
    }
  }

  if (sum < TICKS_PER_MEASURE) {
    trimmed.push(...decomposeTicksToRests(sum, TICKS_PER_MEASURE - sum));
  }

  return { events: trimmed };
}

/**
 * Evaluates the student's composition against middle school Unit 6 melody rubric criteria.
 */
export function evaluateMelodyRubric(score: ScoreDocument, locale: Locale = 'en'): RubricReport {
  const tr = TRANSLATIONS[locale];
  const ri = tr.rubricItems;

  const pitchedNotes: Array<{ pitch: DiatonicPitch; measureIndex: number; event: NoteEvent }> = [];
  const usedDurationSet = new Set<DurationCode>();
  const emptyMeasures: number[] = [];

  score.measures.forEach((measure, mIdx) => {
    let hasNote = false;
    for (const ev of measure.events) {
      if (!ev.isRest && ev.pitch) {
        hasNote = true;
        pitchedNotes.push({ pitch: ev.pitch, measureIndex: mIdx, event: ev });
        usedDurationSet.add(ev.duration);
      }
    }
    if (!hasNote) {
      emptyMeasures.push(mIdx + 1);
    }
  });

  const usedDurations = Array.from(usedDurationSet);
  const firstEntry = pitchedNotes[0] ?? null;
  const lastEntry = pitchedNotes[pitchedNotes.length - 1] ?? null;
  const hasAnyNotes = pitchedNotes.length > 0;

  const items: RubricCheckItem[] = [];

  // 1. Starting Note Check (C4 or C5)
  if (!firstEntry) {
    items.push({
      id: 'start',
      title: ri.startTitle,
      status: 'empty',
      summary: ri.startEmptySummary,
      detail: ri.startEmptyDetail,
      targetMeasure: 0,
    });
  } else {
    const startsOnC = firstEntry.pitch === 'C4' || firstEntry.pitch === 'C5';
    items.push({
      id: 'start',
      title: ri.startTitle,
      status: startsOnC ? 'pass' : 'tip',
      summary: ri.startSummary(firstEntry.pitch, firstEntry.measureIndex + 1),
      detail: startsOnC
        ? ri.startPassDetail(firstEntry.pitch)
        : ri.startTipDetail(firstEntry.pitch, firstEntry.measureIndex + 1),
      targetMeasure: firstEntry.measureIndex,
    });
  }

  // 2. Ending Note Check (C4 or C5)
  if (!lastEntry) {
    items.push({
      id: 'end',
      title: ri.endTitle,
      status: 'empty',
      summary: ri.endEmptySummary,
      detail: ri.endEmptyDetail,
      targetMeasure: score.measures.length - 1,
    });
  } else {
    const endsOnC = lastEntry.pitch === 'C4' || lastEntry.pitch === 'C5';
    items.push({
      id: 'end',
      title: ri.endTitle,
      status: endsOnC ? 'pass' : 'tip',
      summary: ri.endSummary(lastEntry.pitch, lastEntry.measureIndex + 1),
      detail: endsOnC
        ? ri.endPassDetail(lastEntry.pitch)
        : ri.endTipDetail(lastEntry.pitch, lastEntry.measureIndex + 1),
      targetMeasure: lastEntry.measureIndex,
    });
  }

  // 3. Rhythmic Variety Check
  const usedNames = usedDurations.map((d) => ri.durationNames[d]).join(', ');

  if (!hasAnyNotes) {
    items.push({
      id: 'rhythm',
      title: ri.rhythmTitle,
      status: 'empty',
      summary: ri.rhythmEmptySummary,
      detail: ri.rhythmEmptyDetail,
    });
  } else if (usedDurations.length >= 3) {
    items.push({
      id: 'rhythm',
      title: ri.rhythmTitle,
      status: 'pass',
      summary: ri.rhythmPass3Summary(usedDurations.length, usedNames),
      detail: ri.rhythmPass3Detail,
    });
  } else if (usedDurations.length === 2) {
    items.push({
      id: 'rhythm',
      title: ri.rhythmTitle,
      status: 'pass',
      summary: ri.rhythmPass2Summary(usedNames),
      detail: ri.rhythmPass2Detail,
    });
  } else {
    items.push({
      id: 'rhythm',
      title: ri.rhythmTitle,
      status: 'tip',
      summary: ri.rhythmTipSummary(usedNames),
      detail: ri.rhythmTipDetail(usedNames),
    });
  }

  // 4. Measure Completeness Check
  if (!hasAnyNotes) {
    items.push({
      id: 'completeness',
      title: ri.completenessTitle,
      status: 'empty',
      summary: ri.compEmptySummary(score.measures.length),
      detail: ri.compEmptyDetail,
      targetMeasure: 0,
    });
  } else if (emptyMeasures.length === 0) {
    items.push({
      id: 'completeness',
      title: ri.completenessTitle,
      status: 'pass',
      summary: ri.compPassSummary(score.measures.length),
      detail: ri.compPassDetail,
    });
  } else {
    const filledCount = score.measures.length - emptyMeasures.length;
    const previewBars =
      emptyMeasures.length <= 5
        ? emptyMeasures.join(', ')
        : `${emptyMeasures.slice(0, 4).join(', ')} ${ri.moreSuffix(emptyMeasures.length - 4)}`;
    items.push({
      id: 'completeness',
      title: ri.completenessTitle,
      status: 'tip',
      summary: ri.compTipSummary(filledCount, score.measures.length),
      detail: ri.compTipDetail(previewBars),
      targetMeasure: emptyMeasures[0] - 1,
    });
  }

  const passedCount = items.filter((item) => item.status === 'pass').length;
  let overallHeadline = tr.rubricHeadlines.empty;
  let overallMessage = tr.rubricMessages.empty;

  if (hasAnyNotes) {
    if (passedCount === 4) {
      overallHeadline = tr.rubricHeadlines.all4;
      overallMessage = tr.rubricMessages.all4;
    } else if (passedCount === 3) {
      overallHeadline = tr.rubricHeadlines.three;
      overallMessage = tr.rubricMessages.three;
    } else if (passedCount === 2) {
      overallHeadline = tr.rubricHeadlines.two;
      overallMessage = tr.rubricMessages.two;
    } else {
      overallHeadline = tr.rubricHeadlines.oneOrZero;
      overallMessage = tr.rubricMessages.oneOrZero;
    }
  }

  return {
    items,
    passedCount,
    totalCount: 4,
    hasAnyNotes,
    usedDurations,
    emptyMeasures,
    firstNote: firstEntry ? { pitch: firstEntry.pitch, measureNumber: firstEntry.measureIndex + 1 } : null,
    lastNote: lastEntry ? { pitch: lastEntry.pitch, measureNumber: lastEntry.measureIndex + 1 } : null,
    overallHeadline,
    overallMessage,
  };
}

/**
 * Generates a cheerful, musical 16-bar C-major sample melody strictly using
 * C4–G5 and half/quarter/eighth/sixteenth durations so students can explore
 * Boomwhacker colors, Note Names, playback, and rubric feedback right away.
 */
export function createSampleMelody(): ScoreDocument {
  const m = (spec: Array<[DurationCode, DiatonicPitch | null]>): MeasureData => ({
    events: spec.map(([dur, pitch]) => createNoteEvent(dur, pitch, pitch === null)),
  });

  return {
    title: 'Morning Walk in C',
    composer: 'Composer Lab',
    studentClass: 'S2B',
    bpm: 108,
    measures: [
      // System 1: Question phrase
      m([['q', 'C4'], ['q', 'E4'], ['q', 'G4'], ['q', 'E4']]),
      m([['8', 'F4'], ['8', 'G4'], ['q', 'A4'], ['h', 'G4']]),
      m([['q', 'E4'], ['8', 'F4'], ['8', 'E4'], ['q', 'D4'], ['q', 'C4']]),
      m([['q', 'D4'], ['q', 'G4'], ['h', 'D4']]),
      // System 2: Rising idea
      m([['q', 'E4'], ['q', 'G4'], ['q', 'C5'], ['q', 'B4']]),
      m([['8', 'A4'], ['8', 'G4'], ['q', 'F4'], ['q', 'E4'], ['q', 'G4']]),
      m([['16', 'C5'], ['16', 'D5'], ['16', 'E5'], ['16', 'D5'], ['q', 'C5'], ['q', 'G4'], ['q', 'E4']]),
      m([['h', 'D4'], ['q', 'G4'], ['q', null]]),
      // System 3: Playful echo
      m([['q', 'C5'], ['q', 'G4'], ['8', 'A4'], ['8', 'B4'], ['q', 'C5']]),
      m([['q', 'D5'], ['q', 'E5'], ['h', 'G5']]),
      m([['8', 'F5'], ['8', 'E5'], ['8', 'D5'], ['8', 'C5'], ['q', 'B4'], ['q', 'A4']]),
      m([['h', 'G4'], ['q', 'F4'], ['q', 'E4']]),
      // System 4: Resolution home to C
      m([['q', 'C4'], ['q', 'E4'], ['8', 'G4'], ['8', 'A4'], ['q', 'G4']]),
      m([['q', 'F4'], ['q', 'E4'], ['q', 'D4'], ['q', 'E4']]),
      m([['8', 'F4'], ['8', 'G4'], ['8', 'A4'], ['8', 'G4'], ['q', 'F4'], ['q', 'D4']]),
      m([['h', 'E4'], ['h', 'C4']]),
    ],
  };
}
