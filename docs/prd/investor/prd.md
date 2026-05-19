---
doc: PRD — 투자자(LP) 워크스페이스
project: igotfund-ai-solo
version: 0.3
date: 2026-05-15
status: draft
audience: 잠재 LP, 약정 LP, 외부 매수자(EXIT 시)
priority: 2nd persona — GP의 큐레이션을 신뢰하는 펀드 약정자
---

# PRD: 투자자(LP) 워크스페이스 — v0.3

## v0.3 핵심 변화

> 🔁 **v0.2 → v0.3**
> - v0.2가 정의한 펀드 단위 약정·Try Before Invest 위에서, **LP의 실 K-AC 인증·실 KYC·Secondary 실 거래·LLM DD 노트 열람**을 통합.
> - **K-AC 협회 API 실 동기화** (자격 자동 확인 + 갱신 캘린더)
> - **NICE/KCB AML 실 호출** (가입 시 자동 검증)
> - **LLM DD 노트 열람** (GP가 작성한 DD 노트를 LP가 펀드 페이지에서 직접 확인)
> - **Secondary 실 거래** (3년 lock-up 만료분 양도·양수)
> - **자동 IR 수신** (GP가 LLM draft 검토·발송한 IR)
> - **외부 GP 초대 흐름** (외부 GP 펀드에 LP가 합류)
> - **자동 환급 신고** (조특법 16조 5월 자동 신고)

## 1. 비전 & 미션

> **"v0.2가 LP에게 '좋은 GP를 고르는 도구'를 줬다면, v0.3은 'LP가 진짜 K-AC 인증을 받고, 실 펀드에 약정하고, 분기 IR을 자동으로 받고, 3년 후 secondary로 일부 회수까지' 완주한다."**

LP의 자기 입증 시간 (KYC·증빙·약관·서명)을 v0.2의 평균 90분 → **v0.3 30분**으로 단축.

## 2. 목표 페르소나

### Primary (v0.2 동일)
- **반복 LP** (이미 K-AC 인증, 한 GP에 1~2회 출자 경험) — 박재현형
- **신규 LP** (K-AC 신청 중, 첫 출자) — 김혜원형
- **고소득 LP** (연소득 1.5억+, 절세 관심) — 최지수형
- **휴면 LP** (3년 lock 만료 후 추가 약정 망설임) — 이민호형 (v0.3 secondary 타겟)

### Secondary
- **앵커 LP** (S5 시나리오의 lead LP)
- **반복 LP** (다른 GP에서 만족 → 새 GP 펀드 합류)

### Anti-Personas
- 비K-AC 일반 개인 (K-AC 인증 안 받은 일반 투자자 — UI 차단)
- 매물에 직접 영향 주려는 LP (단일 창구 GP 원칙)
- 외부 매수자 (EXIT 실사룸만 별도)

## 3. Core User Journey — LP 입장 (v0.3)

```
[1] 가입·KYC          → [2] K-AC 자격 실연동
   NICE/KCB 실 호출      협회 API + 갱신 캘린더
        ↓
[3] GP 마켓플레이스   → [4] 펀드 페이지 + LLM DD 노트
   GP·thesis 선택       매물 별 DD 노트 열람 (GP 작성)
        ↓
[5] 약정·청약권유    → [6] 출자집행·증빙 자동
   3년 lock-up 동의      출자확인서 1h SLA
        ↓
[7] 분기 자동 IR 수신 → [8] Try Before Invest 매물 체험
   GP가 LLM draft 검토    1분 데모 + LP 평점
        ↓
[9] 3년 후 Secondary   → [10] 다음 펀드 약정 또는 인출
   양도 마켓 진입       자동 환급 (조특법 16조)
```

**LP 1년 운영 부담**: v0.2 평균 90분 → **v0.3 30분** (66% 단축).

## 4. User Stories (v0.3)

### EPIC I1: 가입·KYC (v0.3 — 실 AML)

