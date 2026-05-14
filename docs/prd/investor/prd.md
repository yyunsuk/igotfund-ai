---
doc: PRD — 투자자(Investor/LP)
project: igotfund-ai-solo
version: 0.2
date: 2026-05-14
status: draft
audience: 일반 엔젤 LP, 전문투자자, 고소득 직장인
priority: 2nd persona (GP 1순위 다음)
---

# PRD: 투자자(Investor/LP) — v0.2

## v0.2 핵심 변화

> 🔁 **v0.1 → v0.2**
> - 매물 단위 청약 → **펀드 단위 약정 주력** (매물 청약은 Side SPV 보조)
> - 매물 마켓플레이스 main → **GP 마켓플레이스 main**
> - LP가 매물 선택 → **LP가 GP·펀드 thesis 선택**
> - 시뮬레이터 매물 기반 → **펀드 단위 시뮬레이터** (분산투자 가정)
> - 분기 IR을 매물에서 수신 → **펀드 GP가 작성한 통합 IR 수신**
> - 신규: **Try Before Invest** — 펀드가 투자한 회사 직접 사용 카드

## 1. 비전 & 미션

> **"커피 마시며 신뢰할 GP를 고르고, 펀드에 약정하고, 그 펀드가 투자한 AI 회사들을 직접 써본다. 세금 환급은 자동, 분배는 카톡으로."**

LP는 매물을 직접 평가하지 않는다. **GP를 평가**한다. 약정 후에는 GP의 큐레이션을 신뢰하고, 분기 보고를 받고, 환급·분배·EXIT을 자동으로 수령한다.

## 2. 목표 페르소나 (v0.1 계승)

### Primary
- **김재현형** (45세, 강남 IT 임원, 종합소득 2.5억)
- **박소영형** (38세, 의사·변호사, 1.5억+)
- **이민호형** (42세, 시리얼 창업자/EXIT 엔젤)

### Secondary
- **전문투자자** (인원 제한 외, 별도 채널)
- **법인 LP** (Phase 3+)
- **외국인 거주자** (Phase 4)

## 3. Core User Journey (v0.2)

```
[1] 가입 1분  → [2] KYC 5분 → [3] 적격성 자동
                                        ↓
[4] GP 마켓플레이스 — GP·thesis·트랙 비교 (10분)
                                        ↓
[5] 펀드 시뮬레이터 — 약정액·환급·분배·IRR
                                        ↓
[6] 펀드 약정 e-서명 5분 → [7] 출자금 입금 1분
                                        ↓
[8] 분기마다: ① 펀드 IR 수신 ② Try Before Invest 카드 ③ RBI 분배
                                        ↓
[9] 5월: 종합소득세 환급 자동화
                                        ↓
[10] 3년 후: 양도세 비과세, secondary 매도 또는 EXIT
```

**가입 → 첫 펀드 약정 30분 목표** (v0.1과 동일).

## 4. User Stories (v0.2)

### EPIC I1: 가입·KYC·적격성 (v0.1 동일)
- I1.1~1.5 (v0.1 그대로)

### EPIC I2: GP 마켓플레이스 (v0.2 NEW — main entry)
- **I2.1 [v0.2]** LP는 GP list를 본다 (도메인·트랙·thesis·현 펀드·체크사이즈).
- **I2.2 [v0.2]** GP 프로필 상세:
  - 트랙레코드 (EXIT·IRR·관리 펀드 수)
  - thesis (예: "Agent 도메인 시드 ₩2~5억")
  - 현재 결성 중인 펀드 (사이즈·진척·잔여 슬롯·target close)
  - 과거 펀드 성과 (IRR·EXIT count)
  - LP 후기·NPS
- **I2.3 [v0.2]** LP는 GP의 **'thesis 매물 큐'**를 미리 본다 — '이 GP가 검토 중인 deal 5건 anonymized'
- **I2.4 [v0.2]** LP는 GP에게 'thesis 면담 신청' (1:1 또는 그룹)
- **I2.5 [v0.2]** LP는 GP를 **즐겨찾기**·관심펀드 알림 등록

### EPIC I3: 펀드 페이지 & 검토 (v0.2 — 매물 페이지 대체)
- **I3.1 [v0.2]** LP는 펀드 페이지에서:
  - 펀드 thesis·도메인·체크사이즈·존속기간
  - 결성 진척 (현재 ₩XX / 목표 ₩YY, M명/49)
  - **현재 검토 중인 매물 5~10건** (anonymized 카드)
  - **과거 펀드 성과** (이 GP가 운영했던 펀드 IRR)
  - GP 의견서·thesis 노트
  - 우선조건 (RBI 비중·청산우선 표준)
