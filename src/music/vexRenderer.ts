import { BarlineType, Beam, Formatter, Renderer, Stave, StaveNote, Voice } from 'vexflow';
import {
  ALLOWED_PITCHES,
  DURATION_TICKS,
  MEASURES_PER_PAGE,
  MEASURES_PER_SYSTEM,
  PITCH_TO_STAFF_LINE,
  PITCH_TO_VEX_KEY,
  SYSTEMS_PER_PAGE,
  TICKS_PER_BEAT,
  getBoomwhackerColor,
  getBoomwhackerTextColor,
  getPitchLetter,
  getStemDirection,
} from './constants';
import type {
  DiatonicPitch,
  DurationCode,
  EventLayout,
  MeasureData,
  MeasureLayoutBox,
  NoteEvent,
} from './types';

export interface RenderPageOptions {
  measures: MeasureData[]; // up to 16 measures for this page
  pageIndex: number;
  totalMeasures: number;
  boomwhackerMode: boolean;
  showNoteNames: boolean;
  includeMeasureNumbers?: boolean;
  width?: number;
  height?: number;
}

export interface RenderSingleMeasureOptions {
  measure: MeasureData;
  measureIndex: number;
  totalMeasures: number;
  boomwhackerMode: boolean;
  showNoteNames: boolean;
  width?: number;
  height?: number;
}

export interface RenderPageResult {
  svg: SVGSVGElement;
  overlayGroup: SVGGElement;
  measureLayouts: MeasureLayoutBox[];
  width: number;
  height: number;
}

interface NoteLabelQueueItem {
  cx: number;
  cy: number;
  letter: string;
  fill: string;
  isHalf: boolean;
  headWidth: number;
  headHeight: number;
}

// Fixed engraving geometry for a crisp, balanced 4 x 4 US-Letter-proportioned sheet music page
export const PAGE_SVG_WIDTH = 980;
export const PAGE_SVG_HEIGHT = 760;
const SIDE_MARGIN = 36;
const FIRST_SYSTEM_Y = 58;
const SYSTEM_VERTICAL_SPACING = 176;
const CLEF_BAR_EXTRA_WIDTH = 62;

// Geometry for Mobile 1-Bar Focus View (generous headroom for G5 & C4 stems + badges)
export const SINGLE_BAR_SVG_WIDTH = 360;
export const SINGLE_BAR_SVG_HEIGHT = 216;

function toVexDuration(dur: DurationCode, isRest: boolean): string {
  return isRest ? `${dur}r` : dur;
}

/**
 * Computes clean beat-grouped auto-beaming for adjacent 1/8 and 1/16 notes.
 * Beaming strictly stays within each quarter-note beat (ticks 0..3, 4..7, 8..11, 12..15).
 */
function buildBeatBeams(
  events: NoteEvent[],
  vexNotes: StaveNote[],
  boomwhackerMode: boolean
): Beam[] {
  const beams: Beam[] = [];
  let tick = 0;
  let currentGroup: StaveNote[] = [];
  let currentBeat = -1;

  const flush = () => {
    if (currentGroup.length >= 2) {
      const beam = new Beam(currentGroup, true);
      if (boomwhackerMode) {
        beam.setStyle({ fillStyle: '#1F2937', strokeStyle: '#1F2937' });
      }
      beams.push(beam);
    }
    currentGroup = [];
  };

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const durTicks = DURATION_TICKS[ev.duration];
    const beat = Math.floor(tick / TICKS_PER_BEAT);
    const isBeamable = !ev.isRest && (ev.duration === '8' || ev.duration === '16');

    if (isBeamable) {
      if (currentBeat !== beat) {
        flush();
        currentBeat = beat;
      }
      currentGroup.push(vexNotes[i]);
    } else {
      flush();
      currentBeat = beat;
    }

    tick += durTicks;
  }

  flush();
  return beams;
}

