import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FilePlus2, Music, Trash2 } from 'lucide-react';
import { audioEngine } from './audio/audioEngine';
import { MiniPiano } from './components/MiniPiano';
import { RubricModal } from './components/RubricModal';
import { SheetCanvas } from './components/SheetCanvas';
import { TopToolbar } from './components/TopToolbar';
import { TRANSLATIONS } from './i18n/translations';
import type { Locale } from './i18n/translations';
import {
  ALLOWED_DURATIONS,
  ALLOWED_PITCHES,
  CODE_TO_PITCH,
  DURATION_TICKS,
  MEASURES_PER_PAGE,
  TICKS_PER_MEASURE,
} from './music/constants';
import {
  createEmptyPageMeasures,
  createInitialScore,
  createSampleMelody,
  eraseEventInMeasure,
  evaluateMelodyRubric,
  insertEventInMeasure,
  normalizeMeasure,
} from './music/scoreMath';
import type {
  CursorPosition,
  DiatonicPitch,
  DurationCode,
  ScoreDocument,
  SelectedEventRef,
  ToolMode,
} from './music/types';
import { exportScoreToPdf } from './utils/exportPdf';

const STORAGE_KEY = 'u6-melody-studio-v1';

interface SavedPrefs {
  score: ScoreDocument;
  boomwhackerMode: boolean;
  showNoteNames: boolean;
  locale: Locale;
}

function loadSavedState(): SavedPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        score: createInitialScore(),
        boomwhackerMode: false,
        showNoteNames: false,
        locale: 'en',
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    const locale: Locale =
      parsed.locale === 'fr' || parsed.locale === 'it' ? parsed.locale : 'en';
    const rawScore = parsed.score;
    if (!rawScore || !Array.isArray(rawScore.measures) || rawScore.measures.length === 0) {
      return {
        score: createInitialScore(),
        boomwhackerMode: Boolean(parsed.boomwhackerMode),
        showNoteNames: Boolean(parsed.showNoteNames),
        locale,
      };
    }

    const normalized = rawScore.measures.map(normalizeMeasure);
    const remainder = normalized.length % MEASURES_PER_PAGE;
    if (remainder !== 0) {
      const needed = MEASURES_PER_PAGE - remainder;
      normalized.push(...createEmptyPageMeasures().slice(0, needed));
    }

    return {
      score: {
        title: typeof rawScore.title === 'string' ? rawScore.title : '',
        composer: typeof rawScore.composer === 'string' ? rawScore.composer : '',
        studentClass: typeof rawScore.studentClass === 'string' ? rawScore.studentClass : '',
        bpm:
          typeof rawScore.bpm === 'number' && rawScore.bpm >= 60 && rawScore.bpm <= 140
            ? rawScore.bpm
            : 100,
        measures: normalized,
      },
      boomwhackerMode: Boolean(parsed.boomwhackerMode),
      showNoteNames: Boolean(parsed.showNoteNames),
      locale,
    };
  } catch {
    return {
      score: createInitialScore(),
      boomwhackerMode: false,
      showNoteNames: false,
      locale: 'en',
    };
  }
}