- **I3.2 [v0.2]** LP는 펀드 페이지에서 **'펀드가 투자한 매물 1분 데모'**를 직접 사용해본다 (Try Before Invest)
- **I3.3 [v0.2]** LP는 펀드 페이지의 Q&A 게시판에서 GP와 소통
- **I3.4 [v0.2]** LP는 펀드 클로징 D-day·잔여 슬롯을 본다 (희소성)

### EPIC I4: 펀드 시뮬레이터 (v0.2 변경 — 분산투자 가정)
- **I4.1 [v0.2 변경]** 약정액 슬라이더 → **실시간 환급액**
- **I4.2 [v0.2 변경]** **펀드 전체 시뮬**: GP의 thesis 가정으로 8~15개 분산 후 IRR
  - 시나리오: 평균 1.5x / 2x / 3x EXIT 가정 (분산 효과 자동 적용)
  - RBI default tier: 만약 IPO·M&A 1건도 없어도 RBI 1.5x cap 회수
- **I4.3** 본인 한계세율 입력 → 세후 IRR
- **I4.4** 포트폴리오 분산 가이드 (이 펀드 + 기존 약정 → 도메인 분산도)
- **I4.5** 시나리오 저장·공유 (v0.1 동일)

### EPIC I5: 펀드 약정 & e-서명 (v0.2 변경)
- **I5.1 [v0.2 변경]** 약정 대상이 **'매물'** → **'펀드'**
- **I5.2** e-서명 (모두싸인) — v0.1 동일
- **I5.3** 가상계좌 발급 (펀드 명의) — v0.1 동일
- **I5.4** 약관: 손실·3년 lock-up·청약권유 출처·**'GP에게 운용 일임'** 명시 (v0.2 추가)

### EPIC I6: 출자금 입금 (v0.1 동일)

### EPIC I7: 증빙·세무 (v0.1 동일)

### EPIC I8: 포트폴리오 대시보드 (v0.2 — 펀드 기준)
- **I8.1 [v0.2 변경]** 포트폴리오 단위 = **펀드**
  - 약정 펀드 list (도메인·GP·약정액·진척)
  - 각 펀드가 투자한 매물 list (anonymized 또는 disclosed)
  - 펀드별 mark-to-market 가치
- **I8.2** 세금 환급·분배 누계 (v0.1 동일)
- **I8.3** 캐시플로우 차트 (v0.1 동일)
- **I8.4** IRR 트래커 (v0.1 동일, 펀드 단위)
- **I8.5** Lock-up 캘린더 (v0.1 동일)

### EPIC I9: 분기 분배 & RBI 캐시플로우 (v0.2 — GP가 분배)
- **I9.1** 분기 자동 분배 알림 — GP가 처리
- **I9.2** 분배 내역 (펀드별·매물별 합산 분배액)
- **I9.3** 세무 처리 가이드

### EPIC I10: 분기 IR 수신 (v0.2 — GP 작성)
- **I10.1 [v0.2 변경]** 분기 종료 후 GP가 작성한 **통합 IR** 수신
  - 펀드 전체 성과
  - 펀드 매물별 진척 (회사명 disclosed for fund LPs)
  - GP의 thesis 업데이트
  - 다음 분기 deal pipeline
- **I10.2** 좋아요·코멘트·미팅 신청 (GP 응답)

### EPIC I11: Try Before Invest (v0.2 NEW)
- **I11.1 [v0.2 NEW]** 분기 보고 메일에 **'펀드가 투자한 회사 직접 써보기'** 카드
  - 1분 데모 임베드
  - 'NPS 별점' 입력 → GP·창업가에 피드백
- **I11.2 [v0.2 NEW]** 매월 LP에 '베타 테스터 자격' (펀드 회사의 신기능)
- **I11.3 [v0.2 NEW]** LP 만족도가 펀드 NPS에 반영 → GP에게 deal quality signal

### EPIC I12: 5월 종합소득세 자동화 (v0.1 동일)

### EPIC I13: Secondary 매도 (v0.1 동일, Phase 3)

### EPIC I14: 커뮤니티·인사이트 (v0.1 + 강화)
- **I14.1 [v0.2]** **펀드별 LP 채널** (출자자 한정, anonymous 옵션)
- **I14.2 [v0.2]** **도메인 인사이트** (월간 GP 큐레이션 리포트)
- **I14.3 [v0.2]** **GP 평점·후기** (출자 후만)
- **I14.4 [v0.2]** LP 위시리스트 (다음 펀드 알림)
- **I14.5 [v0.2 NEW]** GP-LP Dinner / Demo Day 매물 회사 직접 만남

## 5. Functional Requirements (v0.2)

