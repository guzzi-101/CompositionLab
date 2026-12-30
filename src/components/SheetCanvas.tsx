import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  ALLOWED_PITCHES,
  DURATION_TICKS,
  MEASURES_PER_PAGE,
  TICKS_PER_MEASURE,
  getBoomwhackerColor,
  getBoomwhackerTextColor,
  getPitchLetter,
  getStemDirection,
} from '../music/constants';
import type {
  CursorPosition,
  DiatonicPitch,
  DurationCode,
  MeasureData,
  MeasureLayoutBox,
  SelectedEventRef,
  ToolMode,
} from '../music/types';
import {
  PAGE_SVG_HEIGHT,
  PAGE_SVG_WIDTH,
  SINGLE_BAR_SVG_HEIGHT,
  SINGLE_BAR_SVG_WIDTH,
  renderScorePageToSvg,
  renderSingleMeasureToSvg,
} from '../music/vexRenderer';

interface SheetCanvasProps {
  t: Translations;
  title: string;
  composer: string;
  studentClass: string;
  onChangeTitle: (value: string) => void;
  onChangeComposer: (value: string) => void;
  onChangeStudentClass: (value: string) => void;
  pageMeasures: MeasureData[];
  allMeasures: MeasureData[];
  pageIndex: number;
  totalMeasures: number;
  selectedDuration: DurationCode;
  toolMode: ToolMode;
  selectedEvent: SelectedEventRef | null;
  boomwhackerMode: boolean;
  showNoteNames: boolean;
  cursor: CursorPosition;
  hoveredPianoPitch: DiatonicPitch | null;
  singleBarMode: boolean;
  onNavigateBar: (measureIndex: number) => void;
  playhead: {
    active: boolean;
    measureIndex: number;
    tick: number;
  };
  shakeState: {
    measureIndex: number;
    nonce: number;
  } | null;
  onStaffPlaceNote: (measureIndex: number, tick: number, pitch: DiatonicPitch) => void;
  onStaffPlaceRest: (measureIndex: number, tick: number) => void;
  onStaffEraseEvent: (measureIndex: number, eventIndex: number) => void;
  onStaffSelectEvent: (measureIndex: number, eventIndex: number, tick: number) => void;
  onSetCursor: (measureIndex: number, tick: number) => void;
}

interface HoverTarget {
  measureIndex: number;
  box: MeasureLayoutBox;
  tick: number;
  x: number;
  pitch: DiatonicPitch;
  y: number;
  eventIndex: number;
  isRestEvent: boolean;
  wouldOverflow: boolean;
}

function getXForTick(box: MeasureLayoutBox, tick: number): number {
  const { eventLayouts, noteStartX, noteEndX } = box;
  if (eventLayouts.length === 0) {
    return noteStartX + (tick / TICKS_PER_MEASURE) * (noteEndX - noteStartX);
  }

  for (let i = 0; i < eventLayouts.length; i++) {
    const ev = eventLayouts[i];
    const start = ev.startTick;
    const end = start + ev.durationTicks;
    if (tick >= start && tick < end) {
      const nextX = i + 1 < eventLayouts.length ? eventLayouts[i + 1].x : noteEndX;
      const frac = (tick - start) / ev.durationTicks;
      return ev.x + frac * (nextX - ev.x);
    }
  }

  return noteEndX;
}

/**
 * Picks the exact nearest diatonic pitch strictly inside C4–G5 by comparing
 * directly against VexFlow's own rendered pitchYs coordinates.
 */
function findNearestPitchByY(box: MeasureLayoutBox, svgY: number): DiatonicPitch {
  let closest: DiatonicPitch = 'C4';
  let minDist = Infinity;

  for (const p of ALLOWED_PITCHES) {
    const dist = Math.abs(box.pitchYs[p] - svgY);
    if (dist < minDist) {
      minDist = dist;
      closest = p;
    }
  }

  return closest;
}

/**
 * Converts client coordinates into exact SVG user coordinates directly through
 * the VexFlow SVG element's own ScreenCTM matrix.
 */
function clientToSvgCoords(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
  viewWidth: number,
  viewHeight: number
): { x: number; y: number } | null {
  const ctm = svg.getScreenCTM();
  if (ctm) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  }

  const rect = svg.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  return {
    x: ((clientX - rect.left) / rect.width) * viewWidth,
    y: ((clientY - rect.top) / rect.height) * viewHeight,
  };
}

