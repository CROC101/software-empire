import { useState } from 'react';
import { create } from 'zustand';
import { Button, Dialog, FormField, inputClass } from './primitives';

interface Question {
  title: string;
  detail?: string;
  /// ชื่อปุ่มบอกสิ่งที่จะเกิดขึ้น เช่น "ลบโฟลเดอร์"
  action: string;
  danger?: boolean;
  field?: {
    label: string;
    value: string;
    hint?: string;
    placeholder?: string;
    maxLength?: number;
    /// ข้อความเมื่อค่าใช้ไม่ได้
    check?: (value: string) => string | null;
  };
}

const useQuestion = create<{ asked: (Question & { answer: (value: string | null) => void }) | null }>(() => ({ asked: null }));

/// ถามก่อนทำ แทนกล่อง confirm/prompt ของเบราว์เซอร์
///
/// ได้ข้อความในช่อง ('' เมื่อไม่มีช่อง) หรือ null เมื่อคนถามปิดไป · สิ่งที่กดเลิกทำได้ไม่ต้องถาม ให้ใช้ notifyUndo
export function ask(question: Question) {
  useQuestion.getState().asked?.answer(null);

  return new Promise<string | null>((resolve) => {
    useQuestion.setState({
      asked: {
        ...question,
        answer: (value) => {
          useQuestion.setState({ asked: null });
          resolve(value);
        },
      },
    });
  });
}

/// ที่วางกล่องถาม มีที่เดียวใน <Providers>
export function AskHost() {
  const asked = useQuestion((s) => s.asked);

  return asked && <AskDialog key={`${asked.title}${asked.field?.value ?? ''}`} {...asked} />;
}

function AskDialog({ title, detail, action, danger, field, answer }: Question & { answer: (value: string | null) => void }) {
  const [value, setValue] = useState(field?.value ?? '');
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <Dialog open onClose={() => answer(null)} title={title}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();

          const next = value.trim();
          const wrong = field?.check?.(next) ?? null;

          if (wrong) setProblem(wrong);
          else answer(next);
        }}
      >
        {detail && <p className="text-cv-caption text-body">{detail}</p>}
        {field && (
          <FormField label={field.label} hint={field.hint} error={problem}>
            {(props) => (
              <input
                {...props}
                autoFocus
                value={value}
                maxLength={field.maxLength}
                placeholder={field.placeholder}
                onChange={(event) => {
                  setValue(event.target.value);
                  setProblem(null);
                }}
                onFocus={(event) => event.target.select()}
                className={inputClass}
              />
            )}
          </FormField>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => answer(null)}>
            ยกเลิก
          </Button>
          <Button type="submit" variant={danger ? 'danger' : 'primary'}>
            {action}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
