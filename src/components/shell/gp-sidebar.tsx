// GP 사이드바 — PRD v2: 펀드 라이프사이클 단계 그룹 IA
// 시작 → 펀드 → 자본 모집 → 딜 → 정산·EXIT (워크플로우 1차 축)
// + 거버넌스 (단계 무관 상시 접근, 2차 축)
import {
  NavItem,
  NavStageGroup,
  SidebarBrand,
  SidebarUserCard,
  type NavItemSpec,
} from './sidebar-shared';

const HOME: NavItemSpec = { id: 'home', glyph: '◇', label: 'GP 홈', href: '/admin' };

const STAGES: { step: number; label: string; items: NavItemSpec[] }[] = [
  {
    step: 1,
    label: '시작',
    items: [{ id: 'profile', glyph: '⊙', label: '트랙·프로필', href: '/admin/profile' }],
  },
  {
    step: 2,
    label: '펀드',
    items: [
      { id: 'funds', glyph: '◈', label: '내 펀드', href: '/admin/funds' },
      { id: 'fund-wizard', glyph: '✚', label: '펀드 결성', href: '/admin/fund-wizard' },
      { id: 'kvic', glyph: '🅺', label: 'KVIC e-제출', href: '/admin/kvic' },
    ],
  },
  {
    step: 3,
    label: '자본 모집',
    items: [{ id: 'lp-crm', glyph: '◔', label: 'LP CRM', href: '/admin/lp-crm', badge: 122 }],
  },
  {
    step: 4,
    label: '딜',
    items: [
      { id: 'inbox', glyph: '▢', label: '매물 인박스', href: '/admin/deal-inbox', badge: 8 },
      { id: 'dm', glyph: '✉', label: 'Founder DM', href: '/admin/dm' },
    ],
  },
  {
    step: 5,
    label: '정산·EXIT',
    items: [
      { id: 'carry', glyph: '✦', label: '캐리·보수', href: '/admin/carry' },
      { id: 'secondary', glyph: '⇌', label: 'Secondary 양도', href: '/admin/secondary' },
      { id: 'exit', glyph: '↗', label: 'EXIT 협상', href: '/admin/exit' },
    ],
  },
];

// 거버넌스 — 워크플로우 단계가 아닌 상시 접근(2차 축).
const GOVERNANCE: NavItemSpec[] = [
  {
    id: 'compliance',
    glyph: '⚐',
    label: '컴플라이언스',
    href: '/admin/compliance',
    badge: 1,
    danger: true,
  },
  { id: 'audit', glyph: '§', label: '감사 로그', href: '/admin/audit' },
  { id: 'legal', glyph: '⚖', label: '법무·약관', href: '/admin/legal' },
  { id: 'esign', glyph: '✍', label: 'e-서명', href: '/admin/esign' },
  { id: 'dataroom', glyph: '⌬', label: '데이터룸', href: '/admin/dataroom' },
  { id: 'aml', glyph: '⌖', label: 'AML · K-AC', href: '/admin/aml' },
  { id: 'users', glyph: '◐', label: '사용자 · Impersonate', href: '/admin/users' },
  { id: 'system', glyph: '⌗', label: '시스템', href: '/admin/system' },
];

const SETTINGS: NavItemSpec = {
  id: 'settings',
  glyph: '⚙',
  label: '설정',
  href: '/admin/settings',
  muted: true,
};

export function GPSidebar() {
  return (
    <aside className="sticky top-0 self-start h-screen overflow-y-auto flex w-14 lg:w-60 shrink-0 flex-col gap-0.5 border-r border-[var(--hairline)] bg-[var(--canvas)] px-1.5 lg:px-2.5 py-3.5">
      <SidebarBrand variant="gp" label="GP" />
      <NavItem item={HOME} accentColor="var(--gp-trust)" />
      {STAGES.map((stage) => (
        <div key={stage.label}>
          <NavStageGroup step={stage.step}>{stage.label}</NavStageGroup>
          {stage.items.map((item) => (
            <NavItem key={item.id} item={item} accentColor="var(--gp-trust)" />
          ))}
        </div>
      ))}
      <NavStageGroup>거버넌스</NavStageGroup>
      {GOVERNANCE.map((item) => (
        <NavItem key={item.id} item={item} accentColor="var(--gp-trust)" />
      ))}
      <div className="flex-1" />
      <hr className="hr mx-1 my-2" />
      <NavItem item={SETTINGS} accentColor="var(--gp-trust)" />
      <SidebarUserCard variant="gp" name="정한울 GP" subtitle="K-AC ✓ · S1 ETF" initial="정" />
    </aside>
  );
}
