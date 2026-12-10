import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { Reveal, MaskLines, Chapter } from './Reveal';
import { TopicForm } from './HomeHero';
import { Peak, DrawnArrow, BookMark } from './Art';
import { MockLesson, MockCertificate } from './Mocks';
import { faqs } from '../landing/FAQ';
import { testimonials } from '../landing/Testimonials';

/* ── 01 How it works ──────────────────────────────────────────────── */
const STEPS = [
  ['Type a topic', 'Anything you want to learn or teach.'],
  ['Review the outline', 'Rename, reorder, cut. You stay the editor.'],
  ['Learn, export, share', 'Study it, print it, or send the link.'],
];

export function HowItWorks() {
  return (
    <section id="how" className="bg-paper py-28 text-ink md:py-36">
      <div className="mx-auto grid max-w-[1280px] gap-14 px-5 md:px-10 lg:grid-cols-[0.9fr_2fr]">
        <div>
          <Chapter n="01" label="How it works" dark={false} />
          <h2 className="mt-6 font-serif text-[clamp(2.4rem,4.4vw,3.8rem)] leading-[1.02]">
            <MaskLines lines={['From a topic', 'to a course', <>in <em key="e" className="italic text-signal">3 steps.</em></>]} />
          </h2>
        </div>
        <div className="grid gap-10 sm:grid-cols-3 sm:gap-0">
          {STEPS.map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.12} className={`sm:px-8 ${i > 0 ? 'sm:border-l sm:border-ink/15' : 'sm:pl-0'}`}>
              <p className="font-mono text-sm text-signal">0{i + 1}</p>
              <h3 className="mt-5 font-serif text-[28px] leading-tight">{t}</h3>
              <p className="mt-3 font-grotesk text-ink/60">{d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── 02 Inside a course: handwritten notes around the viewer ──────── */
const NOTES_LEFT = [
  ['Quizzes', 'to test your knowledge', 'M110 10 C 80 10, 40 20, 10 45 M10 45 L22 42 M10 45 L14 33'],
  ['Flashcards', 'to remember key ideas', 'M110 30 C 80 26, 40 30, 8 34 M8 34 L19 28 M8 34 L18 41'],
  ['Notes', 'to keep what matters', 'M110 50 C 80 50, 50 30, 12 20 M12 20 L24 18 M12 20 L18 31'],
];
const NOTES_RIGHT = [
  ['Progress', 'always know where you are', 'M10 40 C 40 40, 80 30, 108 12 M108 12 L96 13 M108 12 L103 24'],
  ['AI Tutor', 'to explain and go deeper', 'M10 20 C 40 20, 70 35, 108 46 M108 46 L96 48 M108 46 L99 37'],
];

function Note({ title, sub, d, side, delay }: { title: string; sub: string; d: string; side: 'l' | 'r'; delay: number }) {
  return (
    <Reveal delay={delay} className={`flex items-center gap-2 ${side === 'l' ? 'flex-row' : 'flex-row-reverse text-right'}`}>
      <div className="w-36">
        <p className="font-hand text-[26px] leading-none text-signal">{title}</p>
        <p className="mt-1 font-mono text-[11px] uppercase leading-snug tracking-[0.12em] text-ink/70">{sub}</p>
      </div>
      <DrawnArrow d={d} delay={delay + 0.3} className={`h-12 w-24 shrink-0 ${side === 'r' ? '' : ''}`} />
    </Reveal>
  );
}

export function InsideCourse() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.86, 1]);
  const lift = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [60, 0]);

  return (
    <section id="inside" className="overflow-hidden bg-paper pb-32 text-ink md:pb-40">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="border-t border-ink/15 pt-24">
          <Chapter n="02" label="Inside a course" dark={false} />
          <h2 className="mt-6 max-w-xl font-serif text-[clamp(2.4rem,4.4vw,3.8rem)] leading-[1.02]">
            <MaskLines lines={['A complete', 'learning experience.']} />
          </h2>
        </div>

        <div ref={ref} className="mt-16 grid items-center gap-6 lg:grid-cols-[auto_1fr_auto]">
          <div className="hidden flex-col gap-12 lg:flex">
            {NOTES_LEFT.map(([t, s, d], i) => (
              <Note key={t} title={t} sub={s} d={d} side="l" delay={0.1 + i * 0.15} />
            ))}
          </div>
          <motion.div style={{ scale, y: lift }} className="rounded-2xl bg-ink p-3 shadow-[0_60px_120px_-40px_rgba(14,13,11,0.6)]">
            <MockLesson title="Digital Marketing Essentials" lesson="Lesson 2" heading="Building Your Strategy" progress={42} tutor />
          </motion.div>
          <div className="hidden flex-col gap-24 lg:flex">
            {NOTES_RIGHT.map(([t, s, d], i) => (
              <Note key={t} title={t} sub={s} d={d} side="r" delay={0.25 + i * 0.15} />
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 font-hand text-2xl text-signal lg:hidden">
          {[...NOTES_LEFT, ...NOTES_RIGHT].map(([t]) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── 03 Exports: objects you can pick up ──────────────────────────── */
function AudioCard() {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const bars = Array.from({ length: 34 }, (_, i) => 0.2 + Math.abs(Math.sin(i * 0.8) * Math.cos(i * 0.33)) * 0.8);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((x) => (x >= 100 ? 0 : x + 1)), 120);
    return () => clearInterval(id);
  }, [playing]);

  return (
    <div className="rounded-xl bg-[#FFFDF8] p-5 shadow-[0_30px_60px_-24px_rgba(14,13,11,0.45)] ring-1 ring-ink/10">
      <div className="flex h-16 items-center justify-between gap-[3px]">
        {bars.map((h, i) => {
          const done = (i / bars.length) * 100 < t;
          return (
            <motion.span
              key={i}
              className={`w-[4px] rounded-full ${done ? 'bg-signal' : 'bg-ink/25'}`}
              style={{ height: `${h * 100}%` }}
              animate={playing ? { scaleY: [1, 0.5, 1] } : { scaleY: 1 }}
              transition={{ duration: 0.9 + (i % 4) * 0.15, repeat: playing ? Infinity : 0, delay: i * 0.02 }}
            />
          );
        })}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause preview' : 'Play preview'}
          className="grid h-9 w-9 place-items-center rounded-full bg-ink text-paper transition-transform hover:scale-105"
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <div className="font-grotesk text-xs">
          <p className="font-semibold">Audio course</p>
          <p className="text-ink/50">00:{String(Math.floor(t * 0.28)).padStart(2, '0')} / 28:36</p>
        </div>
      </div>
    </div>
  );
}

export function Exports() {
  return (
    <section className="bg-paper-2 py-28 text-ink md:py-36">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="grid gap-16 lg:grid-cols-[0.8fr_2.2fr] lg:items-center">
          <div>
            <Chapter n="03" label="Exports" dark={false} />
            <h2 className="mt-6 font-serif text-[clamp(2.4rem,4.4vw,3.8rem)] leading-[1.02]">
              <MaskLines lines={['Take your course', 'anywhere.']} />
            </h2>
          </div>
          <div className="grid grid-cols-2 items-end gap-8 md:grid-cols-4">
            <Reveal className="group">
              <div className="relative rotate-[-4deg] rounded-sm bg-[#FFFDF8] p-4 pl-7 shadow-[0_30px_60px_-24px_rgba(14,13,11,0.5)] transition-transform duration-500 group-hover:-translate-y-2 group-hover:rotate-[-1deg]">
                <div className="absolute inset-y-3 left-1.5 flex flex-col justify-between">
                  {Array.from({ length: 9 }, (_, i) => (
                    <span key={i} className="h-1.5 w-3 rounded-full border border-ink/50" />
                  ))}
                </div>
                <p className="font-serif text-lg leading-tight">Digital Marketing Essentials</p>
                <p className="mt-1 font-mono text-[9px] uppercase text-ink/50">PDF workbook</p>
                <Peak className="mt-3 w-full" />
              </div>
              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-ink/60">PDF</p>
            </Reveal>
            <Reveal className="group" delay={0.1}>
              <div className="relative h-[190px]">
                {[2, 1, 0].map((k) => (
                  <div
                    key={k}
                    className="absolute inset-x-0 top-6 aspect-[4/3] rounded-sm bg-signal p-4 shadow-lg transition-transform duration-500"
                    style={{ transform: `translate(${k * 8}px, ${k * -8}px) rotate(${k * 2 - 3}deg)` }}
                  >
                    {k === 0 && <p className="font-serif text-xl italic leading-tight text-paper">Digital Marketing Essentials</p>}
                    {k === 0 && <p className="absolute bottom-3 left-4 font-mono text-[9px] text-paper/80">PPT</p>}
                  </div>
                ))}
              </div>
              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-ink/60">PowerPoint</p>
            </Reveal>
            <Reveal className="group" delay={0.2}>
              <div className="rotate-[3deg] transition-transform duration-500 group-hover:-translate-y-2 group-hover:rotate-0">
                <MockCertificate />
              </div>
              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-ink/60">Certificate</p>
            </Reveal>
            <Reveal delay={0.3}>
              <AudioCard />
              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-ink/60">Audio · press play</p>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 04 Languages: the same course typed in eight languages ───────── */
const TITLES = [
  ['Digital Marketing Essentials', 'English'],
  ['Marketing digital essentiel', 'Français'],
  ['Marketing digital esencial', 'Español'],
  ['Digitales Marketing – Grundlagen', 'Deutsch'],
  ['Marketing digitale essenziale', 'Italiano'],
  ['Marketing digital – noțiuni esențiale', 'Română'],
  ['デジタルマーケティングの基礎', '日本語'],
  ['디지털 마케팅 기초', '한국어'],
];

function Typed({ text, start, delay }: { text: string; start: boolean; delay: number }) {
  const [n, setN] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!start) return;
    if (reduce) {
      setN(text.length);
      return;
    }
    let i = 0;
    let id: ReturnType<typeof setInterval>;
    const t = setTimeout(() => {
      id = setInterval(() => {
        i += 1;
        setN(i);
        if (i >= text.length) clearInterval(id);
      }, 45);
    }, delay);
    return () => {
      clearTimeout(t);
      clearInterval(id);
    };
  }, [start, text, delay, reduce]);
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && start && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-signal" />}
    </>
  );
}

function CountUp({ to, start }: { to: number; start: boolean }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!start) return;
    let f = 0;
    const id = setInterval(() => {
      f += 1;
      setV(Math.min(to, f));
      if (f >= to) clearInterval(id);
    }, 45);
    return () => clearInterval(id);
  }, [start, to]);
  return <>{v}</>;
}

