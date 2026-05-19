# PRD v2 — GP(Admin) 콘솔

> v2 범위: IA 재구조화 · 멀티 펀드 List-Detail · 워크플로우 가이드. 기능 명세는 [v0.3 admin PRD](../prd/admin/prd.md) 유지.

## 1. 사이드바 재구조화

### Before (`src/components/shell/gp-sidebar.tsx`)
```
WORKSPACE  GP 홈 · 트랙·프로필 · LP CRM · 매물 인박스 · Founder DM · 내 펀드 · 펀드 결성 · 캐리·보수 · EXIT 협상
ADMIN      컴플라이언스 · 감사 로그 · 법무·약관 · 시스템
SETTINGS   설정
```
→ 온보딩(트랙·펀드결성)과 본업(LP CRM·매물)이 한 그룹에 뒤섞임.

### After — 펀드 라이프사이클 단계 그룹
```
(브랜드)
GP 홈                       /admin
─ 시작 ───────────────────  [STAGE: 셋업]
  트랙·프로필                /admin/profile
─ 펀드 ───────────────────  [STAGE: 결성·운용]
  내 펀드                    /admin/funds         ← List-Detail 허브
  펀드 결성                  /admin/fund-wizard
─ 자본 모집 ───────────────  [STAGE: 모집]
  LP CRM                    /admin/lp-crm        badge
─ 딜 ─────────────────────  [STAGE: 소싱·DD]
  매물 인박스                /admin/deal-inbox    badge
  Founder DM                /admin/dm
─ 정산·EXIT ───────────────  [STAGE: 운용·정산]
  캐리·보수                  /admin/carry
  EXIT 협상                  /admin/exit
─ 거버넌스 ────────────────  [상시 / 2차 축]
  컴플라이언스                /admin/compliance    badge danger
  감사 로그                  /admin/audit
  법무·약관                  /admin/legal
  시스템                     /admin/system
─────────────────────────
  설정                       /admin/settings
```

`거버넌스`는 워크플로우 단계가 아닌 상시 접근(2차 축) 그룹임을 라벨로 구분한다.

## 2. 멀티 펀드 — List-Detail 허브 (AC-MULTI-2)

GP는 펀드(`Fund`)를 여러 개 운용한다(`User 1:N Fund`, 서로 다른 라이프사이클 단계).

- `/admin/funds`를 `EntityListHub`로: 펀드 카드 리스트 + `[+ 새 펀드 결성]`(→ `/admin/fund-wizard`).
- 각 펀드 카드: 펀드명 · **현재 라이프사이클 단계** · AUM · LP 수/49 · `결성중`/`운용중`/`초안` 배지.
- 펀드 결성 위저드 미완 시 `초안`으로 저장돼 허브에서 이어서 진행.
- 펀드 0개면 empty state + `[+ 첫 펀드 결성]`.

## 3. 펀드 선택기 (2축 IA)

GP는 여러 펀드를 동시 운용하므로, 펀드별 단계가 다르다. `내 펀드` 허브가 최상위 펀드 선택기 역할을 한다(별도 글로벌 셀렉터는 v2 범위 밖 — 허브로 충분).

## 4. 홈 워크플로우 가이드 (AC-FLOW)

`/admin` 상단에:
- `WorkflowStatus` — 가장 시급한 펀드의 현재 단계 + 다음 액션 1개
  - 예: "라벤더 시드펀드 — LP 모집 단계 · 3명 청약 서명 대기 → 리마인더 발송"
  - 예: 펀드 0개 → "첫 펀드를 결성하세요 → /admin/fund-wizard"
- `OnboardingChecklist` — `K-AC 인증 · 트랙 프로필 · 첫 펀드 결성 · 첫 LP 약정`. 완주 시 숨김.

## 5. 수용 기준
- [ ] 사이드바가 `시작/펀드/자본 모집/딜/정산·EXIT/거버넌스/설정` 그룹으로 재구성 (AC-NAV-2)
- [ ] `거버넌스` 그룹이 2차 축(상시)으로 라벨 구분
- [ ] `/admin/funds`가 펀드 List-Detail 허브, 단계 배지 표시 (AC-MULTI-2)
- [ ] 홈에 `WorkflowStatus` + `OnboardingChecklist` (AC-FLOW-1,2)
