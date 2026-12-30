import type { DurationCode } from '../music/types';

interface GlyphProps {
  duration: DurationCode;
  isRest: boolean;
  className?: string;
}

/**
 * Clean, crisp musical notation SVG glyphs for toolbar rhythm buttons.
 */
export function RhythmGlyph({ duration, isRest, className = 'w-5 h-6' }: GlyphProps) {
  if (isRest) {
    switch (duration) {
      case 'h':
        // Half rest: solid rectangle sitting ON top of the middle line
        return (
          <svg viewBox="0 0 24 28" className={className} fill="none" aria-hidden="true">
            <line x1="2" y1="18" x2="22" y2="18" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
            <rect x="6.5" y="12.5" width="11" height="5.5" rx="0.6" fill="currentColor" />
          </svg>
        );
      case 'q':
        // Quarter rest
        return (
          <svg viewBox="0 0 24 28" className={className} fill="none" aria-hidden="true">
            <path
              d="M10.5 4.5 L15.5 10.5 L10 15.2 L15 20.4 C13.1 19.6 10.6 20.1 10.2 21.9 C9.9 23.2 10.9 24.4 12.2 24.8"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
      case '8':
        // Eighth rest
        return (
          <svg viewBox="0 0 24 28" className={className} fill="none" aria-hidden="true">
            <circle cx="9.5" cy="9.5" r="2.4" fill="currentColor" />
            <path
              d="M10.8 11 C12.5 11.4 14.3 10.3 15.5 8.2 L11.2 23.2"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
      case '16':
        // Sixteenth rest
        return (
          <svg viewBox="0 0 24 28" className={className} fill="none" aria-hidden="true">
            <circle cx="9.5" cy="7.5" r="2.1" fill="currentColor" />
            <circle cx="8" cy="14" r="2.1" fill="currentColor" />
            <path
              d="M10.6 8.8 C12.4 9.2 14.2 8.2 15.5 6.4 L10.7 23.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M9.3 15.2 C11.1 15.5 12.8 14.7 13.9 13"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        );
    }
  }

  switch (duration) {
    case 'h':
      return (
        <svg viewBox="0 0 24 28" className={className} fill="none" aria-hidden="true">
          <ellipse
            cx="9.5"
            cy="21.5"
            rx="4.8"
            ry="3.4"
            transform="rotate(-18 9.5 21.5)"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <line x1="13.7" y1="20.5" x2="13.7" y2="4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'q':
      return (
        <svg viewBox="0 0 24 28" className={className} fill="none" aria-hidden="true">
          <ellipse
            cx="9.5"
            cy="21.5"
            rx="5"
            ry="3.6"
            transform="rotate(-18 9.5 21.5)"
            fill="currentColor"
          />
          <line x1="13.7" y1="20.5" x2="13.7" y2="4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case '8':
      return (
        <svg viewBox="0 0 24 28" className={className} fill="none" aria-hidden="true">
          <ellipse
            cx="8.5"
            cy="21.5"
            rx="4.8"
            ry="3.5"
            transform="rotate(-18 8.5 21.5)"
            fill="currentColor"
          />
          <line x1="12.7" y1="20.5" x2="12.7" y2="4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M12.7 5 C17.5 6.8 19.6 10.2 17.8 14.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );
    case '16':
      return (
        <svg viewBox="0 0 24 28" className={className} fill="none" aria-hidden="true">
          <ellipse
            cx="8.2"
            cy="21.5"
            rx="4.8"
            ry="3.5"
            transform="rotate(-18 8.2 21.5)"
            fill="currentColor"
          />
          <line x1="12.4" y1="20.5" x2="12.4" y2="4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M12.4 5 C17.2 6.6 19.3 9.4 17.6 13"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M12.4 10 C17 11.4 19 14.1 17.4 17.4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
