import { useState, type FormEvent, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import { MaskLines } from './Reveal';
import { BookMark } from './Art';
import { MockLesson, MockQuiz, MockCertificate } from './Mocks';

export function HomeNav() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [open, setOpen] = useState(false);
  const links = [
    ['Features', '#features'],
    ['Plans', '#pricing'],
    ['Languages', '#languages'],
    ['Examples', '#inside'],
  ];
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-ink/75 backdrop-blur-md">
      <nav className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between border-b border-ink-line px-5 md:px-10">
        <Link to="/" className="flex items-center gap-2 font-serif text-[26px] text-paper">
          <BookMark className="h-5 w-6" />
          Coursbit
        </Link>
        <div className="hidden items-center gap-10 font-grotesk text-sm text-paper/70 md:flex">
          {links.map(([l, h]) => (
            <a key={h} href={h} className="transition-colors hover:text-paper">{l}</a>
          ))}
          <Link to="/blog" className="transition-colors hover:text-paper">Resources</Link>
        </div>
        <div className="hidden items-center gap-6 md:flex">
          {isAuthenticated ? (
            <Link to="/dashboard" className="rounded-md bg-signal px-5 py-2.5 font-grotesk text-sm font-semibold text-ink transition-colors hover:bg-paper">
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="font-grotesk text-sm text-paper/75 hover:text-paper">Log in</Link>
              <Link to="/register" className="rounded-md bg-signal px-5 py-2.5 font-grotesk text-sm font-semibold text-ink transition-colors hover:bg-paper">
                Start free
              </Link>
            </>
          )}
        </div>
        <button className="font-mono text-xs uppercase tracking-widest text-paper md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Close' : 'Menu'}
        </button>
      </nav>
      {open && (
        <div className="bg-ink px-5 pb-8 pt-4 md:hidden">
          <div className="flex flex-col gap-5 font-serif text-3xl text-paper">
            {links.map(([l, h]) => (
              <a key={h} href={h} onClick={() => setOpen(false)}>{l}</a>
            ))}
            <Link to={isAuthenticated ? '/dashboard' : '/login'}>{isAuthenticated ? 'Dashboard' : 'Log in'}</Link>
          </div>
        </div>
      )}
    </header>
  );
}

/** The topic bar: the product's whole promise in one field. */
export function TopicForm({ placeholder = 'Enter a topic (e.g. Digital Marketing, Python, Art History)', id = 'topic' }: { placeholder?: string; id?: string }) {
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

  return (
    <form onSubmit={submit} className="flex w-full max-w-[560px] flex-col gap-2 rounded-lg bg-paper p-1.5 shadow-[0_20px_50px_-20px_rgba(255,90,31,0.45)] sm:flex-row">
      <label htmlFor={id} className="sr-only">Course topic</label>
      <input
        id={id}
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        maxLength={200}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent px-3 py-3 font-grotesk text-[15px] text-ink outline-none placeholder:text-ink/45"
      />
      <button
        type="submit"
        className="group inline-flex items-center justify-center gap-2 rounded-md bg-signal px-6 py-3 font-grotesk text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
      >
        Build my course
        <span className="transition-transform group-hover:translate-x-1" aria-hidden>→</span>
      </button>
    </form>
  );
}

/** Lesson, quiz and certificate fanned out like prints on a desk; they follow the pointer. */
function Desk() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 70, damping: 16 });
  const sy = useSpring(my, { stiffness: 70, damping: 16 });
  const rotY = useTransform(sx, [-0.5, 0.5], [-8, 8]);
  const rotX = useTransform(sy, [-0.5, 0.5], [6, -6]);
  const far = useTransform(sx, [-0.5, 0.5], [22, -22]);
  const near = useTransform(sx, [-0.5, 0.5], [-12, 12]);

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const enter = (delay: number, rotate: number) => ({
    initial: reduce ? false : { opacity: 0, y: 70, rotate: rotate * 2 },
    animate: { opacity: 1, y: 0, rotate },
    transition: { duration: 1.3, delay, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <div
      className="relative mx-auto h-[340px] w-full max-w-[720px] [perspective:1400px] sm:h-[480px]"
      onMouseMove={onMove}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      <motion.div style={{ rotateX: rotX, rotateY: rotY }} className="relative h-full w-full">
        <motion.div style={{ x: far }} {...enter(0.55, 5)} className="absolute right-0 top-6 w-[31%]">
          <MockCertificate />
        </motion.div>
        <motion.div style={{ x: far }} {...enter(0.4, 3)} className="absolute right-[13%] top-16 z-10 hidden w-[27%] sm:block">
          <MockQuiz />
        </motion.div>
        <motion.div style={{ x: near }} {...enter(0.2, -3)} className="absolute bottom-2 left-0 z-20 w-[64%] rounded-2xl bg-[#26231F] p-2.5 shadow-[0_50px_90px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/10">
          <MockLesson />
        </motion.div>
      </motion.div>
    </div>
  );
}

const CHECKS = ['Written lessons', 'Quizzes', 'Flashcards', 'AI tutor', 'Certificates', 'PDF / PPT / Audio', '23 languages'];

export default function HomeHero() {
  return (
    <section className="relative overflow-hidden bg-ink pt-[72px]">
      <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-5 pb-16 pt-20 md:px-10 md:pt-28 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="mb-6 font-mono text-[12px] uppercase tracking-[0.25em] text-paper/80">AI course creator</p>
          <h1 className="font-serif text-[clamp(3rem,6vw,5.6rem)] font-medium leading-[0.98] tracking-[-0.015em] text-paper">
            <MaskLines
              lines={[
                'Any subject.',
                'A real course',
                <>
                  by <em className="italic text-signal">tonight.</em>
                </>,
              ]}
            />
          </h1>
          <p className="mt-7 max-w-[30rem] font-grotesk text-lg leading-relaxed text-paper/75">
            Turn any topic into a complete online course with lessons, illustrations, quizzes, flashcards, an AI tutor,
            certificates and export to PDF, PowerPoint or audio — in 23 languages.
          </p>
          <div className="mt-10">
            <TopicForm />
          </div>
        </div>
        <Desk />
      </div>
      <div className="border-y border-ink-line">
        <ul className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-x-8 gap-y-3 px-5 py-5 font-mono text-[11px] uppercase tracking-[0.18em] text-paper/60 md:px-10">
          {CHECKS.map((c, i) => (
            <motion.li
              key={c}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 + i * 0.07 }}
              className="flex items-center gap-2"
            >
              <span className="text-signal">✓</span>
              {c}
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
