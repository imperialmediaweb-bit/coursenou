import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { BookOpen, ClipboardCheck, Layers, MessageCircle, Award, Play, Pause } from 'lucide-react';
import { Reveal, MaskLines, Chapter } from './Reveal';
import { TopicForm } from './HomeHero';
import { DrawnArrow, BookMark } from './Art';
import { MockLesson } from './Mocks';
import { faqs } from '../landing/FAQ';
import { testimonials } from '../landing/Testimonials';
import { useAuthStore } from '../../store/authStore';

const H2 = 'font-serif text-[clamp(2.3rem,4vw,3.4rem)] font-medium leading-[1.04] tracking-[-0.01em]';
const LEAD = 'mt-5 max-w-sm font-grotesk text-[16px] leading-relaxed text-ink/70';

/* ── 01 How it works ──────────────────────────────────────────────── */
const STEPS = [
  ['Type a topic', 'Tell us what you want to learn or teach.'],
  ['Review the outline', 'We create a structured course for you in seconds.'],
  ['Learn, export, share', 'Study it, download it, or share it with your team or students.'],
];

export function HowItWorks() {
  return (
    <section id="how" className="paper-grain relative bg-paper py-20 text-ink md:py-24">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-5 md:px-10 lg:grid-cols-[0.85fr_2fr]">
        <div>
          <Chapter n="01" label="How it works" dark={false} />
          <h2 className={`mt-5 ${H2}`}>
            <MaskLines lines={['From a topic', 'to a full course', <>in <em key="e" className="italic text-signal">3 steps.</em></>]} />
          </h2>
        </div>
        <div className="grid gap-10 sm:grid-cols-3 sm:gap-0">
          {STEPS.map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.12} className="sm:border-l sm:border-ink/20 sm:px-8">
              <p className="font-mono text-sm text-signal">0{i + 1}</p>
              <h3 className="mt-4 font-serif text-[26px] font-medium leading-tight">{t}</h3>
              <p className="mt-3 max-w-[16rem] font-grotesk text-[15px] leading-relaxed text-ink/70">{d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── 02 Inside a course: handwritten notes around the viewer ──────── */
const NOTES_LEFT = [
  ['Quizzes', 'to test your knowledge', 'M10 30 C 40 30, 70 40, 104 46 M104 46 L92 48 M104 46 L96 37'],
  ['Flashcards', 'to remember key concepts', 'M10 34 C 40 34, 70 30, 104 26 M104 26 L93 22 M104 26 L95 33'],
  ['Notes', 'to keep what matters', 'M10 20 C 40 24, 70 10, 104 8 M104 8 L93 5 M104 8 L95 15'],
];
const NOTES_RIGHT = [
  ['Progress', 'to always know where you are', 'M104 34 C 70 34, 40 24, 10 10 M10 10 L22 9 M10 10 L15 21'],
  ['AI Tutor', 'to explain, clarify, and go deeper', 'M104 20 C 70 20, 40 34, 10 42 M10 42 L21 44 M10 42 L18 34'],
];

function Note({ title, sub, d, side, delay }: { title: string; sub: string; d: string; side: 'l' | 'r'; delay: number }) {
  return (
    <Reveal delay={delay} className={`flex items-center gap-1 ${side === 'l' ? 'flex-row' : 'flex-row-reverse'}`}>
      <div className="w-32">
        <p className="font-hand text-[28px] font-semibold leading-none text-signal">{title}</p>
        <p className="mt-1 font-mono text-[11px] uppercase leading-snug tracking-[0.08em] text-ink/75">{sub}</p>
      </div>
      <DrawnArrow d={d} delay={delay + 0.3} className="h-12 w-24 shrink-0" />
    </Reveal>
  );
}

export function InsideCourse() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.9, 1]);
  const lift = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [50, 0]);

  return (
    <section id="inside" className="paper-grain relative overflow-hidden bg-paper text-ink">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="grid gap-12 border-t border-ink/15 py-20 md:py-24 lg:grid-cols-[0.85fr_2fr] lg:items-center">
          <div>
            <Chapter n="02" label="Inside a course" dark={false} />
            <h2 className={`mt-5 ${H2}`}>
              <MaskLines lines={['A complete', 'learning', 'experience.']} />
            </h2>
            <p className={LEAD}>
              More than lessons. Each course includes written lessons with illustrations, quizzes, flashcards, an AI tutor,
              progress tracking, and a certificate of completion.
            </p>
          </div>

          <div ref={ref} className="grid items-center gap-2 xl:grid-cols-[auto_1fr_auto]">
            <div className="hidden flex-col gap-10 xl:flex">
              {NOTES_LEFT.map(([t, s, d], i) => (
                <Note key={t} title={t} sub={s} d={d} side="l" delay={0.1 + i * 0.15} />
              ))}
            </div>
            <motion.div style={{ scale, y: lift }} className="rounded-2xl bg-[#26231F] p-2.5 shadow-[0_50px_100px_-40px_rgba(14,13,11,0.65)]">
              <MockLesson title="Digital Marketing Essentials" lesson="Lesson 2" heading="Building Your Strategy" progress={42} active={0} tutor image="/home/lighthouse.webp" />
            </motion.div>
            <div className="hidden flex-col gap-24 xl:flex">
              {NOTES_RIGHT.map(([t, s, d], i) => (
                <Note key={t} title={t} sub={s} d={d} side="r" delay={0.25 + i * 0.15} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 03 Key features ──────────────────────────────────────────────── */
const FEATURES = [
  [BookOpen, 'Lessons', 'Clear, structured content with illustrations.'],
  [ClipboardCheck, 'Quizzes', 'Check your understanding at every step.'],
  [Layers, 'Flashcards', 'Review and remember key ideas.'],
  [MessageCircle, 'AI Tutor', 'Get instant answers and deeper explanations.'],
  [Award, 'Certificates', 'A shareable certificate of completion.'],
] as const;

export function KeyFeatures() {
  return (
    <section id="features" className="paper-grain relative bg-paper text-ink">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="border-t border-ink/15 py-12">
          <Chapter n="03" label="Key features" dark={false} />
          <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-0">
            {FEATURES.map(([Icon, t, d], i) => (
              <Reveal key={t} delay={i * 0.08} className="flex gap-4 lg:border-l lg:border-ink/15 lg:px-6 lg:first:border-l-0 lg:first:pl-0">
                <Icon className="mt-0.5 h-7 w-7 shrink-0 text-ink" strokeWidth={1.4} />
                <div>
                  <p className="font-serif text-[20px] font-semibold leading-tight">{t}</p>
                  <p className="mt-1.5 font-grotesk text-[14px] leading-snug text-ink/70">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 04 Exports: real objects you can pick up ─────────────────────── */
function AudioCard() {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const bars = Array.from({ length: 30 }, (_, i) => 0.18 + Math.abs(Math.sin(i * 0.8) * Math.cos(i * 0.33)) * 0.82);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((x) => (x >= 100 ? 0 : x + 1)), 120);
    return () => clearInterval(id);
  }, [playing]);

  return (
    <div className="relative">
      <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-xl bg-[#EDE6D8] shadow-md" aria-hidden />
      <div className="absolute inset-0 translate-x-1 translate-y-1 rounded-xl bg-[#F4EEE2]" aria-hidden />
      <div className="relative rounded-xl bg-[#FFFDF8] p-5 shadow-[0_30px_60px_-24px_rgba(14,13,11,0.45)] ring-1 ring-ink/10">
        <div className="flex h-16 items-center justify-between gap-[3px]">
          {bars.map((h, i) => {
            const done = (i / bars.length) * 100 < t;
            return (
              <motion.span
                key={i}
                className={`w-[4px] rounded-full ${done || !playing ? 'bg-signal' : 'bg-signal/35'}`}
                style={{ height: `${h * 100}%` }}
                animate={playing ? { scaleY: [1, 0.45, 1] } : { scaleY: 1 }}
                transition={{ duration: 0.9 + (i % 4) * 0.15, repeat: playing ? Infinity : 0, delay: i * 0.02 }}
              />
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause preview' : 'Play preview'}
            className="grid h-10 w-10 place-items-center rounded-full bg-ink text-paper transition-transform hover:scale-105"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
          </button>
          <div className="text-right font-grotesk text-xs">
            <p className="font-semibold">Audio Course</p>
            <p className="text-ink/55">00:{String(Math.floor(t * 0.28)).padStart(2, '0')} / 28:36</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExportObject({ src, children, delay, tilt }: { src: string; children?: React.ReactNode; delay: number; tilt: string }) {
  return (
    <Reveal delay={delay} className="group">
      <div className={`relative transition-transform duration-500 ${tilt} group-hover:-translate-y-2 group-hover:rotate-0`}>
        <img src={src} alt="" loading="lazy" decoding="async" className="block w-full drop-shadow-[0_24px_30px_rgba(14,13,11,0.18)]" />
        {children}
      </div>
    </Reveal>
  );
}

export function Exports() {
  return (
    <section id="exports" className="paper-grain relative bg-paper text-ink">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="grid gap-12 border-t border-ink/15 py-20 md:py-24 lg:grid-cols-[0.85fr_2fr] lg:items-center">
          <div>
            <Chapter n="04" label="Exports" dark={false} />
            <h2 className={`mt-5 ${H2}`}>
              <MaskLines lines={['Take your course', 'anywhere.']} />
            </h2>
            <p className={LEAD}>Download and use your course in the format that fits you best.</p>
          </div>
          <div className="grid grid-cols-2 items-center gap-6 md:grid-cols-4">
            <ExportObject src="/home/notebook.webp" delay={0} tilt="-rotate-2">
              <div className="absolute left-[29%] top-[9%] w-[50%] -rotate-[4deg] text-ink">
                <p className="font-mono text-[7px] uppercase tracking-widest text-signal">Coursbit</p>
                <p className="mt-0.5 font-serif text-[clamp(10px,0.95vw,14px)] font-semibold leading-[1.05]">Digital Marketing Essentials</p>
                <p className="mt-0.5 font-grotesk text-[8px] text-ink/60">PDF Workbook</p>
              </div>
            </ExportObject>
            <ExportObject src="/home/ppt.webp" delay={0.1} tilt="rotate-1">
              <div className="absolute left-[27%] top-[38%] w-[46%] -rotate-[6deg] text-paper">
                <p className="font-serif text-[clamp(13px,1.35vw,19px)] font-semibold leading-[1.05]">Digital Marketing Essentials</p>
                <p className="mt-3 font-mono text-[8px] uppercase text-paper/85">PPT</p>
              </div>
            </ExportObject>
            <ExportObject src="/home/certificate.webp" delay={0.2} tilt="rotate-1">
              <div className="absolute inset-x-[24%] top-[17%] text-center text-ink">
                <p className="font-serif text-[clamp(9px,0.85vw,12px)] font-semibold leading-tight">Certificate of Completion</p>
              </div>
              <div className="absolute inset-x-[24%] bottom-[15%] text-center text-ink">
                <p className="font-serif text-[clamp(8px,0.75vw,11px)] font-semibold leading-tight">Digital Marketing Essentials</p>
              </div>
            </ExportObject>
            <Reveal delay={0.3}>
              <AudioCard />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 05 Languages: the same course typed in eight languages ───────── */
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
      }, 40);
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
    <section id="languages" className="relative bg-ink py-20 md:py-24">
      <div ref={ref} className="mx-auto grid max-w-[1280px] gap-12 px-5 md:px-10 lg:grid-cols-[0.85fr_2fr]">
        <div className="lg:border-r lg:border-ink-line lg:pr-10">
          <Chapter n="05" label="Languages" />
          <p className="mt-5 font-serif text-[clamp(2.6rem,4.6vw,3.8rem)] font-medium leading-none text-paper">
            <CountUp to={23} start={inView} /> languages.
          </p>
          <p className="mt-5 max-w-xs font-grotesk text-[16px] leading-relaxed text-paper/70">
            Create, learn and export courses in your language — and 22 more.
          </p>
        </div>
        <div className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">
          {TITLES.map(([t, l], i) => (
            <div key={l} className="min-h-[92px] border-b border-ink-line py-5">
              <p className="font-grotesk text-[16px] leading-snug text-paper">
                <Typed text={t} start={inView} delay={i * 240} />
              </p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/45">{l}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── 06 Plans ─────────────────────────────────────────────────────── */
const PLANS = [
  {
    name: 'Free',
    price: '$0',
    per: 'forever',
    lines: ['Create up to 10 courses', 'Core features (lessons, quizzes, flashcards, AI tutor)', 'Export to PDF', 'Access in 23 languages'],
    cta: 'Start free',
    plan: null,
  },
  {
    name: 'Monthly',
    price: '$9.99',
    per: 'month',
    lines: ['Unlimited courses', 'All features included', 'Export to PDF, PowerPoint and audio', 'Access in 23 languages'],
    cta: 'Get Monthly',
    plan: 'monthly',
    featured: true,
  },
  {
    name: 'Yearly',
    price: '$79.99',
    per: 'year',
    lines: ['Unlimited courses', 'All features included', 'Export to PDF, PowerPoint and audio', 'Access in 23 languages', 'Save 33% vs. monthly'],
    cta: 'Get Yearly',
    plan: 'yearly',
  },
];

export function HomePricing() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return (
    <section id="pricing" className="paper-grain relative bg-paper py-20 text-ink md:py-24">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-5 md:px-10 lg:grid-cols-[0.85fr_2fr]">
        <div>
          <Chapter n="06" label="Plans" dark={false} />
          <h2 className={`mt-5 ${H2}`}>
            <MaskLines lines={['Simple plans', 'for every learner.']} />
          </h2>
          <p className={LEAD}>Choose the plan that fits your goals. Upgrade or cancel anytime.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.1}>
              <div
                className={`relative flex h-full flex-col rounded-lg p-7 transition-transform duration-300 hover:-translate-y-1 ${
                  p.featured
                    ? 'bg-[#FBE9DD] ring-2 ring-signal/70 shadow-[0_30px_60px_-30px_rgba(255,90,31,0.55)]'
                    : 'border-l border-ink/15 md:rounded-none'
                }`}
              >
                {p.featured && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded bg-signal px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-paper">
                    Most popular
                  </span>
                )}
                <p className="font-serif text-2xl font-semibold">{p.name}</p>
                <p className="mt-3 font-serif text-5xl font-medium">
                  {p.price}
                  <span className="ml-1 font-grotesk text-sm text-ink/55">/ {p.per}</span>
                </p>
                <ul className="mt-6 flex-1 space-y-2.5 font-grotesk text-[14px] text-ink/80">
                  {p.lines.map((l) => (
                    <li key={l} className="flex gap-2.5">
                      <span className="text-ink">✓</span>
                      {l}
                    </li>
                  ))}
                </ul>
                <Link
                  to={!isAuthenticated ? '/register' : p.plan ? '/billing' : '/dashboard'}
                  className={`mt-8 rounded-md py-3 text-center font-grotesk text-sm font-semibold transition-colors ${
                    p.featured ? 'bg-signal text-ink hover:bg-ink hover:text-paper' : 'ring-1 ring-ink/40 hover:bg-ink hover:text-paper'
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
    <section className="paper-grain relative bg-paper text-ink">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="mx-auto max-w-[860px] border-t border-ink/15 py-16 text-center">
          <div className="min-h-[150px]">
            <AnimatePresence mode="wait">
              <motion.blockquote key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5 }}>
                <p className="font-serif text-[clamp(1.3rem,2.2vw,1.8rem)] italic leading-snug">“{t.quote}”</p>
                <footer className="mt-5 font-mono text-[11px] uppercase tracking-[0.2em] text-ink/55">
                  {t.name} · {t.role}
                </footer>
              </motion.blockquote>
            </AnimatePresence>
          </div>
          <div className="mt-4 flex justify-center gap-2">
            {testimonials.map((x, k) => (
              <button key={x.name} onClick={() => setI(k)} aria-label={`Quote ${k + 1}`} className={`h-1 transition-all ${k === i ? 'w-10 bg-signal' : 'w-5 bg-ink/20'}`} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 07 FAQ ───────────────────────────────────────────────────────── */
export function HomeFAQ() {
  const [open, setOpen] = useState<number | null>(null);
  const half = Math.ceil(faqs.length / 2);
  const col = (items: typeof faqs, offset: number) => (
    <div>
      {items.map((f, k) => {
        const idx = k + offset;
        return (
          <div key={f.question} className="border-b border-ink/15">
            <button onClick={() => setOpen(open === idx ? null : idx)} aria-expanded={open === idx} className="flex w-full items-center gap-5 py-4 text-left">
              <span className="font-mono text-xs text-ink/60">{String(idx + 1).padStart(2, '0')}</span>
              <span className="flex-1 font-grotesk text-[15px] font-medium">{f.question}</span>
              <span className={`text-lg transition-transform duration-300 ${open === idx ? 'rotate-45 text-signal' : ''}`} aria-hidden>+</span>
            </button>
            <AnimatePresence initial={false}>
              {open === idx && (
                <motion.p
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden pb-5 pl-9 font-grotesk text-sm leading-relaxed text-ink/70"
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
    <section className="paper-grain relative bg-paper pb-20 text-ink md:pb-24">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="grid gap-12 border-t border-ink/15 pt-16 lg:grid-cols-[0.85fr_2fr]">
          <div>
            <Chapter n="07" label="FAQ" dark={false} />
            <h2 className="mt-5 font-serif text-[clamp(2rem,3.4vw,2.8rem)] font-medium leading-[1.08]">
              Questions?
              <br />
              We’ve got answers.
            </h2>
          </div>
          <div className="grid gap-x-12 md:grid-cols-2">
            {col(faqs.slice(0, half), 0)}
            {col(faqs.slice(half), half)}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Closing: the mountain at dusk ────────────────────────────────── */
export function Closing() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [60, 0]);
  return (
    <section ref={ref} className="relative overflow-hidden bg-ink">
      <motion.img
        src="/home/closing.webp"
        alt=""
        loading="lazy"
        decoding="async"
        style={{ y }}
        className="pointer-events-none absolute left-1/2 top-0 h-full w-auto max-w-none -translate-x-1/2 object-cover opacity-90 [mask-image:radial-gradient(ellipse_55%_75%_at_50%_45%,#000_45%,transparent_85%)]"
      />
      <div className="relative z-10 mx-auto grid min-h-[380px] max-w-[1280px] items-center gap-10 px-5 py-20 md:px-10 lg:grid-cols-2">
        <h2 className="font-serif text-[clamp(2.4rem,4.4vw,3.9rem)] font-medium leading-[1.04] text-paper [text-shadow:0_2px_30px_rgba(0,0,0,0.6)]">
          <MaskLines lines={['Turn your next idea', <>into a course <em key="e" className="italic text-signal">today.</em></>]} />
        </h2>
        <div className="lg:justify-self-end">
          <TopicForm id="topic-end" placeholder="Enter a topic (e.g. Productivity, Data Analysis, Photography)" />
        </div>
      </div>
    </section>
  );
}

export function HomeFooter() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return (
    <footer className="bg-ink text-paper/70">
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="flex flex-col gap-8 border-t border-ink-line py-8 md:flex-row md:items-center md:justify-between">
          <Link to="/" className="flex items-center gap-2 font-serif text-2xl text-paper">
            <BookMark className="h-5 w-6" /> Coursbit
          </Link>
          <nav className="flex flex-wrap gap-x-10 gap-y-3 font-grotesk text-sm">
            <a href="/#features" className="hover:text-paper">Features</a>
            <a href="/#pricing" className="hover:text-paper">Plans</a>
            <a href="/#languages" className="hover:text-paper">Languages</a>
            <a href="/#inside" className="hover:text-paper">Examples</a>
            <Link to="/blog" className="hover:text-paper">Resources</Link>
          </nav>
          <div className="flex items-center gap-6">
            {isAuthenticated ? (
              <Link to="/dashboard" className="rounded-md bg-signal px-5 py-2.5 font-grotesk text-sm font-semibold text-ink hover:bg-paper">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="font-grotesk text-sm hover:text-paper">Log in</Link>
                <Link to="/register" className="rounded-md bg-signal px-5 py-2.5 font-grotesk text-sm font-semibold text-ink hover:bg-paper">Start free</Link>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-ink-line py-5 font-mono text-[11px] text-paper/45 md:flex-row md:justify-between">
          <nav className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/pricing" className="hover:text-paper">Pricing</Link>
            <Link to="/contact" className="hover:text-paper">Contact</Link>
            <Link to="/terms" className="hover:text-paper">Terms</Link>
            <Link to="/privacy" className="hover:text-paper">Privacy</Link>
            <Link to="/refund" className="hover:text-paper">Refunds</Link>
            <Link to="/cancellation" className="hover:text-paper">Cancellation</Link>
          </nav>
          <p>© {new Date().getFullYear()} Coursbit</p>
        </div>
      </div>
    </footer>
  );
}
