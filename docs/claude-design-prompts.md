---
doc: Claude Design Prompts
project: igotfund-ai
date: 2026-05-14
target: claude.ai/design  (Anthropic Labs)
design_system: DESIGN.md (Linear-inspired, dark, lavender accent)
prerequisite: "GitHub repo (yyunsuk/igotfund-ai) 연결 + DESIGN.md import 후 사용"
---

# Claude Design 프롬프트 모음

## 사용 방법

1. [claude.ai/design](https://claude.ai/design) 접속
2. 새 프로젝트 시작 → **"Connect repository"** 선택 → `yyunsuk/igotfund-ai` 연결
3. **"Use DESIGN.md as design system"** 옵션 활성화 (또는 첫 메시지에서 명시)
4. 아래 프롬프트를 순서대로 입력 (글로벌 → 페르소나별 핵심 화면)
5. 각 화면 완성 후 export: 표준 HTML / Canva / PDF / 또는 Claude Code 핸드오프 번들

> **팁**: 첫 프롬프트(P0)는 컨텍스트 세팅이라 한 번만 입력. 이후 P1~P15는 새 캔버스마다 P0를 짧게 reference (`"P0 컨텍스트 유지"`).

---

## P0. 글로벌 컨텍스트 (첫 메시지로 1회)

```
이 프로젝트는 igotfund-ai — 한국에서 AI 1인 창업자에 투자하는 GP를 위한 
풀스택 캐피털 OS다. 3개의 페르소나가 있다:

🥇 GP (1순위) — 전문개인투자자. 펀드 결성·LP 모집·매물 sourcing·운용 풀스택
🥈 LP (2순위) — 한계세율 40%+ 고소득자. 펀드 단위 약정·소득공제·분기 캐시
🥉 창업가 (3순위) — AI 1인 창업자. GP 1~3명과만 대화, 사업에만 집중

핵심 운영 모델: Blind Pool 주력 (5~30억, 8~15개 분산투자) + Per-Deal SPV 옵션

디자인 가이드라인:
- 레포 루트의 DESIGN.md(Linear 기반)를 design system으로 100% 준수
- 다크 모드 기본 (#010102 canvas, #f7f8f8 ink, #5e6ad2 lavender accent)
- 폰트: Pretendard (한글) + Inter (영문) + JetBrains Mono (숫자·코드)
- 한국어 primary, 영문 보조
- Linear 수준 정보 밀도 (operator screens), Toss 수준 단순함 (LP screens)
- 모든 ₩ 숫자는 JetBrains Mono, tabular-nums

페르소나별 톤:
- GP/Admin: Linear 표준 (dense, dark, sharp). 컴플라이언스 신호 항상 visible
- LP: Toss-influenced (단순, 트러스트, 환급액 강조). 다크 + 라이트 모두 지원
- 창업가: 단정 + AI 코치 사이드바. LP 49명은 anonymized

자세한 PRD는 docs/prd/{founder|investor|admin}/ 참조.
참고 와이어프레임은 docs/prd/{persona}/wireframes.md.

다음 화면들을 순서대로 작업하자. 매 화면마다:
- 화면 이름·페르소나·목적을 카드 상단 메모로 표시
- 1440px desktop primary + 390px mobile variant
- 빈 상태(empty state) + 로딩 상태 + 에러 상태 1세트씩
- 핵심 인터랙션 1~2개를 cursor annotation으로 표시

준비됐으면 "P1 시작" 이라고 답하면 첫 화면 프롬프트를 줄게.
```

---

## P1. GP 마켓플레이스 (LP main entry) ⭐

```
화면: GP 마켓플레이스
페르소나: LP (김재현, 45세, 강남 IT 임원, 종합소득 2.5억)
경로: /investor/gp-marketplace
PRD 참조: docs/prd/investor/wireframes.md W2

목적: LP가 신뢰할 GP를 먼저 고른다 (매물이 아니라 사람부터)

레이아웃:
- 상단 글로벌 헤더 (igotfund 로고 lavender·검색 ⌘K·알림·프로필)
- 좌측 sidebar 240px: 홈/GP/펀드/시뮬/약정/포트폴리오/분배/세무/체험카드/Secondary/커뮤니티
- 메인 우측: 
  ① 필터 바 (도메인 chip toggle 5종, 펀드 사이즈 slider, 체크사이즈 slider, 결성단계 chip 3종)
  ② 정렬 셀렉트 (추천/트랙/결성임박/LP NPS) — 우측 정렬
  ③ GP 카드 그리드 (1열 wide card, 3~5개 노출)

GP 카드 (wide):
- 좌측 아바타 80px round
- 가운데: 이름 (display-md), 도메인 + 한 줄 트랙
- Match 점수 우측 상단 (lavender 92%🎯 같이)
- 트랙 row: 운영연수 / 펀드수 / EXIT수 / 평균 IRR (4개 셀, JetBrains Mono)
- 현재 결성 중 카드 (inner card surface-2, 라벤더 progress bar 65%, D-21)
- 과거 펀드 한 줄 요약 (운영 중 N개)
- 우측 하단 CTA 3개: "자세히 보기" / "thesis 면담 신청" / 즐겨찾기 ⭐

샘플 데이터:
1. 정한울 GP — Agent 도메인 7년, 2 EXIT, IRR 27% — Match 92%
2. 최서희 GP — LLM Infra, NVIDIA Korea 8년, 1 EXIT — Match 78%
3. 이서연 GP (Founder-GP 뱃지) — 카카오 PM 7년, 1 EXIT — Match 71%
4. 김기영 GP — Vertical AI · Co-GP — Match 65%
5. 박변호사 GP (Domain Expert 뱃지) — 의료 AI — Match 58%

설득 모먼트:
- 카드 hover 시 thesis 1줄 + 트랙 미니그래프 popover
- 결성 중 펀드의 D-day가 7일 이하면 라벤더 펄스 애니메이션
- LP NPS는 별점 5개 표기 (높은 GP는 ★★★★★ 78)

빈 상태: "관심 도메인이 비어있어요. 5개 칩 중 1개 이상 선택해주세요"
로딩: 카드 5개 스켈레톤 (라벤더 shimmer)
에러: "GP를 불러오지 못했어요. 다시 시도하기 [버튼]"

DESIGN.md의 surface-1 (#0f1011) 카드 + hairline 보더 + lavender accent 엄수.
```

---

## P2. 펀드 페이지 (LP detail) ⭐

```
화면: 펀드 상세 — Agent Seed Fund 2026
페르소나: LP
경로: /investor/fund/[fundId]
PRD 참조: docs/prd/investor/wireframes.md W4

목적: LP가 펀드의 thesis·매물·트랙을 다 검토하고 약정 결정

레이아웃: 1440px, 콘텐츠 max 1120px 중앙
- 상단 breadcrumb: ◀ GP 정한울 마켓
- Hero 섹션:
  · 펀드명 (display-lg) "Agent Seed Fund 2026"
  · 부제 "by 정한울 GP · Agent 도메인 · Blind Pool"
  · 진척 바 (lavender, 65% 결성 · D-21 · 잔여 17석)
  · ₩19.5억 / ₩30억 · 32명 / 49명 (JetBrains Mono)
  · 우측 상단 sticky CTA "약정하기" (primary)·"⭐ 즐겨찾기"

다음 섹션들 (수직 stack, 32px gap):
1. 📜 펀드 thesis (마크다운 렌더, surface-1 card, 2개 단락)
2. 💼 비히클·조건 (4행 데이터 테이블: 존속·관리보수·캐리·비히클 구성)
3. 🎮 Try Before Invest (3카드 그리드 — 펀드가 검토·투자한 매물 데모)
   · Memo.run [데모 ▶] · VoiceClone [데모 ▶] · AgentOS [데모 ▶]
   · "더보기" 링크
4. 📊 GP의 과거 펀드 (2개 펀드 카드, 평균 mark·EXIT수)
5. ❓ Q&A 게시판 (질문 3개, GP 답변 표시, "+ 질문" 버튼)
6. 하단 sticky bar: 약정 CTA + 시뮬레이터 열기 + 잔여 슬롯·D-day

설득 모먼트:
- thesis 섹션은 GP의 voice가 느껴지게 — 인용부호 lavender, 약간 italic
- 잔여 슬롯 17석은 lavender 카운터 (펄스 1회/3초)
- Try Before Invest 카드는 hover 시 부드럽게 lift + 라벤더 shadow

샘플 데이터:
- thesis: "AI 시대의 마이크로 SaaS는 'agent로 SaaS를 갈아엎는' 회사들이 주도할 것. 1~3인 팀이 매월 매출 ₩500만 이상, 유의미한 retention을 만든 회사들에 시드 ₩2~5억 분산투자."
- 비히클: 신주 60% + RCPS 10% + RBI 30%, 청산우선 1x non-participating
- 과거: Agent Pre-A 2025 (mark +35%, 1 EXIT 2.8x) / Agent Seed 2024 (mark +52%, 2 EXIT)

DESIGN.md: display-lg·card-title·body 위계 엄수.
```

---

## P3. 투자 시뮬레이터 (LP — 핵심 설득 모먼트) ⭐⭐

```
화면: 펀드 시뮬레이터
페르소나: LP
경로: /investor/simulator/[fundId]
PRD 참조: docs/prd/investor/wireframes.md W5

목적: 약정액·환급액·IRR·캐시플로우를 라이브로 보여주며 결정 압박

레이아웃: 2-column desktop
- 좌측 (560px): 입력 컨트롤
  · "💰 약정 금액" — 큰 슬라이더 (₩1천만~5억), 현재 값 display-md JetBrains Mono
  · "한계세율" select [25%/35%/40%/45%/49.5%]
  · (선택) "다른 펀드 약정 누계" 입력 — 분산 분석용
- 우측 (560px): 출력 결과
  · ⭐ 메인 카드: "Y1 세금 환급" — display-xl ₩13,860,000 (lavender 강조)
    · 아래 계산 식 한 줄 body-sm
    · 환급 시점 "2027년 5~6월" subhead
  · 📊 EXIT 시나리오 테이블 (4행: Worst RBI만 / Base / Good★ / Best)
    · 각 행: 회수액 / IRR 세전 / IRR 세후
    · Good 행을 ★ 표시·하이라이트
  · 💸 분기 캐시플로우 차트 (가로 바 8개, 분기별)
  · 💡 "분산투자 효과" 박스 — 1개 매물 vs 펀드 분산 표준편차 비교

설득 모먼트:
- 슬라이더 변경 시 환급액 카운트업 애니메이션 (1.2s, framer-motion 풍)
- "이거 안 하면 손해" 느낌 — 환급액 우측에 작은 lavender flame icon
- 하단 sticky: "PDF 저장" / "약정 진행 →" (primary CTA)

빈 상태 없음 (슬라이더 기본값 ₩3,000만 + 한계 40%)
로딩 없음 (라이브 계산)

DESIGN.md: 모든 ₩숫자는 JetBrains Mono tabular-nums, lavender hover state.
```

---

## P4. 약정 e-서명 (LP) — Toss 스타일 모바일 풀스크린

```
화면: 펀드 약정서 + e-서명
페르소나: LP
경로: /investor/subscribe/[fundId]
PRD 참조: docs/prd/investor/wireframes.md W6

목적: 30초 안에 약정·서명 완료. Toss 단순함 + 한국 법적 동의 명시.

레이아웃: 모바일 우선 (390px), 데스크탑은 480px 중앙 정렬 모달

화면 구성:
- 상단 ◀ 뒤로
- "Agent Seed Fund 2026" headline + "by 정한울 GP"
- 약정서 핵심 4행 (테이블, hairline 구분):
  · 약정금액 ₩30,000,000 (display-md JetBrains Mono)
  · 최소보유 3년 (2029-05-14까지)
  · 비히클 신주 60% + RCPS 10% + RBI 30%
  · 보수 관리 연 2% · 캐리 20% (hurdle 8%)
- 명시 동의 체크박스 5개 (semantic-success #27a644 checked state):
  · ✓ 손실 가능성 인지
  · ✓ 3년 의무보유·조기회수 시 추징
  · ✓ 소득공제는 본인이 신고
  · ✓ 청약권유 출처: 정한울 GP
  · ✓ GP에게 운용 일임 (개별 deal 결정권 없음)
- 하단 sticky button "모두싸인 e-서명" (primary lavender, full width, 56px)

설득 모먼트:
- 5개 체크박스를 모두 체크해야 버튼 활성 (회색 → lavender 트랜지션)
- 체크박스 hover 시 짧은 툴팁 ("왜 이게 필요한가" 인라인 설명)

DESIGN.md: card-title for 펀드명, body-sm for 동의문구.
```

---

## P5. LP 포트폴리오 대시보드 ⭐

```
화면: 포트폴리오 (펀드 단위)
페르소나: LP
경로: /investor/portfolio
PRD 참조: docs/prd/investor/wireframes.md W7

목적: LP가 자기 포트폴리오를 한 화면에서 확인 + 다음 분배·환급 예측

레이아웃: 1440px, sidebar + main

종합 현황 (상단 wide card, surface-1):
- 4-col grid: 총 약정 / 미실현 가치 / 분배 누계 / 세금 환급
- 각 metric: label body-sm + 큰 값 display-md JetBrains Mono
- 변동률 +% (semantic-success) 함께
- 우측 하단: 순 IRR 별도 강조 (lavender ring 도넛 chart)

펀드별 카드 (수직 stack):
- 펀드 이름·GP·도메인
- 약정 / Mark (변동률) JetBrains Mono
- Lock-up 만기 D-day (lavender countdown)
- 펀드가 투자한 매물 expander
  · 매물명 / 출자 / Mark / 🎮 1분 데모 사용 CTA
- 다음 이벤트 row (분배 / IR / EXIT)

캐시플로우 차트 (하단):
- 12개월 들어옴/나감 bar chart
- 들어옴 lavender, 나감 ink-subtle

Lock-up 캘린더 (하단):
- D-1,032 같은 카운터 리스트
- 만기 임박 90일 안쪽은 앰버 highlight

설득 모먼트:
- "올해 환급 받을 금액" lavender 카운터 1.2s 카운트업
- Lock-up 만기 도래 펀드는 "양도세 0 가능" 배지

DESIGN.md: 모든 숫자 JetBrains Mono, surface-1 카드 + hairline.
```

---

## P6. Try Before Invest 카드 (LP) — 차별화 모듈

```
화면: 매물 1분 데모 + 평가
페르소나: LP
경로: /investor/try/[dealId]
PRD 참조: docs/prd/investor/wireframes.md W8

목적: 펀드가 투자한 AI 매물을 LP가 직접 사용해보고 평가

레이아웃: 모달 또는 풀페이지
- 상단 헤더: 매물 로고·이름·도메인·내 펀드 표시
- 메인:
  · 좌측 (640px): iframe demo (실제 사용 가능 sandbox)
    · 상단 노트 "베타 테스터 자격: 신기능 미리 사용"
  · 우측 (480px): 평가 패널
    · ⭐ 별점 (1~5) - 큰 별 5개
    · 코멘트 textarea (3행)
    · 안내문구: "anonymized to founder, GP에게 전달"
    · 제출 CTA (primary)

샘플 데이터:
- 매물: Memo.run (AI 회의록 SaaS)
- 내 펀드: Agent Seed Fund 2026 (₩2억 투자 / 내 안분 ₩4M / 0.4%)
- 신기능: "Q3 출시 Action Item 자동 티켓 생성"

설득 모먼트:
- 데모 사용 시간 자동 트래킹 (우측 작은 카운터)
- 별점 클릭 시 라벤더 채우기 애니메이션
- 제출 후 confetti 미니 burst (Lottie)

DESIGN.md: surface-1 panel, lavender 별점 active state.
```

---

## P7. GP 홈 (관리자 1순위) ⭐⭐

```
화면: GP 워크스페이스 홈
페르소나: GP (정한울, ex-카카오벤처스, S1+S2)
경로: /admin/gp/home
PRD 참조: docs/prd/admin/wireframes.md W1

목적: GP가 매일 처음 보는 화면. 운영 현황·오늘의 액션·매물·LP CRM·캐리

레이아웃: 1440px, sidebar 240px + main
상단 컴플라이언스 배너 (sticky 40px, semantic-success bg 또는 warning/danger)
- 🟢 SAFE 모드: "내 펀드 4개 · 49인 카운터 모두 안전"

메인 grid 12-col:
1. 운영 현황 (col-span 12, wide card):
   · 활성 펀드 4 / AUM ₩28억 / LP 122명 / NPS 78 (4-col, display-md JetBrains Mono)
2. 캐리·보수 카드 (col-span 6):
   · YTD 관리보수 ₩4,200,000
   · 캐리 적립 ₩28,500,000 (unrealized)
   · 다음 정산 2026-06-30
3. 오늘의 액션 (col-span 6, 4개 row):
   · Memo.run KVIC 심사 / VoiceClone 메시지 재작성 / 김재현 Q&A 3개 / 신규 매물 #042 DD
4. 매물 인박스 (col-span 8):
   · 도메인 매칭 카드 3개 (Match%·CTA)
5. LP CRM (col-span 4):
   · 주요 LP 3명 status (Active·휴면·NPS 후속)
6. GP 자격 상태 (col-span 12):
   · K-AC ✅ 유효 (2027-08) / 교육 ⚠️ 갱신 D-90

설득 모먼트:
- 컴플라이언스 SAFE 배너에 부드러운 펄스 (3s loop, 매우 subtle)
- 캐리 적립 unrealized → realized 트랜지션 시 lavender flash

DESIGN.md: surface-1 카드, hairline 보더, lavender for active states.
```

---

## P8. 컴플라이언스 대시보드 (Admin) ⭐⭐

```
화면: 컴플라이언스 대시보드
페르소나: Admin/GP
경로: /admin/compliance
PRD 참조: docs/prd/admin/wireframes.md W1 (v0.1 기준)

목적: 49인 카운터·6개월 합산·청약권유 스캔·의심 케이스를 한 화면 모니터링

레이아웃: 데스크탑 only (1440px), 정보 밀도 매우 높음

섹션:
1. 글로벌 상태 배너 (큰 카드, full-width)
   · 🟢 SAFE / 🟡 WARNING / 🔴 DANGER 신호등
   · "활성 조합 12개 · 6개월내 모집 318명 · 위반 0 · 의심 1"
2. 49인 카운터 매트릭스 (테이블):
   · 매물 / 인원 (39/49) / 잔여 / 클로징 D-day / 신호 (🟢🟡🔴)
   · 47~49명 row는 펄스 강조
3. 6개월 합산 (테이블):
   · 회사명 / 누적 인원 / 다른 라운드 의향 / 신호
4. 청약권유 스캔 (오늘):
   · 정한울 GP ✅ 통과
   · 최서희 GP ⚠️ "안정수익" — LLM 권고 보기
5. 의심 케이스 큐:
   · 카드 list + 처리/escalate CTA

설득 모먼트:
- 임계점 47명 도달 시 노란 펄스, 49명 도달 시 빨간 펄스 + 시스템 잠금 표시
- 청약권유 ⚠️ 케이스 클릭 → 원문·권고안 split view

샘플 데이터 v0.2 wireframes 그대로.

DESIGN.md: semantic-success/warning/danger 적용. table은 dense — body-sm.
```

---

## P9. 매물 인박스 + LLM DD 노트 (GP) ⭐

```
화면: 매물 인박스 — 도메인 매칭
페르소나: GP
경로: /admin/deals/inbox
PRD 참조: docs/prd/admin/wireframes.md W4

목적: GP가 자기 도메인 매물을 빠르게 screening (분당 5건 → 5초/건)

레이아웃: 좌측 매물 list (480px) + 우측 상세 (940px) — 2-pane

좌측: 매물 카드 list (filter chip 위)
- 필터: screening / DD / negotiating / committed
- 카드: 매물명 + Case 뱃지 + Match% + 1줄 메트릭

우측 상세 (선택한 매물):
1. 매물 hero (이름·Case·도메인·Match·1분 데모 ▶ CTA)
2. 🤖 LLM DD 노트 (가장 큰 카드, surface-1 + lavender 보더):
   · Strengths (3개 bullet)
   · Weaknesses (2개 bullet)
   · Questions for Founder (3개 ordered list)
3. 자동 진단 (4 row): 데이터 완성도 · 자본금 · 6개월 합산 · 인증 트랙
4. 액션 row (3 CTA): DD 시작 · 창업가 미팅 · Term Sheet 작성

설득 모먼트:
- LLM DD 노트가 첫 진입 시 lavender shimmer로 로딩 후 글자가 typewriter 효과로 등장 (1.5s)
- "Strengths" 섹션은 semantic-success accent
- Questions는 클릭 시 협상룸에 자동 메시지 draft

DESIGN.md: dense list (body-sm), 상세는 body / card-title 위계.
```

---

## P10. 펀드 결성 위저드 (GP) — Blind Pool 주력

```
화면: 펀드 결성 위저드 Step 2
페르소나: GP
경로: /admin/syndicate/new
PRD 참조: docs/prd/admin/wireframes.md W5

목적: 2주 만에 펀드 결성을 끝내는 가이드형 위저드

레이아웃: 위저드 progress (●●○○○○○ Step 2/7) 상단 sticky
콘텐츠 max 720px 중앙 정렬

Step 2 — 펀드 타입 선택:
- 3개 옵션 카드 (수직 stack):
  · ✅ A. Domain Blind Pool (default, lavender ring)
    "5~30억 · 8~15개 분산 · 한국 KPC 주류 60%"
  · ⚪ B. Per-Deal SPV
    "1~5억 · 1매물 1조합 · 작은 club"
  · ⚪ C. Hybrid (Core + Side)
    "10억+ · Blind Pool + Side SPV · 글로벌 VC 표준"
- 각 카드 hover → 확장 (사이즈 슬라이더·존속기간·예시 표시)
- 하단: [이전] [다음 →] (라이트 primary)

설득 모먼트:
- A 선택 시 lavender ring + checkmark 라벤더 burst
- "권장" 뱃지 + "한국 KPC 주류" subtle annotation

DESIGN.md: surface-1 카드, hairline-strong border for selected.
```

---

## P11. LP CRM (GP) — 신규 화면

```
화면: 내 LP 풀 (CRM)
페르소나: GP
경로: /admin/gp/lp-pool
PRD 참조: docs/prd/admin/wireframes.md W3

목적: GP가 자기 LP를 분류·관리·청약권유

레이아웃: 1440px, sidebar + main

필터/정렬 바: [반복LP][신규][관심표명][휴면] · 정렬 [최근활동 ▼]

요약 카드 (4-col grid):
- 122명 활성 / ₩28억 약정 / NPS 78 / 평균 체크 ₩2,300만

LP 카드 list (수직 stack, surface-1, hairline 구분):
- 좌측 64px 아바타 (이니셜 또는 사진)
- 가운데: 이름 + 상태 뱃지 (Active / 휴면 / 신규)
- 본문 3줄: 약정 상태 · 과거 펀드 + NPS · 마지막 연락 · SLA
- 우측 액션: [메시지] [청약권유] [자세히]

추천 신규 LP (하단 별도 섹션):
- 플랫폼 매칭 LP 3명 카드
- "왜 매칭됐는지" 인라인 reasoning (도메인·체크사이즈·KYC)

설득 모먼트:
- 휴면 LP 카드는 ink-subtle 톤 다운 + 자동 reminder 예정 D-7 표시
- NPS 65 이하 LP는 ⚠️ 작은 뱃지

DESIGN.md: dense card list, body-sm for meta, card-title for name.
```

---

## P12. 창업가 라운드 클로징 (Founder) — 단일 창구 GP

```
화면: 라운드 클로징 진행
페르소나: 창업가 (최재준, Case A)
경로: /founder/round/[roundId]
PRD 참조: docs/prd/founder/wireframes.md W2.5

목적: 창업가가 LP 49명을 모르고도 클로징 진척 확인

레이아웃: 1440px

상단: 매물명 + Lead GP 정보 (정한울)
진척 카드 (full-width):
- 목표 ₩100M / 현재 ₩87.3M (87%) progress bar lavender
- "39 / 49명"

⭐ v0.2 안내 박스 (lavender bg subtle, info icon):
"LP 모집은 GP가 처리 중. 당신은 LP 이름·연락처를 알 필요 없습니다."

LP 진척 (anonymized, 4 row 통계):
- ✅ 28명 서명·입금 완료
- 📝 6명 서명, 입금대기
- ⏳ 3명 서명대기 (24h내)
- 🆕 2명 신규 청약 (GP 검토 중)

컴플라이언스 row:
- ⚠️ 49인 카운터: 39/49 (GP가 관리)
- ⚠️ 6개월 합산: 39 (안전)

D-7 자동 클로징 카운트다운 (큰 숫자, lavender)

💬 GP 노트 카드 (정한울이 직접 작성한 메시지)

하단 액션: [Term Sheet 보기] [클로징 확정 — GP·창업가 공동]

설득 모먼트:
- LP 49명이 보이지 않는다는 점이 가장 큰 가치 — 진척만 anonymous count로
- D-7 카운트다운은 lavender pulse 3s

DESIGN.md: lavender info banner, card-title for stats.
```

---

## P13. 1분 데모 임베드 (Founder + Public)

```
화면: 매물 페이지 1분 데모 카드
페르소나: 모두 (창업가 등재 / GP 검토 / LP 체험)
경로: /deal/[dealId] (anonymized 또는 disclosed에 따라)
PRD 참조: docs/prd/founder/wireframes.md W2.2

목적: AI 매물을 직접 1분 사용해보고 평가

레이아웃: 카드 wide (max 880px), surface-1

상단: 매물 정보 (이름·Case·MRR 등)
메인:
- iframe sandbox (16:9 ratio)
- 상단 작은 라벨 "🎮 Try It Now (1분 데모)"
- 데모 종료 후 평가 패널 슬라이드 인:
  · "💡 LLM 도움말: 이 회사의 핵심 가치는…"
  · CTA [ 평가하기 ] [ 데모 종료 ]

GP 측 추가 (인박스에서 진입 시):
- 우측 사이드: LLM DD 노트 mini (P9의 축약)

설득 모먼트:
- 데모 시작 1초 lavender flash → 즉시 사용 가능
- 사용 30초 후 미니 progress bar 등장
- 60초 종료 시 자동 평가 패널

DESIGN.md: 16:9 비율, lavender CTA, body-sm hint.
```

---

## P14. 5월 종합소득세 자동화 (LP) ⭐

```
화면: 5월 종합소득세 환급 자동화
페르소나: LP
경로: /investor/tax/may-refund
PRD 참조: docs/prd/investor/wireframes.md W7 (v0.1 그대로)

목적: 5월 한 달 동안만 노출되는 환급 시즌 모드

레이아웃: 1440px, 콘텐츠 max 880px 중앙
헤더: 🌸 이모지 + "2027년 5월 종합소득세"

⭐ 메인 카드 (full-width, surface-1, large):
- "💸 예상 환급" label
- ₩ 1,386,000 — display-xl, JetBrains Mono, lavender
- 본문: 약정 ₩30,000,000 × 100% × 한계 40%

자료 체크리스트 (4 row, semantic-success ✅):
- 개인투자조합 출자확인서 → [다운로드]
- 조합의 벤처기업 투자내역 확인서 → [다운로드]
- Q2~Q4 RBI 분배 내역 (사업소득) → [다운로드]
- 홈택스 import용 자료 (XML) → [다운로드]

가이드 영상 카드 (3분 영상 임베드):
- 홈택스 신고 5단계 step-by-step

하단 CTA: [ 자료 ZIP 다운로드 ] (secondary) [ 세무사 매칭 → ] (primary)

설득 모먼트:
- 환급 금액 카운트업 1.5s
- 4개 자료가 차례로 ✓ 체크되는 stagger 애니메이션 (0.2s 간격)

DESIGN.md: 5월 시즌은 살짝 따뜻한 분위기 — 라벤더 + 살짝의 cream highlight.
```

---

## P15. 출자확인서 PDF (서식)

```
서식: 출자확인서 PDF
페르소나: LP (수신) + Admin (발급)
경로: /admin/issue/certificate/[lpId]/[fundId] → PDF

목적: 종합소득세 신고용 법정 서식 (한국 표준)

A4 1페이지 PDF 디자인:
- 상단: igotfund 로고 (lavender) + "개인투자조합 출자확인서"
- 발급 번호·발급일자 (우측 상단)
- 표 1: 조합 정보 (조합명·GP·결성일·KVIC 등록번호·등록일)
- 표 2: 조합원 정보 (성명·주민번호 마스킹·주소·연락처)
- 표 3: 출자 정보 (출자금액·출자일·출자비율·납입계좌)
- 표 4: 조합의 벤처기업 투자내역 (회사명·투자일·투자금액·LP 안분액)
- 하단: 발급기관 GP 서명·도장·법적 효력 문구
- 워터마크: igotfund 라벤더 50% 투명도

설득 모먼트 (없음 — 법정 서식, 단정):
- 다만 모던 한국 정부 양식 + igotfund 톤 유지
- 폰트: Pretendard (KR) + JetBrains Mono (number)

법적 효력: 조특법 16조 시행령 양식 준수.
DESIGN.md: 라이트 페이퍼 모드, lavender 로고만, hairline 테이블.
```

---

## 부록: 컴포넌트 라이브러리 프롬프트

P15까지 완료 후 핵심 컴포넌트를 따로 정리:

```
화면들이 모두 완료되면, 다음 컴포넌트들을 별도 컴포넌트 라이브러리 페이지로 정리해줘. 
Storybook 스타일로 1440px 페이지에:
- Button (primary/secondary/ghost/danger, 3 sizes)
- Card (surface-1/surface-2 variants)
- Input·Slider·Select·Checkbox·Switch
- Progress bar (lavender) + Pulse counter
- Avatar + Badge (Match%·Case·Status)
- Table (dense·comfortable variants)
- Modal·Toast·Tooltip
- 49인 카운터 위젯 (안전/경고/잠금 3 states)
- ₩숫자 컴포넌트 (small/medium/large, JetBrains Mono)
- 컴플라이언스 신호등 (🟢🟡🔴)
- 1분 데모 카드 (Try Before Invest)
- LP anonymized id 표시
- LLM DD 노트 카드

각 컴포넌트마다 props 변형 3~5개 + 사용 예시 1개.
DESIGN.md tokens 100% 사용.
```

---

## 사용 팁 & 흐름

### 일정 추천
- **Day 1**: P0 (컨텍스트) + P1 (GP 마켓) + P2 (펀드 페이지) — LP 핵심 깔때기
- **Day 2**: P3 (시뮬레이터) + P4 (e-서명) + P5 (포트폴리오) — LP 풀 루프
- **Day 3**: P6 (Try Before) + P14 (5월 환급) — LP 차별화 모먼트
- **Day 4**: P7 (GP 홈) + P9 (매물 인박스) — GP 1순위 화면
- **Day 5**: P8 (컴플라이언스) + P10 (펀드 위저드) + P11 (LP CRM) — GP 깊이
- **Day 6**: P12 (창업가 클로징) + P13 (1분 데모) + P15 (PDF) — 보조
- **Day 7**: 컴포넌트 라이브러리 정리

### 각 프롬프트 후 refinement 패턴
1. 첫 결과물에서 **잘못된 부분만** 콕 짚어 지적 (인라인 코멘트 기능 활용)
2. 데이터·내용 수정은 직접 텍스트 편집
3. 톤·정보 밀도는 "Linear 톤 더 강하게 / 더 dense하게"
4. 새 variant 요청: "Mobile 390px 버전도 추가"
5. 빠진 상태: "Empty / Error / Loading 3종 더 그려줘"

### Export 권장
- **HTML standalone** for stakeholder review
- **Claude Code 핸드오프 번들** for 실제 구현 시작
- **PPTX** for 투자자 IR (P1·P2·P3 묶어서)

---

## 메모

- Claude Design은 [claude.ai/design](https://claude.ai/design) — Pro/Max/Team/Enterprise 구독 필요
- DESIGN.md는 레포 루트에 있어야 자동 인식
- 작업 결과는 별도 디자인 캔버스에 저장됨, 레포에 PR이 자동 생성되지 않을 수 있음 — 수동 export 필요
- v0.2 PRD 와 일관성 유지: 단일 창구 GP·Blind Pool 주력·Try Before Invest

*작성일: 2026-05-14*
