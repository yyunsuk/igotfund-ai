---
doc: PRD — 창업가(Founder)
project: igotfund-ai-solo
version: 0.2
date: 2026-05-14
status: draft
audience: 1인 AI 창업자 (Case A/B/C/Mature)
priority: 3rd persona (GP 1순위, LP 2순위 다음)
---

# PRD: 창업가(Founder) — v0.2

## v0.2 핵심 변화

> 🔁 **v0.1 → v0.2**
> - 49명 LP 응대 → **GP 1~3명만 응대** (단일 창구 강제)
> - 분기 IR 직접 작성 → **GP가 LP-facing IR 작성** (창업가는 raw data만)
> - 매물 페이지 LP 직접 노출 → **anonymized**, GP 풀에만 full access
> - 라운드 조건 직접 설계 → **GP와 협상** (GP의 펀드 thesis 안에서)

## 1. 비전 & 미션

> **"노트북 한 대로 사업만 한다 — 자본·인증·EXIT 모두 GP가 처리한다."**

창업가는 **GP라는 단일 창구**와만 소통한다. 49명 LP의 이름·연락처·요구사항을 알 필요 없다. 라운드 클로징·KVIC 등록·분기 IR·미팅 신청은 모두 GP가 처리하고, 창업가는 **데이터·제품·코드에만 집중**한다.

## 2. 목표 페르소나 (v0.1 계승)

### Primary
- **Case A** — 매출有 + 法人無 (개인사업자/프리랜서, MRR ₩500만+)
- **Case B** — 아이디어 + 트랙레코드 + 법인없음 (시리얼 창업자)
- **Case C** — MVP + 法人 + 자본금↓ (초기 법인)

### Secondary
- **Mature** — 매출 + 法人 + 자본금 충분 (Pre-A급)
- **Returning** — 1회 라운드 후 후속 라운드

### Anti-Personas
- Web3·토큰 발행
- 제조업·하드웨어
- 글로벌 본사 (Delaware C-corp) — Phase 4

## 3. Core User Journey (v0.2)

```
[1] 진단 30초   → [2] 회사 프로필 5분 → [3] 매물 등재 10분
                                                     ↓
[4] GP 매칭 24~72h (LP 모집·청약은 GP가 backstage 처리)
                                                     ↓
[5] GP와 Term Sheet 협상 1주 → [6] 라운드 클로징 (GP가 LP 49명 응대)
                                                     ↓
[7] 자본금 증자·법인 설립 위저드 (필요시) 1~2주
                                                     ↓
[8] 벤처기업 인증 자동 (GP·플랫폼이 신청 대행)
                                                     ↓
[9] 운영 모드: 매출 데이터만 연동, GP가 분기 IR 작성
                                                     ↓
[10] EXIT 또는 RBI 만기 (GP가 매칭·협상·waterfall)
```

**Case A 기준 라운드 클로징까지 ~30~45일** (v0.1의 45~60일에서 단축, 이유: GP가 LP 모집을 backstage 처리).

## 4. User Stories (v0.2)

### EPIC F1: 진단 & 온보딩 (v0.1 동일)

### EPIC F2: 회사 프로필 & 데이터룸 (v0.1 + 권한 강화)
- **F2.1~2.3** v0.1 동일
- **F2.4 [v0.2]** 데이터룸 접근 권한: **GP는 full / LP는 GP가 grant한 부분만 / 외부 LP는 anonymized 요약만**
- **F2.5 [v0.2 NEW]** 창업가는 **누가 봤는지** 알지만, **LP 이름은 anonymized** (예: "Investor #12 — Agent Fund LP")

### EPIC F3: IR 자동생성 (v0.1 + GP-facing 모드)
- **F3.1~3.4** v0.1 동일
- **F3.5 [v0.2 NEW]** IR은 **'GP용'과 'LP-facing(GP가 작성)' 두 버전**으로 분리.
  - GP용 IR: 매물 풀에 게시, 상세 데이터·코드·내부 메트릭 포함
  - LP-facing IR: GP가 작성·승인 (창업가는 raw data만 제공)

### EPIC F4: 매물 등재 (v0.2 핵심 변화)
- **F4.1 [v0.2 변경]** 매물은 **GP 풀에 우선 게시**. LP에게는 anonymized된 펀드 단위 정보로만 노출.
  - 예: LP는 "Agent Seed Fund 2026 → AI 회의록 SaaS에 ₩2억 투자 검토 중" 정도만 봄
  - 회사명·창업가명은 GP가 deal 결정 후 자기 펀드 LP에게만 disclose
