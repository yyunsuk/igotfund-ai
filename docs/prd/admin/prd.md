---
doc: PRD — 관리자(Admin) & GP 콘솔
project: igotfund-ai-solo
version: 0.2
date: 2026-05-14
status: draft
audience: 플랫폼 운영자(Admin), GP(전문개인투자자), 백오피스 스태프
priority: 1st persona — 플랫폼의 핵심 사용자
---

# PRD: 관리자·GP 콘솔 — v0.2

## v0.2 핵심 변화

> 🔁 **v0.1 → v0.2**
> - GP를 **1순위 페르소나로 격상** (v0.1은 GP·Admin 혼합 백오피스였음)
> - 'GP의 OS' 정체성 명확화 — 펀드 결성·LP 모집·매물 sourcing·운용 풀스택
> - **GP 7 시나리오** (ETF 매니저형/Theme/Solo/Co-GP/Anchor LP/Founder-GP/Domain Expert) 모두 지원
> - **Blind Pool 주력** + Per-Deal SPV 옵션 + Hybrid (Core+Side)
> - **단일 창구 GP** 시스템 강제 (LP-창업가 직접 접촉 차단)
> - **GP deal flow 10x** — LLM DD 노트·1분 데모·자동 매칭

## 1. 비전 & 미션

> **"한국 GP 1명이, 자기 펀드 3개를 — 결성·LP 모집·매물 sourcing·운용·정산·EXIT까지 — 플랫폼 위에서 혼자 완주한다."**

플랫폼의 1순위 사용자는 GP. GP가 잘 되면 LP·창업가 모두 follow. GP의 가장 큰 페인 4가지 — ① 매물 sourcing ② LP 모집·관계 ③ 컴플라이언스·법무·세무 ④ 운용·회계·분배 — 를 단일 OS로 해결.

## 2. 목표 페르소나

### Primary
- **현직·전직 VC 심사역 GP** (S1 ETF 매니저형) — 정한울형
- **Theme Fund GP** (S2 도메인 전문) — 최서희형
- **Solo Capitalist** (S3 전업 GP) — 이서연형
- **Founder-GP** (S6 EXIT 창업자) — Joey 본인형
- **Domain Expert GP** (S7 의사·박사) — 박변호사형

### Secondary
- **Co-GP** (S4 2~3인 협력)
- **Anchor LP가 lead인 GP** (S5)
- **Platform Admin (Joey 본인)** — 모든 GP를 큐레이션·서포트

### Anti-Personas
- 일반 LP·창업가 (별도 워크스페이스)
- 외부 매수자 (EXIT 실사룸만 별도 grant)

## 3. Core User Journey — GP 입장 (v0.2)

```
[1] GP 가입·자격확인  → [2] thesis·트랙 프로필 작성
   K-AC 인증            (LP에게 노출되는 GP 페이지)
        ↓
[3] 펀드 결성 위저드    → [4] LP 모집 (자기 풀 + 플랫폼 매칭)
   2주 자동화           49명 한도 안에서 5~30억
        ↓
[5] KVIC 등록 자동      → [6] 매물 sourcing
   2주                  플랫폼 매물 풀 + 자기 deal flow
        ↓
[7] DD·Term Sheet      → [8] Per-Deal 또는 Core 투자 결정
   LLM DD 노트          1매물 ₩2~5억 (Blind Pool 분산)
        ↓
[9] 운용·분배·IR        → [10] EXIT 협상·Waterfall 분배
   분기 자동화          GP 주도, 매수자와 협상
```

**GP 1명의 1년 운영 부담 (v0.1 대비)**: 200시간 → **60시간** (70% 단축, 자동화 효과).

## 4. User Stories (v0.2)

### EPIC A0: GP 자격·온보딩 (v0.2 NEW — 강화)

- **A0.1** GP는 K-AC 전문개인투자자 등록 상태를 인증한다 (협회 API or 수기 업로드).
- **A0.2** GP는 본인의 트랙 프로필 작성:
  - 이력 (현직·전직)
  - 도메인·thesis (자유 서술)
  - 과거 투자 history (선택 disclose)
  - 체크사이즈·존속기간 선호
  - 응답 SLA 약속
- **A0.3** GP는 자기 LP 풀을 등록 (지인·과거 LP·반복 LP) — 플랫폼이 사전 KYC 가속.
- **A0.4** GP는 본인이 어떤 시나리오 (S1~S7)에 속하는지 자가 분류.
- **A0.5** GP는 플랫폼 약관 + 운용 표준 + 컴플라이언스 룰을 학습·동의.

### EPIC A1: 컴플라이언스 대시보드 (v0.1 동일, 1순위 유지)

- v0.1 EPIC A5 그대로 1순위 화면.

### EPIC A2: 매물 큐레이션 (v0.2 — GP 풀 중심)