| ID | Requirement | v0.1 변경 |
|---|---|---|
| FR-I-01~03 | 가입·KYC·적격성 | (동일) |
| FR-I-04 | **GP 마켓플레이스** | NEW |
| FR-I-05 | 펀드 페이지 + 1분 데모 체험 | NEW |
| FR-I-06 | NDA·데이터룸 (제한) | 변경 |
| FR-I-07 | **펀드 시뮬레이터** | 변경 |
| FR-I-08 | 펀드 약정 + e-서명 | 변경 |
| FR-I-09 | 오픈뱅킹 출자금 입금 | — |
| FR-I-10 | 출자확인서·증빙 자동 | — |
| FR-I-11 | 포트폴리오 대시보드 (펀드 단위) | 변경 |
| FR-I-12 | 분기 RBI 분배 (GP 처리) | 변경 |
| FR-I-13 | 분기 IR 수신 (GP 작성) | 변경 |
| FR-I-14 | 5월 종합소득세 자동화 | — |
| FR-I-15 | **Try Before Invest 카드** | NEW |
| FR-I-16 | Secondary 마켓 | (Phase 3) |
| FR-I-17 | 펀드별 LP 채널 | NEW |
| FR-I-18 | GP 평점·후기 | NEW |
| FR-I-19 | 매물 비교 (Side SPV용) | 변경 |
| FR-I-20 | 모바일 (분배·서명·체험 카드) | — |

## 6. Non-Functional Requirements (v0.1 동일)

## 7. Success Metrics (v0.2)

| KPI | v0.1 Y1 | v0.2 Y1 |
|---|---|---|
| 등록 LP | 500명 | 500명 (동일) |
| KYC 통과 | 200명 | 200명 |
| **펀드 약정 LP** (NEW) | — | **80명** |
| 평균 약정액 | ₩2,500만 (매물별) | **₩5,000만 (펀드별)** |
| 가입→첫 약정 전환율 | 10% | **15%** (GP가 운용해서 ↑) |
| LP NPS | ≥50 | ≥60 |
| 재투자율 (2번째 펀드 또는 후속 펀드 약정) | 30% | **50%** (GP 신뢰 효과) |
| 세금환급 자동화 만족도 | ≥80% | ≥90% |
| RBI 분배 정시률 | ≥95% | ≥99% |
| Try Before Invest 체험률 (NEW) | — | ≥40% |

## 8. Persuasion Through Usage (v0.2)

| 시점 | 트리거 | 가치 reveal |
|---|---|---|
| GP 마켓플레이스 진입 | 'GP 정한울 트랙: 카카오벤처스 7년, 2 EXIT, LP NPS 78' | 신뢰자본 즉시 visible |
| 펀드 페이지 | 'thesis: Agent Seed — 검토 중 매물 5건, 1분 데모 가능' | 매물 직접 체험 |
| 펀드 시뮬레이터 | '8~15개 분산 가정 → 4년 IRR 28%' | 다운사이드 캡 visible |
| 약정 직후 | 환급 캘린더 + 'Try Before Invest 첫 카드 D-7' | 즉시 다음 가치 prereveal |
| 분기 첫 IR | GP가 작성한 통합 IR + 매물 데모 카드 | "GP가 다 정리해서 보내준다" |
| 첫 RBI 분배 | 카톡 푸시 '₩429,000 입금' | 약속 이행 |
| 5월 첫 환급 | ₩1,386,000 자동 | 약속 이행 |

## 9. Risks & Mitigations (v0.2)

| 리스크 | 완화 |
|---|---|
| **GP 실패 시 손실** | RBI default tier · 분산 8~15개 · GP 평점 시스템 |
| **LP가 GP 못 믿어** | GP 마켓플레이스 투명 정보 + LP 후기 + 트랙레코드 visible |
| **3년 lock-up 인지 부족** | 약정 시 명시 동의 + 연 1회 reminder |
| **GP가 LP 무시** | LP NPS → GP 평점 → 신규 LP 매칭 약화. 시장 자정 |
| **개인정보 유출** | SOC2·격리·접근로그 (v0.1 동일) |

## 10. Out of Scope (v0.1 동일)

## 11. Dependencies (v0.2)

- 관리자(GP) PRD ([../admin/prd.md](../admin/prd.md)) — GP 마켓플레이스·펀드 운영의 backend
- 창업가 PRD ([../founder/prd.md](../founder/prd.md)) — 매물·1분 데모·분기 IR raw data

## 12. References (v0.2)

- [Tinyseed](https://tinyseed.com/) — RBI Blind Pool LP 경험 (v0.2 신규)
- [Calm Company Fund](https://calmfund.com/) — Founder-friendly Fund LP UX
- [AngelList Funds](https://www.angellist.com/) — Fund LP 인터페이스
- [Carta Investor Portal](https://carta.com/investor-portal/) — LP 표준
- [Toss](https://toss.im/) — 한국 LP UX 표준
- 조특법 16조 7항 (3년 양도세 비과세)