interface DrawMeasureParams {
  context: ReturnType<Renderer['getContext']>;
  svgRoot: SVGSVGElement | null;
  measure: MeasureData;
  globalIndex: number;
  localIndex: number;
  systemIndex: number;
  colIndex: number;
  totalMeasures: number;
  x: number;
  y: number;
  barWidth: number;
  lineSpacingPx: number;
  isFirstInSystem: boolean;
  showTimeSig: boolean;
  includeMeasureNumber: boolean;
  boomwhackerMode: boolean;
  showNoteNames: boolean;
  labelQueue: NoteLabelQueueItem[];
}

function drawMeasureAndCollectLayout(params: DrawMeasureParams): MeasureLayoutBox {
  const {
    context,
    svgRoot,
    measure,
    globalIndex,
    localIndex,
    systemIndex,
    colIndex,
    totalMeasures,
    x,
    y,
    barWidth,
    lineSpacingPx,
    isFirstInSystem,
    showTimeSig,
    includeMeasureNumber,
    boomwhackerMode,
    showNoteNames,
    labelQueue,
  } = params;

  const isVeryLastBar = globalIndex === totalMeasures - 1;

  const stave = new Stave(x, y, barWidth, {
    spacing_between_lines_px: lineSpacingPx,
    left_bar: isFirstInSystem,
    right_bar: true,
  });

  if (isFirstInSystem) {
    stave.addClef('treble');
    if (showTimeSig) {
      stave.addTimeSignature('4/4');
    }
  }

  if (isVeryLastBar) {
    stave.setEndBarType(BarlineType.END);
  } else {
    stave.setEndBarType(BarlineType.SINGLE);
  }

  stave.setStyle({ fillStyle: '#111827', strokeStyle: '#111827' });
  stave.setContext(context).draw();

  if (includeMeasureNumber && svgRoot) {
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('x', String(x + (isFirstInSystem ? 6 : 5)));
    label.setAttribute('y', String(stave.getYForLine(0) - 10));
    label.setAttribute('font-size', '11');
    label.setAttribute('font-family', '"IBM Plex Mono", monospace');
    label.setAttribute('font-weight', '500');
    label.setAttribute('fill', isFirstInSystem ? '#475569' : '#94A3B8');
    label.textContent = String(globalIndex + 1);
    svgRoot.appendChild(label);
  }

  // Exact Y coordinate map straight from VexFlow's own Stave object
  const topLineY = stave.getYForLine(0);
  const bottomLineY = stave.getYForLine(4);
  const lineSpacing = (bottomLineY - topLineY) / 4;
  const pitchYs = {} as Record<DiatonicPitch, number>;
  for (const p of ALLOWED_PITCHES) {
    pitchYs[p] = stave.getYForLine(PITCH_TO_STAFF_LINE[p]);
  }

  // Build VexFlow StaveNotes strictly matching our 4/4 events
  const vexNotes: StaveNote[] = measure.events.map((ev) => {
    const isRest = ev.isRest || !ev.pitch;
    const vexDur = toVexDuration(ev.duration, isRest);
    const key = isRest ? 'b/4' : PITCH_TO_VEX_KEY[ev.pitch!];

    const note = new StaveNote({
      keys: [key],
      duration: vexDur,
      stem_direction: isRest ? 1 : getStemDirection(ev.pitch!),
      clef: 'treble',
    });

    if (isRest) {
      note.setStyle({ fillStyle: '#475569', strokeStyle: '#475569' });
    } else {
      const pitch = ev.pitch!;
      if (boomwhackerMode) {
        const color = getBoomwhackerColor(pitch);
        note.setStyle({ fillStyle: color, strokeStyle: '#111827' });
        note.setStemStyle({ fillStyle: '#1F2937', strokeStyle: '#1F2937' });
        note.setFlagStyle({ fillStyle: '#1F2937', strokeStyle: '#1F2937' });
        note.setLedgerLineStyle({ fillStyle: '#111827', strokeStyle: '#111827' });
      } else {
        note.setStyle({ fillStyle: '#111827', strokeStyle: '#111827' });
      }
    }

    return note;
  });

  const voice = new Voice({ num_beats: 4, beat_value: 4 }).setStrict(false);
  voice.addTickables(vexNotes);

  const beams = buildBeatBeams(measure.events, vexNotes, boomwhackerMode);

  const noteStartX = stave.getNoteStartX() + 6;
  const noteEndX = stave.getNoteEndX() - 8;
  const availableWidth = Math.max(80, noteEndX - noteStartX);

  new Formatter().joinVoices([voice]).format([voice], availableWidth);

  voice.draw(context, stave);
  beams.forEach((b) => b.setContext(context).draw());

  // Collect exact pixel geometry for every event in this measure
  const eventLayouts: EventLayout[] = [];
  let runningTick = 0;

  for (let i = 0; i < measure.events.length; i++) {
    const ev = measure.events[i];
    const vn = vexNotes[i];
    const durTicks = DURATION_TICKS[ev.duration];

    let headCx = vn.getAbsoluteX();
    // Use VexFlow's exact pitch Y straight from our pitchYs map for notes (zero drift!)
    let headCy = !ev.isRest && ev.pitch ? pitchYs[ev.pitch] : stave.getYForLine(2);
    let headWidth = 11.6;
    let headHeight = 9.0;

    if (typeof vn.getNoteHeadBeginX === 'function' && typeof vn.getNoteHeadEndX === 'function') {
      const beginX = vn.getNoteHeadBeginX();
      const endX = vn.getNoteHeadEndX();
      if (Number.isFinite(beginX) && Number.isFinite(endX) && endX > beginX) {
        headCx = (beginX + endX) / 2;
        headWidth = endX - beginX;
      }
    }

    const noteHeadEl = vn.getSVGElement ? vn.getSVGElement() : null;
    if (noteHeadEl && !ev.isRest && ev.pitch) {
      const headGroup =
        noteHeadEl.querySelector('.vf-notehead path') || noteHeadEl.querySelector('.vf-notehead');
      if (headGroup && 'getBBox' in headGroup) {
        try {
          const bb = (headGroup as SVGGraphicsElement).getBBox();
          if (bb.width > 0 && bb.height > 0) {
            headCx = bb.x + bb.width / 2;
            headCy = bb.y + bb.height / 2;
            headWidth = bb.width;
            headHeight = bb.height;
          }
        } catch {
          // keep exact pitchYs / beginX+endX fallback
        }
      }
    }

    if (!ev.isRest && ev.pitch) {
      const isHalf = ev.duration === 'h';
      const letter = getPitchLetter(ev.pitch);

      // In Boomwhacker mode, keep exact original VexFlow notehead path colored cleanly
      if (boomwhackerMode && noteHeadEl) {
        const headPath = noteHeadEl.querySelector('.vf-notehead path');
        if (headPath) {
          headPath.setAttribute('fill', getBoomwhackerColor(ev.pitch));
          headPath.setAttribute('stroke', '#111827');
          headPath.setAttribute('stroke-width', isHalf ? '0.65' : '0.45');
        }
      }

      if (showNoteNames) {
        const textColor = boomwhackerMode
          ? getBoomwhackerTextColor(ev.pitch)
          : isHalf
            ? '#111827'
            : '#FFFFFF';

        labelQueue.push({
          cx: headCx,
          cy: headCy,
          letter,
          fill: textColor,
          isHalf,
          headWidth,
          headHeight,
        });
      }
    }

    eventLayouts.push({
      event: ev,
      eventIndex: i,
      startTick: runningTick,
      durationTicks: durTicks,
      x: headCx,
      y: headCy,
      headWidth,
      headHeight,
    });

    runningTick += durTicks;
  }

  return {
    measureIndex: globalIndex,
    localIndex,
    systemIndex,
    colIndex,
    staveX: x,
    staveY: y,
    staveWidth: barWidth,
    noteStartX,
    noteEndX,
    topLineY,
    bottomLineY,
    lineSpacing,
    pitchYs,
    eventLayouts,
  };
}