export default function App() {
  const initial = useMemo(() => loadSavedState(), []);

  const [score, setScore] = useState<ScoreDocument>(initial.score);
  const [past, setPast] = useState<ScoreDocument[]>([]);
  const [future, setFuture] = useState<ScoreDocument[]>([]);

  const [currentPage, setCurrentPage] = useState(0);
  const [selectedDuration, setSelectedDuration] = useState<DurationCode>('q');
  const [toolMode, setToolMode] = useState<ToolMode>('note');
  const [selectedEvent, setSelectedEvent] = useState<SelectedEventRef | null>(null);
  const [locale, setLocale] = useState<Locale>(initial.locale);
  const t = useMemo(() => TRANSLATIONS[locale], [locale]);

  const [boomwhackerMode, setBoomwhackerMode] = useState<boolean>(initial.boomwhackerMode);
  const [showNoteNames, setShowNoteNames] = useState<boolean>(initial.showNoteNames);

  // Automatic 1-bar focus view on mobile viewports (user can override anytime)
  const [isSingleBarView, setIsSingleBarView] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );

  const [cursor, setCursor] = useState<CursorPosition>({ measureIndex: 0, tick: 0 });
  const [hoveredPianoPitch, setHoveredPianoPitch] = useState<DiatonicPitch | null>(null);
  const [activePressedPitch, setActivePressedPitch] = useState<DiatonicPitch | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [playheadMeasure, setPlayheadMeasure] = useState(0);
  const [playheadTick, setPlayheadTick] = useState(0);
  const [activeBeat, setActiveBeat] = useState(0);

  const [showRubric, setShowRubric] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [toast, setToast] = useState<{ message: string; tone: 'warn' | 'info' } | null>(null);
  const [shakeState, setShakeState] = useState<{ measureIndex: number; nonce: number } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const pressedTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const pageCount = Math.max(1, Math.ceil(score.measures.length / MEASURES_PER_PAGE));

  // Sync single-bar mode automatically when crossing the mobile breakpoint
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setIsSingleBarView(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Persist composition, language, and learning toggle preferences in localStorage
  useEffect(() => {
    try {
      const payload: SavedPrefs = {
        score,
        boomwhackerMode,
        showNoteNames,
        locale,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [score, boomwhackerMode, showNoteNames, locale]);

  // Keep audio engine tempo synced seamlessly during playback
  useEffect(() => {
    audioEngine.setTempo(score.bpm);
  }, [score.bpm]);

  // Cleanup timers and audio on unmount
  useEffect(() => {
    return () => {
      audioEngine.stop();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (pressedTimerRef.current) window.clearTimeout(pressedTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string, tone: 'warn' | 'info' = 'info') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const triggerMeasureShake = useCallback((measureIndex: number, remainingTicks: number) => {
    audioEngine.playGentleBlockFeedback();
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    setShakeState({ measureIndex, nonce: Date.now() });
    shakeTimerRef.current = window.setTimeout(() => {
      setShakeState(null);
    }, 420);

    const remainingBeats = remainingTicks / 4;
    const beatLabel = remainingBeats === 1 ? t.beatSingular : t.beatPlural(remainingBeats);
    showToast(t.toastOverflow(beatLabel, measureIndex + 1), 'warn');
  }, [showToast, t]);

  const commitScoreChange = useCallback((updater: (prev: ScoreDocument) => ScoreDocument) => {
    setScore((prev) => {
      const next = updater(prev);
      setPast((h) => [...h.slice(-39), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [score, ...f.slice(0, 39)]);
      setScore(previous);
      setSelectedEvent(null);
      const maxPage = Math.max(0, Math.ceil(previous.measures.length / MEASURES_PER_PAGE) - 1);
      setCurrentPage((p) => Math.min(p, maxPage));
      return prevPast.slice(0, -1);
    });
  }, [score]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-39), score]);
      setScore(next);
      setSelectedEvent(null);
      return prevFuture.slice(1);
    });
  }, [score]);

  const advanceCursor = useCallback(
    (measureIndex: number, nextTick: number, totalMeasures: number) => {
      if (nextTick >= TICKS_PER_MEASURE) {
        const nextMeasure = Math.min(totalMeasures - 1, measureIndex + 1);
        const nextTickClamped = measureIndex + 1 < totalMeasures ? 0 : Math.max(0, TICKS_PER_MEASURE - 4);
        setCursor({ measureIndex: nextMeasure, tick: nextTickClamped });
        const targetPage = Math.floor(nextMeasure / MEASURES_PER_PAGE);
        setCurrentPage(targetPage);
      } else {
        setCursor({ measureIndex, tick: nextTick });
        const targetPage = Math.floor(measureIndex / MEASURES_PER_PAGE);
        setCurrentPage(targetPage);
      }
    },
    []
  );

  // Unified note insertion (used by both Mini Piano & Direct Staff Click)
  const insertNoteAt = useCallback(
    (measureIndex: number, tick: number, pitch: DiatonicPitch) => {
      const targetMeasure = score.measures[measureIndex];
      if (!targetMeasure) return;

      const result = insertEventInMeasure(targetMeasure, tick, selectedDuration, pitch, false);
      if (!result.ok) {
        triggerMeasureShake(measureIndex, result.remainingTicks);
        return;
      }

      // Play crisp zero-latency preview audio
      const durSec = (DURATION_TICKS[selectedDuration] / 4) * (60 / score.bpm);
      audioEngine.playNote(pitch, Math.max(0.28, durSec));

      // Visual press flash on piano key
      if (pressedTimerRef.current) window.clearTimeout(pressedTimerRef.current);
      setActivePressedPitch(pitch);
      pressedTimerRef.current = window.setTimeout(() => {
        setActivePressedPitch(null);
      }, 180);

      commitScoreChange((prev) => {
        const nextMeasures = prev.measures.slice();
        nextMeasures[measureIndex] = result.measure;
        return { ...prev, measures: nextMeasures };
      });

      advanceCursor(measureIndex, result.nextTick, score.measures.length);
    },
    [score.measures, score.bpm, selectedDuration, commitScoreChange, advanceCursor, triggerMeasureShake]
  );

  const insertRestAt = useCallback(
    (measureIndex: number, tick: number) => {
      const targetMeasure = score.measures[measureIndex];
      if (!targetMeasure) return;

      const result = insertEventInMeasure(targetMeasure, tick, selectedDuration, null, true);
      if (!result.ok) {
        triggerMeasureShake(measureIndex, result.remainingTicks);
        return;
      }

      commitScoreChange((prev) => {
        const nextMeasures = prev.measures.slice();
        nextMeasures[measureIndex] = result.measure;
        return { ...prev, measures: nextMeasures };
      });

      advanceCursor(measureIndex, result.nextTick, score.measures.length);
    },
    [score.measures, selectedDuration, commitScoreChange, advanceCursor, triggerMeasureShake]
  );

  const eraseEventAt = useCallback(
    (measureIndex: number, eventIndex: number) => {
      const targetMeasure = score.measures[measureIndex];
      if (!targetMeasure) return;
      const ev = targetMeasure.events[eventIndex];
      if (!ev || ev.isRest) return;

      const updated = eraseEventInMeasure(targetMeasure, eventIndex);
      commitScoreChange((prev) => {
        const nextMeasures = prev.measures.slice();
        nextMeasures[measureIndex] = updated;
        return { ...prev, measures: nextMeasures };
      });
    },
    [score.measures, commitScoreChange]
  );

  const handleSelectToolMode = useCallback((mode: ToolMode) => {
    setToolMode(mode);
    if (mode !== 'select') {
      setSelectedEvent(null);
    }
  }, []);

  const handleSelectEvent = useCallback(
    (measureIndex: number, eventIndex: number, tick: number) => {
      const m = score.measures[measureIndex];
      const ev = m?.events[eventIndex];
      if (!ev) return;

      setSelectedEvent({ measureIndex, eventIndex });
      setCursor({ measureIndex, tick });
      setCurrentPage(Math.floor(measureIndex / MEASURES_PER_PAGE));

      if (!ev.isRest && ev.pitch) {
        const durSec = (DURATION_TICKS[ev.duration] / 4) * (60 / score.bpm);
        audioEngine.playNote(ev.pitch, Math.max(0.24, Math.min(0.65, durSec)));
      }
    },
    [score.measures, score.bpm]
  );

  const transposeSelectedEvent = useCallback(
    (deltaSteps: 1 | -1) => {
      if (!selectedEvent) return;
      const m = score.measures[selectedEvent.measureIndex];
      const ev = m?.events[selectedEvent.eventIndex];
      if (!ev || ev.isRest || !ev.pitch) return;

      const idx = ALLOWED_PITCHES.indexOf(ev.pitch);
      const nextIdx = Math.max(0, Math.min(ALLOWED_PITCHES.length - 1, idx + deltaSteps));
      if (nextIdx === idx) return;

      const nextPitch = ALLOWED_PITCHES[nextIdx];
      audioEngine.playNote(nextPitch, 0.35);

      commitScoreChange((prev) => {
        const nextMeasures = prev.measures.slice();
        const target = nextMeasures[selectedEvent.measureIndex];
        if (!target) return prev;
        const nextEvents = target.events.slice();
        nextEvents[selectedEvent.eventIndex] = { ...ev, pitch: nextPitch };
        nextMeasures[selectedEvent.measureIndex] = { events: nextEvents };
        return { ...prev, measures: nextMeasures };
      });
    },
    [selectedEvent, score.measures, commitScoreChange]
  );

  const handleSelectDuration = useCallback(
    (duration: DurationCode) => {
      setSelectedDuration(duration);

      // In Select mode with an active selected event, resize that event in place (MuseScore behavior)
      if (toolMode === 'select' && selectedEvent) {
        const m = score.measures[selectedEvent.measureIndex];
        const ev = m?.events[selectedEvent.eventIndex];
        if (!m || !ev) return;

        let startTick = 0;
        for (let i = 0; i < selectedEvent.eventIndex; i++) {
          startTick += DURATION_TICKS[m.events[i].duration];
        }

        const result = insertEventInMeasure(m, startTick, duration, ev.pitch, ev.isRest);
        if (!result.ok) {
          triggerMeasureShake(selectedEvent.measureIndex, result.remainingTicks);
          return;
        }

        commitScoreChange((prev) => {
          const nextMeasures = prev.measures.slice();
          nextMeasures[selectedEvent.measureIndex] = result.measure;
          return { ...prev, measures: nextMeasures };
        });

        const newIdx = result.measure.events.findIndex((item) => item.id === result.insertedEventId);
        if (newIdx >= 0) {
          setSelectedEvent({ measureIndex: selectedEvent.measureIndex, eventIndex: newIdx });
        }
        return;
      }

      if (toolMode === 'eraser') {
        setToolMode('note');
      }
    },
    [toolMode, selectedEvent, score.measures, commitScoreChange, triggerMeasureShake]
  );

  const handlePianoPress = useCallback(
    (pitch: DiatonicPitch) => {
      // Pressing a piano key automatically enters Note mode (step-time entry)
      if (toolMode !== 'note') {
        setToolMode('note');
        setSelectedEvent(null);
      }
      insertNoteAt(cursor.measureIndex, cursor.tick, pitch);
    },
    [toolMode, cursor.measureIndex, cursor.tick, insertNoteAt]
  );

  const handleNavigateBar = useCallback(
    (nextBarIndex: number) => {
      const clamped = Math.max(0, Math.min(score.measures.length - 1, nextBarIndex));
      setCursor({ measureIndex: clamped, tick: 0 });
      setCurrentPage(Math.floor(clamped / MEASURES_PER_PAGE));
      setSelectedEvent(null);
    },
    [score.measures.length]
  );

  // Playback handlers
  const handlePlay = useCallback(() => {
    const startBar = isPaused ? playheadMeasure : currentPage * MEASURES_PER_PAGE;
    const startTick = isPaused ? playheadTick : 0;

    audioEngine.play(
      score.measures,
      score.bpm,
      startBar,
      startTick,
      (progress) => {
        setIsPlaying(progress.isPlaying);
        setIsPaused(progress.isPaused);
        setPlayheadMeasure(progress.measureIndex);
        setPlayheadTick(progress.tick);
        setActiveBeat(progress.beatNumber);

        // Automatically flip page cleanly as playhead advances
        if (progress.isPlaying) {
          const targetPage = Math.floor(progress.measureIndex / MEASURES_PER_PAGE);
          setCurrentPage((prev) => (prev === targetPage ? prev : targetPage));
        }
      },
      () => {
        setIsPlaying(false);
        setIsPaused(false);
        setActiveBeat(0);
      }
    );
  }, [isPaused, playheadMeasure, playheadTick, currentPage, score.measures, score.bpm]);

  const handlePause = useCallback(() => {
    audioEngine.pause();
  }, []);

  const handleStop = useCallback(() => {
    audioEngine.stop();
    setIsPlaying(false);
    setIsPaused(false);
    setPlayheadMeasure(0);
    setPlayheadTick(0);
    setActiveBeat(0);
  }, []);

  // Page management
  const handleAddPage = () => {
    const newPageIndex = pageCount;
    commitScoreChange((prev) => ({
      ...prev,
      measures: [...prev.measures, ...createEmptyPageMeasures()],
    }));
    setCurrentPage(newPageIndex);
    setCursor({ measureIndex: newPageIndex * MEASURES_PER_PAGE, tick: 0 });
    showToast(t.toastAddedPage(newPageIndex + 1), 'info');
  };

  const handleClearScore = () => {
    handleStop();
    commitScoreChange(() => createInitialScore());
    setCurrentPage(0);
    setCursor({ measureIndex: 0, tick: 0 });
    setSelectedEvent(null);
    showToast(t.toastCleared, 'info');
  };

  const handleLoadSample = () => {
    handleStop();
    commitScoreChange(() => createSampleMelody());
    setCurrentPage(0);
    setCursor({ measureIndex: 0, tick: 0 });
    setSelectedEvent(null);
    showToast(t.toastLoadedSample, 'info');
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      const filename = await exportScoreToPdf({
        score,
        boomwhackerMode,
        showNoteNames,
        locale,
      });
      showToast(t.toastSaved(filename), 'info');
    } catch {
      showToast(t.toastExportError, 'warn');
    } finally {
      setIsExporting(false);
    }
  };

  const handleJumpToMeasure = (measureIndex: number) => {
    const clamped = Math.max(0, Math.min(score.measures.length - 1, measureIndex));
    setCurrentPage(Math.floor(clamped / MEASURES_PER_PAGE));
    setCursor({ measureIndex: clamped, tick: 0 });
  };

  // Global keyboard shortcuts (disabled while typing Title/Composer!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Undo / Redo
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Space: Play / Pause
      if (e.code === 'Space') {
        e.preventDefault();
        if (isPlaying) {
          handlePause();
        } else {
          handlePlay();
        }
        return;
      }

      // 1-4: Rhythm duration quick select (also resizes selected note in Select mode)
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        const idx = Number(e.key) - 1;
        handleSelectDuration(ALLOWED_DURATIONS[idx]);
        return;
      }

      // MuseScore-style N toggle: Note entry <-> Select mode
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setToolMode((prev) => {
          const next = prev === 'note' ? 'select' : 'note';
          if (next !== 'select') {
            setSelectedEvent(null);
          }
          return next;
        });
        return;
      }

      // Escape: exit entry modes back to Select mode (MuseScore behavior)
      if (e.key === 'Escape') {
        setToolMode('select');
        setSelectedEvent(null);
        return;
      }

      // X: Rest mode quick toggle
      if (e.key.toLowerCase() === 'x') {
        setToolMode((prev) => {
          const next = prev === 'rest' ? 'note' : 'rest';
          setSelectedEvent(null);
          return next;
        });
        return;
      }

      // Up / Down arrows in Select mode: transpose selected note within C4–G5
      if (toolMode === 'select' && selectedEvent && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        transposeSelectedEvent(e.key === 'ArrowUp' ? 1 : -1);
        return;
      }

      // Backspace / Delete: smart fill rest at selected note or current cursor event
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        if (toolMode === 'select' && selectedEvent) {
          eraseEventAt(selectedEvent.measureIndex, selectedEvent.eventIndex);
          return;
        }
        const m = score.measures[cursor.measureIndex];
        if (!m) return;
        let tick = 0;
        for (let i = 0; i < m.events.length; i++) {
          const dur = DURATION_TICKS[m.events[i].duration];
          if (cursor.tick >= tick && cursor.tick < tick + dur) {
            if (!m.events[i].isRest) {
              eraseEventAt(cursor.measureIndex, i);
            } else if (cursor.measureIndex > 0 && tick === 0) {
              const prevBarIdx = cursor.measureIndex - 1;
              setCursor({ measureIndex: prevBarIdx, tick: 12 });
              setCurrentPage(Math.floor(prevBarIdx / MEASURES_PER_PAGE));
            } else {
              const prevTick = Math.max(0, tick - DURATION_TICKS[m.events[Math.max(0, i - 1)].duration]);
              setCursor({ measureIndex: cursor.measureIndex, tick: prevTick });
            }
            break;
          }
          tick += dur;
        }
        return;
      }

      // Arrow keys: navigate notes in Select mode, or move cursor between beats/bars
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (toolMode === 'select' && selectedEvent) {
          const m = score.measures[selectedEvent.measureIndex];
          if (!m) return;
          if (selectedEvent.eventIndex + 1 < m.events.length) {
            const nextEvIdx = selectedEvent.eventIndex + 1;
            let nextTick = 0;
            for (let i = 0; i < nextEvIdx; i++) {
              nextTick += DURATION_TICKS[m.events[i].duration];
            }
            handleSelectEvent(selectedEvent.measureIndex, nextEvIdx, nextTick);
          } else if (selectedEvent.measureIndex + 1 < score.measures.length) {
            handleSelectEvent(selectedEvent.measureIndex + 1, 0, 0);
          }
          return;
        }
        advanceCursor(cursor.measureIndex, cursor.tick + 4, score.measures.length);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (toolMode === 'select' && selectedEvent) {
          const m = score.measures[selectedEvent.measureIndex];
          if (!m) return;
          if (selectedEvent.eventIndex > 0) {
            const prevEvIdx = selectedEvent.eventIndex - 1;
            let prevTick = 0;
            for (let i = 0; i < prevEvIdx; i++) {
              prevTick += DURATION_TICKS[m.events[i].duration];
            }
            handleSelectEvent(selectedEvent.measureIndex, prevEvIdx, prevTick);
          } else if (selectedEvent.measureIndex > 0) {
            const prevBarIdx = selectedEvent.measureIndex - 1;
            const prevBar = score.measures[prevBarIdx];
            const lastIdx = Math.max(0, prevBar.events.length - 1);
            let prevTick = 0;
            for (let i = 0; i < lastIdx; i++) {
              prevTick += DURATION_TICKS[prevBar.events[i].duration];
            }
            handleSelectEvent(prevBarIdx, lastIdx, prevTick);
          }
          return;
        }
        if (cursor.tick >= 4) {
          setCursor({ measureIndex: cursor.measureIndex, tick: cursor.tick - 4 });
        } else if (cursor.measureIndex > 0) {
          const prevIdx = cursor.measureIndex - 1;
          setCursor({ measureIndex: prevIdx, tick: 12 });
          setCurrentPage(Math.floor(prevIdx / MEASURES_PER_PAGE));
        }
        return;
      }

      // Mapped QWERTY Piano Keys (ignore auto-repeat)
      const mappedPitch = CODE_TO_PITCH[e.code];
      if (mappedPitch && !e.repeat) {
        e.preventDefault();
        handlePianoPress(mappedPitch);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isPlaying,
    handlePlay,
    handlePause,
    handleUndo,
    handleRedo,
    handlePianoPress,
    handleSelectDuration,
    handleSelectEvent,
    transposeSelectedEvent,
    selectedEvent,
    toolMode,
    cursor,
    score.measures,
    eraseEventAt,
    advanceCursor,
  ]);

  const pageMeasures = useMemo(() => {
    const start = currentPage * MEASURES_PER_PAGE;
    return score.measures.slice(start, start + MEASURES_PER_PAGE);
  }, [score.measures, currentPage]);

  const rubricReport = useMemo(() => evaluateMelodyRubric(score, locale), [score, locale]);

  const hasAnyNotes = rubricReport.hasAnyNotes;

  return (
    <div className="h-[100dvh] flex flex-col bg-[#EEF2F6] text-slate-900 overflow-hidden">
      {/* Top Studio Toolbar */}
      <TopToolbar
        t={t}
        locale={locale}
        onChangeLocale={setLocale}
        selectedDuration={selectedDuration}
        onSelectDuration={handleSelectDuration}
        toolMode={toolMode}
        onSelectToolMode={handleSelectToolMode}
        isPlaying={isPlaying}
        isPaused={isPaused}
        onPlay={handlePlay}
        onPause={handlePause}
        onStop={handleStop}
        bpm={score.bpm}
        onChangeBpm={(bpm) => setScore((prev) => ({ ...prev, bpm }))}
        activeBeat={activeBeat}
        boomwhackerMode={boomwhackerMode}
        onToggleBoomwhacker={() => setBoomwhackerMode((v) => !v)}
        showNoteNames={showNoteNames}
        onToggleNoteNames={() => setShowNoteNames((v) => !v)}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onCheckWork={() => setShowRubric(true)}
        onExportPdf={handleExportPdf}
        isExporting={isExporting}
      />

      {/* Scrollable Center Sheet Music Desk */}
      <main className="relative flex-1 overflow-y-auto score-scroll px-3 sm:px-8 pt-3 sm:pt-4 pb-6 sm:pb-8">
        {/* Page / View Navigation & Quick Actions Row */}
        <div className="max-w-[1040px] mx-auto mb-3 flex flex-wrap items-center justify-between gap-2.5">
          {/* Page 1 / Page 2 / + Add Page + 1-Bar View Toggle */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {!isSingleBarView && (
              <div
                className="inline-flex items-center gap-1 p-1 bg-white rounded-lg border border-slate-200 shadow-xs"
                role="tablist"
                aria-label="Score pages"
              >
                {Array.from({ length: pageCount }).map((_, idx) => {
                  const isActive = idx === currentPage;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setCurrentPage(idx);
                        if (Math.floor(cursor.measureIndex / MEASURES_PER_PAGE) !== idx) {
                          setCursor({ measureIndex: idx * MEASURES_PER_PAGE, tick: 0 });
                        }
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {t.page} {idx + 1}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={handleAddPage}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
              <span>{t.addPage}</span>
            </button>

            {/* View Toggle: 1 Bar (mobile default) vs Full Page */}
            <div
              className="inline-flex items-center gap-0.5 p-0.5 bg-white rounded-lg border border-slate-200"
              role="group"
              aria-label="View layout"
            >
              <button
                type="button"
                onClick={() => setIsSingleBarView(true)}
                aria-pressed={isSingleBarView}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isSingleBarView
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.oneBar}
              </button>
              <button
                type="button"
                onClick={() => setIsSingleBarView(false)}
                aria-pressed={!isSingleBarView}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  !isSingleBarView
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.pageView}
              </button>
            </div>

            {!isSingleBarView && (
              <span className="hidden sm:inline text-xs text-slate-500 ml-1 whitespace-nowrap">
                {toolMode === 'select'
                  ? t.selectModeHint
                  : `${t.bar} ${cursor.measureIndex + 1} · ${t.beat} ${Math.floor(cursor.tick / 4) + 1}`}
              </span>
            )}
          </div>

          {/* Quiet utility links */}
          <div className="flex items-center gap-2">
            {!hasAnyNotes && (
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Music className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.loadExample}</span>
              </button>
            )}
            {hasAnyNotes && (
              <button
                type="button"
                onClick={handleClearScore}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors whitespace-nowrap cursor-pointer"
                title={t.clearSheet}
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.clearSheet}</span>
              </button>
            )}
          </div>
        </div>

        {/* Engraved Sheet Music Canvas (4x4 desktop or 1-bar mobile focus view) */}
        <SheetCanvas
          t={t}
          title={score.title}
          composer={score.composer}
          studentClass={score.studentClass}
          onChangeTitle={(title) => setScore((prev) => ({ ...prev, title }))}
          onChangeComposer={(composer) => setScore((prev) => ({ ...prev, composer }))}
          onChangeStudentClass={(studentClass) =>
            setScore((prev) => ({ ...prev, studentClass }))
          }
          pageMeasures={pageMeasures}
          allMeasures={score.measures}
          pageIndex={currentPage}
          totalMeasures={score.measures.length}
          selectedDuration={selectedDuration}
          toolMode={toolMode}
          selectedEvent={selectedEvent}
          boomwhackerMode={boomwhackerMode}
          showNoteNames={showNoteNames}
          cursor={cursor}
          hoveredPianoPitch={hoveredPianoPitch}
          singleBarMode={isSingleBarView}
          onNavigateBar={handleNavigateBar}
          playhead={{
            active: isPlaying || isPaused,
            measureIndex: playheadMeasure,
            tick: playheadTick,
          }}
          shakeState={shakeState}
          onStaffPlaceNote={insertNoteAt}
          onStaffPlaceRest={insertRestAt}
          onStaffEraseEvent={eraseEventAt}
          onStaffSelectEvent={handleSelectEvent}
          onSetCursor={(measureIndex, tick) => setCursor({ measureIndex, tick })}
        />

        {/* Bottom page selector for multi-page scores */}
        {!isSingleBarView && pageCount > 1 && (
          <div className="max-w-[1040px] mx-auto mt-4 flex items-center justify-center gap-2">
            {Array.from({ length: pageCount }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentPage(idx)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  idx === currentPage
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t.page} {idx + 1}
              </button>
            ))}
          </div>
        )}

        {/* Non-blocking friendly toast notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`animate-toast-in fixed left-1/2 bottom-[140px] sm:bottom-[152px] z-40 px-4 py-2 rounded-xl text-xs font-semibold shadow-lg border whitespace-nowrap max-w-[92vw] truncate ${
              toast.tone === 'warn'
                ? 'bg-amber-50 text-amber-900 border-amber-300'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            {toast.message}
          </div>
        )}
      </main>

      {/* Bottom Dock: Interactive Step-Time Mini Piano (C4–G5) */}
      <MiniPiano
        t={t}
        boomwhackerMode={boomwhackerMode}
        hoveredPitch={hoveredPianoPitch}
        activePressedPitch={activePressedPitch}
        toolMode={toolMode}
        onHoverPitch={setHoveredPianoPitch}
        onPressPitch={handlePianoPress}
      />

      {/* Check My Work Rubric Modal */}
      {showRubric && (
        <RubricModal
          t={t}
          report={rubricReport}
          onClose={() => setShowRubric(false)}
          onJumpToMeasure={handleJumpToMeasure}
          onLoadSample={handleLoadSample}
        />
      )}
    </div>
  );
}
