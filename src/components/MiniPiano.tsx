import { useState } from 'react';
import type { Translations } from '../i18n/translations';
import {
  PIANO_KEYS,
  getBoomwhackerColor,
  getBoomwhackerTextColor,
} from '../music/constants';
import type { DiatonicPitch, ToolMode } from '../music/types';

interface MiniPianoProps {
  t: Translations;
  boomwhackerMode: boolean;
  hoveredPitch: DiatonicPitch | null;
  activePressedPitch: DiatonicPitch | null;
  toolMode: ToolMode;
  onHoverPitch: (pitch: DiatonicPitch | null) => void;
  onPressPitch: (pitch: DiatonicPitch) => void;
}

export function MiniPiano({
  t,
  boomwhackerMode,
  hoveredPitch,
  activePressedPitch,
  toolMode,
  onHoverPitch,
  onPressPitch,
}: MiniPianoProps) {
  const [pointerDownPitch, setPointerDownPitch] = useState<DiatonicPitch | null>(null);
  const [mobileOctave, setMobileOctave] = useState<4 | 5>(4);

  const handleKeyDown = (pitch: DiatonicPitch) => {
    setPointerDownPitch(pitch);
    onPressPitch(pitch);
  };

  const handleKeyUp = () => {
    setPointerDownPitch(null);
  };

  const renderKeyList = (keys: typeof PIANO_KEYS, compact: boolean) =>
    keys.map((key) => {
      const isPressed =
        pointerDownPitch === key.pitch || activePressedPitch === key.pitch;
      const isHovered = hoveredPitch === key.pitch;
      const boomBg = getBoomwhackerColor(key.pitch);
      const boomFg = getBoomwhackerTextColor(key.pitch);

      return (
        <div key={key.pitch} className="relative flex-1 h-full">
          <button
            type="button"
            onMouseEnter={() => onHoverPitch(key.pitch)}
            onPointerDown={(e) => {
              e.preventDefault();
              handleKeyDown(key.pitch);
            }}
            onPointerUp={handleKeyUp}
            onPointerCancel={handleKeyUp}
            aria-label={`${key.pitch} (${key.shortcutKey})`}
            style={
              boomwhackerMode
                ? {
                    backgroundColor: boomBg,
                    color: boomFg,
                  }
                : undefined
            }
            className={`w-full h-full rounded-b-lg rounded-t-sm flex flex-col items-center justify-end pb-2 transition-transform duration-75 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500 ${
              boomwhackerMode
                ? isPressed
                  ? 'translate-y-[3px] brightness-90 shadow-inner'
                  : isHovered
                    ? 'brightness-105 ring-2 ring-inset ring-slate-900/40'
                    : 'hover:brightness-105'
                : isPressed
                  ? 'bg-blue-100 text-blue-900 translate-y-[3px] shadow-inner'
                  : isHovered
                    ? 'bg-blue-50 text-blue-900 ring-2 ring-inset ring-blue-400'
                    : 'bg-white text-slate-800 hover:bg-slate-50 shadow-[0_2px_0_#cbd5e1]'
            }`}
          >
            <span className={`${compact ? 'text-[14px]' : 'text-[13px]'} font-bold leading-none tracking-tight`}>
              {key.letter}
              <sub className="text-[9px] font-medium opacity-80 ml-[1px]">
                {key.octave}
              </sub>
            </span>
            {!compact && (
              <span
                className={`mt-1 text-[10px] font-mono font-semibold leading-none px-1.5 py-0.5 rounded ${
                  boomwhackerMode
                    ? boomFg === '#FFFFFF'
                      ? 'bg-black/20 text-white'
                      : 'bg-black/12 text-slate-900'
                    : isPressed || isHovered
                      ? 'bg-blue-200/70 text-blue-900'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {key.shortcutKey}
              </span>
            )}
          </button>

          {key.hasBlackKeyAfter && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 translate-x-[calc(50%+1.5px)] w-[54%] h-[54%] bg-slate-800 border border-slate-950 rounded-b-md z-10 shadow-md flex items-end justify-center pb-1.5"
            >
              <span className="w-4 h-1 rounded-full bg-slate-700/80" />
            </div>
          )}
        </div>
      );
    });

  const mobileKeys = PIANO_KEYS.filter((k) => k.octave === mobileOctave);

  return (
    <section
      aria-label={`${t.piano} ${t.pianoRange}`}
      className="shrink-0 bg-white border-t border-slate-200 px-3 sm:px-5 pt-2 pb-2.5 sm:pb-3 select-none z-20"
    >
      <div className="max-w-[980px] mx-auto flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-2 whitespace-nowrap min-w-0">
            <span className="font-semibold text-slate-700">{t.piano}</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline">{t.pianoRange}</span>
            {toolMode !== 'note' && (
              <>
                <span className="hidden md:inline" aria-hidden="true">·</span>
                <span className="hidden md:inline text-blue-700 font-medium">
                  {t.pianoSwitchHint}
                </span>
              </>
            )}
          </div>

          <div className="flex sm:hidden items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMobileOctave(4)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold font-mono transition-colors cursor-pointer ${
                mobileOctave === 4
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              C4–B4
            </button>
            <button
              type="button"
              onClick={() => setMobileOctave(5)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold font-mono transition-colors cursor-pointer ${
                mobileOctave === 5
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              C5–G5
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 whitespace-nowrap">
            <span>{t.pianoKeysHint}</span>
            <span aria-hidden="true">·</span>
            <span>{t.noteSelectHint}</span>
            <span aria-hidden="true">·</span>
            <span>{t.spacePlay}</span>
          </div>
        </div>

        <div
          className="hidden sm:flex relative w-full h-[104px] rounded-xl bg-slate-900 p-1.5 gap-[3px] shadow-inner"
          onMouseLeave={() => {
            onHoverPitch(null);
            setPointerDownPitch(null);
          }}
        >
          {renderKeyList(PIANO_KEYS, false)}
        </div>

        <div
          className="flex sm:hidden relative w-full h-[96px] rounded-xl bg-slate-900 p-1.5 gap-[4px] shadow-inner"
          onPointerLeave={() => {
            onHoverPitch(null);
            setPointerDownPitch(null);
          }}
        >
          {renderKeyList(mobileKeys, true)}
        </div>
      </div>
    </section>
  );
}