/**
 * Renders crisp pitch letters fitted INSIDE the original VexFlow noteheads
 * without enlarging or altering the notehead size.
 */
function drawNoteNameLabels(
  svg: SVGSVGElement,
  labelQueue: NoteLabelQueueItem[],
  boomwhackerMode: boolean
): void {
  if (labelQueue.length === 0) return;

  const labelGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  labelGroup.setAttribute('class', 'note-name-labels');

  for (const item of labelQueue) {
    const fontSize = Math.max(6.2, Math.min(7.5, item.headHeight * 0.78));

    if (boomwhackerMode && item.isHalf) {
      const inner = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      inner.setAttribute('cx', String(item.cx));
      inner.setAttribute('cy', String(item.cy));
      inner.setAttribute('rx', String(Math.max(3.6, item.headWidth * 0.34)));
      inner.setAttribute('ry', String(Math.max(2.6, item.headHeight * 0.32)));
      inner.setAttribute(
        'fill',
        item.fill === '#FFFFFF' ? 'rgba(17,24,39,0.82)' : 'rgba(255,255,255,0.88)'
      );
      labelGroup.appendChild(inner);
    }

    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('x', String(item.cx));
    txt.setAttribute('y', String(item.cy + 0.2));
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('dominant-baseline', 'central');
    txt.setAttribute('class', 'vex-note-label');
    txt.setAttribute('font-size', fontSize.toFixed(2));
    txt.setAttribute('font-weight', '800');
    txt.setAttribute('fill', item.fill);
    txt.textContent = item.letter;

    if (!boomwhackerMode && item.isHalf) {
      txt.setAttribute('fill', '#111827');
      txt.setAttribute('font-size', (fontSize * 0.94).toFixed(2));
    }

    labelGroup.appendChild(txt);
  }

  svg.appendChild(labelGroup);
}

