import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { BookMark } from './Art';

/** Left half of the login / register pages, in the homepage's paper style. */
export default function AuthPanel({ kicker, title, sub, points }: { kicker: string; title: ReactNode; sub: string; points: string[] }) {
  const reduce = useReducedMotion();
  return (
    <div className="paper-grain relative hidden overflow-hidden bg-paper text-ink lg:flex lg:w-1/2 lg:flex-col">
      <div className="flex flex-1 flex-col px-14 pt-12">
        <Link to="/" className="flex items-center gap-2 font-serif text-[26px] text-ink">
          <BookMark className="h-5 w-6" /> Coursbit
        </Link>
        <div className="mt-auto max-w-md pb-10 pt-16">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-signal">{kicker}</p>
          <motion.h2
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 font-serif text-[clamp(2.4rem,3.6vw,3.4rem)] font-medium leading-[1.02] text-ink"
          >
            {title}
          </motion.h2>
          <p className="mt-5 font-grotesk text-[16px] leading-relaxed text-ink/70">{sub}</p>
          <ul className="mt-7 grid grid-cols-2 gap-x-6 gap-y-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink/75">
            {points.map((p, i) => (
              <motion.li
                key={p}
                initial={reduce ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.07 }}
                className="flex items-center gap-2"
              >
                <span className="text-signal">✓</span>
                {p}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
      <motion.img
        src="/home/mountain.webp"
        alt=""
        decoding="async"
        initial={reduce ? false : { opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        className="block h-[38vh] w-full object-cover object-bottom [mask-image:linear-gradient(to_bottom,transparent,#000_30%)]"
      />
    </div>
  );
}