- **F4.2 [v0.2 변경]** 라운드 조건은 **GP와 협상**. 창업가가 일방 결정 X.
- **F4.3 [v0.2 NEW]** **'1분 데모 임베드'** 자동 (iframe, video, 또는 sandbox). GP·LP가 직접 써봄.
- **F4.4 [v0.2]** 창업가는 매물 페이지의 **GP 관심·LP 펀드 약정 진척**을 본다 (LP 개별 식별 X).

### EPIC F5: GP 매칭 (v0.2 — 핵심 변화)
- **F5.1 [v0.2 변경]** 플랫폼이 매물 데이터·도메인 기반으로 **3~5명 GP 자동 추천**.
- **F5.2 [v0.2 변경]** 창업가는 GP 프로필 (트랙·thesis·현 펀드·LP 풀 사이즈)을 본다.
- **F5.3 [v0.2]** 창업가는 GP 1~3명과 1차 미팅 (Zoom). 녹화·LLM 요약.
- **F5.4 [v0.2 변경]** 창업가는 **lead GP 1명 + co-GP 0~2명**을 선택 (multi-GP 가능).
- **F5.5 [v0.2 NEW]** 'LP는 보이지 않음' — 매칭된 lead GP가 자기 펀드 LP들에게 deal 제안. 창업가는 LP 풀의 존재만 알면 됨.

### EPIC F6: Term Sheet 협상 (v0.1 + GP 단일 협상)
- **F6.1~6.5** v0.1 동일 (단, 협상 상대가 GP 1명. LP는 GP의 펀드 안에서 자동 align)

### EPIC F7~F8: 법인 설립·자본금 증자·인증 (v0.1 동일)

### EPIC F9: 캡테이블 (v0.2 — Blind Pool 반영)
- **F9.1~9.3** v0.1 동일
- **F9.4 [v0.2 변경]** 캡테이블에 LP 개별 X, **펀드 단위**로 표시 (예: "Agent Seed Fund 2026 - 정한울 GP - ₩200M 보유")
  - 단, 펀드 청산 시 LP 분배는 GP가 자동 처리

### EPIC F10: 매출 연동 & RBI (v0.1 동일, 단 분배 채널 변화)
- **F10.1~10.4** v0.1 동일
- **F10.5 [v0.2 변경]** 창업가 → 조합 RBI 송금. 조합 → LP 분배는 **GP가 처리** (창업가는 LP 49명 식별 X).

### EPIC F11: 분기 IR 리포트 (v0.2 핵심 변화)
- **F11.1 [v0.2 변경]** 분기 종료 시 **창업가는 raw data만 제공** (매출·KPI·하이라이트 1줄·코멘트).
- **F11.2 [v0.2 NEW]** **GP가 LP-facing IR 작성** (LLM 초안 → GP 수정·승인 → LP 배포).
- **F11.3 [v0.2]** 창업가는 GP 작성 IR을 사전 review·수정 요청 가능.
- **F11.4 [v0.2]** 미팅·Q&A 요청 — 모두 **GP가 필터**. 창업가에게는 '이번 분기 미팅 요청 3건, 모두 GP가 처리'로만 표시.

### EPIC F12: EXIT 채널 (v0.1 동일, GP 주도)
- **F12.1~12.4** v0.1 동일
- **F12.5 [v0.2]** EXIT 협상은 **GP가 lead**. 창업가는 GP와만 협상. 매수자도 GP를 통해서.

### EPIC F13: 정산·세무 (v0.1 동일)

## 5. Functional Requirements (v0.2)

| ID | Requirement | v0.1 변경 |
|---|---|---|
| FR-F-01~03 | (v0.1 동일) | — |
| FR-F-04 | 매출 API 연동 | — |
| FR-F-05 | LLM IR 생성 + **GP-facing/LP-facing 분리** | 변경 |
| FR-F-06 | 매물 등재 + **GP 풀 우선 노출** + **anonymized LP** | 변경 |
| FR-F-07 | **GP 자동 추천 (3~5명)** | 변경 |
| FR-F-08 | Term Sheet 협상 (GP 1~3명) | — |
| FR-F-09 | e-서명 | — |
| FR-F-10~12 | 법인설립·증자·인증 | — |
| FR-F-13 | 캡테이블 **펀드 단위 표시** | 변경 |
| FR-F-14 | RBI 분배 — **창업가 → 조합 → (GP가) LP** | 변경 |
| FR-F-15 | 분기 IR — **창업가 raw data → GP 작성** | 변경 |
| FR-F-16 | EXIT 채널 (GP 주도) | — |
| FR-F-17 | 1분 데모 임베드 | NEW |
| FR-F-18 | LLM DD 노트 (GP용) | NEW |
| FR-F-19 | 미팅 요청 GP 필터 | NEW |
| FR-F-20 | LP anonymized 표시 시스템 | NEW |