/**
 * Strips inline pixel dimensions injected by VexFlow's SVGContext.resize()
 * so the SVG cleanly fills its responsive container with zero coordinate drift.
 */
function configureResponsiveSvg(
  container: HTMLElement,
  svg: SVGSVGElement,
  width: number,
  height: number
): SVGGElement {
  container.style.width = '100%';
  container.style.height = 'auto';
  container.style.aspectRatio = `${width} / ${height}`;
  container.style.margin = '0';
  container.style.padding = '0';

  svg.removeAttribute('style');
  svg.removeAttribute('height');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', '100%');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.style.display = 'block';
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.aspectRatio = `${width} / ${height}`;
  svg.style.overflow = 'visible';
  svg.style.touchAction = 'manipulation';

  // Dedicated group appended LAST inside the SAME SVG for 100% locked interactive overlays
  const overlayGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  overlayGroup.setAttribute('data-layer', 'interactive-overlay');
  svg.appendChild(overlayGroup);

  return overlayGroup;
}

/**
 * Renders a full 16-measure page (4 systems × 4 measures) using VexFlow's SVG backend.
 */
export function renderScorePageToSvg(
  container: HTMLElement,
  options: RenderPageOptions
): RenderPageResult {
  const {
    measures,
    pageIndex,
    totalMeasures,
    boomwhackerMode,
    showNoteNames,
    includeMeasureNumbers = true,
  } = options;

  const width = options.width ?? PAGE_SVG_WIDTH;
  const height = options.height ?? PAGE_SVG_HEIGHT;

  container.innerHTML = '';

  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(width, height);
  const context = renderer.getContext();
  const svgRoot = container.querySelector('svg') as SVGSVGElement | null;

  const usableWidth = width - SIDE_MARGIN * 2;
  const normalBarWidth = (usableWidth - CLEF_BAR_EXTRA_WIDTH) / MEASURES_PER_SYSTEM;
  const firstBarWidth = normalBarWidth + CLEF_BAR_EXTRA_WIDTH;

  const measureLayouts: MeasureLayoutBox[] = [];
  const labelQueue: NoteLabelQueueItem[] = [];

  for (let sys = 0; sys < SYSTEMS_PER_PAGE; sys++) {
    const staveY = FIRST_SYSTEM_Y + sys * SYSTEM_VERTICAL_SPACING;
    let currentX = SIDE_MARGIN;

    for (let col = 0; col < MEASURES_PER_SYSTEM; col++) {
      const localIndex = sys * MEASURES_PER_SYSTEM + col;
      const globalIndex = pageIndex * MEASURES_PER_PAGE + localIndex;
      const measure = measures[localIndex];
      if (!measure) continue;

      const isFirstInSystem = col === 0;
      const isVeryFirstBar = globalIndex === 0;
      const barWidth = isFirstInSystem ? firstBarWidth : normalBarWidth;

      const layout = drawMeasureAndCollectLayout({
        context,
        svgRoot,
        measure,
        globalIndex,
        localIndex,
        systemIndex: sys,
        colIndex: col,
        totalMeasures,
        x: currentX,
        y: staveY,
        barWidth,
        lineSpacingPx: 12,
        isFirstInSystem,
        showTimeSig: isVeryFirstBar,
        includeMeasureNumber: includeMeasureNumbers,
        boomwhackerMode,
        showNoteNames,
        labelQueue,
      });

      measureLayouts.push(layout);
      currentX += barWidth;
    }
  }

  const svg = container.querySelector('svg') as SVGSVGElement;
  if (showNoteNames) {
    drawNoteNameLabels(svg, labelQueue, boomwhackerMode);
  }
  const overlayGroup = configureResponsiveSvg(container, svg, width, height);

  return {
    svg,
    overlayGroup,
    measureLayouts,
    width,
    height,
  };
}

