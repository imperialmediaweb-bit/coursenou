import { useState, type FormEvent, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import { MaskLines } from './Reveal';

const EXAMPLES = ['Sourdough baking', 'Python for analysts', 'Negotiation', 'Watercolour basics'];

export function HomeNav() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-ink-line/60 bg-ink/80 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-5 md:px-10">
        <Link to="/" className="font-serif text-2xl italic tracking-tight text-paper">
          Coursbit<span className="text-signal">.</span>
        </Link>
        <div className="hidden items-center gap-9 font-grotesk text-sm text-paper/70 md:flex">
          <a href="#how" className="transition-colors hover:text-paper">How it works</a>
          <a href="#inside" className="transition-colors hover:text-paper">Inside a course</a>
          <a href="#pricing" className="transition-colors hover:text-paper">Pricing</a>
          <Link to="/blog" className="transition-colors hover:text-paper">Blog</Link>
        </div>
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <Link to="/dashboard" className="rounded-full bg-paper px-5 py-2 font-grotesk text-sm font-medium text-ink transition-colors hover:bg-signal hover:text-paper">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="px-3 py-2 font-grotesk text-sm text-paper/70 transition-colors hover:text-paper">
                Sign in
              </Link>
              <Link to="/register" className="rounded-full bg-paper px-5 py-2 font-grotesk text-sm font-medium text-ink transition-colors hover:bg-signal hover:text-paper">
                Start free
              </Link>
            </>
          )}
        </div>
        <button
          className="font-grotesk text-sm text-paper md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Menu"
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </nav>
      {open && (
        <div className="border-t border-ink-line bg-ink px-5 pb-6 pt-4 md:hidden">
          <div className="flex flex-col gap-4 font-serif text-2xl text-paper">
            <a href="#how" onClick={() => setOpen(false)}>How it works</a>
            <a href="#inside" onClick={() => setOpen(false)}>Inside a course</a>
            <a href="#pricing" onClick={() => setOpen(false)}>Pricing</a>
            <Link to="/blog">Blog</Link>
            <Link to={isAuthenticated ? '/dashboard' : '/login'}>{isAuthenticated ? 'Dashboard' : 'Sign in'}</Link>
          </div>
        </div>
      )}
    </header>
  );
}

/** The topic box: the product's whole promise in one field. */
export function TopicForm({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const [topic, setTopic] = useState('');
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const navigate = useNavigate();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = topic.trim();
    try {
      if (t) sessionStorage.setItem('pendingTopic', t);
    } catch {
      /* storage blocked: the create page simply starts empty */
    }
    navigate(isAuthenticated ? `/create${t ? `?title=${encodeURIComponent(t)}` : ''}` : '/register');
  };

  const dark = tone === 'dark';
  return (
    <form onSubmit={submit} className="w-full max-w-xl">
      <label htmlFor={`topic-${tone}`} className={`mb-3 block font-grotesk text-xs uppercase tracking-[0.22em] ${dark ? 'text-ash' : 'text-ink/60'}`}>
        What do you want to teach or learn?
      </label>
      <div className={`flex flex-col gap-2 border-b-2 pb-2 sm:flex-row sm:items-center ${dark ? 'border-paper/30 focus-within:border-signal' : 'border-ink/30 focus-within:border-signal'} transition-colors`}>
        <input
          id={`topic-${tone}`}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          maxLength={200}
          placeholder="e.g. Sourdough baking for beginners"
          className={`min-w-0 flex-1 bg-transparent py-2 font-serif text-xl outline-none placeholder:italic md:text-2xl ${dark ? 'text-paper placeholder:text-paper/30' : 'text-ink placeholder:text-ink/35'}`}
        />
        <button
          type="submit"
          className={`group inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-grotesk text-sm font-semibold transition-transform hover:scale-[1.03] active:scale-[0.98] ${dark ? 'bg-signal text-paper' : 'bg-ink text-paper'}`}
        >
          Build my course
          <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
        </button>
      </div>
      <div className={`mt-4 flex flex-wrap gap-x-4 gap-y-2 font-grotesk text-xs ${dark ? 'text-ash' : 'text-ink/55'}`}>
        <span>Try:</span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => setTopic(ex)}
            className={`underline decoration-dotted underline-offset-4 transition-colors ${dark ? 'hover:text-paper' : 'hover:text-ink'}`}
          >
            {ex}
          </button>
        ))}
      </div>
    </form>
  );
}

