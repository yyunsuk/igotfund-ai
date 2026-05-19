'use client';

import { useEffect, useMemo, useState } from 'react';

interface Section {
  heading: string;
  body: string;
}

export function DdNoteTypewriter({ sections }: { sections: Section[] }) {
  const fullText = useMemo(
    () => sections.map((s) => `${s.heading}\n${s.body}`).join('\n\n'),
    [sections],
  );
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setShown(0);
    setDone(false);
    let cancelled = false;
    const id = setInterval(() => {
      setShown((s) => {
        const next = Math.min(fullText.length, s + 4);
        if (next >= fullText.length) {
          clearInterval(id);
          if (!cancelled) setDone(true);
        }
        return next;
      });
    }, 24);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [fullText]);

  // Re-build view based on shown count
  let consumed = 0;
  return (
    <div className="space-y-5">
      {sections.map((s, i) => {
        const heading = s.heading;
        const body = s.body;
        const headingLen = heading.length + 1; // \n
        const bodyLen = body.length;
        const sectionStart = consumed;
        const sectionEnd = sectionStart + headingLen + bodyLen + (i < sections.length - 1 ? 2 : 0);
        consumed = sectionEnd;
        const headingVisible = Math.max(0, Math.min(headingLen - 1, shown - sectionStart));
        const bodyVisible = Math.max(
          0,
          Math.min(bodyLen, shown - sectionStart - headingLen),
        );
        return (
          <div key={i}>
            <div className="t-eyebrow text-[var(--primary)] mb-1.5">
              {heading.slice(0, headingVisible)}
              {headingVisible < heading.length && (
                <span className="inline-block w-1 h-2.5 bg-[var(--primary)] align-middle animate-pulse" />
              )}
            </div>
            <div className="mono text-[13px] leading-[1.7] text-[var(--ink-muted)] whitespace-pre-wrap">
              {body.slice(0, bodyVisible)}
              {bodyVisible > 0 && bodyVisible < body.length && !done && (
                <span className="inline-block w-1 h-3.5 bg-[var(--ink)] align-middle animate-pulse ml-0.5" />
              )}
            </div>
          </div>
        );
      })}
      {done && (
        <div className="t-caption text-[var(--ink-tertiary)] pt-3 border-t border-[var(--hairline)]">
          ── 생성 완료 · 토큰 1,247 · 비용 ₩42
        </div>
      )}
    </div>
  );
}
