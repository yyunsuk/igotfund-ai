// 창업가 사이드바 — PRD v2: 워크플로우 단계 그룹 IA
// 시작 → 투자 유치 → 운영 → EXIT 순으로 펀딩 여정을 보여준다.
import {
  NavItem,
  NavStageGroup,
  SidebarBrand,
  SidebarUserCard,
  type NavItemSpec,
} from './sidebar-shared';

const HOME: NavItemSpec = { id: 'home', glyph: '◇', label: '홈', href: '/founder' };

// 단계별 그룹 — 각 stage 라벨이 펀딩 여정 단계를 보여준다.
const STAGES: { step: number; label: string; items: NavItemSpec[] }[] = [
  {
    step: 1,
    label: '시작',
    items: [
      { id: 'diagnose', glyph: '◐', label: '진단', href: '/founder/diagnose' },
      { id: 'profile', glyph: '⊙', label: '회사 프로필', href: '/founder/profile' },
    ],
  },
  {
    step: 2,
    label: '투자 유치',
    items: [
      { id: 'deal', glyph: '▢', label: '매물', href: '/founder/deal' },
      { id: 'gp-match', glyph: '◈', label: 'GP 매칭', href: '/founder/gp-match', badge: 3 },
      { id: 'messages', glyph: '✉', label: 'GP 채널', href: '/founder/messages' },
      { id: 'term', glyph: '✎', label: 'Term Sheet', href: '/founder/term-sheet' },
    ],
  },
  {
    step: 3,
    label: '운영',
    items: [
      { id: 'captable', glyph: '⌗', label: '캡테이블', href: '/founder/captable' },
      { id: 'metrics', glyph: '▦', label: '매출 연동', href: '/founder/metrics' },
      { id: 'ir', glyph: '✉', label: '분기 IR', href: '/founder/ir' },
    ],
  },
  {
    step: 4,
    label: 'EXIT',
    items: [
      { id: 'exit', glyph: '↗', label: 'EXIT 채널', href: '/founder/exit' },
      { id: 'tax', glyph: '§', label: '정산·세무', href: '/founder/tax' },
    ],
  },
];

const SETTINGS: NavItemSpec = {
  id: 'settings',
  glyph: '⚙',
  label: '설정',
  href: '/founder/settings',
  muted: true,
};

export function FounderSidebar() {
  return (
    <aside className="sticky top-0 self-start h-screen overflow-y-auto flex w-14 lg:w-60 shrink-0 flex-col gap-0.5 border-r border-[var(--hairline)] bg-[var(--canvas)] px-1.5 lg:px-2.5 py-3.5">
      <SidebarBrand variant="founder" label="창업가" />
      <NavItem item={HOME} accentColor="var(--try-amber)" />
      {STAGES.map((stage) => (
        <div key={stage.label}>
          <NavStageGroup step={stage.step}>{stage.label}</NavStageGroup>
          {stage.items.map((item) => (
            <NavItem key={item.id} item={item} accentColor="var(--try-amber)" />
          ))}
        </div>
      ))}
      <div className="flex-1" />
      <hr className="hr mx-1 my-2" />
      <NavItem item={SETTINGS} accentColor="var(--try-amber)" />
      <SidebarUserCard
        variant="founder"
        name="이서연"
        subtitle="Case A · MRR ₩720만"
        initial="이"
      />
    </aside>
  );
}
