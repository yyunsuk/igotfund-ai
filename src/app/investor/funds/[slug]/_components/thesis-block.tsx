// thesis-block.tsx — GP thesis 자유서술 본문 + 경량 markdown (`** **`, ``)
import { Fragment, ReactNode } from 'react';

function renderInline(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = line;
  let key = 0;
  let safety = 0;
  while (rest.length > 0 && safety < 200) {
    safety++;
    const mBold = rest.match(/^\*\*([^*]+)\*\*/);
    const mCode = rest.match(/^`([^`]+)`/);
    if (mBold) {
      out.push(
        <strong key={key++} className="text-[var(--ink)] font-semibold">
          {mBold[1]}
        </strong>,
      );
      rest = rest.slice(mBold[0].length);
      continue;
    }
    if (mCode) {
      out.push(
        <code
          key={key++}
          className="mono mx-0.5 rounded-[4px] border border-[var(--hairline)] bg-[var(--surface-2)] px-1.5 py-px text-[12px] text-[var(--primary)]"
        >
          {mCode[1]}
        </code>,
      );
      rest = rest.slice(mCode[0].length);
      continue;
    }
    const mText = rest.match(/^([^*`]+)/);
    if (mText) {
      out.push(<Fragment key={key++}>{mText[0]}</Fragment>);
      rest = rest.slice(mText[0].length);
      continue;
    }
    out.push(<Fragment key={key++}>{rest}</Fragment>);
    break;
  }
  return out;
}

export function ThesisBlock({ text }: { text: string }) {
  const blocks = text.split(/\n\n+/);
  return (
    <div className="text-[15px] leading-[1.7] text-[var(--ink-muted)]">
      {blocks.map((block, i) => {
        if (/^[*-]\s/m.test(block) && block.split('\n').every((l) => /^[*-]\s|^\s*$/.test(l))) {
          const items = block
            .split('\n')
            .filter(Boolean)
            .map((l) => l.replace(/^[*-]\s+/, ''));
          return (
            <ul key={i} className="m-0 mb-4 list-none pl-0">
              {items.map((it, j) => (
                <li key={j} className="flex gap-2.5 py-1.5">
                  <span className="mt-0.5 shrink-0 text-[var(--primary)]">•</span>
                  <span>{renderInline(it)}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="mb-4 last:mb-0">
            {renderInline(block)}
          </p>
        );
      })}
    </div>
  );
}