/** Three real screens from the product, stacked like prints on a desk. */
function ScreenStack() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 80, damping: 18 });
  const sy = useSpring(my, { stiffness: 80, damping: 18 });
  const rotY = useTransform(sx, [-0.5, 0.5], [-7, 7]);
  const rotX = useTransform(sy, [-0.5, 0.5], [6, -6]);
  const backX = useTransform(sx, [-0.5, 0.5], [-18, 18]);
  const frontX = useTransform(sx, [-0.5, 0.5], [14, -14]);

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  return (
    <div
      className="relative mx-auto aspect-[5/4] w-full max-w-[640px] [perspective:1400px]"
      onMouseMove={onMove}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      <motion.div style={{ rotateX: rotX, rotateY: rotY }} className="relative h-full w-full [transform-style:preserve-3d]">
        <motion.figure
          style={{ x: backX }}
          initial={reduce ? false : { opacity: 0, y: 40, rotate: -9 }}
          animate={{ opacity: 1, y: 0, rotate: -6 }}
          transition={{ duration: 1.2, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-0 top-[6%] w-[62%] overflow-hidden rounded-md border border-paper/10 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]"
        >
          <img src="/home/certificate.jpg" alt="A Coursbit certificate of completion" className="block w-full" loading="eager" />
        </motion.figure>
        <motion.figure
          initial={reduce ? false : { opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0, rotate: 1.5 }}
          transition={{ duration: 1.2, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="absolute right-0 top-0 w-[78%] overflow-hidden rounded-md border border-paper/10 shadow-[0_40px_80px_-24px_rgba(0,0,0,0.9)] [transform:translateZ(40px)]"
        >
          <img src="/home/lesson.jpg" alt="A generated lesson with illustration and sections" className="block w-full" loading="eager" />
        </motion.figure>
        <motion.figure
          style={{ x: frontX }}
          initial={reduce ? false : { opacity: 0, y: 80, rotate: 8 }}
          animate={{ opacity: 1, y: 0, rotate: 4 }}
          transition={{ duration: 1.2, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="absolute bottom-0 left-[14%] w-[52%] overflow-hidden rounded-md border border-paper/10 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.9)] [transform:translateZ(80px)]"
        >
          <img src="/home/quiz.jpg" alt="Quiz results after finishing a course" className="block w-full" loading="eager" />
        </motion.figure>
      </motion.div>
      <p className="absolute -bottom-10 right-0 font-serif text-sm italic text-ash">
        Fig. 1 — real screens, one course, one sentence typed.
      </p>
    </div>
  );
}

export default function HomeHero() {
  return (
    <section className="relative overflow-hidden bg-ink pb-28 pt-32 md:pb-36 md:pt-40">
      <div className="mx-auto grid max-w-[1320px] items-center gap-16 px-5 md:px-10 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="mb-8 font-grotesk text-xs uppercase tracking-[0.3em] text-ash">
            <span className="mr-3 inline-block h-2 w-2 translate-y-[-1px] rounded-full bg-signal align-middle" />
            Course builder · 23 languages
          </p>
          <h1 className="font-serif text-[clamp(3rem,7.2vw,6.6rem)] font-light leading-[0.95] tracking-[-0.02em] text-paper">
            <MaskLines
              lines={[
                'Any subject.',
                <>A real course</>,
                <>
                  by <em className="font-normal italic text-signal">tonight.</em>
                </>,
              ]}
            />
          </h1>
          <p className="mt-8 max-w-md font-grotesk text-lg leading-relaxed text-paper/65">
            Type one sentence. Get written lessons with illustrations, a quiz, flashcards, a tutor you can
            question, and a certificate at the end. Export it to PDF or PowerPoint when you are done.
          </p>
          <div className="mt-12">
            <TopicForm />
          </div>
        </div>
        <ScreenStack />
      </div>
    </section>
  );
}
