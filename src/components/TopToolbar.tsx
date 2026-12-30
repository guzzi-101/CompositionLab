import {
  CheckCircle2,
  Download,
  Eraser,
  MousePointer2,
  Pause,
  Play,
  Redo2,
  Square,
  Undo2,
} from 'lucide-react';
import type { Locale, Translations } from '../i18n/translations';
import {
  ALLOWED_DURATIONS,
  DURATION_SHORT_LABELS,
  MAX_BPM,
  MIN_BPM,
} from '../music/constants';
import type { DurationCode, ToolMode } from '../music/types';
import { RhythmGlyph } from './RhythmGlyphs';

const LOCALES: Array<{ code: Locale; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'it', label: 'IT' },
];

interface TopToolbarProps {
  t: Translations;
  locale: Locale;
  onChangeLocale: (locale: Locale) => void;
  selectedDuration: DurationCode;
  onSelectDuration: (duration: DurationCode) => void;
  toolMode: ToolMode;
  onSelectToolMode: (mode: ToolMode) => void;
  isPlaying: boolean;
  isPaused: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  activeBeat: number;
  boomwhackerMode: boolean;
  onToggleBoomwhacker: () => void;
  showNoteNames: boolean;
  onToggleNoteNames: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onCheckWork: () => void;
  onExportPdf: () => void;
  isExporting: boolean;
}

