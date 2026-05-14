---
project: igotfund-ai-solo
date: 2026-05-14
author: Joey
status: draft v0.2
version: 0.2
inputDocuments:
  - "BMAD Party-Mode discussion (R1~R8, v0.2 재조립)"
  - "Acquire.com Biannual Multiples Report (Jan 2026)"
  - "Freemius — State of Micro-SaaS 2025"
  - "한국 조세특례제한법 16조, 벤처기업법 2조의2"
  - "벤처투자촉진법 2024.1 개정 (온라인 결성)"
  - "PRD v0.2 (founder·investor·admin)"
v0.2_changes:
  - "GP를 1순위 페르소나로 격상 (LP·창업가는 GP 위에 얹힌 워크스페이스)"
  - "Blind Pool 주력 (70%) + Per-Deal SPV 보조 (20%) + Hybrid (10%)"
  - "단일 창구 GP 시스템 강제 (LP-창업가 직접 접촉 차단)"
  - "Try Before Invest 모듈 (AI 매물 즉시 체험)"
  - "GP 7 시나리오 매트릭스 (S1~S7)"
  - "North Star Metric: 활성 GP × 평균 GP당 AUM"
---

# Product Brief: igotfund-ai-solo  (v0.2)

## Executive Summary

**igotfund-ai-solo**는 한국에서 **AI 1인 창업자에 투자하는 GP를 위한 풀스택 OS**다. GP가 도메인 펀드를 결성·LP 모집·매물 sourcing·운용·정산·EXIT까지 단일 플랫폼에서 완주하게 한다.

LP는 GP의 큐레이션을 신뢰하고 **펀드 단위로 약정**한다 (매물별 청약 X). 약정 후에는 **소득공제·분기 캐시플로우·3년 양도세 비과세** 자동화로 사실상 운영 부담 없이 수익만 받는다. 또한 **Try Before Invest** 모듈로 펀드가 투자한 AI 매물을 직접 사용해본다.

창업가는 **GP 1~3명과만 대화**한다. LP 49명 응대·분기 IR 작성·EXIT 협상은 모두 GP가 처리. 창업가는 매출·제품·코드에만 집중.

기존 시장의 양 끝(엔젤리그 = 결성 SaaS / Fello·Acquire = M&A 마켓)이 분리된 한국에서, **GP 자격 등록 → 펀드 결성 → LP 매칭 → 매물 sourcing → DD → 운용 → 분배 → EXIT** 까지 단일 플랫폼으로 묶어, GP 1명이 펀드 3개를 운영 가능하게 한다 (시간 부담 -70%).

핵심 비즈니스 모델은 **(a) GP SaaS 구독 + (b) 펀드 결성 수수료 1% + (c) 관리보수 share 0.5% + (d) 캐리 share 10~15% + (e) 창업가 IR SaaS** 의 5-Stream 매트릭스. LP는 무료 (진입장벽 제거).

---

## Core Vision

### Problem Statement

한국에서 **AI 1인 창업자·LP·GP** 세 페르소나가 모두 페인 속에 있다.

**GP (1순위 페르소나)의 페인 ⭐**
- 펀드 결성: 8~12주 걸리는 KVIC 등록·LP 모집·서류 작업
- LP 모집: 자기 네트워크 한정, 신규 LP 발굴 어려움
- 매물 sourcing: 도메인 deal flow 부족, DD 부담 큰
- 운용·회계·세무: 백오피스 부담이 GP의 본업을 마비시킴
- 캐리·보수 정산: 펀드별 수기 집계
- 자격 갱신: K-AC 등록·교육 이수 캘린더 수동 관리

**LP의 페인**
- 어디(어떤 GP)에 투자해야 할지 모름 — 도메인 전문성 부재
- IPO 갈 때까지 무수익 — 캐시플로우 부재
- 소득공제 신고 복잡 — 출자확인서·홈택스 수기
- 좀비 매물 위험 — EXIT 안 되면 자금 회수 불가
- 매물을 평가할 시간·전문성 부족

**창업가의 페인**
- 자본 갭: VC는 $1M 이하 못 만짐, 일반 엔젤은 운영 부담↑
- 인증 갭: 1인 법인 자본금 부족 → 벤처투자유형 10%룰 불가
- EXIT 갭: 한국 마이크로 SaaS M&A 시장 작음
- **LP 49명 응대 헬게이트** — IR·미팅·Q&A 폭주
- 분기 보고 작성 부담

