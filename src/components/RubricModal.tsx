import { ArrowRight, CheckCircle2, Lightbulb, Music, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { RubricReport } from '../music/types';

interface RubricModalProps {
  t: Translations;
  report: RubricReport;
  onClose: () => void;
  onJumpToMeasure: (measureIndex: number) => void;
  onLoadSample?: () => void;
}

export function RubricModal({
  t,
  report,
  onClose,
  onJumpToMeasure,
  onLoadSample,
}: RubricModalProps) {
  const { items, passedCount, totalCount, overallHeadline, overallMessage, hasAnyNotes } = report;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rubric-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-panel-in w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span>{t.rubricKicker}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums font-medium text-slate-700">
                {t.rubricGoalsMet(passedCount, totalCount)}
              </span>
            </div>
            <h2
              id="rubric-title"
              className="text-xl font-semibold text-slate-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {overallHeadline}
            </h2>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">{overallMessage}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.keepComposing}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-4 flex flex-col gap-3 max-h-[60vh] overflow-y-auto">
          {items.map((item) => {
            const isPass = item.status === 'pass';
            const isTip = item.status === 'tip';

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border transition-colors ${
                  isPass
                    ? 'bg-emerald-50/70 border-emerald-200/80'
                    : isTip
                      ? 'bg-amber-50/70 border-amber-200/80'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 shrink-0">
                    {isPass ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                    ) : isTip ? (
                      <Lightbulb className="w-5 h-5 text-amber-600" aria-hidden="true" />
                    ) : (
                      <Music className="w-5 h-5 text-slate-400" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                      <span
                        className={`text-[11px] font-semibold whitespace-nowrap ${
                          isPass
                            ? 'text-emerald-700'
                            : isTip
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }`}
                      >
                        {isPass ? t.rubricPassBadge : isTip ? t.rubricTipBadge : t.rubricWaitingBadge}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-700 mt-0.5">{item.summary}</p>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">{item.detail}</p>

                    {typeof item.targetMeasure === 'number' && !isPass && hasAnyNotes && (
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToMeasure(item.targetMeasure!);
                          onClose();
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        <span>{t.jumpToBar(item.targetMeasure + 1)}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          {!hasAnyNotes && onLoadSample ? (
            <button
              type="button"
              onClick={() => {
                onLoadSample();
                onClose();
              }}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              {t.tryExample}
            </button>
          ) : (
            <span className="text-xs text-slate-500">{t.rubricFooterTip}</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {t.keepComposing}
          </button>
        </div>
      </div>
    </div>
  );
}