- **I1.1** OAuth 가입 (v0.2 동일)
- **I1.2 [v0.3 변경]** **NICE/KCB API 실 호출** AML 스코어링 (v0.2 mock → real)
- **I1.3** 신원 인증 (휴대전화·신분증 OCR)
- **I1.4 [v0.3 변경]** 약관 동의 — **자본시장법 + 단일 창구 GP 약정 명문화** (법무 의견서 반영)
- **I1.5** 청약 권한 + lock-up 학습 자동
- **I1.6 [v0.3 NEW]** 외부 GP 초대 링크를 통한 가입 — 영입 GP의 LP 풀로 자동 등록

### EPIC I2: K-AC 자격 (v0.3 — 협회 실연동)

- **I2.1 [v0.3 변경]** **K-AC 협회 API 자격 자동 동기화** (가입 후 자동, 6시간 주기)
- **I2.2 [v0.3 변경]** K-AC 미보유 LP에게 **5단계 신청 wizard** + **실 협회 발송** (현재 admin 검토 대신 협회 직접 심사)
- **I2.3** 자격 만료 90일 전 알림 + 갱신 마법사 (v0.2 동일)
- **I2.4 [v0.3 NEW]** K-AC 자격 거절 시 사유 협회로부터 자동 수신 → LP에게 표시

### EPIC I3: GP 마켓플레이스 (v0.2 동일)

### EPIC I4: 펀드 페이지 + LLM DD 노트 (v0.3 — 매물 별 DD 노트 열람)

- **I4.1** 펀드 thesis·트랙·매물 list (v0.2 동일)
- **I4.2 [v0.3 NEW]** 펀드 내 매물별 **LLM DD 노트** 열람 (GP가 작성·승인한 노트만)
  - 강점·약점·질문 3축
  - GP가 수정한 코멘트 별도 표시
- **I4.3** RBI cap·캐리·보수 명시 (v0.2 동일)
- **I4.4** Try Before Invest 1분 데모 (v0.2 동일)
- **I4.5 [v0.3 NEW]** LP가 매물 평점 (별 + 코멘트) → GP의 deal quality signal

### EPIC I5: 약정·청약권유 (v0.2 동일)

### EPIC I6: 출자집행·증빙 (v0.3 — 1h SLA 보장)

- v0.2 그대로 + **출자확인서 1h SLA 자동 발급**

### EPIC I7: 자료·증빙 (v0.2 동일)

### EPIC I8: 포트폴리오 (v0.2 동일)

### EPIC I9: 분배 수령 (v0.2 동일)

### EPIC I10: 분기 IR (v0.3 — 자동 수신)

- **I10.1** GP가 작성한 분기 IR 인앱 노출 (v0.2 동일)
- **I10.2 [v0.3 변경]** IR 자체가 **GP의 LLM draft + 검토 결과** (auto-send 차단, GP 30초 검토 후 발송)
- **I10.3 [v0.3 NEW]** LP가 IR 코멘트·Q&A → GP 응답 SLA 24h

### EPIC I11: Try Before Invest (v0.3 — 평점 활용)

- **I11.1** 매물 1분 데모 (v0.2 동일)
- **I11.2 [v0.3 NEW]** LP 평점 → GP의 deal quality signal로 자동 반영
- **I11.3** 단일 창구 GP 원칙 (LP가 창업가 직접 접촉 X) — v0.2 동일

### EPIC I12: 세무·환급 (v0.3 — 자동 신고)

- v0.2 EPIC I12 + **조특법 16조 자동 신고** (5월 종합소득세 신고 시기)
- LP 동의 후 국세청 e-제출 자동 (또는 PDF 다운로드)

### EPIC I13: Secondary 실 거래 (v0.3 — 핵심)

