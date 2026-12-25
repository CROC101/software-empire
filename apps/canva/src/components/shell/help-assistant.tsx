import { GUIDE_EVENT } from '@empire/core/guide';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowUp, Footprints, PanelRight, PanelRightClose, X } from 'lucide-react';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { answerQuestion, type AssistantAnswer } from '@/lib/assistant';
import { HELP_ARTICLES, type HelpArticle } from '@/lib/help-articles';
import { Link } from '@/lib/router';
import { cx, IconButton } from '../base/primitives';
import { AnswerBubble, Typing } from './assistant-answer';

/// ปุ่ม ? และเมนูบัญชีส่งเหตุการณ์นี้ แผงเปิดอยู่แล้วกดซ้ำ = ปิด
export const OPEN_HELP_EVENT = 'cv:open-help';

interface Turn {
  id: number;
  question: string;
  answer: AssistantAnswer | null;
}

/// แผงวิธีใช้: คู่มือทั้งเล่มกับช่องถามในที่เดียว
///
/// ตอบด้วยการค้นจากคู่มือ เทมเพลต และงานของผู้ใช้จริงในระบบ ไม่ส่งคำถามออกนอกระบบ
/// และไม่ใช้ LLM (การตัดสินใจของ PL 4 ต.ค. 2569) · คำถามนอกเรื่องได้คำตอบตรง ๆ ว่าช่วยได้แค่เรื่องใด
export function HelpAssistant({ tour = false }: { tour?: boolean }) {
  const [open, setOpen] = useState(false);
  const [docked, setDocked] = useState(false);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [article, setArticle] = useState<HelpArticle | null>(null);
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const nextId = useRef(0);

  useEffect(() => {
    const toggle = () => {
      opener.current = document.activeElement as HTMLElement | null;
      setOpen((v) => !v);
    };

    window.addEventListener(OPEN_HELP_EVENT, toggle);

    return () => window.removeEventListener(OPEN_HELP_EVENT, toggle);
  }, []);

  const close = () => {
    setOpen(false);
    opener.current?.focus();
  };

  useEffect(() => {
    if (!open) return;

    // จอสัมผัสไม่โฟกัสให้เอง แป้นพิมพ์จะเด้งขึ้นมาบังคู่มือ
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;

      setOpen(false);
      opener.current?.focus();
    };

    document.addEventListener('keydown', onKey);

    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: article ? 0 : listRef.current.scrollHeight });
  }, [turns, article]);

  const ask = async (question: string) => {
    const q = question.trim();

    if (!q || busy) return;

    nextId.current += 1;

    const id = nextId.current;

    setDraft('');
    setArticle(null);
    setBusy(true);
    setTurns((current) => [...current, { id, question: q, answer: null }]);

    const answer = await answerQuestion(q, queryClient);

    setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, answer } : turn)));
    setBusy(false);
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void ask(draft);
  };

  if (!open) return null;

  return (
    <section
      id="help-panel"
      role="dialog"
      aria-label="วิธีใช้"
      className={cx(
        'cv-slide-in fixed inset-x-0 top-14 bottom-0 z-40 flex flex-col border border-line bg-surface shadow-cv-lg max-md:rounded-t-xl md:left-auto md:w-100',
        docked ? 'md:top-0' : 'md:right-4 md:bottom-auto md:h-160 md:max-h-[calc(100dvh-4.5rem)] md:rounded-xl',
      )}
    >
      <div className="flex items-center gap-1 border-b border-line py-2 pr-2 pl-5">
        {article || turns.length > 0 ? (
          <button
            type="button"
            onClick={() => (article ? setArticle(null) : setTurns([]))}
            className="mr-auto -ml-3 inline-flex min-h-tap items-center gap-1.5 rounded-lg px-3 text-cv-caption font-medium text-ink hover:bg-surface-muted"
          >
            <ArrowLeft aria-hidden className="size-4" strokeWidth={1.5} />
            {article && turns.length > 0 ? 'กลับไปที่คำตอบ' : 'คู่มือทั้งหมด'}
          </button>
        ) : (
          <h2 className="mr-auto text-cv-body font-semibold text-ink">วิธีใช้</h2>
        )}
        <IconButton label={docked ? 'ย่อเป็นหน้าต่างลอย' : 'ขยายเต็มความสูง'} onClick={() => setDocked((v) => !v)} className="max-md:hidden">
          {docked ? <PanelRightClose aria-hidden className="size-4.5" strokeWidth={1.5} /> : <PanelRight aria-hidden className="size-4.5" strokeWidth={1.5} />}
        </IconButton>
        <IconButton label="ปิดวิธีใช้" onClick={close}>
          <X aria-hidden className="size-4.5" strokeWidth={1.5} />
        </IconButton>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-4" aria-live="polite">
        {article ? (
          <Article article={article} onNavigate={() => setOpen(false)} />
        ) : turns.length > 0 ? (
          <ol className="flex flex-col gap-4">
            {turns.map((turn) => (
              <li key={turn.id} className="flex flex-col gap-3">
                <p className="cv-fade-in max-w-4/5 self-end rounded-xl rounded-br-sm bg-primary px-4 py-2 text-cv-caption text-on-inverse">{turn.question}</p>
                {turn.answer ? <AnswerBubble question={turn.question} answer={turn.answer} onArticle={setArticle} onNavigate={() => setOpen(false)} /> : <Typing />}
              </li>
            ))}
          </ol>
        ) : (
          <>
            {tour && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  window.dispatchEvent(new Event(GUIDE_EVENT));
                }}
                className="mb-3 flex w-full items-center gap-3 rounded-lg bg-surface-muted px-4 py-3 text-left text-cv-caption text-ink hover:bg-primary-soft"
              >
                <Footprints aria-hidden className="size-4.5 shrink-0" strokeWidth={1.5} />
                <span>
                  <span className="block font-medium">พาชมทีละจุด</span>
                  <span className="block text-muted">ผมจะชี้ให้ดูว่าอะไรอยู่ตรงไหน</span>
                </span>
              </button>
            )}
            <ul className="divide-y divide-line">
              {HELP_ARTICLES.map((a) => (
                <li key={a.slug}>
                  <button type="button" onClick={() => setArticle(a)} className="w-full py-3 text-left text-cv-caption hover:text-accent">
                    <span className="block font-medium">{a.title}</span>
                    <span className="mt-0.5 block text-cv-micro text-muted">{a.summary}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <form onSubmit={submit} className="border-t border-line p-3 pb-safe">
        <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-surface pr-1 pl-3 focus-within:border-accent">
          <label htmlFor="help-question" className="sr-only">
            คำถาม
          </label>
          <input
            id="help-question"
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="ถามวิธีใช้ หรือหางานของคุณ"
            maxLength={200}
            className="min-h-11 min-w-0 flex-1 bg-transparent text-cv-caption text-ink placeholder:text-muted focus:outline-none max-md:text-cv-body"
          />
          <button
            type="submit"
            disabled={!draft.trim() || busy}
            aria-label="ส่งคำถาม"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-on-inverse transition-colors hover:bg-primary-hover disabled:bg-surface-muted disabled:text-muted"
          >
            <ArrowUp aria-hidden className="size-4.5" strokeWidth={1.5} />
          </button>
        </div>
        <p className="mt-2 text-cv-micro text-muted">ผมค้นจากคู่มือ เทมเพลต และงานของคุณในนี้เท่านั้น ไม่ได้ส่งคำถามออกไปที่อื่น</p>
      </form>
    </section>
  );
}

function Article({ article, onNavigate }: { article: HelpArticle; onNavigate: () => void }) {
  return (
    <article className="cv-fade-in text-cv-caption text-body">
      <h3 className="text-cv-h3 font-semibold text-ink">{article.title}</h3>
      {article.body.map((line) => (
        <p key={line} className="mt-3 leading-relaxed">
          {line}
        </p>
      ))}
      {article.action && (
        <Link href={article.action.href} onClick={onNavigate} className="mt-5 inline-flex min-h-tap items-center rounded-lg bg-primary px-4 font-medium text-on-inverse hover:bg-primary-hover">
          {article.action.label}
        </Link>
      )}
    </article>
  );
}
