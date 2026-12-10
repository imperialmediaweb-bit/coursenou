import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';

/**
 * Engraving-style mountain with a rising sun: the page's one illustration,
 * drawn in SVG so it stays sharp and weighs nothing.
 */
export function Peak({ className, sun = true, ink = '#1A1815' }: { className?: string; sun?: boolean; ink?: string }) {
  const id = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 400 240" className={className} role="img" aria-label="Mountain at sunrise">
      <defs>
        <pattern id={`h${id}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="5" stroke={ink} strokeWidth="1.3" />
        </pattern>
        <pattern id={`h2${id}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)">
          <line x1="0" y1="0" x2="0" y2="7" stroke={ink} strokeWidth="0.9" />
        </pattern>
        <clipPath id={`c${id}`}>
          <rect width="400" height="240" />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${id})`}>
        {sun && (
          <motion.circle
            cx="290"
            r="54"
            fill="#FF5A1F"
            initial={reduce ? { cy: 92 } : { cy: 170 }}
            whileInView={{ cy: 92 }}
            viewport={{ once: true }}
            transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
          />
        )}
        {/* far range */}
        <path d="M0 190 L60 140 L95 160 L150 110 L210 165 L260 130 L330 175 L400 150 L400 240 L0 240Z" fill={`url(#h2${id})`} opacity="0.55" />
        {/* main peak: lit face and shaded face */}
        <path d="M70 240 L190 58 L225 105 L245 92 L330 240Z" fill="#F3EEE4" />
        <path d="M190 58 L205 150 L170 240 L70 240Z" fill={`url(#h${id})`} />
        <path d="M225 105 L245 92 L262 125 L240 200 L232 240 L300 240Z" fill={`url(#h${id})`} opacity="0.75" />
        <path d="M70 240 L190 58 L225 105 L245 92 L330 240" fill="none" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        <path d="M190 58 L200 95 M190 58 L176 90 M225 105 L232 132" stroke={ink} strokeWidth="1.4" />
        {/* foreground ridge */}
        <path d="M0 240 L0 205 L50 185 L110 215 L170 200 L230 228 L300 205 L360 222 L400 210 L400 240Z" fill={ink} />
      </g>
    </svg>
  );
}

/** A laurel wreath for certificates. */
export function Laurel({ className }: { className?: string }) {
  const leaves = Array.from({ length: 7 }, (_, i) => i);
  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden>
      {[-1, 1].map((side) => (
        <g key={side} transform={side === 1 ? 'translate(120 0) scale(-1 1)' : undefined}>
          <path d="M60 74 C30 70 16 48 20 14" fill="none" stroke="#FF5A1F" strokeWidth="2" />
          {leaves.map((i) => {
            const t = i / 6;
            const x = 20 + t * 22 + (1 - t) * 0;
            const y = 14 + t * 54;
            return (
              <ellipse
                key={i}
                cx={x - 3}
                cy={y}
                rx="7"
                ry="3"
                fill="#FF5A1F"
                transform={`rotate(${-50 + t * 40} ${x - 3} ${y})`}
                opacity={0.85}
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** A hand-drawn arrow that draws itself when it scrolls into view. */
export function DrawnArrow({ d, className, delay = 0 }: { d: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 120 60" className={className} fill="none" aria-hidden>
      <motion.path
        d={d}
        stroke="#FF5A1F"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, delay, ease: 'easeInOut' }}
      />
    </svg>
  );
}

/** Book mark used as the logo glyph. */
export function BookMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 24" className={className} aria-hidden>
      <path d="M2 4 Q8 2 14 6 L14 22 Q8 18 2 20Z" fill="#FF5A1F" />
      <path d="M26 4 Q20 2 14 6 L14 22 Q20 18 26 20Z" fill="#FF5A1F" opacity="0.7" />
      <path d="M5 8 L11 9 M5 11 L11 12 M5 14 L11 15" stroke="#0E0D0B" strokeWidth="1" />
    </svg>
  );
}