- **A2.1** GP는 자기 도메인 매물 큐를 본다 (플랫폼 자동 매칭 + 외부 deal sourcing).
- **A2.2** GP는 매물별 자동 진단 (Case·점수·컴플라이언스) 본다.
- **A2.3** GP는 매물에 **1분 데모 + LLM DD 노트** 즉시 접근.
- **A2.4** GP는 매물 status (screening / DD / negotiating / committed / passed)를 관리.
- **A2.5** GP는 매물 owner(창업가)와 협상룸에서 소통.
- **A2.6** Admin은 매물 큐레이션 quality·GP 응답 SLA를 모니터링.

### EPIC A3: 펀드 결성 자동화 (v0.2 — 핵심 강화)

- **A3.1** GP는 새 펀드 결성 위저드 시작 (도메인·thesis·사이즈·thesis 노트).
- **A3.2** 시스템은 정관·약정·보수약정·투자방침·결성신고서 자동 생성.
- **A3.3** GP는 LP 모집 (3가지 채널):
  - 자기 LP 풀 직접 청약권유
  - 플랫폼 매칭 LP 후보
  - 외부 LP 초대 (검증된 OAuth 가입 후 KYC)
- **A3.4** 시스템은 **49인·6개월 합산 카운터** 실시간 강제.
- **A3.5** GP는 결성 완료 즉시 KVIC 신청 서류 자동 다운로드 / e-제출.
- **A3.6** GP는 결성 진척 dashboard로 매주 상태 확인.

### EPIC A4: LP 관계 관리 (v0.2 — NEW 강화)

- **A4.1** GP는 자기 LP 풀 CRM (이름·체크사이즈·관심 도메인·과거 출자·NPS).
- **A4.2** GP는 LP에게 청약권유 발송 (승인된 템플릿만, LLM 자동검수).
- **A4.3** GP는 LP별 응답 history·NPS·후속 약정 likelihood.
- **A4.4** GP는 LP 분기 IR 자동 송부 + 인앱 노출 + 카톡 알림.
- **A4.5** GP는 LP의 Try Before Invest 피드백 받음 (deal quality signal).

### EPIC A5: KVIC 등록 관리 (v0.1 동일)

### EPIC A6: 컴플라이언스 모니터링 (v0.1 동일, Admin 1순위 유지)

### EPIC A7: 법무 자동화 (v0.1 동일)

### EPIC A8: 회계 — 조합·플랫폼 양쪽 (v0.1 동일)

### EPIC A9: 정산·세무 자료 발급 (v0.1 동일)

### EPIC A10: 감사 로그 (v0.1 동일)

### EPIC A11: EXIT 협상 지원 (v0.1 동일, GP 주도 강화)

- **A11.1~11.4** v0.1 동일
- **A11.5 [v0.2 NEW]** GP가 매수자와 직접 협상. 창업가는 GP 통해서만 매수자와 소통.

### EPIC A12: 플랫폼 분석 & KPI (v0.1 동일)

### EPIC A13: 사용자·권한 (v0.1 동일)

### EPIC A14: 시스템 모니터링 (v0.1 동일)

### EPIC A15: GP 캐리·정산 (v0.2 NEW — GP에 특화)

- **A15.1** GP는 보수 (관리보수) 수령 캘린더·금액.
- **A15.2** GP는 캐리 적립 시뮬레이션 (각 펀드 EXIT 시점 예상).
- **A15.3** GP는 본인 사업소득 세무 자료 자동 생성.
- **A15.4** GP는 송금 history·세금계산서·환급.

## 5. Functional Requirements (v0.2)

| ID | Requirement | v0.1 변경 |
|---|---|---|
| FR-A-00 | **GP 자격·트랙 프로필** | NEW |
| FR-A-01 | 매물 인박스 + 자동 진단 | 변경 (GP 풀 중심) |
| FR-A-02 | GP 콘솔 (자기 펀드·LP·캐리) | 강화 |
| FR-A-03 | 펀드 결성 자동화 (Blind Pool 주력) | 변경 |
| FR-A-04 | 49인·6개월 합산 카운터 | (동일) |
| FR-A-05 | KVIC 등록 자동화 | (동일) |
| FR-A-06 | 컴플라이언스 대시보드 | (동일) |
| FR-A-07 | 유사수신 LLM 스캔 | (동일) |
| FR-A-08 | 약관 라이브러리 | (동일) |
| FR-A-09 | 조합 회계 자동화 | (동일) |
| FR-A-10 | 출자확인서·세무자료 자동발급 | (동일) |
| FR-A-11 | EXIT 협상·waterfall | (동일) |
| FR-A-12 | 플랫폼 KPI 대시보드 | (동일) |
| FR-A-13 | RBAC | (동일) |
| FR-A-14 | 시스템 모니터링 | (동일) |
| FR-A-15 | 감사 로그 | (동일) |
| FR-A-16 | 데이터 export | (동일) |
| FR-A-17 | **LP CRM (GP 풀 관리)** | NEW |
| FR-A-18 | **GP 캐리·보수 정산** | NEW |
| FR-A-19 | **LLM DD 노트 자동 생성** | NEW |
| FR-A-20 | **GP 트랙·평점 시스템** | NEW |
| FR-A-21 | **Pre-qualified LP 풀** (다른 GP가 검증한 LP) | NEW |
| FR-A-22 | **GP 시나리오 워크플로우** (S1~S7) | NEW |