### Problem Impact

- **공급 측 (창업가)**: 한국 AI 솔로 창업자 중 매월 매출 600만원 이상 도달자가 수천 명대로 추정. 그러나 정식 자본 라운드 진입 5% 미만.
- **수요 측 (LP)**: 한계세율 40%+ 약 50만 명 중 벤처공제 활용 약 5만 명 (10%). 90%는 알지만 못 쓴다.
- **GP 측**: K-AC 등록 전문개인투자자 풀이 약 1,500명 수준. 그러나 활발히 운영 중인 마이크로 GP는 200명 미만. 운영 자동화 도구 부재가 핵심 병목.
- **사회적 손실**: AI 1인 창업 → 정식 펀딩 차단 → 글로벌 진출 둔화.

### Why Existing Solutions Fall Short

| 솔루션 | 한계 | 우리와의 차이 |
|---|---|---|
| **엔젤리그** (🇰🇷) | 조합 결성 SaaS만, 매물·EXIT·RBI 부재, 도메인 비특화 | 풀 라이프사이클 + AI 특화 |
| **Fello** (🇰🇷) | 마이크로 M&A 매칭만, 자본 라운드 X | 자본 + EXIT 통합 |
| **와디즈/크라우디** | 1인 한도 1,000만/년, 도메인 비특화 | 펀드형 + 도메인 특화 |
| **AngelList Syndicates** (🇺🇸) | 미국 룰 기반, 한국 미적용 | 한국 세제 풀스택 |
| **Carta** (🇺🇸) | 펀드 운영 SaaS only | + LP 매칭 + 매물 마켓 + 한국 세제 |
| **Acquire.com** (🇺🇸) | EXIT 마켓 only | + 자본 라운드 + 운영 |
| **Tinyseed / Calm Company** (🇺🇸) | RBI Blind Pool 글로벌 | 한국 KPC 정합 + 세제 |
| **TIPS** (🇰🇷) | 매칭펀드, 1인 어려움 | GP 친화 + 마이크로 |

공통 한계: 'GP·LP·창업가 풀 라이프사이클'을 한국 KPC 정합 + AI 특화로 묶은 곳 부재.

### Proposed Solution — 4-Layer Architecture v0.2

```
┌────────────────────────────────────────────────────────┐
│ L1: 매물 풀 (Deal Pool)                                │
│  AI 1인 창업자 매물 등재 · 1분 데모 임베드 · 트랙션 자동│
│  (LP에게는 anonymized, GP는 풀 접근)                   │
└────────────────────────────────────────────────────────┘
                ↑ GP가 sourcing
┌────────────────────────────────────────────────────────┐
│ L2: GP 마켓플레이스 ⭐                                 │
│  GP 프로필·트랙·thesis·현 펀드 — LP에게 노출            │
│  "Agent Seed Fund 2026 by 정한울" 형태                  │
└────────────────────────────────────────────────────────┘
                ↑ LP가 GP·펀드 선택
┌────────────────────────────────────────────────────────┐
│ L3: 펀드 (KPC) 결성·운영 ⭐                            │
│  Blind Pool 주력 (5~30억, 8~15개 분산)                  │
│  Per-Deal SPV / Hybrid 옵션                            │
│  온라인 결성 2주 (2024.1 법 개정 + 자동화)              │
└────────────────────────────────────────────────────────┘
                ↑ 자본 약정·집행
┌────────────────────────────────────────────────────────┐
│ L4: LP 워크스페이스                                    │
│  약정·출자·증빙·분기 보고·세무 자동                     │
│  Try Before Invest 모듈                                │
│  Toss 수준 단순 UI                                      │
└────────────────────────────────────────────────────────┘
```

**3-Tier EXIT 채널** (모든 펀드 default):
1. **Tier 1 (5%)**: 글로벌 AI 롤업 (Thrive·GC) 매칭
2. **Tier 2 (30%)**: acquire.com / Fello / CVC 매칭
3. **Tier 3 (65% default)**: RBI 캐시플로우 회수 (1.5x cap) — 좀비 방어

### Key Differentiators (v0.2)