export function TopToolbar({
  t,
  locale,
  onChangeLocale,
  selectedDuration,
  onSelectDuration,
  toolMode,
  onSelectToolMode,
  isPlaying,
  isPaused,
  onPlay,
  onPause,
  onStop,
  bpm,
  onChangeBpm,
  activeBeat,
  boomwhackerMode,
  onToggleBoomwhacker,
  showNoteNames,
  onToggleNoteNames,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onCheckWork,
  onExportPdf,
  isExporting,
}: TopToolbarProps) {
  const isRestMode = toolMode === 'rest';
  const isEraserMode = toolMode === 'eraser';
  const isSelectMode = toolMode === 'select';

  return (
    <header className="shrink-0 bg-white border-b border-slate-200 z-30">
      {/* Row 1: Brand · Learning Toggles · Language Switch & Primary Actions */}
      <div className="min-h-12 lg:h-14 px-3 sm:px-5 py-2 lg:py-0 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-4 border-b border-slate-100">
        {/* Brand: Composer Lab */}
        <div className="flex items-center shrink-0">
          <span
            className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t.appTitle}
          </span>
        </div>

        {/* Learning toggles centered on desktop */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleBoomwhacker}
            aria-pressed={boomwhackerMode}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              boomwhackerMode
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
            }`}
            title={t.boomwhackerTooltip}
          >
            <span className="inline-flex items-center -space-x-0.5" aria-hidden="true">
              <span className="w-2 h-2 rounded-full bg-[#E53935]" />
              <span className="w-2 h-2 rounded-full bg-[#FB8C00]" />
              <span className="w-2 h-2 rounded-full bg-[#FDD835]" />
              <span className="w-2 h-2 rounded-full bg-[#7CB342]" />
              <span className="w-2 h-2 rounded-full bg-[#00897B]" />
            </span>
            <span>{t.boomwhackerColors}</span>
          </button>

          <button
            type="button"
            onClick={onToggleNoteNames}
            aria-pressed={showNoteNames}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              showNoteNames
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
            }`}
            title={t.noteNamesTooltip}
          >
            <span
              className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold leading-none ${
                showNoteNames ? 'bg-white text-blue-700' : 'bg-slate-900 text-white'
              }`}
              aria-hidden="true"
            >
              C
            </span>
            <span>{t.noteNames}</span>
          </button>
        </div>

        {/* Right: EN/FR/IT Switcher + Primary Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/70 shrink-0"
            role="group"
            aria-label="Language"
          >
            {LOCALES.map((item) => {
              const active = locale === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onChangeLocale(item.code)}
                  aria-pressed={active}
                  className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onCheckWork}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.checkMyWork}</span>
            <span className="sm:hidden">{t.checkShort}</span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-wait transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isExporting ? t.exporting : t.exportPdf}</span>
            <span className="sm:hidden">{isExporting ? '…' : t.exportShort}</span>
          </button>
        </div>
      </div>

      {/* Row 2: Rhythm Palette, Select/Note/Rest/Eraser Mode, History & Transport */}
      <div className="px-3 sm:px-5 py-2 flex items-center justify-between gap-2.5 sm:gap-4 overflow-x-auto">
        {/* Left: Rhythm values + Select/Note/Rest + Eraser */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
            role="group"
            aria-label="Rhythm durations"
          >
            {ALLOWED_DURATIONS.map((dur, idx) => {
              const isSelected = selectedDuration === dur && !isEraserMode;
              return (
                <button
                  key={dur}
                  type="button"
                  onClick={() => {
                    onSelectDuration(dur);
                    if (isEraserMode) onSelectToolMode('note');
                  }}
                  title={`${t.rhythmLabels[dur]} (${idx + 1})`}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-1 px-2 sm:px-2.5 h-9 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                    isSelected
                      ? 'bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/80'
                      : 'text-slate-700 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <RhythmGlyph
                    duration={dur}
                    isRest={isRestMode}
                    className="w-4 h-5 shrink-0"
                  />
                  <span className="font-mono tabular-nums text-[12px]">
                    {DURATION_SHORT_LABELS[dur]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden sm:block w-px h-6 bg-slate-200 shrink-0" aria-hidden="true" />

          {/* Select / Note / Rest Segmented Toggle */}
          <div
            className="inline-flex items-center gap-0.5 p-1 bg-slate-100 rounded-xl"
            role="group"
            aria-label="Input mode"
          >
            <button
              type="button"
              onClick={() => onSelectToolMode('select')}
              aria-pressed={isSelectMode}
              className={`inline-flex items-center gap-1 px-2.5 h-9 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                isSelectMode
                  ? 'bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title={t.selectTooltip}
            >
              <MousePointer2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.select}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectToolMode('note')}
              aria-pressed={toolMode === 'note'}
              className={`px-2.5 h-9 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                toolMode === 'note'
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title={t.noteTooltip}
            >
              {t.note}
            </button>
            <button
              type="button"
              onClick={() => onSelectToolMode('rest')}
              aria-pressed={toolMode === 'rest'}
              className={`px-2.5 h-9 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                toolMode === 'rest'
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title={t.restTooltip}
            >
              {t.rest}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectToolMode(isEraserMode ? 'note' : 'eraser')}
            aria-pressed={isEraserMode}
            title={t.eraserTooltip}
            className={`inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-rose-600 ${
              isEraserMode
                ? 'bg-rose-50 text-rose-700 border-rose-300 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">{t.eraser}</span>
          </button>

          <div className="hidden sm:block w-px h-6 bg-slate-200 shrink-0" aria-hidden="true" />

          <div className="inline-flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title={t.undo}
              aria-label={t.undo}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title={t.redo}
              aria-label={t.redo}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Playback Transport + Tempo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-1.5">
            {isPlaying ? (
              <button
                type="button"
                onClick={onPause}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                title={t.pause}
              >
                <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>{t.pause}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlay}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                title={isPaused ? t.resume : t.play}
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>{isPaused ? t.resume : t.play}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onStop}
              disabled={!isPlaying && !isPaused}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
              title={t.stop}
              aria-label={t.stop}
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          </div>

          <div className="hidden md:block w-px h-6 bg-slate-200 shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="tempo-slider"
              className="hidden lg:inline text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              {t.tempo}
            </label>
            <input
              id="tempo-slider"
              type="range"
              min={MIN_BPM}
              max={MAX_BPM}
              step={2}
              value={bpm}
              onChange={(e) => onChangeBpm(Number(e.target.value))}
              className="tempo-slider w-20 sm:w-24"
              aria-label={t.tempo}
            />
            <span className="font-mono tabular-nums text-xs font-semibold text-slate-900 w-14 whitespace-nowrap text-right">
              {bpm} BPM
            </span>
          </div>

          <div
            className="hidden xl:flex items-center gap-1 pl-1 shrink-0"
            title={t.metronomeTooltip}
            aria-label={t.metronomeTooltip}
          >
            {[1, 2, 3, 4].map((beat) => {
              const isCurrent = isPlaying && activeBeat === beat;
              return (
                <span
                  key={beat}
                  className={`inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-mono tabular-nums font-semibold transition-transform duration-75 ${
                    isCurrent
                      ? beat === 1
                        ? 'bg-blue-600 text-white scale-110'
                        : 'bg-slate-800 text-white scale-105'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {beat}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile & tablet compact learning toggles strip */}
      <div className="flex lg:hidden items-center gap-2 px-3 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={onToggleBoomwhacker}
          aria-pressed={boomwhackerMode}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
            boomwhackerMode
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <span className="inline-flex items-center -space-x-0.5" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-[#E53935]" />
            <span className="w-2 h-2 rounded-full bg-[#FB8C00]" />
            <span className="w-2 h-2 rounded-full bg-[#FDD835]" />
            <span className="w-2 h-2 rounded-full bg-[#7CB342]" />
            <span className="w-2 h-2 rounded-full bg-[#00897B]" />
          </span>
          <span>{t.boomwhackerShort}</span>
        </button>

        <button
          type="button"
          onClick={onToggleNoteNames}
          aria-pressed={showNoteNames}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
            showNoteNames
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <span
            className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[9px] font-bold leading-none ${
              showNoteNames ? 'bg-white text-blue-700' : 'bg-slate-900 text-white'
            }`}
            aria-hidden="true"
          >
            C
          </span>
          <span>{t.noteNames}</span>
        </button>
      </div>
    </header>
  );
}