## 6. Non-Functional Requirements (v0.1 + 보강)

- **컴플라이언스 First** (v0.1 동일)
- **감사 가능성** (v0.1 동일)
- **보안** (v0.1 동일)
- **성능** (v0.1 동일)
- **재해복구** (v0.1 동일)
- **GP 시간 효율**: GP 1명이 펀드 3개 운영 가능 (시간당 처리량 v0.1 대비 3x)

## 7. Success Metrics (v0.2)

| KPI | v0.1 Y1 | v0.2 Y1 |
|---|---|---|
| 활성 GP | 1명 (Joey) | **3명** (Joey + 2 외부) |
| 신규 매물 인박스 | 50건 | **100건** (GP 풀이 sourcing) |
| 매물 승인율 | 20% | 25% |
| 평균 펀드 결성 시간 | 4주 | **2주** (자동화 강화) |
| GP당 평균 펀드 수 | (측정 안 함) | **1.5개** |
| GP당 평균 AUM | (측정 안 함) | **5억** |
| GP NPS | ≥50 | ≥60 |
| 컴플라이언스 위반 | 0건 | 0건 |
| 출자확인서 자동발급 SLA | 24h | **1h** |
| 5월 환급 자료 자동 발급률 | 100% | 100% |
| LP NPS (GP 평균) | (측정 안 함) | ≥55 |

## 8. Persuasion Through Usage — GP 신뢰 모먼트 (v0.2)

| 시점 | 트리거 | 가치 reveal |
|---|---|---|
| GP 가입 직후 | 자동 LP 풀 매칭 5~10명 (다른 GP 검증) | "내 펀드의 첫 LP 풀이 즉시 생긴다" |
| 첫 펀드 결성 시작 | 위저드가 2주 안에 끝낼 수 있다고 안내 | "GP는 사실 운영하면 된다" |
| 매물 인박스 첫 진입 | LLM DD 노트 + 1분 데모 즉시 사용 | "DD 부담 -90%" |
| LP 청약권유 발송 직전 | LLM 스캔 → 유사수신 표현 강조 | "사고 안 난다" |
| 49인 도달 시 | 자동 청약 거절 + 알림 | "컴플라이언스 자동" |
| KVIC 등록 완료 | LP에 출자확인서 자동발급 알림 | "원클릭 결성" |
| 분기 결산 | 자동 회계·세무·IR 자료 묶음 | "1시간 만에 결산" |
| 캐리 적립 시뮬 | 다음 EXIT 시 예상 캐리 표시 | "GP 직업이 매력적" |

## 9. Risks & Mitigations (v0.2)

| 리스크 | 완화 |
|---|---|
| **컴플라이언스 룰 미적용** | TDD + 시뮬레이션 환경 + 분기 1회 law audit |
| **유사수신 LLM 누락** | 키워드 룰 백업 + 변호사 분기 검수 |
| **회계 오류** | 분기 외부 회계사 review + 자동 reconciliation |
| **GP 권한 남용** | 역할 분리 + 4-eyes 송금 |
| **개인정보 유출** | 격리 + 접근 로그 + 분기 침투 테스트 |
| **시스템 장애** | 다중 AZ + 자동 failover + on-call |
| **세제 개정** | 정책 모니터링 + 약관·자료 자동 갱신 |
| **GP 자격 미보유** | K-AC 등록 가속 가이드·교육 매칭 (v0.2) |
| **GP가 deal 못 가져옴** | 자동 retire (3개월 무활동) + LP 알림 (v0.2) |
| **LP가 GP·창업가 직접 연락** | UI 차단 + 약관 + 감사 로그 (v0.2) |

## 10. Out of Scope (v0.1 동일)

## 11. Dependencies

- 창업가 PRD ([../founder/prd.md](../founder/prd.md)) — 매물·1분 데모·분기 raw data
- 투자자 PRD ([../investor/prd.md](../investor/prd.md)) — LP·펀드 약정·Try Before Invest
- 법무 의견서 (Phase 0)
- 외부 API: NICE·KCB·DART·국세청·KIBO·KVIC·모두싸인·오픈뱅킹·Stripe·Toss·K-AC

## 12. References (v0.2)

- [Carta Fund Admin](https://carta.com/funds/) — 펀드 운영 reference (v0.2 1순위)
- [AngelList Manage](https://www.angellist.com/manage) — GP 콘솔 표준
- [Allocations](https://allocations.com/) — SPV·Blind Pool 결성 자동화 글로벌
- [엔젤리그](https://angelleague.io/) — 한국 조합 결성 reference
- [K-AC 전문개인투자자 가이드](https://www.kban.or.kr/) — GP 자격 reference
- 자본시장법 + 시행령
- 벤처투자촉진법 (2024.1 개정)
- 조세특례제한법 16조·17조
- SOC2 Type II 컨트롤 매트릭스
