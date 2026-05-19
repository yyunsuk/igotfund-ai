// trust-strip.tsx — Signature: 3개 신뢰 모멘트 marketing tile row.
// '2주 결성 자동화' / 'DD 부담 -90%' / '컴플라이언스 자동'
// PRD Section 8 (Persuasion Through Usage) 핵심 가치 reveal.

const TILES = [
  {
    glyph: '◈',
    metric: '2주',
    title: '결성 자동화',
    body: '위저드가 정관·약정·KVIC 서류까지 — 4주 → 2주.',
  },
  {
    glyph: '▢',
    metric: '-90%',
    title: 'DD 부담',
    body: 'LLM DD 노트 + 1분 데모로 매물 1건 screening 5분 → 30초.',
  },
  {
    glyph: '⚐',
    metric: '0건',
    title: '컴플라이언스 자동',
    body: '49인·6개월 합산·유사수신 표현, 시스템이 차단·로그.',
  },
];

export function TrustStrip() {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {TILES.map((t, i) => (
        <div
          key={t.title}
          className="relative overflow-hidden rounded-xl border border-[var(--hairline)] bg-[var(--surface-1)] p-5 transition-colors hover:bg-[var(--surface-2)]"
          style={
            i === 0
              ? {
                  backgroundImage:
                    'radial-gradient(100% 100% at 100% 0%, rgba(94, 106, 210, 0.10) 0%, rgba(94,106,210,0) 60%)',
                }
              : undefined
          }
        >
          <div className="mb-3 flex items-center gap-2">
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--hairline)] bg-[var(--canvas)] text-[14px]"
              style={{ color: 'var(--gp-trust)' }}
            >
              {t.glyph}
            </span>
            <span className="t-eyebrow">{t.title}</span>
          </div>
          <div
            className="mono mb-2 font-semibold tracking-[-0.02em]"
            style={{ fontSize: 32, color: 'var(--ink)' }}
          >
            {t.metric}
          </div>
          <div className="text-[12px] text-[var(--ink-subtle)] leading-[1.55]">{t.body}</div>
        </div>
      ))}
    </div>
  );
}
