import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Splits a headline into lines that rise out of a mask, one after another. */
export function MaskLines({ lines, className }: { lines: ReactNode[]; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className={`block ${className ?? ''}`}
      initial={reduce ? false : 'hidden'}
      whileInView="shown"
      viewport={{ once: true, amount: 0.2 }}
    >
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span
            className="block"
            variants={{ hidden: { y: '105%' }, shown: { y: 0 } }}
            transition={{ duration: 1, delay: 0.08 * i, ease: [0.16, 1, 0.3, 1] }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}

/** Small numbered section label, like a chapter mark in a printed book. */
export function Chapter({ n, label, dark = true }: { n: string; label: string; dark?: boolean }) {
  return (
    <p className={`font-mono text-[11px] uppercase tracking-[0.22em] ${dark ? 'text-paper/55' : 'text-ink/60'}`}>
      <span className="text-signal">{n}</span> / {label}
    </p>
  );
}
