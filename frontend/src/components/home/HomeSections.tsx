import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useReducedMotion, AnimatePresence } from 'framer-motion';
import { Reveal, MaskLines, Chapter } from './Reveal';
import { TopicForm } from './HomeHero';
import { faqs } from '../landing/FAQ';
import { testimonials } from '../landing/Testimonials';

const LANGUAGES = [
  'English', 'Español', 'Français', 'Deutsch', 'Italiano', 'Português', 'Nederlands',
  'Русский', '中文', '日本語', '한국어', 'العربية', 'हिन्दी', 'Türkçe', 'Polski', 'Svenska',
  'Norsk', 'Dansk', 'Suomi', 'Čeština', 'Română', 'Magyar', 'Ελληνικά',
];

/* ── Languages ribbon ─────────────────────────────────────────────── */
export function LanguageRibbon() {
  const row = [...LANGUAGES, ...LANGUAGES];
  return (
    <div className="relative overflow-hidden border-y border-ink-line bg-ink py-5" aria-label="Supported languages">
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-serif text-2xl italic text-paper/40 [animation-duration:60s] motion-reduce:animate-none">
        {row.map((l, i) => (
          <span key={i} className="flex items-center gap-10">
            {l}
            <span className="text-signal not-italic">✳</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── How it works: sticky title, steps scroll past it ─────────────── */
const STEPS = [
  {
    n: 'I',
    title: 'Say what it is about.',
    body: 'A subject, a skill, a chapter of your own book. Pick the language and how deep it should go.',
    img: '/home/dashboard.jpg',
    alt: 'The Coursbit dashboard listing courses',
  },
  {
    n: 'II',
    title: 'Shape the outline.',
    body: 'You get topics and lessons to review first. Rename, reorder, delete or add before anything is written.',
    img: '/home/lesson.jpg',
    alt: 'A lesson page with its table of contents',
  },
  {
    n: 'III',
    title: 'Learn it, then hand it out.',
    body: 'Read, take the quiz, drill the flashcards, ask the tutor. Share a public link or export PDF and slides.',
    img: '/home/flashcards.jpg',
    alt: 'Flashcards generated from a course',
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="bg-ink py-28 md:py-40">
      <div className="mx-auto grid max-w-[1320px] gap-16 px-5 md:px-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Chapter n="01" label="How it works" />
          <h2 className="mt-8 font-serif text-[clamp(2.5rem,5vw,4.5rem)] font-light leading-[1] text-paper">
            <MaskLines lines={['Three steps,', <em key="e" className="italic text-paper/60">no blank page.</em>]} />
          </h2>
          <p className="mt-6 max-w-sm font-grotesk text-paper/55">
            Most of the work in a course is structure. Coursbit drafts it; you stay the editor.
          </p>
        </div>
        <div className="space-y-24">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={0.05 * i}>
              <article className="group grid gap-8 md:grid-cols-[auto_1fr]">
                <span className="font-serif text-7xl font-light italic leading-none text-signal/90">{s.n}</span>
                <div>
                  <h3 className="font-serif text-3xl text-paper">{s.title}</h3>
                  <p className="mt-3 max-w-md font-grotesk leading-relaxed text-paper/60">{s.body}</p>
                  <div className="mt-8 overflow-hidden rounded-sm border border-ink-line">
                    <img
                      src={s.img}
                      alt={s.alt}
                      loading="lazy"
                      className="block w-full grayscale-[35%] transition duration-700 group-hover:scale-[1.02] group-hover:grayscale-0"
                    />
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Inside a course: paper section, screen grows as you scroll ───── */
const NOTES = [
  { label: 'Lessons in sections', note: 'Why it matters, how it works, a worked example, mistakes to avoid.', pos: 'left-[2%] top-[18%]' },
  { label: 'Quiz & certificate', note: 'Pass the quiz, finish the lessons, get a certificate with an ID.', pos: 'right-[2%] top-[8%]' },
  { label: 'Tutor chat', note: 'Ask about the lesson you are on. Answers stay on the course.', pos: 'right-[4%] bottom-[14%]' },
  { label: 'Notes & bookmarks', note: 'Write beside the lesson. Find saved spots again later.', pos: 'left-[4%] bottom-[8%]' },
];

export function InsideCourse() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 0.45], reduce ? [1, 1] : [0.82, 1]);
  const radius = useTransform(scrollYProgress, [0, 0.45], reduce ? [6, 6] : [28, 6]);

  return (
    <section id="inside" className="relative bg-paper py-28 text-ink md:py-40">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <Chapter n="02" label="Inside a course" dark={false} />
        <div className="mt-8 grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-end">
          <h2 className="font-serif text-[clamp(2.5rem,5.5vw,5rem)] font-light leading-[0.98]">
            <MaskLines lines={['Not a wall of text.', <em key="e" className="italic">A place to study.</em>]} />
          </h2>
          <p className="max-w-md font-grotesk text-lg leading-relaxed text-ink/65">
            Every course comes with the tools people actually use to learn, already wired to the material.
          </p>
        </div>

        <div ref={ref} className="relative mt-20">
          <motion.div
            style={{ scale, borderRadius: radius }}
            className="relative overflow-hidden border border-ink/10 shadow-[0_50px_100px_-40px_rgba(14,13,11,0.55)]"
          >
            <img src="/home/lesson.jpg" alt="A full lesson in the Coursbit course viewer" loading="lazy" className="block w-full" />
          </motion.div>
          {NOTES.map((n, i) => (
            <Reveal key={n.label} delay={0.15 + i * 0.1} className={`absolute hidden max-w-[230px] lg:block ${n.pos}`}>
              <div className="rotate-[-1.5deg] bg-paper p-4 shadow-[6px_6px_0_0_#0E0D0B] ring-1 ring-ink">
                <p className="font-grotesk text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">{n.label}</p>
                <p className="mt-1.5 font-serif text-[15px] leading-snug">{n.note}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Mobile version of the annotations */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:hidden">
          {NOTES.map((n) => (
            <div key={n.label} className="border-t border-ink/20 pt-4">
              <p className="font-grotesk text-[11px] font-semibold uppercase tracking-[0.18em] text-signal">{n.label}</p>
              <p className="mt-1.5 font-serif text-lg leading-snug">{n.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Exports: things you can hold ─────────────────────────────────── */
function Waveform() {
  const reduce = useReducedMotion();
  const bars = Array.from({ length: 28 }, (_, i) => 0.25 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37)) * 0.75);
  return (
    <div className="flex h-24 w-full items-center justify-between overflow-hidden">
      {bars.map((h, i) => (
        <motion.span
          key={i}
          className="w-[5px] rounded-full bg-paper"
          style={{ height: `${h * 100}%` }}
          animate={reduce ? undefined : { scaleY: [1, 0.45, 1] }}
          transition={{ duration: 1.4 + (i % 5) * 0.15, repeat: Infinity, ease: 'easeInOut', delay: i * 0.04 }}
        />
      ))}
    </div>
  );
}

export function Exports() {
  return (
    <section className="bg-paper-2 py-28 text-ink md:py-36">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <Chapter n="03" label="Take it with you" dark={false} />
        <h2 className="mt-8 max-w-3xl font-serif text-[clamp(2.3rem,4.6vw,4.2rem)] font-light leading-[1]">
          <MaskLines lines={['Print it, present it,', <em key="e" className="italic">play it on a walk.</em>]} />
        </h2>

        <div className="mt-16 grid gap-px overflow-hidden border border-ink/15 bg-ink/15 md:grid-cols-2 lg:grid-cols-4">
          <Reveal className="bg-paper p-8">
            <div className="relative h-48">
              <div className="absolute inset-x-6 top-2 h-44 rotate-[-4deg] bg-[#FBF8F2] shadow-md" />
              <div className="absolute inset-x-6 top-2 flex h-44 rotate-[2deg] flex-col bg-[#FFFDF8] p-5 shadow-lg">
                <span className="font-grotesk text-[9px] uppercase tracking-[0.2em] text-signal">Course workbook</span>
                <span className="mt-3 font-serif text-xl leading-tight">Introduction to Python</span>
                <span className="mt-auto h-1 w-10 bg-signal" />
              </div>
            </div>
            <h3 className="mt-6 font-serif text-2xl">PDF workbook</h3>
            <p className="mt-2 font-grotesk text-sm text-ink/60">A cover, every lesson, ready to print. All plans.</p>
          </Reveal>
          <Reveal className="bg-paper p-8" delay={0.08}>
            <div className="relative h-48">
              {[0, 1, 2].map((k) => (
                <div
                  key={k}
                  className="absolute left-1/2 top-6 h-32 w-[72%] -translate-x-1/2 border border-ink/10 bg-ink p-4 text-paper shadow-lg"
                  style={{ transform: `translateX(-50%) rotate(${(k - 1) * 7}deg) translateY(${k * 4}px)` }}
                >
                  <span className="font-serif text-sm italic">Slide {k + 1}</span>
                  <span className="mt-3 block h-1.5 w-2/3 bg-paper/20" />
                  <span className="mt-1.5 block h-1.5 w-1/2 bg-paper/20" />
                </div>
              ))}
            </div>
            <h3 className="mt-6 font-serif text-2xl">PowerPoint deck</h3>
            <p className="mt-2 font-grotesk text-sm text-ink/60">One slide per lesson, editable. Paid plans.</p>
          </Reveal>
          <Reveal className="bg-ink p-8 text-paper" delay={0.16}>
            <div className="flex h-48 items-center">
              <Waveform />
            </div>
            <h3 className="mt-6 font-serif text-2xl">Read aloud</h3>
            <p className="mt-2 font-grotesk text-sm text-paper/60">Listen to any lesson instead of reading it. Paid plans.</p>
          </Reveal>
          <Reveal className="bg-paper p-8" delay={0.24}>
            <div className="h-48 overflow-hidden">
              <img src="/home/certificate.jpg" alt="Certificate of completion" loading="lazy" className="w-full rotate-[-2deg] shadow-lg" />
            </div>
            <h3 className="mt-6 font-serif text-2xl">Certificate</h3>
            <p className="mt-2 font-grotesk text-sm text-ink/60">Earned by finishing, with a public ID anyone can check.</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ── Pricing: editorial columns ───────────────────────────────────── */
const PLANS = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    lines: ['Up to 10 courses', 'Up to 5 topics per course', 'Quizzes & certificates', 'PDF export', '23 languages'],
    cta: 'Start free',
    to: '/register',
  },
  {
    name: 'Monthly',
    price: '$9.99',
    period: 'per month',
    lines: ['Unlimited courses', 'Up to 20 topics per course', 'PowerPoint export', 'Read-aloud audio', 'Everything in Free'],
    cta: 'Choose monthly',
    to: '/billing',
  },
  {
    name: 'Yearly',
    price: '$79.99',
    period: 'per year — save 33%',
    lines: ['Everything in Monthly', 'Priority support', '$6.67 a month, billed yearly'],
    cta: 'Choose yearly',
    to: '/billing',
    featured: true,
  },
];

export function HomePricing() {
  return (
    <section id="pricing" className="bg-ink py-28 md:py-40">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <Chapter n="04" label="Pricing" />
        <h2 className="mt-8 font-serif text-[clamp(2.5rem,5vw,4.5rem)] font-light leading-[1] text-paper">
          <MaskLines lines={['Start free.', <em key="e" className="italic text-paper/60">Pay when it earns its keep.</em>]} />
        </h2>
        <div className="mt-16 grid border-t border-ink-line md:grid-cols-3">
          {PLANS.map((p, i) => (
            <Reveal
              key={p.name}
              delay={i * 0.08}
              className={`relative flex flex-col border-b border-ink-line py-10 md:border-b-0 md:px-10 ${i > 0 ? 'md:border-l' : 'md:pl-0'} ${
                p.featured ? 'md:bg-ink-2' : ''
              }`}
            >
              {p.featured && (
                <span className="absolute right-0 top-6 font-grotesk text-[10px] uppercase tracking-[0.25em] text-signal md:right-10">
                  Best value
                </span>
              )}
              <p className="font-grotesk text-xs uppercase tracking-[0.25em] text-ash">{p.name}</p>
              <p className="mt-6 font-serif text-6xl font-light text-paper">{p.price}</p>
              <p className="mt-2 font-serif italic text-ash">{p.period}</p>
              <ul className="mt-8 flex-1 space-y-3 font-grotesk text-paper/75">
                {p.lines.map((l) => (
                  <li key={l} className="flex gap-3">
                    <span className="text-signal" aria-hidden>—</span>
                    {l}
                  </li>
                ))}
              </ul>
              <Link
                to={p.to}
                className={`mt-10 inline-flex items-center justify-center rounded-full px-6 py-3 font-grotesk text-sm font-semibold transition-colors ${
                  p.featured ? 'bg-signal text-paper hover:bg-paper hover:text-ink' : 'border border-paper/30 text-paper hover:border-paper'
                }`}
              >
                {p.cta}
              </Link>
            </Reveal>
          ))}
        </div>
        <p className="mt-8 font-grotesk text-sm text-ash">
          Cancel any time. Full terms on the{' '}
          <Link to="/pricing" className="underline underline-offset-4 hover:text-paper">pricing page</Link>.
        </p>
      </div>
    </section>
  );
}

/* ── Voices ───────────────────────────────────────────────────────── */
export function Voices() {
  const [i, setI] = useState(0);
  const t = testimonials[i];
  return (
    <section className="bg-paper py-28 text-ink md:py-36">
      <div className="mx-auto max-w-[1100px] px-5 md:px-10">
        <Chapter n="05" label="In their words" dark={false} />
        <div className="mt-12 min-h-[260px]">
          <AnimatePresence mode="wait">
            <motion.blockquote
              key={i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.5 }}
            >
              <p className="font-serif text-[clamp(1.6rem,3.2vw,2.6rem)] font-light leading-[1.2]">
                <span className="text-signal">“</span>
                {t.quote}
                <span className="text-signal">”</span>
              </p>
              <footer className="mt-8 font-grotesk text-sm uppercase tracking-[0.2em] text-ink/60">
                {t.name} · {t.role}
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>
        <div className="mt-10 flex gap-3">
          {testimonials.map((x, k) => (
            <button
              key={x.name}
              onClick={() => setI(k)}
              aria-label={`Show quote from ${x.name}`}
              className={`h-1 transition-all ${k === i ? 'w-12 bg-ink' : 'w-6 bg-ink/25 hover:bg-ink/50'}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── FAQ ──────────────────────────────────────────────────────────── */
export function HomeFAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="bg-ink py-28 md:py-40">
      <div className="mx-auto grid max-w-[1320px] gap-16 px-5 md:px-10 lg:grid-cols-[0.7fr_1.3fr]">
        <div>
          <Chapter n="06" label="Questions" />
          <h2 className="mt-8 font-serif text-[clamp(2.3rem,4.5vw,4rem)] font-light leading-[1] text-paper">
            Asked, <em className="italic text-paper/60">answered.</em>
          </h2>
          <p className="mt-6 font-grotesk text-paper/55">
            Something else? <Link to="/contact" className="text-paper underline underline-offset-4 hover:text-signal">Write to us</Link>.
          </p>
        </div>
        <div className="border-t border-ink-line">
          {faqs.map((f, k) => (
            <div key={f.question} className="border-b border-ink-line">
              <button
                onClick={() => setOpen(open === k ? null : k)}
                aria-expanded={open === k}
                className="flex w-full items-baseline gap-6 py-6 text-left"
              >
                <span className="font-grotesk text-xs text-signal">{String(k + 1).padStart(2, '0')}</span>
                <span className="flex-1 font-serif text-xl text-paper md:text-2xl">{f.question}</span>
                <span className={`font-grotesk text-xl text-ash transition-transform ${open === k ? 'rotate-45' : ''}`} aria-hidden>
                  +
                </span>
              </button>
              <AnimatePresence initial={false}>
                {open === k && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="max-w-2xl pb-7 pl-10 font-grotesk leading-relaxed text-paper/60">{f.answer}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Closing call + footer ────────────────────────────────────────── */
export function Closing() {
  return (
    <section className="relative overflow-hidden bg-signal py-28 text-ink md:py-36">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10">
        <h2 className="max-w-5xl font-serif text-[clamp(3rem,8vw,7.5rem)] font-light leading-[0.92] tracking-[-0.02em]">
          <MaskLines lines={['What will you', <em key="e" className="italic">teach first?</em>]} />
        </h2>
        <div className="mt-14">
          <TopicForm tone="light" />
        </div>
      </div>
    </section>
  );
}

export function HomeFooter() {
  return (
    <footer className="bg-ink py-16 text-paper/60">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-10 px-5 md:flex-row md:items-end md:justify-between md:px-10">
        <div>
          <p className="font-serif text-5xl italic text-paper">
            Coursbit<span className="text-signal">.</span>
          </p>
          <p className="mt-3 max-w-xs font-grotesk text-sm">Courses from a sentence. Lessons, quizzes, certificates.</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-12 gap-y-3 font-grotesk text-sm sm:grid-cols-3">
          <Link to="/pricing" className="hover:text-paper">Pricing</Link>
          <Link to="/blog" className="hover:text-paper">Blog</Link>
          <Link to="/contact" className="hover:text-paper">Contact</Link>
          <Link to="/terms" className="hover:text-paper">Terms</Link>
          <Link to="/privacy" className="hover:text-paper">Privacy</Link>
          <Link to="/refund" className="hover:text-paper">Refunds</Link>
          <Link to="/cancellation" className="hover:text-paper">Cancellation</Link>
          <Link to="/login" className="hover:text-paper">Sign in</Link>
        </nav>
      </div>
      <div className="mx-auto mt-12 max-w-[1320px] border-t border-ink-line px-5 pt-6 font-grotesk text-xs md:px-10">
        © {new Date().getFullYear()} Coursbit
      </div>
    </footer>
  );
}