## 6. Non-Functional Requirements

- **창업가 시간 보호**: 미팅·Q&A 요청은 GP 경유. 직접 LP 연락 차단.
- **LP 데이터 격리**: 창업가에게 LP 개별 노출 금지 (anonymized id만)
- **법적 효력**: 한국 전자서명법, 7년 보관

## 7. Success Metrics (v0.2)

| KPI | v0.1 Y1 | v0.2 Y1 |
|---|---|---|
| 등록 창업가 | 30명/월 | 30명/월 (동일) |
| 매물 등재 전환율 | 30% | 30% (동일) |
| 매물 → 라운드 클로징 | 20% | **25%** (GP가 모집해서 ↑) |
| 평균 라운드 소요일 | 60일 | **45일** (GP 분리) |
| 창업가 NPS | ≥50 | **≥60** (단일 창구 효과) |
| 창업가의 **분기 LP 응대 시간** | (측정 안 함) | **0시간 보장** (GP가 처리) |

## 8. Persuasion Through Usage — v0.2 새 모먼트

| 시점 | 트리거 | 가치 reveal |
|---|---|---|
| 매물 등재 직후 | "GP 3명이 본 매물 풀에 게시됨" 알림 | GP가 즉시 응답 |
| GP 매칭 24h | 정한울 GP "이 매물 우리 펀드에 맞음, 미팅?" | LP 모집 부담 X |
| 라운드 클로징 | GP가 "₩87.3M 모였습니다, 49명 중 39명 청약" — **창업가는 LP 이름 모름** | "내가 LP 모집 안 했네" |
| 첫 분기 IR | GP가 LP 49명에게 IR 배포 — **창업가는 raw data만 제공** | "사업만 했네" |
| 첫 EXIT 협상 | GP가 매수자와 협상 진행 알림 | "GP가 다 한다" |

## 9. Risks & Mitigations (v0.2 신규)

| 리스크 | 완화 |
|---|---|
| **GP가 LP 정보 leak** | 시스템 강제: 창업가 화면 LP 영구 anonymized |
| **창업가가 LP에게 직접 연락 시도 (사고)** | 약관 + UI상 연락처 노출 0 + 감사 로그 |
| **GP가 IR 부실 작성** | LLM 초안 + 창업가 review + LP 만족도 측정·GP 평점 반영 |
| **GP가 deal 못 가져옴** | 시스템이 자동 retire (3개월 무활동) + 매물 재배정 |
| **창업가가 분기 데이터 제공 게으름** | API 자동 수집 backup (Stripe·GitHub·Mixpanel) |

## 10. Out of Scope

- 글로벌 법인 (Delaware) — Phase 4
- 직접 세무 신고 대행 — 세무사 매칭만
- 사업자대출·정책자금 — Phase 3+
- 토큰·가상자산 — 영구 제외
- 액셀러레이션 프로그램 — Phase 3+

## 11. Dependencies

- 관리자(GP) PRD ([../admin/prd.md](../admin/prd.md)) — GP 매칭·deal 운용 흐름 핵심
- 투자자 PRD ([../investor/prd.md](../investor/prd.md)) — anonymized LP 인터페이스
- 법무 의견서 — 'GP 단일 창구' 자본시장법 해석

## 12. References (v0.2)

- [Carta Fund Admin](https://carta.com/funds/) — 펀드 운영 reference (v0.2 신규 강조)
- [Tinyseed](https://tinyseed.com/) — Blind Pool with RBI 정통 사례
- [Calm Company Fund](https://calmfund.com/) — Founder-friendly 운영
- [AngelList Syndicates](https://www.angellist.com/syndicates) — Per-Deal 보조 모델
- 조특법 16조·17조
- 자본시장법 9·6조