export function SheetCanvas({
  t,
  title,
  composer,
  studentClass,
  onChangeTitle,
  onChangeComposer,
  onChangeStudentClass,
  pageMeasures,
  allMeasures,
  pageIndex,
  totalMeasures,
  selectedDuration,
  toolMode,
  selectedEvent,
  boomwhackerMode,
  showNoteNames,
  cursor,
  hoveredPianoPitch,
  singleBarMode,
  onNavigateBar,
  playhead,
  shakeState,
  onStaffPlaceNote,
  onStaffPlaceRest,
  onStaffEraseEvent,
  onStaffSelectEvent,
  onSetCursor,
}: SheetCanvasProps) {
  const vexContainerRef = useRef<HTMLDivElement | null>(null);
  const vexSvgRef = useRef<SVGSVGElement | null>(null);
  const [overlayGroup, setOverlayGroup] = useState<SVGGElement | null>(null);
  const [measureLayouts, setMeasureLayouts] = useState<MeasureLayoutBox[]>([]);
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);

  const svgWidth = singleBarMode ? SINGLE_BAR_SVG_WIDTH : PAGE_SVG_WIDTH;
  const svgHeight = singleBarMode ? SINGLE_BAR_SVG_HEIGHT : PAGE_SVG_HEIGHT;

  const singleBarIndex = playhead.active
    ? Math.max(0, Math.min(totalMeasures - 1, playhead.measureIndex))
    : Math.max(0, Math.min(totalMeasures - 1, cursor.measureIndex));
  const singleBarMeasure = allMeasures[singleBarIndex] ?? pageMeasures[0];

  // Render VexFlow sheet music and obtain the embedded overlayGroup inside the SAME SVG
  useLayoutEffect(() => {
    const container = vexContainerRef.current;
    if (!container) return;

    const result =
      singleBarMode && singleBarMeasure
        ? renderSingleMeasureToSvg(container, {
            measure: singleBarMeasure,
            measureIndex: singleBarIndex,
            totalMeasures,
            boomwhackerMode,
            showNoteNames,
            width: SINGLE_BAR_SVG_WIDTH,
            height: SINGLE_BAR_SVG_HEIGHT,
          })
        : renderScorePageToSvg(container, {
            measures: pageMeasures,
            pageIndex,
            totalMeasures,
            boomwhackerMode,
            showNoteNames,
            includeMeasureNumbers: true,
            width: PAGE_SVG_WIDTH,
            height: PAGE_SVG_HEIGHT,
          });

    vexSvgRef.current = result.svg;
    setOverlayGroup(result.overlayGroup);
    setMeasureLayouts(result.measureLayouts);
  }, [
    singleBarMode,
    singleBarMeasure,
    singleBarIndex,
    pageMeasures,
    pageIndex,
    totalMeasures,
    boomwhackerMode,
    showNoteNames,
  ]);

  useLayoutEffect(() => {
    setHoverTarget(null);
  }, [singleBarMode, toolMode, singleBarIndex]);

  const activeCursorBox = useMemo(() => {
    return measureLayouts.find((b) => b.measureIndex === cursor.measureIndex) ?? null;
  }, [measureLayouts, cursor.measureIndex]);

  const activeCursorX = useMemo(() => {
    if (!activeCursorBox) return null;
    return getXForTick(activeCursorBox, cursor.tick);
  }, [activeCursorBox, cursor.tick]);

  const selectedLayout = useMemo(() => {
    if (!selectedEvent) return null;
    const box = measureLayouts.find((b) => b.measureIndex === selectedEvent.measureIndex);
    if (!box) return null;
    const ev = box.eventLayouts[selectedEvent.eventIndex];
    if (!ev) return null;
    return { box, ev };
  }, [selectedEvent, measureLayouts]);

  const activePlayheadPos = useMemo(() => {
    if (!playhead.active) return null;
    const box = measureLayouts.find((b) => b.measureIndex === playhead.measureIndex);
    if (!box) return null;
    return {
      x: getXForTick(box, playhead.tick),
      topY: box.topLineY - 22,
      bottomY: box.bottomLineY + 22,
    };
  }, [playhead, measureLayouts]);

  const shakingBox = useMemo(() => {
    if (!shakeState) return null;
    return measureLayouts.find((b) => b.measureIndex === shakeState.measureIndex) ?? null;
  }, [shakeState, measureLayouts]);

  const computeTargetAtClientPoint = (clientX: number, clientY: number): HoverTarget | null => {
    const svg = vexSvgRef.current;
    if (!svg || measureLayouts.length === 0) return null;

    const pt = clientToSvgCoords(svg, clientX, clientY, svgWidth, svgHeight);
    if (!pt) return null;

    const { x: svgX, y: svgY } = pt;
    const yPadTop = singleBarMode ? 48 : 40;
    const yPadBottom = singleBarMode ? 54 : 46;

    const box = measureLayouts.find(
      (b) =>
        svgX >= b.staveX - 4 &&
        svgX <= b.staveX + b.staveWidth + 4 &&
        svgY >= b.topLineY - yPadTop &&
        svgY <= b.bottomLineY + yPadBottom
    );

    if (!box) return null;

    const pitch = findNearestPitchByY(box, svgY);
    const pitchY = box.pitchYs[pitch];

    if (toolMode === 'eraser' || toolMode === 'select') {
      let bestEv = box.eventLayouts[0];
      let bestDist = Infinity;
      for (const ev of box.eventLayouts) {
        const d = Math.abs(svgX - ev.x);
        if (d < bestDist) {
          bestDist = d;
          bestEv = ev;
        }
      }
      if (!bestEv) return null;
      return {
        measureIndex: box.measureIndex,
        box,
        tick: bestEv.startTick,
        x: bestEv.x,
        pitch,
        y: bestEv.y,
        eventIndex: bestEv.eventIndex,
        isRestEvent: bestEv.event.isRest,
        wouldOverflow: false,
      };
    }

    const durTicks = DURATION_TICKS[selectedDuration];
    const snapStep = Math.min(durTicks, 4);

    let bestTick = 0;
    let bestDist = Infinity;

    for (let t = 0; t < TICKS_PER_MEASURE; t += snapStep) {
      const tx = getXForTick(box, t);
      const dist = Math.abs(svgX - tx);
      if (dist < bestDist) {
        bestDist = dist;
        bestTick = t;
      }
    }

    for (const ev of box.eventLayouts) {
      const dist = Math.abs(svgX - ev.x);
      if (dist < bestDist) {
        bestDist = dist;
        bestTick = ev.startTick;
      }
    }

    const snappedX = getXForTick(box, bestTick);
    const matchingEv =
      box.eventLayouts.find(
        (ev) => bestTick >= ev.startTick && bestTick < ev.startTick + ev.durationTicks
      ) ?? box.eventLayouts[0];

    return {
      measureIndex: box.measureIndex,
      box,
      tick: bestTick,
      x: snappedX,
      pitch,
      y: pitchY,
      eventIndex: matchingEv ? matchingEv.eventIndex : 0,
      isRestEvent: matchingEv ? matchingEv.event.isRest : true,
      wouldOverflow: bestTick + durTicks > TICKS_PER_MEASURE,
    };
  };

  const applyTargetAction = (target: HoverTarget) => {
    if (toolMode === 'eraser') {
      onStaffEraseEvent(target.measureIndex, target.eventIndex);
      onSetCursor(target.measureIndex, target.tick);
    } else if (toolMode === 'select') {
      onStaffSelectEvent(target.measureIndex, target.eventIndex, target.tick);
    } else if (toolMode === 'rest') {
      onStaffPlaceRest(target.measureIndex, target.tick);
    } else {
      onStaffPlaceNote(target.measureIndex, target.tick, target.pitch);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGRectElement>) => {
    if (e.pointerType === 'touch') return;
    setHoverTarget(computeTargetAtClientPoint(e.clientX, e.clientY));
  };

  const handlePointerLeave = () => {
    setHoverTarget(null);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGRectElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = computeTargetAtClientPoint(e.clientX, e.clientY);
    if (!target) return;
    applyTargetAction(target);
  };

  // Piano key hover preview using exact VexFlow pitchYs
  const pianoPreview = useMemo(() => {
    if (!hoveredPianoPitch || !activeCursorBox || activeCursorX === null) return null;
    const y = activeCursorBox.pitchYs[hoveredPianoPitch];
    const color = boomwhackerMode ? getBoomwhackerColor(hoveredPianoPitch) : '#2563EB';
    return {
      pitch: hoveredPianoPitch,
      box: activeCursorBox,
      x: activeCursorX,
      y,
      color,
      textColor: boomwhackerMode ? getBoomwhackerTextColor(hoveredPianoPitch) : '#FFFFFF',
    };
  }, [hoveredPianoPitch, activeCursorBox, activeCursorX, boomwhackerMode]);

  // Ghost notehead sized identically to VexFlow's actual engraved notehead
  const ghostRx = 5.8;
  const ghostRy = 4.3;

  const pageStartBar = pageIndex * MEASURES_PER_PAGE + 1;
  const pageEndBar = Math.min(totalMeasures, pageStartBar + pageMeasures.length - 1);

  const durationFraction =
    selectedDuration === 'h'
      ? '1/2'
      : selectedDuration === 'q'
        ? '1/4'
        : selectedDuration === '8'
          ? '1/8'
          : '1/16';

  // Rendered directly INSIDE VexFlow's own <svg> via Portal -> mathematically zero drift!
  const overlayContent = (
    <>
      {/* Active measure shake warning frame when a note overflows a bar */}
      {shakingBox && shakeState && (
        <g key={`shake-${shakeState.nonce}`} className="animate-measure-shake" pointerEvents="none">
          <rect
            x={shakingBox.staveX - 2}
            y={shakingBox.topLineY - 22}
            width={shakingBox.staveWidth + 4}
            height={shakingBox.bottomLineY - shakingBox.topLineY + 44}
            rx="6"
            fill="rgba(245, 158, 11, 0.14)"
            stroke="#D97706"
            strokeWidth="2"
          />
        </g>
      )}

      {/* Subtle active cursor slot column (only in entry modes when stopped) */}
      {!playhead.active &&
        toolMode !== 'select' &&
        activeCursorBox &&
        activeCursorX !== null && (
          <g pointerEvents="none">
            <rect
              x={activeCursorBox.staveX}
              y={activeCursorBox.topLineY - 18}
              width={activeCursorBox.staveWidth}
              height={activeCursorBox.bottomLineY - activeCursorBox.topLineY + 36}
              rx="4"
              fill="rgba(37, 99, 235, 0.03)"
            />
            <rect
              x={activeCursorX - 10}
              y={activeCursorBox.topLineY - 20}
              width={20}
              height={activeCursorBox.bottomLineY - activeCursorBox.topLineY + 40}
              rx="4"
              fill="rgba(37, 99, 235, 0.085)"
              stroke="rgba(37, 99, 235, 0.32)"
              strokeWidth="1"
            />
            <polygon
              points={`${activeCursorX - 5},${activeCursorBox.topLineY - 26} ${activeCursorX + 5},${activeCursorBox.topLineY - 26} ${activeCursorX},${activeCursorBox.topLineY - 20}`}
              fill="#2563EB"
            />
          </g>
        )}

      {/* MuseScore-style selected event highlight */}
      {!playhead.active && selectedLayout && (
        <g pointerEvents="none">
          <circle
            cx={selectedLayout.ev.x}
            cy={selectedLayout.ev.y}
            r={singleBarMode ? 14 : 12.5}
            fill="rgba(37, 99, 235, 0.14)"
            stroke="#2563EB"
            strokeWidth="2"
          />
          {!selectedLayout.ev.event.isRest && selectedLayout.ev.event.pitch && (
            <g transform={`translate(${selectedLayout.ev.x}, ${selectedLayout.box.topLineY - 22})`}>
              <rect x="-15" y="-8.5" width="30" height="16" rx="4" fill="#2563EB" />
              <text
                x="0"
                y="-0.2"
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="9"
                fontWeight="700"
                fill="#FFFFFF"
                fontFamily="IBM Plex Mono, monospace"
              >
                {selectedLayout.ev.event.pitch}
              </text>
            </g>
          )}
        </g>
      )}

      {/* Piano hover horizontal line/space guide across active measure */}
      {pianoPreview && (
        <g pointerEvents="none">
          <rect
            x={pianoPreview.box.noteStartX - 8}
            y={pianoPreview.y - pianoPreview.box.lineSpacing * 0.42}
            width={pianoPreview.box.noteEndX - pianoPreview.box.noteStartX + 16}
            height={pianoPreview.box.lineSpacing * 0.84}
            rx="4"
            fill={pianoPreview.color}
            opacity="0.14"
          />
          <line
            x1={pianoPreview.box.noteStartX - 8}
            y1={pianoPreview.y}
            x2={pianoPreview.box.noteEndX + 8}
            y2={pianoPreview.y}
            stroke={pianoPreview.color}
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.72"
          />
          {pianoPreview.pitch === 'C4' && (
            <line
              x1={pianoPreview.x - 11}
              y1={pianoPreview.y}
              x2={pianoPreview.x + 11}
              y2={pianoPreview.y}
              stroke={pianoPreview.color}
              strokeWidth="1.8"
            />
          )}
          <ellipse
            cx={pianoPreview.x}
            cy={pianoPreview.y}
            rx={ghostRx}
            ry={ghostRy}
            transform={`rotate(-16 ${pianoPreview.x} ${pianoPreview.y})`}
            fill={selectedDuration === 'h' ? '#FFFFFF' : pianoPreview.color}
            stroke={pianoPreview.color}
            strokeWidth={selectedDuration === 'h' ? '2' : '1.2'}
            opacity="0.9"
          />
          <text
            x={pianoPreview.x}
            y={pianoPreview.y + 0.2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="6.6"
            fontWeight="800"
            fill={selectedDuration === 'h' ? pianoPreview.color : pianoPreview.textColor}
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {getPitchLetter(pianoPreview.pitch)}
          </text>
        </g>
      )}

      {/* Direct mouse hover target (Select / Eraser / Rest / Exact Ghost Note) */}
      {hoverTarget && !pianoPreview && (
        <g pointerEvents="none">
          {toolMode === 'select' ? (
            <circle
              cx={hoverTarget.x}
              cy={hoverTarget.y}
              r={singleBarMode ? 14 : 12.5}
              fill="rgba(37, 99, 235, 0.08)"
              stroke="#2563EB"
              strokeWidth="1.4"
              strokeDasharray="3 2"
            />
          ) : toolMode === 'eraser' ? (
            <g>
              <circle
                cx={hoverTarget.x}
                cy={hoverTarget.y}
                r={singleBarMode ? 14 : 12.5}
                fill={
                  hoverTarget.isRestEvent
                    ? 'rgba(148,163,184,0.12)'
                    : 'rgba(225, 29, 72, 0.14)'
                }
                stroke={hoverTarget.isRestEvent ? '#94A3B8' : '#E11D48'}
                strokeWidth="1.8"
                strokeDasharray="3 2"
              />
              {!hoverTarget.isRestEvent && (
                <g transform={`translate(${hoverTarget.x}, ${hoverTarget.box.topLineY - 26})`}>
                  <rect x="-24" y="-9" width="48" height="16" rx="4" fill="#BE123C" />
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="9"
                    fontWeight="700"
                    fill="#FFFFFF"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {t.eraseBadge}
                  </text>
                </g>
              )}
            </g>
          ) : toolMode === 'rest' ? (
            <g opacity={hoverTarget.wouldOverflow ? 0.55 : 0.85}>
              <rect
                x={hoverTarget.x - 10}
                y={hoverTarget.box.topLineY - 4}
                width="20"
                height={hoverTarget.box.bottomLineY - hoverTarget.box.topLineY + 8}
                rx="4"
                fill={
                  hoverTarget.wouldOverflow
                    ? 'rgba(217, 119, 6, 0.18)'
                    : 'rgba(37, 99, 235, 0.12)'
                }
                stroke={hoverTarget.wouldOverflow ? '#D97706' : '#2563EB'}
                strokeWidth="1.4"
                strokeDasharray="3 2"
              />
              <text
                x={hoverTarget.x}
                y={hoverTarget.box.topLineY - 14}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={hoverTarget.wouldOverflow ? '#B45309' : '#1D4ED8'}
                fontFamily="IBM Plex Mono, monospace"
              >
                {hoverTarget.wouldOverflow ? t.tooLong : `${durationFraction} ${t.restWord}`}
              </text>
            </g>
          ) : (
            // Note Mode: exact-coordinate ghost note rendered straight inside VexFlow's SVG
            <g>
              <line
                x1={hoverTarget.x - 14}
                y1={hoverTarget.y}
                x2={hoverTarget.x + 14}
                y2={hoverTarget.y}
                stroke={hoverTarget.wouldOverflow ? '#D97706' : '#2563EB'}
                strokeWidth="1"
                strokeDasharray="2 2"
                opacity="0.48"
              />

              {/* Ledger line for Middle C (C4) */}
              {hoverTarget.pitch === 'C4' && (
                <line
                  x1={hoverTarget.x - 10}
                  y1={hoverTarget.y}
                  x2={hoverTarget.x + 10}
                  y2={hoverTarget.y}
                  stroke={hoverTarget.wouldOverflow ? '#D97706' : '#2563EB'}
                  strokeWidth="1.6"
                  opacity="0.72"
                />
              )}

              {/* Translucent ghost stem */}
              {(() => {
                const dir = getStemDirection(hoverTarget.pitch);
                const stemX =
                  dir === 1 ? hoverTarget.x + ghostRx - 0.5 : hoverTarget.x - ghostRx + 0.5;
                const stemEndY = hoverTarget.y - dir * 32;
                return (
                  <line
                    x1={stemX}
                    y1={hoverTarget.y}
                    x2={stemX}
                    y2={stemEndY}
                    stroke={
                      hoverTarget.wouldOverflow
                        ? '#D97706'
                        : boomwhackerMode
                          ? getBoomwhackerColor(hoverTarget.pitch)
                          : '#2563EB'
                    }
                    strokeWidth="1.6"
                    opacity="0.58"
                  />
                );
              })()}

              {/* Translucent ghost notehead */}
              <ellipse
                cx={hoverTarget.x}
                cy={hoverTarget.y}
                rx={ghostRx}
                ry={ghostRy}
                transform={`rotate(-16 ${hoverTarget.x} ${hoverTarget.y})`}
                fill={
                  hoverTarget.wouldOverflow
                    ? '#FEF3C7'
                    : selectedDuration === 'h'
                      ? 'rgba(255,255,255,0.88)'
                      : boomwhackerMode
                        ? getBoomwhackerColor(hoverTarget.pitch)
                        : '#2563EB'
                }
                stroke={
                  hoverTarget.wouldOverflow
                    ? '#D97706'
                    : boomwhackerMode
                      ? getBoomwhackerColor(hoverTarget.pitch)
                      : '#2563EB'
                }
                strokeWidth={selectedDuration === 'h' ? '2' : '1.2'}
                opacity="0.7"
              />

              {/* Compact pitch badge above ghost note */}
              <g
                transform={`translate(${hoverTarget.x}, ${
                  hoverTarget.y < hoverTarget.box.topLineY + 6
                    ? hoverTarget.y - 20
                    : hoverTarget.box.topLineY - 22
                })`}
              >
                <rect
                  x={hoverTarget.wouldOverflow ? '-28' : '-14'}
                  y="-8.5"
                  width={hoverTarget.wouldOverflow ? '56' : '28'}
                  height="15.5"
                  rx="4"
                  fill={hoverTarget.wouldOverflow ? '#B45309' : '#1E293B'}
                  opacity="0.92"
                />
                <text
                  x="0"
                  y="-0.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="9"
                  fontWeight="600"
                  fill="#FFFFFF"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {hoverTarget.wouldOverflow ? t.tooLong : hoverTarget.pitch}
                </text>
              </g>
            </g>
          )}
        </g>
      )}

      {/* Smooth Playhead Cursor during playback */}
      {activePlayheadPos && (
        <g pointerEvents="none">
          <rect
            x={activePlayheadPos.x - 10}
            y={activePlayheadPos.topY}
            width="20"
            height={activePlayheadPos.bottomY - activePlayheadPos.topY}
            rx="3"
            fill="rgba(37, 99, 235, 0.14)"
          />
          <line
            x1={activePlayheadPos.x}
            y1={activePlayheadPos.topY}
            x2={activePlayheadPos.x}
            y2={activePlayheadPos.bottomY}
            stroke="#2563EB"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx={activePlayheadPos.x} cy={activePlayheadPos.topY} r="4" fill="#2563EB" />
        </g>
      )}

      {/* Full-canvas transparent pointer hit catcher INSIDE the exact same SVG */}
      <rect
        x="0"
        y="0"
        width={svgWidth}
        height={svgHeight}
        fill="transparent"
        style={{
          cursor: toolMode === 'eraser' || toolMode === 'select' ? 'pointer' : 'crosshair',
          touchAction: 'manipulation',
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
      />
    </>
  );

  return (
    <div
      className={`w-full max-w-[1040px] mx-auto bg-white rounded-xl border border-slate-200/90 shadow-[0_10px_35px_-12px_rgba(15,23,42,0.12)] transition-shadow ${
        singleBarMode ? 'px-4 pt-5 pb-4' : 'px-6 sm:px-10 pt-8 pb-7'
      }`}
      data-score-page={pageIndex + 1}
    >
      {/* Editable Sheet Music Header: Center Title + Right Composer & Class */}
      <div className={singleBarMode ? 'mb-2 flex flex-col items-center' : 'mb-3 flex flex-col items-center'}>
        <div className="w-full max-w-2xl">
          <input
            type="text"
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder={t.titlePlaceholder}
            aria-label={t.titlePlaceholder}
            maxLength={80}
            style={{ fontFamily: 'var(--font-display)' }}
            className={`w-full text-center font-semibold tracking-tight text-slate-900 placeholder:text-slate-300 placeholder:font-normal bg-transparent border-b border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none rounded-sm px-2 transition-colors ${
              singleBarMode ? 'text-xl py-0.5' : 'text-[28px] sm:text-[32px] py-1'
            }`}
          />
        </div>

        <div className="w-full flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 mt-1.5">
          <div className="text-[11px] font-mono tabular-nums text-slate-400 whitespace-nowrap">
            {singleBarMode
              ? t.trebleShortMeta
              : pageIndex === 0
                ? t.trebleClefMeta
                : `${t.bars} ${pageStartBar}–${pageEndBar}`}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <input
              type="text"
              value={composer}
              onChange={(e) => onChangeComposer(e.target.value)}
              placeholder={t.composerPlaceholder}
              aria-label={t.composerPlaceholder}
              maxLength={60}
              style={{ fontFamily: 'var(--font-display)' }}
              className={`text-right italic text-slate-600 placeholder:text-slate-300 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none rounded-sm px-1.5 py-0.5 transition-colors ${
                singleBarMode ? 'w-36 text-xs' : 'w-56 sm:w-64 text-sm sm:text-base'
              }`}
            />

            <span className="text-slate-300 select-none" aria-hidden="true">
              ·
            </span>

            <label className="inline-flex items-center gap-1 text-xs text-slate-400">
              <span className="font-medium whitespace-nowrap">{t.classLabel}:</span>
              <input
                type="text"
                value={studentClass}
                onChange={(e) => onChangeStudentClass(e.target.value)}
                placeholder={t.classPlaceholder}
                aria-label={t.classLabel}
                maxLength={16}
                className={`font-mono font-semibold text-slate-700 placeholder:text-slate-300 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none rounded-sm px-1 py-0.5 transition-colors text-center ${
                  singleBarMode ? 'w-14 text-xs' : 'w-16 text-xs sm:text-sm'
                }`}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Mobile 1-Bar Step Navigation */}
      {singleBarMode && (
        <div className="flex items-center justify-between gap-2 my-3 py-1.5 px-2 bg-slate-50 rounded-xl border border-slate-200/80">
          <button
            type="button"
            onClick={() => onNavigateBar(Math.max(0, singleBarIndex - 1))}
            disabled={singleBarIndex === 0}
            className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed active:scale-95 transition cursor-pointer"
            aria-label={t.prev}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{t.prev}</span>
          </button>

          <div className="text-center leading-tight">
            <div className="text-sm font-semibold font-mono tabular-nums text-slate-900">
              {t.bar} {singleBarIndex + 1} {t.of} {totalMeasures}
            </div>
            <div className="text-[11px] text-slate-500">
              {t.beat} {Math.floor(cursor.tick / 4) + 1} ·{' '}
              {toolMode === 'eraser' ? t.tapStaffTo.erase : t.tapStaffTo[toolMode]}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateBar(Math.min(totalMeasures - 1, singleBarIndex + 1))}
            disabled={singleBarIndex >= totalMeasures - 1}
            className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed active:scale-95 transition cursor-pointer"
            aria-label={t.next}
          >
            <span>{t.next}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {!singleBarMode && <div className="h-px bg-slate-100 mb-1" />}

      {/* Single unified VexFlow SVG Container — interactive overlay portals straight inside it! */}
      <div
        ref={vexContainerRef}
        className="w-full select-none"
        role="application"
        aria-label="Interactive treble clef staff canvas"
      />
      {overlayGroup ? createPortal(overlayContent, overlayGroup) : null}
    </div>
  );
}