- **I13.1 [v0.3 NEW]** LP는 3년 lock-up 만료된 본인 지분을 secondary 양도 신청
- **I13.2** 양도 희망가 입력 + NAV 시뮬 자동 비교
- **I13.3 [v0.3 NEW]** 양수자 매칭 (자기 펀드 LP 풀 + 외부 K-AC LP 풀)
- **I13.4** 양수자 동의 → GP 동의 → Admin 확인 → 거래 성사
- **I13.5** 수수료 0.5% 양도 + 0.5% 양수 자동 청구
- **I13.6** Secondary 거래 history 본인 화면에 표시 (취득가·양도가·자본이득)

### EPIC I14: LP 커뮤니티 (v0.2 동일)

### EPIC I15: GP-LP 1:1 채널 (v0.2 동일)

### EPIC I16: 외부 GP 초대 흐름 (v0.3 — NEW)

- **I16.1** 외부 GP가 자기 LP 풀 import 시 LP에게 초대 링크 발송
- **I16.2** LP는 초대 링크로 가입 → 자동 영입 GP의 LP 풀로 등록
- **I16.3** 영입 GP의 펀드에 우선 청약권 표시
- **I16.4** LP가 동의 시 K-AC 자격 즉시 확인 (협회 API 실연동)

## 5. Functional Requirements (v0.3)

| ID | Requirement | v0.2 변경 |
|---|---|---|
| FR-I-00 | OAuth 가입 (Google·카카오·네이버) | 동일 |
| FR-I-01 | **NICE/KCB AML 실 호출** | **변경** (mock→real) |
| FR-I-02 | **K-AC 협회 API 자격 동기화** | **변경** |
| FR-I-03 | GP 마켓플레이스 | 동일 |
| FR-I-04 | 펀드 페이지 (LLM DD 노트 포함) | **강화** |
| FR-I-05 | Try Before Invest (LP 평점) | **강화** |
| FR-I-06 | 약정·청약권유·e-서명 | 동일 |
| FR-I-07 | 출자집행·증빙 (1h SLA) | 강화 |
| FR-I-08 | 포트폴리오·MOIC·IRR | 동일 |
| FR-I-09 | 분배 수령·환급 캘린더 | 동일 |
| FR-I-10 | **분기 IR 자동 수신** (GP LLM draft) | **변경** |
| FR-I-11 | **세무·환급 자동 신고** (조특법 16조) | **변경** |
| FR-I-12 | **Secondary 실 거래** | **NEW** |
| FR-I-13 | LP 커뮤니티 | 동일 |
| FR-I-14 | GP-LP 1:1 채널 | 동일 |
| FR-I-15 | **외부 GP 초대 흐름** | **NEW** |
| FR-I-16 | **lock-up 만료 캘린더 + Secondary CTA** | **NEW** |
| FR-I-17 | **자기 활동 dashboard** (열람·약정 history) | **NEW** |

## 6. Non-Functional Requirements (v0.3)

- v0.2 모두 계승
- **LP 자기 입증 평균 시간 ≤ 30분** (NICE/KCB 실연동 + K-AC API)
- **출자확인서 1h SLA** (v0.2 24h → 1h)
- **K-AC 자격 동기화 SLA**: 자동 6시간 주기, 수동 클릭 3초
- **Secondary 거래 무결성**: 4-eyes (양도·양수·GP·Admin) + 7년 audit

## 7. Success Metrics (v0.3)

| KPI | v0.2 Y1 | **v0.3 Y1 (6개월)** |
|---|---|---|
| 가입 → KYC 완료율 | 70% | **80%** (NICE/KCB 실연동) |
| KYC 평균 시간 | 90분 | **30분** |
| K-AC 자격 보유 LP | 5명 | **20명** (외부 GP 1명 영입 LP 포함) |
| 첫 약정 LP | 5명 | **15명** |
| 평균 약정 금액 | ₩30M | **₩50M** |
| 출자확인서 SLA | 24h | **1h** |
| 분기 IR 열람률 | 60% | **75%** (자동 수신) |
| Try Before Invest 사용률 | 30% | **50%** |
| Secondary 거래 신청 | 0건 | **1~3건** (v0.3 PoC) |
| 자동 환급 신고 사용률 | 0% | **80%** (5월) |
| LP NPS | 75 | **80** |