export function Languages() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-120px' });
  return (
    <section id="languages" className="bg-ink py-28 md:py-36">
      <div ref={ref} className="mx-auto grid max-w-[1280px] gap-16 px-5 md:px-10 lg:grid-cols-[0.8fr_2.2fr]">
        <div>
          <Chapter n="04" label="Languages" />
          <p className="mt-6 font-serif text-[clamp(5rem,10vw,8.5rem)] leading-none text-paper">
            <CountUp to={23} start={inView} />
          </p>
          <p className="font-serif text-3xl italic text-paper/60">languages.</p>
        </div>
        <div className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">
          {TITLES.map(([t, l], i) => (
            <div key={l} className="min-h-[96px] border-b border-ink-line py-5">
              <p className="font-grotesk text-[15px] leading-snug text-paper">
                <Typed text={t} start={inView} delay={i * 260} />
              </p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/40">{l}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── 05 Plans ─────────────────────────────────────────────────────── */
const PLANS = [
  { name: 'Free', price: '$0', per: 'forever', lines: ['Up to 10 courses', 'Lessons, quizzes, flashcards, tutor', 'PDF export'], cta: 'Start free', to: '/register' },
  { name: 'Monthly', price: '$9.99', per: 'month', lines: ['Unlimited courses', 'PowerPoint & audio', 'Up to 20 topics per course'], cta: 'Get Monthly', to: '/billing', featured: true },
  { name: 'Yearly', price: '$79.99', per: 'year', lines: ['Everything in Monthly', 'Priority support', 'Save 33%'], cta: 'Get Yearly', to: '/billing' },
];

export function HomePricing() {
  return (
    <section id="pricing" className="bg-paper py-28 text-ink md:py-36">
      <div className="mx-auto grid max-w-[1280px] gap-14 px-5 md:px-10 lg:grid-cols-[0.8fr_2.2fr]">
        <div>
          <Chapter n="05" label="Plans" dark={false} />
          <h2 className="mt-6 font-serif text-[clamp(2.4rem,4.4vw,3.8rem)] leading-[1.02]">
            <MaskLines lines={['Simple plans.', <em key="e" className="italic text-ink/55">Cancel anytime.</em>]} />
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.1}>
              <div
                className={`relative flex h-full flex-col rounded-lg p-7 transition-transform duration-300 hover:-translate-y-1 ${
                  p.featured ? 'bg-ink text-paper shadow-[0_40px_80px_-30px_rgba(255,90,31,0.55)]' : 'ring-1 ring-ink/15'
                }`}
              >
                {p.featured && (
                  <span className="absolute -top-3 left-7 rounded bg-signal px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-ink">
                    Most popular
                  </span>
                )}
                <p className="font-serif text-2xl">{p.name}</p>
                <p className="mt-6 font-serif text-5xl">
                  {p.price}
                  <span className={`ml-1 font-grotesk text-sm ${p.featured ? 'text-paper/50' : 'text-ink/50'}`}>/ {p.per}</span>
                </p>
                <ul className={`mt-8 flex-1 space-y-3 font-grotesk text-[15px] ${p.featured ? 'text-paper/80' : 'text-ink/75'}`}>
                  {p.lines.map((l) => (
                    <li key={l} className="flex gap-2.5">
                      <span className="text-signal">✓</span>
                      {l}
                    </li>
                  ))}
                </ul>
                <Link
                  to={p.to}
                  className={`mt-10 rounded-md py-3 text-center font-grotesk text-sm font-semibold transition-colors ${
                    p.featured ? 'bg-signal text-ink hover:bg-paper' : 'ring-1 ring-ink/30 hover:bg-ink hover:text-paper'
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Voices (kept from the previous page) ─────────────────────────── */
export function Voices() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % testimonials.length), 7000);
    return () => clearInterval(id);
  }, []);
  const t = testimonials[i];
  return (
    <section className="bg-paper-2 py-24 text-ink">
      <div className="mx-auto max-w-[900px] px-5 text-center md:px-10">
        <div className="min-h-[190px]">
          <AnimatePresence mode="wait">
            <motion.blockquote key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5 }}>
              <p className="font-serif text-[clamp(1.4rem,2.6vw,2.1rem)] italic leading-snug">“{t.quote}”</p>
              <footer className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-ink/55">
                {t.name} · {t.role}
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>
        <div className="mt-6 flex justify-center gap-2">
          {testimonials.map((x, k) => (
            <button key={x.name} onClick={() => setI(k)} aria-label={`Quote ${k + 1}`} className={`h-1 transition-all ${k === i ? 'w-10 bg-signal' : 'w-5 bg-ink/20'}`} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── 06 FAQ ───────────────────────────────────────────────────────── */
export function HomeFAQ() {
  const [open, setOpen] = useState<number | null>(null);
  const half = Math.ceil(faqs.length / 2);
  const col = (items: typeof faqs, offset: number) => (
    <div>
      {items.map((f, k) => {
        const idx = k + offset;
        return (
          <div key={f.question} className="border-b border-ink/15">
            <button onClick={() => setOpen(open === idx ? null : idx)} aria-expanded={open === idx} className="flex w-full items-center gap-5 py-5 text-left">
              <span className="font-mono text-xs text-ink/50">{String(idx + 1).padStart(2, '0')}</span>
              <span className="flex-1 font-grotesk text-[15px] font-medium">{f.question}</span>
              <span className={`text-lg transition-transform duration-300 ${open === idx ? 'rotate-45 text-signal' : ''}`} aria-hidden>+</span>
            </button>
            <AnimatePresence initial={false}>
              {open === idx && (
                <motion.p
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden pb-5 pl-9 font-grotesk text-sm leading-relaxed text-ink/65"
                >
                  {f.answer}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
  return (
    <section className="bg-paper py-28 text-ink md:py-36">
      <div className="mx-auto grid max-w-[1280px] gap-14 px-5 md:px-10 lg:grid-cols-[0.8fr_2.2fr]">
        <div>
          <Chapter n="06" label="FAQ" dark={false} />
          <h2 className="mt-6 font-serif text-[clamp(2.2rem,3.8vw,3.2rem)] leading-[1.05]">
            Questions?
            <br />
            <span className="italic text-ink/55">We’ve got answers.</span>
          </h2>
        </div>
        <div className="grid gap-x-12 md:grid-cols-2">
          {col(faqs.slice(0, half), 0)}
          {col(faqs.slice(half), half)}
        </div>
      </div>
    </section>
  );
}

/* ── Closing ──────────────────────────────────────────────────────── */
export function Closing() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [80, 0]);
  return (
    <section ref={ref} className="relative overflow-hidden bg-ink pt-28 md:pt-36">
      <div className="relative z-10 mx-auto grid max-w-[1280px] gap-12 px-5 md:px-10 lg:grid-cols-2 lg:items-end">
        <h2 className="font-serif text-[clamp(2.6rem,4.8vw,4.4rem)] leading-[1] text-paper">
          <MaskLines lines={['Turn your next idea', <>into a course <em key="e" className="italic text-signal">today.</em></>]} />
        </h2>
        <div className="lg:justify-self-end">
          <TopicForm id="topic-end" placeholder="Enter a topic (e.g. Productivity, Photography)" />
        </div>
      </div>
      <motion.div style={{ y }} className="pointer-events-none mx-auto mt-10 max-w-[1100px] opacity-90">
        <Peak className="block w-full" ink="#0E0D0B" />
      </motion.div>
    </section>
  );
}

export function HomeFooter() {
  return (
    <footer className="bg-ink text-paper/60">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 border-t border-ink-line px-5 py-10 md:flex-row md:items-center md:justify-between md:px-10">
        <Link to="/" className="flex items-center gap-2 font-serif text-2xl text-paper">
          <BookMark className="h-5 w-6" /> Coursbit
        </Link>
        <nav className="flex flex-wrap gap-x-8 gap-y-3 font-grotesk text-sm">
          <Link to="/pricing" className="hover:text-paper">Pricing</Link>
          <Link to="/blog" className="hover:text-paper">Blog</Link>
          <Link to="/contact" className="hover:text-paper">Contact</Link>
          <Link to="/terms" className="hover:text-paper">Terms</Link>
          <Link to="/privacy" className="hover:text-paper">Privacy</Link>
          <Link to="/refund" className="hover:text-paper">Refunds</Link>
          <Link to="/cancellation" className="hover:text-paper">Cancellation</Link>
        </nav>
        <p className="font-mono text-[11px]">© {new Date().getFullYear()} Coursbit</p>
      </div>
    </footer>
  );
}
