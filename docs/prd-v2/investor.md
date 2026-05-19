# PRD v2 — LP(Investor) 워크스페이스

> v2 범위: IA 재구조화 · K-AC 신청 진입점 복원 · 워크플로우 가이드. 기능 명세는 [v0.3 investor PRD](../prd/investor/prd.md) 유지.

## 1. 사이드바 재구조화

### Before (`src/components/shell/lp-sidebar.tsx`)
```
WORKSPACE  홈 · GP 마켓플레이스 · 펀드 · 시뮬레이터 · 약정 · 포트폴리오 · 분배 캐시 · 증빙·세무 · 체험 카드
EXPLORE    Secondary · 커뮤니티 · 인박스
SETTINGS   설정 · 도움말
```
→ Secondary가 EXPLORE에 잘못 분류. **K-AC 자격 신청(`/investor/kac/apply`) 링크가 사이드바에 없어 신규 LP가 URL을 직접 입력해야 함** (감사 확인).

### After — 투자 여정 단계 그룹
```
(브랜드)
홈                          /investor
─ 시작 ───────────────────  [STAGE: 온보딩]
  K-AC 자격 신청             /investor/kac/apply   ← 신규 추가 (AC-NAV-4)
─ 탐색 ───────────────────  [STAGE: 펀드 탐색]
  GP 마켓플레이스             /investor/gp-market
  펀드                       /investor/funds
  시뮬레이터                  /investor/simulator
  체험 카드                  /investor/try        badge
─ 투자 ───────────────────  [STAGE: 약정]
  약정                       /investor/commitments
─ 모니터링 ────────────────  [STAGE: 운용]
  포트폴리오                  /investor/portfolio
  분배 캐시                  /investor/cashflow
  인박스                     /investor/inbox      badge
─ 정산 ───────────────────  [STAGE: 정산·EXIT]
  Secondary                 /investor/secondary
  증빙·세무                  /investor/tax
─ 더보기 ──────────────────
  커뮤니티                   /investor/community
─────────────────────────
  설정                       /investor/settings
  도움말                     /investor/help
```

K-AC 자격 신청은 신규 LP의 첫 관문이므로 `시작` 그룹 최상단에 노출한다. 이미 K-AC 인증된 LP에게는 라벨을 "K-AC 자격"으로 두되 링크 유지(갱신·상태 확인 경로).

## 2. 홈 워크플로우 가이드 (AC-FLOW)

`/investor` 상단에:
- `WorkflowStatus` — 현재 단계 + 다음 액션 1개
  - 예: K-AC 미인증 → "K-AC 자격을 신청하세요 → /investor/kac/apply"
  - 예: K-AC 인증·약정 0건 → "GP 마켓에서 펀드를 찾아보세요 → /investor/gp-market"
  - 예: 약정 보유 → "이번 분기 분배를 확인하세요 → /investor/cashflow"
- `OnboardingChecklist` — `가입·KYC · K-AC 자격 확인 · 첫 펀드 약정 · 첫 분배 수령`. 완주 시 숨김.

## 3. 멀티아이템

LP의 핵심 멀티아이템은 약정(`Commitment`)이며 이미 `/investor/commitments` 리스트로 노출된다(L2 List-Detail은 GP·창업가 우선, LP는 기존 리스트 유지). LP 온보딩 폼(K-AC 신청 위저드)에 보유 자산 등 반복 항목이 있으면 `RepeatableField` 적용 가능(선택).

## 4. 수용 기준
- [ ] 사이드바가 `시작/탐색/투자/모니터링/정산/더보기/설정` 그룹으로 재구성 (AC-NAV-3)
- [ ] `시작` 그룹에 K-AC 자격 신청 링크 추가 (AC-NAV-4)
- [ ] Secondary가 `정산` 그룹으로 이동 (EXPLORE 오분류 수정)
- [ ] 홈에 `WorkflowStatus` + `OnboardingChecklist` (AC-FLOW-1,2)