## 8. Persuasion Through Usage — LP 신뢰 모먼트 (v0.3)

| 시점 | 트리거 | 가치 reveal |
|---|---|---|
| 가입 직후 | NICE/KCB 실 호출 3초 + K-AC 협회 동기화 3초 | "내 자격이 진짜 연동된다" |
| 펀드 페이지 expand | LLM DD 노트 즉시 표시 (GP 작성·승인) | "GP의 분석을 그대로 볼 수 있다" |
| 매물 데모 사용 | 1분 사용 후 별점 입력 → GP에 직접 시그널 | "내 평가가 펀드에 영향" |
| 약정 직후 | 환급 캘린더·증빙 자동 발급 알림 | "이거 안 하면 손해" |
| 분기 IR 수신 | GP 작성·검토한 IR 인앱 노출 | "분기마다 진짜 받는다" |
| Lock-up 만료 D-30 | Secondary 양도 CTA + NAV 시뮬 | "출구 옵션이 진짜 있다" |
| Secondary 거래 완료 | 자본이득 자동 계산 + 다음 펀드 추천 | "한 펀드 끝났으니 다음" |
| 5월 종합소득세 | 조특법 16조 자동 신고 + 환급 추정 | "세금까지 자동" |

## 9. Risks & Mitigations (v0.3)

| 리스크 | 완화 |
|---|---|
| **K-AC 협회 API 미공개** | 수기 업로드 fallback + Joey 직접 협회 컨택 |
| **NICE/KCB API rate limit** | 큐잉 + cache + 일별 한도 모니터링 |
| **Secondary 거래 분쟁** | 가격 결정 4-eyes (양도·양수·GP·외부 평가 선택) + audit |
| **양수자 K-AC 자격 위반** | 거래 진입 시 자동 검증 차단 |
| **LP가 GP·창업가 직접 연락 시도** | UI 차단 + 약관 + 감사 로그 |
| **자동 IR LLM 오류** | GP 검토 강제 (auto-send 차단) |
| **조특법 자동 신고 오류** | 4-eyes + LP 동의 + 수동 fallback |
| (v0.2 모든 리스크 계승) | |

## 10. Out of Scope (v0.3)

- 외국인 LP / 외화 약정 (v0.4)
- LP 커뮤니티 voting governance (v0.5)
- LP 직접 매물 컨택 (단일 창구 GP 원칙)
- LP가 GP를 평가하는 별점 시스템 (v0.4, NPS만 v0.3에서 운영)
- Secondary 외부 매수자 (v0.3은 K-AC LP 풀 내만)

## 11. Dependencies

- 관리자 PRD ([../admin/prd.md](../admin/prd.md)) — GP 작성 IR·LLM DD 노트·Secondary 거래 운영
- 창업가 PRD ([../founder/prd.md](../founder/prd.md)) — 매물 1분 데모·raw data
- 외부 API: **K-AC 협회 / NICE / KCB / 모두싸인(prod) / 오픈뱅킹 / Toss / 국세청 e-제출 / Claude Anthropic**
- 법무 의견서 (Phase 0)

## 12. References (v0.3 추가)

- v0.2 references 모두 계승
- [Forge](https://forgeglobal.com/) — 비상장 secondary 거래 reference (US)
- [Hiive](https://hiive.com/) — secondary 가격 결정 메커니즘
- [국세청 e-제출](https://hometax.go.kr) — 조특법 16조 자동 신고
- [K-AC 협회 가이드 2026](https://www.kban.or.kr) — 자격 갱신 정책
- 자본시장법 2026년 4월 개정 (LP 보호 강화 조항)
