// F1 · Founder 진단 — 5문항 → Case A/B/C/Mature 자동 분류
import { TopBar } from '@/components/shell/top-bar';
import { Pill } from '@/components/ui/pill';
import { MemoNote } from '@/components/ui/memo-note';
import { LavenderFlame } from '@/components/ui/lavender-flame';
import { DiagnoseQuiz } from './_components/DiagnoseQuiz';

export const dynamic = 'force-static';

export default function DiagnosePage() {
  return (
    <>
      <TopBar workspace="founder" breadcrumbs={['founder', '진단']} />
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-10 max-w-[760px] mx-auto w-full">
        <MemoNote>F1 — 진단 30초 → Case 자동 분류</MemoNote>

        <div className="mt-6 flex items-center gap-2.5">
          <LavenderFlame size={18} />
          <span className="t-eyebrow text-[var(--try-amber)]">5질문 30초</span>
          <Pill tone="amber">A·B·C·Mature 자동 분류</Pill>
        </div>
        <h1 className="t-display-lg mt-3">
          어떤 단계에 있나요?
        </h1>
        <p className="t-subhead mt-5">
          매출·법인·MVP·트랙레코드 4가지로 본인 단계를 자동 분류. 분류 결과에 가장 적합한
          GP 시나리오 (S1~S7)와 라운드 타입 (Pre-Seed ~ Series A)을 추천합니다.
        </p>

        <div className="mt-8">
          <DiagnoseQuiz />
        </div>

        {/* educational */}
        <div className="mt-8 grid gap-3 md:grid-cols-2">
          <Edu
            label="Case A · 매출有 + 法人無"
            color="var(--success)"
            desc="RBI/SAFE로 투자 후 법인 설립 페이즈를 GP가 함께 진행."
          />
          <Edu
            label="Case B · 아이디어 + 트랙"
            color="var(--gp-trust)"
            desc="실행 트랙이 있는 베테랑의 새 아이디어. GP conviction 매칭."
          />
          <Edu
            label="Case C · MVP + 法人"
            color="var(--primary)"
            desc="표준 Seed 라운드. 가장 흔한 케이스로 GP 풀이 가장 넓음."
          />
          <Edu
            label="Mature · 매출 + 法人"
            color="var(--try-amber)"
            desc="PMF 검증된 성장 단계. AUM 큰 GP 또는 Anchor LP 유치."
          />
        </div>
      </div>
    </>
  );
}

function Edu({ label, color, desc }: { label: string; color: string; desc: string }) {
  return (
    <div
      className="rounded-lg border bg-[var(--surface-1)] p-4"
      style={{ borderColor: `${color}66` }}
    >
      <div className="text-[13px] font-medium" style={{ color }}>
        {label}
      </div>
      <p className="t-caption text-[var(--ink-muted)] mt-1.5 leading-relaxed">{desc}</p>
    </div>
  );
}