1. **GP-First OS** (v0.2 신규 핵심) — Carta+AngelList Manage 한국화. GP 1명이 펀드 3개 운영 가능
2. **🇰🇷 한국 세제 풀스택 자동화** — 출자확인서·홈택스 자료·3년 양도세 비과세 트리거. 경쟁사 어디도 없음
3. **신주 + RBI 하이브리드 비히클** — 소득공제(자본거래) + 매출쉐어(손익거래). 한국 최초
4. **단일 창구 GP 시스템 강제** (v0.2 신규) — LP가 창업가 직접 연락 불가. 창업가가 사업에만 집중
5. **Try Before Invest** (v0.2 신규) — AI 매물 즉시 체험. 전통 VC가 못 하는 차별화
6. **3-Tier EXIT 내장** — Rollup·Marketplace·RBI default
7. **자본 + 자격 부트스트랩** — 조합 투자 = 자동 '벤처투자유형' 인증 트리거

---

## Target Users (v0.2 — GP 우선)

### 🥇 Primary Persona — GP (전문개인투자자)
**정한울형** (40세, 전 카카오벤처스 7년, 2회 EXIT, K-AC 등록자)
- 도메인: Agent (LLM 응용)
- 현재 운영: 4개 펀드 (Pre-A·Seed 시리즈)
- 페인: 백오피스 부담, LP 발굴, deal flow 도메인 다양화
- 니즈: 운영 자동화로 펀드 3개 동시 가능, LP CRM, LLM DD

**시나리오 7종**: S1 ETF 매니저형 / S2 Theme Fund / S3 Solo Capitalist / S4 Co-GP / S5 Anchor LP / S6 Founder-GP / S7 Domain Expert GP

### 🥈 Secondary Persona — LP (투자자)
**김재현형** (45세, 강남 IT 임원, 종합소득 2.5억, 한계 40%)
- 페인: 도메인 모름, IPO까지 무수익, 신고 복잡, EXIT 불안
- 니즈: 신뢰할 GP·세제 자동·분기 캐시·다중 EXIT

**박소영형** (38세, 의사, 1.5억+, 절세 욕구)
**이민호형** (42세, 시리얼 EXIT 엔젤, 자산 30억+)

### 🥉 Tertiary Persona — AI 1인 창업가
**Case A** — 매출有, 法人無 (재준형)
**Case B** — 아이디어+트랙레코드, 법인 X (서연형)
**Case C** — MVP+法人, 자본금↓ (민지형)
**Mature** — 매출+자본금 충분

---

## Success Metrics (v0.2)

### North Star Metric ⭐
**활성 GP 수 × 평균 GP당 AUM**

| 시점 | 활성 GP | GP당 펀드 | GP당 AUM | 총 AUM |
|---|---|---|---|---|
| Y1 | 3명 | 1.5개 | 5억 | 15억 |
| Y2 | 10명 | 2개 | 10억 | 100억 |
| Y3 | 30명 | 3개 | 30억 | 900억 |
| Y5 | 100명 | 3.5개 | 50억 | 5,000억 |

### Tier 1 KPIs

| 카테고리 | KPI | Y1 | Y3 |
|---|---|---|---|
| **GP** | 활성 GP 수 | 3 | 30 |
| **GP** | GP당 평균 펀드 | 1.5 | 3 |
| **GP** | 펀드 결성 평균 소요 | 4주 | 2주 |
| **공급** | 매물 등재 | 50건 | 1,000건 |
| **공급** | LLM DD 노트 자동률 | 90% | 99% |
| **수요** | 등록 LP | 500명 | 10,000명 |
| **수요** | 활성 LP (약정) | 80명 | 3,000명 |
| **수요** | LP 재투자율 (2번째 펀드) | 50% | 70% |
| **수요** | Try Before Invest 체험률 | 40% | 65% |
| **수익** | 매출 | 5억 | 18억 |
| **EXIT** | 3-Tier 회수율 | RBI 50% / M&A 5% | RBI 60% / M&A 15% |

### Guard Metrics (경계 조건)
- **공모 룰 위반 0건** — 49인 합산 위반 절대 금지
- **유사수신 우려 광고 0건** — 원금보장·확정수익 표현 금지
- **3년 의무보유 위반 추징 0건**
- **창업가 LP 직접 연락 사고 0건** — 시스템 차단

