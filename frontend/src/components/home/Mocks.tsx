import { Laurel, BookMark } from './Art';

const NAV = ['Lessons', 'Quizzes', 'Flashcards', 'AI Tutor', 'Certificate', 'Export'];

function Lines({ n = 3, light = false }: { n?: number; light?: boolean }) {
  return (
    <div className="space-y-1.5">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={`h-1.5 rounded-full ${light ? 'bg-ink/10' : 'bg-paper/10'}`} style={{ width: `${92 - i * 14}%` }} />
      ))}
    </div>
  );
}

/** The course viewer, drawn in the page's palette. */
export function MockLesson({
  title = 'Digital Marketing Essentials',
  lesson = 'Lesson 1',
  heading = 'The Fundamentals',
  progress = 32,
  active = 0,
  tutor = false,
  image = '/home/mountain.webp',
}: {
  title?: string;
  lesson?: string;
  heading?: string;
  progress?: number;
  active?: number;
  tutor?: boolean;
  image?: string;
}) {
  return (
    <div className="flex overflow-hidden rounded-xl bg-ink text-[10px] text-paper shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] ring-1 ring-ink-line">
      <aside className="hidden w-[24%] shrink-0 border-r border-ink-line bg-ink-2 p-3 sm:block">
        <div className="mb-4 flex items-center gap-1.5 font-serif text-[13px]">
          <BookMark className="h-3 w-4" /> Coursbit
        </div>
        <ul className="space-y-1">
          {NAV.map((n, i) => (
            <li key={n} className={`rounded px-2 py-1.5 ${i === active ? 'bg-paper/10 text-paper' : 'text-paper/50'}`}>
              {n}
            </li>
          ))}
        </ul>
      </aside>
      <div className="flex-1 bg-paper p-4 text-ink">
        <div className="mb-3 flex items-center justify-between gap-4">
          <span className="truncate font-serif text-[13px]">{title}</span>
          <span className="flex items-center gap-2 text-ink/50">
            <span className="hidden h-1 w-16 overflow-hidden rounded-full bg-ink/10 sm:block">
              <span className="block h-full bg-signal" style={{ width: `${progress}%` }} />
            </span>
            {progress}%
          </span>
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <div className="overflow-hidden rounded-md bg-paper-2">
              <img src={image} alt="" className="block aspect-[3/2] w-full object-cover" loading="lazy" decoding="async" />
            </div>
            <p className="mt-3 text-ink/50">{lesson}</p>
            <p className="font-serif text-[17px] font-semibold leading-tight">{heading}</p>
            <div className="mt-2">
              <Lines n={3} light />
            </div>
          </div>
          {tutor && (
            <div className="hidden w-[34%] shrink-0 flex-col rounded-md border border-ink/10 bg-white/60 p-2.5 md:flex">
              <p className="flex items-center gap-1.5 font-semibold">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-signal text-[8px] text-paper">AI</span> Tutor
              </p>
              <p className="mt-2 rounded bg-ink/5 p-2 text-ink/60">Ask anything about this course…</p>
              <div className="mt-auto flex justify-end pt-6">
                <span className="grid h-5 w-5 place-items-center rounded bg-signal text-paper">›</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MockQuiz() {
  const options = ['Paid search', 'Email marketing', 'Social media', 'Direct sales'];
  return (
    <div className="rounded-lg bg-[#FFFDF8] p-4 text-[10px] text-ink shadow-[0_30px_60px_-24px_rgba(0,0,0,0.6)] ring-1 ring-ink/10">
      <div className="flex justify-between">
        <span className="font-serif text-[15px]">Quiz</span>
        <span className="text-ink/50">2 / 10</span>
      </div>
      <p className="mt-3 leading-snug">Which channel is best for building long-term brand awareness?</p>
      <ul className="mt-3 space-y-1.5">
        {options.map((o, i) => (
          <li key={o} className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full border ${i === 2 ? 'border-signal bg-signal' : 'border-ink/30'}`} />
            <span className={i === 2 ? 'font-semibold' : ''}>{o}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MockCertificate({ course = 'Digital Marketing Essentials' }: { course?: string }) {
  return (
    <div className="rounded-sm bg-[#FFFDF8] p-2 shadow-[0_30px_60px_-24px_rgba(0,0,0,0.6)] ring-1 ring-ink/10">
      <div className="flex flex-col items-center border-[3px] border-double border-signal px-4 py-5 text-center text-ink">
        <p className="font-serif text-[15px] leading-tight">
          Certificate
          <br />
          of Completion
        </p>
        <Laurel className="my-2 h-8 w-12" />
        <p className="text-[8px] text-ink/55">This certifies that you have successfully completed the course</p>
        <p className="mt-2 font-serif text-[12px] leading-tight">{course}</p>
        <svg viewBox="0 0 80 20" className="mt-2 h-4 w-16" aria-hidden>
          <path d="M4 14 C14 2 18 18 26 10 S40 4 44 12 S60 16 76 6" fill="none" stroke="#1A1815" strokeWidth="1.3" />
        </svg>
      </div>
    </div>
  );
}
