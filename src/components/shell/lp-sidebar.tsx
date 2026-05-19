// LP 사이드바 — PRD v2: 투자 여정 단계 그룹 IA
// 시작 → 탐색 → 투자 → 모니터링 → 정산 + 더보기
// AC-NAV-4: '시작' 그룹에 K-AC 자격 신청 진입점 복원.
import {
  NavItem,
  NavStageGroup,
  SidebarBrand,
  SidebarUserCard,
  type NavItemSpec,
} from './sidebar-shared';

const HOME: NavItemSpec = { id: 'home', glyph: '◇', label: '홈', href: '/investor' };

const STAGES: { step: number; label: string; items: NavItemSpec[] }[] = [
  {
    step: 1,
    label: '시작',
    items: [
      { id: 'kac', glyph: '✓', label: 'K-AC 자격 신청', href: '/investor/kac/apply' },
    ],
  },
  {
    step: 2,
    label: '탐색',
    items: [
      { id: 'gp', glyph: '◈', label: 'GP 마켓플레이스', href: '/investor/gp-market' },
      { id: 'funds', glyph: '▢', label: '펀드', href: '/investor/funds' },
      { id: 'simulator', glyph: '▦', label: '시뮬레이터', href: '/investor/simulator' },
      { id: 'try', glyph: '▶', label: '체험 카드', href: '/investor/try', badge: 2 },
    ],
  },
  {
    step: 3,
    label: '투자',
    items: [{ id: 'commit', glyph: '✎', label: '약정', href: '/investor/commitments' }],
  },
  {
    step: 4,
    label: '모니터링',
    items: [
      { id: 'portfolio', glyph: '◐', label: '포트폴리오', href: '/investor/portfolio' },
      { id: 'cash', glyph: '⌁', label: '분배 캐시', href: '/investor/cashflow' },
      { id: 'inbox', glyph: '✉', label: '인박스', href: '/investor/inbox', badge: 3 },
    ],
  },
  {
    step: 5,
    label: '정산',
    items: [
      { id: 'secondary', glyph: '⇄', label: 'Secondary', href: '/investor/secondary' },
      { id: 'tax', glyph: '§', label: '증빙·세무', href: '/investor/tax' },
    ],
  },
];

const MORE: NavItemSpec[] = [
  { id: 'community', glyph: '◉', label: '커뮤니티', href: '/investor/community' },
];

const SETTINGS: NavItemSpec[] = [
  { id: 'settings', glyph: '⚙', label: '설정', href: '/investor/settings', muted: true },
  { id: 'help', glyph: '?', label: '도움말', href: '/investor/help', muted: true },
];

export function LPSidebar() {
  return (
    <aside className="sticky top-0 self-start h-screen overflow-y-auto flex w-14 lg:w-60 shrink-0 flex-col gap-0.5 border-r border-[var(--hairline)] bg-[var(--canvas)] px-1.5 lg:px-2.5 py-3.5">
      <SidebarBrand variant="lp" label="LP" />
      <NavItem item={HOME} accentColor="var(--primary)" />
      {STAGES.map((stage) => (
        <div key={stage.label}>
          <NavStageGroup step={stage.step}>{stage.label}</NavStageGroup>
          {stage.items.map((item) => (
            <NavItem key={item.id} item={item} accentColor="var(--primary)" />
          ))}
        </div>
      ))}
      <NavStageGroup>더보기</NavStageGroup>
      {MORE.map((item) => (
        <NavItem key={item.id} item={item} accentColor="var(--primary)" />
      ))}
      <div className="flex-1" />
      <hr className="hr mx-1 my-2" />
      {SETTINGS.map((item) => (
        <NavItem key={item.id} item={item} accentColor="var(--primary)" />
      ))}
      <SidebarUserCard variant="lp" name="김재현" subtitle="적격 LP · KYC ✓" initial="재" />
    </aside>
  );
}