### Tier 2 KPIs
- GP NPS ≥ 60 (Y1) → 70 (Y3)
- LP NPS ≥ 55 (Y1) → 65 (Y3)
- 창업가 NPS ≥ 60 (Y1) → 70 (Y3)
- 컴플라이언스 알람 false-positive < 5%
- 출자확인서 자동발급 SLA 1시간 이내
- 5월 환급 자료 자동화 만족도 ≥ 90%

---

## MVP Scope (v0.2)

### In-Scope (Phase 2, 9~18개월)

**Must-Have (M)** — v0.2 신규 항목 ⭐로 표시
- M1. **GP 자격·트랙 프로필** (LP에 노출) ⭐
- M2. **LP CRM** (GP 풀 관리·청약권유) ⭐
- M3. **펀드 결성 위저드 (Blind Pool 주력)** ⭐
- M4. **GP 마켓플레이스** (LP entry) ⭐
- M5. **펀드 페이지·시뮬레이터** (LP용) ⭐
- M6. **Try Before Invest** 모듈 ⭐
- M7. **LLM DD 노트 자동생성** ⭐
- M8. **1분 데모 임베드** (매물 페이지) ⭐
- M9. 매물 등재 + Case A/B/C 자동 진단
- M10. KYC/AML + 적격성 자가진단
- M11. e-서명 (모두싸인 연동)
- M12. 오픈뱅킹 출자금 입금
- M13. 출자확인서·세무자료 자동발급
- M14. 49인 한도 + 6개월 합산 카운터
- M15. 컴플라이언스 LLM 스캔
- M16. 분기 IR (GP 작성, 창업가 review)
- M17. RBI 분배 (창업가→조합→LP, GP 처리)
- M18. **GP 캐리·보수 정산** ⭐
- M19. 5월 종합소득세 자동화
- M20. 단일 창구 GP 강제 (LP anonymized) ⭐

**Should-Have (S)**
- S1. GP 7 시나리오 워크플로우
- S2. KVIC 결성 신고 자동 (수기 보완)
- S3. 벤처기업 확인 신청 자동
- S4. 분기 IR 보고서 LP 자동 송부
- S5. 펀드 비교 (LP)
- S6. GP 평점·NPS 시스템

**Could-Have (C)**
- C1. AI 1인 창업자용 법인 설립 위저드
- C2. 자본금 증자 시뮬레이션
- C3. 매물 secondary 마켓 (LP 지분 양도)
- C4. acquire.com / Fello / Thrive 외부 EXIT API
- C5. Side SPV (Per-Deal 옵션)
- C6. 외부 변호사·세무사 협업

### Out-of-Scope (Phase 2)
- 펀드형 벤처투자조합 (창업기획자 라이선스 필요) — Phase 4
- 온라인소액투자중개업 — Phase 4
- 자체 secondary 거래소
- 자체 결제 PG (Toss Payments 연동만)
- AI 1인 창업자 액셀러레이션 프로그램
- 직접 캡테이블 관리 (Carta 수준) — 임베드만
- 글로벌 LP / 외화 — Phase 4

### MVP Definition of Done (v0.2)
1. **외부 GP 1명이 본인의 펀드를 결성·운영하는 완전한 플로우 달성** (Joey 외 1명 이상)
2. LP 10명이 KYC→펀드 약정→증빙까지 셀프서비스 완료
3. 5월 종합소득세 신고에서 LP가 자동 자료로 소득공제 신청 성공
4. RBI 분기 분배 1회 실제 송금 완료 (창업가→조합→LP)
5. **컴플라이언스 위반 0건**
6. **창업가 LP 직접 연락 사고 0건**

---

## Risks & Mitigation (v0.2)

