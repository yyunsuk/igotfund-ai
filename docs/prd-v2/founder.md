# PRD v2 — 창업가(Founder) 워크스페이스

> v2 범위: IA 재구조화 · 멀티 매물 List-Detail · 워크플로우 가이드. 기능 명세는 [v0.3 founder PRD](../prd/founder/prd.md) 유지.

## 1. 사이드바 재구조화

### Before (`src/components/shell/founder-sidebar.tsx`)
```
WORKSPACE  홈 · 진단 · 회사 프로필 · 매물 등재 · GP 매칭 · GP 채널 · Term Sheet · 캡테이블 · 매출 연동 · 분기 IR
EXIT       EXIT 채널 · 정산·세무
SETTINGS   설정
```
→ 10개 항목이 단계 구분 없이 평면 나열.

### After — 워크플로우 단계 그룹
```
(브랜드)
홈                          /founder
─ 시작 ───────────────────  [STAGE: 온보딩]
  진단                      /founder/diagnose
  회사 프로필                /founder/profile
─ 투자 유치 ───────────────  [STAGE: 펀딩]
  매물                      /founder/deal        ← List-Detail 허브로 변경
  GP 매칭                    /founder/gp-match     badge
  GP 채널                    /founder/messages
  Term Sheet                /founder/term-sheet
─ 운영 ───────────────────  [STAGE: 운용]
  캡테이블                   /founder/captable
  매출 연동                  /founder/metrics
  분기 IR                    /founder/ir
─ EXIT ───────────────────  [STAGE: EXIT]
  EXIT 채널                  /founder/exit
  정산·세무                  /founder/tax
─────────────────────────
  설정                       /founder/settings
```

각 그룹 라벨은 `NavStageGroup`으로 렌더하며 단계명을 보여준다. 항목 라우트는 변경하지 않는다(매물 라벨만 "매물 등재"→"매물").

## 2. 멀티 매물 — List-Detail 허브 (AC-MULTI-3)

창업가는 매물(`Deal`)을 여러 개 가질 수 있다(`User 1:N Deal`). 현재 UI는 `foundedDeals[0]`만 사용.

- `/founder/deal`을 **매물 허브**로 전환: `EntityListHub`로 등재 매물 카드 리스트 + `[+ 새 매물 등재]` 버튼.
- 각 매물 카드: 이름 · 단계(stage) · 1분 데모 유무 · 매칭된 GP 수 · `초안`/`등재됨` 배지.
- 매물이 0개면 empty state + `[+ 첫 매물 등재]`.
- 새 매물 등재는 점진적 구축(incremental) — 미완성은 `초안`으로 저장.
- 창업가 홈(`/founder/page.tsx`)이 `foundedDeals[0]` 대신 매물 선택/요약을 보여주도록 한다(매물 0~N 케이스 모두 처리).

## 3. 회사 프로필 반복 필드 (AC-MULTI-4)

회사 프로필 온보딩(`/founder/profile`)에 다음 반복 항목을 `RepeatableField`로 입력:
- **팀원** (이름·역할) — 1인~N인
- **제품/서비스** (제품명·한 줄 설명) — 단일 창업가도 멀티 프로덕트 가능

각 `RepeatableField`는 `[+ 추가]` 버튼 + 행 삭제 + "N명/N개 추가됨" 카운터를 노출한다.

## 4. 홈 워크플로우 가이드 (AC-FLOW)

`/founder` 상단에:
- `WorkflowStatus` — 현재 단계(온보딩/펀딩/운용/EXIT) + 다음 액션 1개
  - 예: 진단 미완 → "진단부터 시작하기 → /founder/diagnose"
  - 예: 매물 등재됨·GP 매칭 대기 → "GP 매칭 결과 확인 → /founder/gp-match"
- `OnboardingChecklist` — `진단 완료 · 회사 프로필 작성 · 첫 매물 등재 · GP 매칭 수신`. 전부 완료 시 숨김.

## 5. 수용 기준
- [ ] 사이드바가 `시작/투자 유치/운영/EXIT/설정` 그룹으로 재구성 (AC-NAV-1)
- [ ] `/founder/deal`이 매물 List-Detail 허브, 두 번째 매물 추가 가능 (AC-MULTI-3)
- [ ] 회사 프로필에 팀원·제품 `RepeatableField` (AC-MULTI-4)
- [ ] 홈에 `WorkflowStatus` + `OnboardingChecklist` (AC-FLOW-1,2)
- [ ] 홈이 매물 0/1/N 케이스를 모두 처리 (`foundedDeals[0]` 직접 접근 제거)
