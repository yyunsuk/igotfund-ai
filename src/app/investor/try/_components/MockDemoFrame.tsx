'use client';

// 데모 URL이 없는 매물용 mock 데모 프레임.
// 실제 iframe 대신 깔끔한 "demo player" UI를 그려서
// '데모가 곧 활성화됩니다' 신호로 활용한다.

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function MockDemoFrame({
  companyName,
  oneLiner,
  domain,
  accent,
}: {
  companyName: string;
  oneLiner: string;
  domain: string;
  accent: string;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <div
      className="relative aspect-video w-full overflow-hidden rounded-lg border border-[var(--hairline)]"
      style={{
        background: `radial-gradient(circle at 30% 20%, ${accent}33 0%, var(--canvas) 60%), linear-gradient(135deg, var(--surface-1) 0%, var(--surface-2) 100%)`,
      }}
    >
      {/* faux app chrome */}
      <div
        className="absolute inset-x-0 top-0 flex items-center gap-1.5 px-3 py-2 border-b"
        style={{ background: 'rgba(0,0,0,0.18)', borderColor: 'rgba(255,255,255,0.06)' }}
      >
        <span className="h-2 w-2 rounded-full bg-[#fb6e6e]" />
        <span className="h-2 w-2 rounded-full bg-[#fbbf24]" />
        <span className="h-2 w-2 rounded-full bg-[#10b981]" />
        <span className="ml-2 text-[10px] mono text-[var(--ink-tertiary)]">
          demo · {companyName.toLowerCase().replace(/\s/g, '-')}.io
        </span>
      </div>

      {/* faux UI */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 pt-12">
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-white text-[15px] font-bold"
          style={{ background: accent, boxShadow: `0 0 20px ${accent}55` }}
        >
          {companyName.charAt(0)}
        </div>
        <div className="text-center">
          <div className="text-[14px] font-semibold text-[var(--ink)]">{companyName}</div>
          <div className="t-caption text-[var(--ink-subtle)] mt-0.5">{oneLiner}</div>
        </div>
        {/* skeleton list */}
        <div className="mt-3 w-full max-w-[280px] space-y-1.5">
          {[0.95, 0.78, 0.86, 0.7].map((w, i) => (
            <div
              key={i}
              className="h-1.5 rounded-full"
              style={{
                width: `${w * 100}%`,
                background: i === 0 ? `${accent}66` : 'var(--surface-3)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Play overlay */}
      {!playing && (
        <button
          onClick={() => setPlaying(true)}
          className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 backdrop-blur-[2px] hover:bg-black/45 transition-colors group"
          aria-label="데모 시작"
        >
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full text-[18px] text-white transition-transform group-hover:scale-110"
            style={{
              background: accent,
              boxShadow: `0 0 30px ${accent}99, 0 0 0 6px ${accent}22`,
            }}
          >
            ▶
          </div>
          <div className="mt-2 text-[11px] text-white/80 mono uppercase tracking-[1px]">
            1분 데모
          </div>
        </button>
      )}

      {/* "live" indicator after click */}
      {playing && (
        <div className="absolute right-2 top-2 flex items-center gap-1.5 rounded-full bg-black/55 px-2 py-1 text-[10px] text-white">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full animate-pulse"
            style={{ background: accent }}
          />
          DEMO · {domain}
        </div>
      )}

      {/* footer CTA */}
      {playing && (
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 border-t border-[var(--hairline)] bg-[rgba(1,1,2,0.85)] px-3 py-2 backdrop-blur-md">
          <span className="t-caption text-[var(--ink-subtle)] flex-1">
            실제 데모 환경은 GP 모집 단계 후 활성화
          </span>
          <Button variant="ghost" size="sm">
            전체 화면 →
          </Button>
        </div>
      )}
    </div>
  );
}