| 리스크 | 영향 | 완화 |
|---|---|---|
| **자본시장법 49인 룰 위반** | 형사 (5/2억) | 자동 카운터·6개월 합산·법무 상시 |
| **무인가 집합투자업 해석** | 동상 | 플랫폼 정보제공만, GP 별도 운용 |
| **유사수신 적발** | 동상 | 표준 약관·LLM 검수·광고 검수 |
| **KVIC 등록 수기 절차** | 4주 지연 | 서류 자동·법무사 매칭 |
| **3년 lock-up 위반** | 추징 | 약정 동의·secondary 후순위 |
| **창업가 인증 실패** | 트리거 불발 | 사전 진단·예비벤처 자동신청 |
| **한국 EXIT 미성숙** | LP 신뢰↓ | RBI default tier |
| **GP 자격 미보유** (v0.2) | 사업 불가 | Phase 0 최우선, 외부 GP 영입 |
| **GP가 deal 못 가져옴** (v0.2) | 펀드 정체 | 자동 retire 3개월, 매물 재배정 |
| **창업가 LP 직접 연락 (v0.2)** | 헬게이트 | UI 차단 + 약관 + 감사 로그 |
| **GP가 LP 무시** (v0.2) | NPS↓ → 매칭 약화 | 시장 자정 + 평점 시스템 |
| **VC·기존 액셀러레이터 견제** | GP 인재 풀 경쟁 | AI 특화 + RBI carry로 GP 차별 보상 |

---

## Open Questions (v0.2)

1. **법무법인 1차 의견서** — 자본시장법·집합투자업·단일 창구 GP 해석
2. **Joey의 GP 자격 취득** — K-AC 등록 (Phase 0 최우선, 1~3개월)
3. **첫 외부 GP 영입 후보** — 본인 네트워크에 GP 자격자 또는 잠재 (S6 Founder-GP 우선)
4. **첫 매물 후보 풀** — Case A 매출有 AI 1인 5~10명
5. **첫 LP 후보 풀** — 한계세율 40%+ 20~30명 인터뷰
6. **글로벌 EXIT 파트너십** — Thrive·GC·Fello·Acquire 한국 진출 의향
7. **세무사·회계사 풀** — 조합 회계 전문가 2~3인 (외주)
8. **브랜드·도메인** — 'igotfund-ai-solo'는 작업명, 정식 브랜딩 필요

---

## Dependencies

- 창업가 PRD ([prd/founder/prd.md](prd/founder/prd.md)) — 단일 창구 GP·anonymized LP·매물 1분 데모
- 투자자 PRD ([prd/investor/prd.md](prd/investor/prd.md)) — GP 마켓플레이스·펀드 약정·Try Before Invest
- 관리자(GP) PRD ([prd/admin/prd.md](prd/admin/prd.md)) — GP-First OS, 7 시나리오, 캐리·LP CRM
- 법무 의견서 (Phase 0)
- 외부 API: NICE·KCB·DART·국세청·KIBO·KVIC·모두싸인·오픈뱅킹·Stripe·Toss·K-AC

---

## References (v0.2)

### 법령
- 조세특례제한법 제16조 (1·6·7·8항) — 소득공제·양도세 비과세
- 조세특례제한법 시행령 제14조
- 벤처기업법 제2조의2 — 벤처투자유형
- 벤처투자촉진법 (2024.1 개정) — 온라인 결성 합법화
- 자본시장법 제6조 5항 (집합투자업), 제9조 7항 (50인 룰)
- 자본시장법 시행령 제11조 (6개월 합산)

### 벤치마크
- [Carta Fund Admin](https://carta.com/funds/) — 펀드 운영 SaaS 표준
- [AngelList Manage](https://www.angellist.com/manage) — GP 콘솔 표준
- [Allocations](https://allocations.com/) — SPV·Blind Pool 결성 자동화
- [Tinyseed](https://tinyseed.com/) — RBI Blind Pool 글로벌 reference
- [Calm Company Fund](https://calmfund.com/) — Founder-friendly 운영
- [엔젤리그](https://angelleague.io/) — 한국 조합 결성 SaaS
- [Acquire.com Biannual Report](https://blog.acquire.com/acquire-com-biannual-acquisition-multiples-report-jan-2026/)
- [Freemius — State of Micro-SaaS 2025](https://freemius.com/blog/state-of-micro-saas-2025/)
- [Fortune — AI Acquisition Targets 2026](https://fortune.com/2025/12/24/the-ai-startups-founders-and-vcs-say-could-be-acquisition-targets-2026/)
- [진양 — AI 시대 마이크로 SaaS 롤업 분석](https://www.jianyang.co.kr/p/ai-saas)

---

*v0.2 작성일: 2026-05-14*
*다음 갱신: 법무 의견서 + Joey GP 등록 + 첫 외부 GP 영입 후 v0.3*
