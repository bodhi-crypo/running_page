import runNotes from '@/static/run_notes.json';

interface RunFeedback {
  note?: string;
  feeling?: string;
}

const notesByRunId: Partial<Record<number, RunFeedback>> = runNotes;

export const getRunFeedback = (runId: number) => {
  const feedback = notesByRunId[runId];
  return feedback?.note?.trim() || feedback?.feeling?.trim()
    ? feedback
    : undefined;
};

const FieldNote = ({ note, feeling }: RunFeedback) => (
  <div className="max-w-[min(65ch,calc(100vw-4rem))] border-t border-[var(--color-border-strong)] py-3 text-left font-sans text-sm text-[var(--color-text-primary)]">
    <div className="editorial-mono flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[11px] tracking-wider uppercase">
      <span className="font-bold text-[var(--color-primary)]">Field Note</span>
      {feeling?.trim() && (
        <span className="text-[var(--color-text-muted)]">
          Effort: {feeling}
        </span>
      )}
    </div>
    {note?.trim() && (
      <p
        lang={/\p{Script=Han}/u.test(note) ? 'zh-CN' : undefined}
        className="mt-2 leading-relaxed wrap-anywhere whitespace-pre-wrap"
      >
        {note}
      </p>
    )}
  </div>
);

export default FieldNote;