/**
 * Renders a single large, touch-friendly measure for mobile 1-bar focus mode.
 */
export function renderSingleMeasureToSvg(
  container: HTMLElement,
  options: RenderSingleMeasureOptions
): RenderPageResult {
  const { measure, measureIndex, totalMeasures, boomwhackerMode, showNoteNames } = options;

  const width = options.width ?? SINGLE_BAR_SVG_WIDTH;
  const height = options.height ?? SINGLE_BAR_SVG_HEIGHT;

  container.innerHTML = '';

  const renderer = new Renderer(container as HTMLDivElement, Renderer.Backends.SVG);
  renderer.resize(width, height);
  const context = renderer.getContext();
  const svgRoot = container.querySelector('svg') as SVGSVGElement | null;

  const labelQueue: NoteLabelQueueItem[] = [];
  const sidePad = 12;

  const layout = drawMeasureAndCollectLayout({
    context,
    svgRoot,
    measure,
    globalIndex: measureIndex,
    localIndex: 0,
    systemIndex: 0,
    colIndex: 0,
    totalMeasures,
    x: sidePad,
    y: 12,
    barWidth: width - sidePad * 2,
    lineSpacingPx: 15,
    isFirstInSystem: true,
    showTimeSig: measureIndex === 0,
    includeMeasureNumber: true,
    boomwhackerMode,
    showNoteNames,
    labelQueue,
  });

  const svg = container.querySelector('svg') as SVGSVGElement;
  if (showNoteNames) {
    drawNoteNameLabels(svg, labelQueue, boomwhackerMode);
  }
  const overlayGroup = configureResponsiveSvg(container, svg, width, height);

  return {
    svg,
    overlayGroup,
    measureLayouts: [layout],
    width,
    height,
  };
}
