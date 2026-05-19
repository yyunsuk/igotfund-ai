---
doc: PRD — 관리자(Admin) & GP 콘솔
project: igotfund-ai-solo
version: 0.3
date: 2026-05-15
status: draft
audience: 플랫폼 운영자(Admin), GP(전문개인투자자), 백오피스 스태프
priority: 1st persona — 플랫폼의 핵심 사용자
---

# PRD: 관리자·GP 콘솔 — v0.3

## v0.3 핵심 변화

> 🔁 **v0.2 → v0.3**
> - v0.2가 정의한 GP-First 아키텍처 위에서 **Phase 1 실행을 가능하게 하는 5개 영역**을 통합.
> - **실 K-AC 협회 API 연동** (Joey 본인 + 외부 GP 1명 실데이터)
> - **9-step 조합 결성 위저드** (정관 자동생성 → KVIC e-제출까지)
> - **LLM DD 노트 실 호출** (Claude Opus, 30초 SLA)
> - **GP↔창업가 자동 매칭** (thesis embedding + 3~5명 추천)
> - **EXIT 4채 PoC** (Acquire/Fello/Thrive/GC)
> - **세무 외주 풀** (조합 회계 전문 외주 marketplace)
> - **자본시장법 자동 검증** (위반 시 결성 차단)

## 1. 비전 & 미션

> **"v0.2가 가능성을 증명했다면, v0.3은 첫 펀드 2개·LP 20명·AUM 10억을 실제로 돌린다."**

GP 1명의 운영 시간을 v0.2의 60시간 → **40시간**으로 추가 30% 단축. AI 자동화 + 9-step 위저드 + 외부 PoC 채널의 합산 효과.

## 2. 목표 페르소나

### Primary (v0.2 동일)
- **현직·전직 VC 심사역 GP** (S1) — 정한울형
- **Theme Fund GP** (S2) — 최서희형
- **Solo Capitalist** (S3) — 이서연형
- **Founder-GP** (S6) — Joey 본인형 + **v0.3 첫 외부 GP 영입 우선 채널**
- **Domain Expert GP** (S7) — 박변호사형

### Secondary
- **Co-GP** (S4)
- **Anchor LP-led GP** (S5)
- **Platform Admin (Joey)** — v0.3은 외부 GP 1명을 직접 큐레이션
- **세무사·회계사 외주풀** (v0.3 NEW) — 조합 회계 위임 백오피스

### Anti-Personas (v0.2 동일)
- 일반 LP·창업가 (별도 워크스페이스)
- 외부 매수자 (EXIT 실사룸만 별도 grant)
- **AI agent (LLM)** — 도구일 뿐, 의사결정은 GP

## 3. Core User Journey — GP 입장 (v0.3)

```
[1] GP 가입·K-AC 실연동    → [2] thesis·트랙 프로필 + LP 풀 import
    K-AC 협회 API             (LP에게 노출되는 GP 페이지)
        ↓
[3] 9-step 조합 결성        → [4] LP 모집 (3채널)
    위저드 (정관→KVIC e-제출) 자기 풀 + 매칭 + 외부 + AI 추천
        ↓
[5] KVIC 등록 자동           → [6] 매물 sourcing (자동 매칭)
    e-제출 (실)              LLM 임베딩 3~5명 추천
        ↓
[7] LLM DD 노트 + 1분 데모   → [8] Term Sheet 협상 (AI 보조)
        ↓
[9] 운용 + 자동 IR (AI draft) → [10] EXIT 4채 PoC + Secondary 양도
    분기 자동                  Acquire/Fello/Thrive/GC
```

**GP 1명의 1년 운영 부담**: v0.2 60시간 → **v0.3 40시간** (33% 추가 단축).

## 4. User Stories (v0.3)

### EPIC A0: GP 자격·온보딩 (v0.3 — 실연동)

- **A0.1 [v0.3 변경]** GP는 K-AC 전문개인투자자 등록 상태를 **실 협회 API**로 인증한다.
  - Joey 본인이 K-AC 등록 완료 후 실 데이터 import (Phase 0)
  - 외부 GP 1명 영입 시 동일 흐름 (Founder-GP 시나리오 우선)
- **A0.2** GP 트랙 프로필 (v0.2 동일)
- **A0.3 [v0.3 강화]** GP의 LP 풀 import 시 **사전 KYC 가속**.
  - 외부 GP가 영입될 때 자기 LP 풀 (지인·과거 LP·EXIT 동료)을 일괄 임포트
  - 자동 KYC 매칭 + NICE/KCB AML 실 호출 (v0.3 신규)
- **A0.4** GP 시나리오 자가 분류 (v0.2 동일)
- **A0.5 [v0.3 강화]** 법무 의견서 결과를 GP 약관에 반영 — 자본시장법·집합투자업·단일 창구 GP 해석 명문화.

### EPIC A1: 컴플라이언스 대시보드 (v0.2 동일)

### EPIC A2: 매물 큐레이션 (v0.3 — AI 매칭 강화)

- **A2.1 [v0.3 변경]** GP는 자기 도메인 매물 큐를 본다. **GP↔창업가 자동 매칭 점수** 표시.
  - thesis Markdown + 도메인 + 체크사이즈 + 이력 임베딩 (Claude Opus)
  - 3~5명 자동 추천 + relevance score 0~100
- **A2.2** 매물별 자동 진단 (v0.2 동일)
- **A2.3 [v0.3 변경]** **LLM DD 노트 실 호출** (Claude Opus).
  - 매물 페이지 expand 시 30초 SLA로 강점·약점·질문 자동 생성
  - GP가 GPT-4o backup 선택 가능
  - LLM 호출 history 별도 audit log (input·output·model·token)
- **A2.4** 매물 status (v0.2 동일)
- **A2.5** 매물 owner와 협상룸 (v0.2 동일)
- **A2.6 [v0.3 NEW]** GP가 매물 pass 시 이유 댓글 → LLM이 collated → **GP thesis Markdown 자동 업데이트 제안**.

### EPIC A3: 조합 결성 9-step 위저드 (v0.3 — 전면 강화)

v0.2의 펀드 결성 위저드를 **결성→정관→LP 모집→e-서명→출자→KVIC e-제출→등기**까지 단일 9-step로 통합. 2024.1 온라인 결성 합법화의 완전 활용.

- **A3.1** Step 1: 펀드 기본 정보 (도메인·thesis·사이즈·기간·보수·캐리)
- **A3.2** Step 2: 펀드 타입 선택 (Blind Pool / Per-Deal / Hybrid)
- **A3.3 [v0.3 NEW]** Step 3: **정관·약정서·보수약정서·투자방침서 자동 생성** (LLM + 템플릿 hybrid). GP가 검토·수정 가능.
- **A3.4** Step 4: LP 모집 (3채널)
- **A3.5** Step 5: 49인·6개월 카운터 + LLM 청약권유 검수
- **A3.6 [v0.3 NEW]** Step 6: **e-서명 일괄** (모두싸인 webhook prod 모드 — 현재 stub → 실 연동)
- **A3.7** Step 7: 출자 일괄 (오픈뱅킹 + Toss + 수기 확인)
- **A3.8 [v0.3 NEW]** Step 8: **KVIC 정식 e-제출** (e-나라도움 OAuth + API)
- **A3.9** Step 9: 결성 완료 → 매물 sourcing 자동 시작 + LP에게 출자확인서 자동 발급

### EPIC A4: LP 관계 관리 (v0.3 — AI 분석)

- **A4.1~A4.4** v0.2 동일
- **A4.5 [v0.3 변경]** LP의 Try Before Invest 피드백 (실 LLM 분석으로 deal quality signal 강화)
- **A4.6 [v0.3 NEW]** **LP 행동 분석** — 다음 펀드 약정 likelihood 예측 (과거 약정·NPS·열람 패턴 ML)

### EPIC A5: KVIC 등록 (v0.3 — 정식 e-제출)

- **A5.1 [v0.3 변경]** **e-나라도움 OAuth + KVIC API** 정식 연동 (v0.2 mock → 실)
- **A5.2** 신고서 자동 작성 (v0.2 동일)
- **A5.3 [v0.3 NEW]** e-제출 실패 시 manual fallback + 담당자 매칭 (KVIC 담당자 매핑)

### EPIC A6: 컴플라이언스 모니터링 (v0.2 동일)

### EPIC A7: 법무 자동화 (v0.3 — 의견서 반영)

- v0.2 EPIC A7 그대로 유지 + **법무 의견서 결과 약관 라이브러리에 통합**.
- 자본시장법·집합투자업·단일 창구 GP 해석 → 위반 자동 차단 (FR-A-24)

### EPIC A8: 회계 (v0.3 — 외주 풀)

- **A8.1~A8.4** v0.2 동일
- **A8.5 [v0.3 NEW]** **세무사·회계사 외주 marketplace**
  - 조합 회계 전문 외주 3~5인 풀
  - Admin이 GP·펀드별로 외주 위임 (분기 결산·세무 자료)
  - 외주 담당자 NDA 자동 + 데이터 접근 격리 + 7년 audit

### EPIC A9: 정산·세무 자료 (v0.3 — 자동 신고)

- v0.2 그대로 유지 + **조특법 16조 자동 신고** (5월 종합소득세 신고 시기)

### EPIC A10: 감사 로그 (v0.3 — LLM 호출 추가)

- v0.2 EPIC A10 + **LLM 호출 history 별도 로그** (input·output·model 버전·token usage)
- 7년 보관 + hash chain (v0.2 동일)

### EPIC A11: EXIT 협상 + 4채 PoC (v0.3 — 외부 통합)

- **A11.1~A11.5** v0.2 동일
- **A11.6 [v0.3 NEW]** **EXIT 4채 PoC**:
  - **Acquire.com** (SaaS micro-EXIT, $5만~$5M) — API 연동 또는 manual matching
  - **Fello** (한국 acqui-hire) — manual + 담당자 매핑
  - **Thrive Capital** (M&A 한국) — partner 1명 manual
  - **GC (Going Concern)** — partner 1명 manual
- **A11.7 [v0.3 NEW]** EXIT 채널별 success rate·평균 매각가·진행 stage 분석 (6개월 후 우선순위 재조정)

### EPIC A12: 플랫폼 KPI (v0.3 — AI 비용 추가)

- v0.2 + **LLM token usage dashboard** (모델별·기능별·GP별)
- v0.2 + **외부 채널 PoC 성과 트래커** (EXIT 4채·세무 풀)

### EPIC A13: 사용자·권한 (v0.2 동일)

### EPIC A14: 시스템 모니터링 (v0.2 동일)

### EPIC A15: GP 캐리·정산 (v0.2 동일, v0.3 강화)

- **A15.5 [v0.3 NEW]** 캐리 적립 시뮬레이션에 **자동 IR 작성 보조 결과 반영** (창업가 raw data → LLM draft → GP 검토 → LP 발송)

### EPIC A16: Secondary 거래 운영 (v0.3 — NEW)

- **A16.1** Admin은 펀드별 secondary 양도 신청 list 모니터링.
- **A16.2** 가격 결정 메커니즘 검수 (지분 평가 시뮬레이터 + GP 동의 필수)
- **A16.3** 양도 동의·KVIC 신고·세무 자료 자동 생성
- **A16.4** 양수자 사전 검증 (자기 펀드 LP 풀 우선, 외부는 K-AC LP 풀 제한)
- **A16.5** 거래 수수료 (양도자·양수자 각 0.5%) 자동 청구
- **A16.6** Secondary 거래 history 별도 audit log (7년)

### EPIC A17: 외부 채널 PoC 관리 (v0.3 — NEW)

- **A17.1** EXIT 4채·세무 외주·KVIC 정식 연동·모두싸인 prod·NICE/KCB AML 모두 PoC dashboard로 통합.
- **A17.2** 각 채널별 status (PoC 진행 / 정식 통합 / 폐기)
- **A17.3** 채널별 사용량·success rate·error rate
- **A17.4** 6개월 후 우선순위 재조정 (사용 빈도 기반)

### EPIC A18: LLM DD 노트 + 자동 IR 보조 (v0.3 — NEW)

- **A18.1** 매물 expand 시 Claude Opus 30초 SLA 호출 (강점·약점·질문 3축)
- **A18.2** 창업가 분기 raw data → LLM이 GP-facing draft IR 작성
- **A18.3** GP 30초 검토 후 LP 발송 (auto-send X)
- **A18.4** GP가 매물 pass 이유 댓글 → LLM thesis 자동 정제 제안
- **A18.5** LLM API 장애 시 cache fallback + manual override
- **A18.6** prompt injection 방어 + LLM 호출 audit

## 5. Functional Requirements (v0.3)

| ID | Requirement | v0.2 변경 |
|---|---|---|
| FR-A-00 | GP 자격·트랙 프로필 (실 K-AC 연동) | **변경** (mock→real) |
| FR-A-01 | 매물 인박스 + 자동 진단 + AI 매칭 | **강화** (LLM embedding) |
| FR-A-02 | GP 콘솔 (펀드·LP·캐리·외주) | 강화 |
| FR-A-03 | **9-step 조합 결성 위저드** | **변경** (full integration) |
| FR-A-04 | 49인·6개월 카운터 | 동일 |
| FR-A-05 | **KVIC 정식 e-제출** | **변경** (mock→real) |
| FR-A-06 | 컴플라이언스 대시보드 | 동일 |
| FR-A-07 | 유사수신 LLM 스캔 | 동일 |
| FR-A-08 | 약관 라이브러리 (법무 의견서 통합) | 강화 |
| FR-A-09 | **조합 회계 자동화 + 세무 외주 풀** | 강화 |
| FR-A-10 | 출자확인서·세무자료 자동발급 | 동일 |
| FR-A-11 | **EXIT 협상 + 4채 PoC** | **변경** |
| FR-A-12 | 플랫폼 KPI + LLM token dashboard | 강화 |
| FR-A-13 | RBAC | 동일 |
| FR-A-14 | 시스템 모니터링 + LLM 상태 | 강화 |
| FR-A-15 | 감사 로그 + **LLM 호출 history** | 강화 |
| FR-A-16 | 데이터 export | 동일 |
| FR-A-17 | LP CRM | 동일 |
| FR-A-18 | GP 캐리·보수 정산 | 동일 |
| FR-A-19 | **LLM DD 노트 실 호출** | **변경** (placeholder→Claude Opus) |
| FR-A-20 | GP 트랙·평점 시스템 | 동일 |
| FR-A-21 | Pre-qualified LP 풀 (다른 GP 검증) | 동일 |
| FR-A-22 | GP 시나리오 워크플로우 (S1~S7) | 동일 |
| **FR-A-23** | **Secondary 거래 운영** | **NEW** |
| **FR-A-24** | **자본시장법 자동 검증** (위반 차단) | **NEW** |
| **FR-A-25** | **외부 채널 PoC dashboard** | **NEW** |
| **FR-A-26** | **GP↔창업가 자동 매칭 (LLM embedding)** | **NEW** |
| **FR-A-27** | **자동 IR 작성 보조 (LLM draft)** | **NEW** |
| **FR-A-28** | **LP 행동 분석** (약정 likelihood) | **NEW** |
| **FR-A-29** | **세무 외주 marketplace** | **NEW** |
| **FR-A-30** | **NICE/KCB AML 실 호출** | **NEW** |
| **FR-A-31** | **조특법 16조 자동 신고** (5월) | **NEW** |

## 6. Non-Functional Requirements (v0.3)

- v0.2 NFR 모두 계승
- **LLM SLA**: DD 노트 30초 / 자동 IR draft 60초 / 매칭 추천 5초
- **LLM 비용 가드레일**: GP당 월 token 한도 + 초과 시 경고
- **AI 호출 audit**: input·output·model·token·latency 7년 보관
- **vector 검색**: pgvector for thesis embedding (Postgres 16)
- **외부 API 장애 fallback**: 모든 PoC 채널은 manual override 경로 보장

## 7. Success Metrics (v0.3)

| KPI | v0.2 Y1 | **v0.3 Y1 (6개월 가동)** |
|---|---|---|
| 활성 GP | 3명 | **2명 (Joey + 외부 1)** |
| 결성 펀드 | 1.5개/GP | **2개 (Blind Pool 1 + Per-Deal 1)** |
| 첫 펀드 AUM | 5억 | **10억** |
| 매물 등재 | 100건 | **30건** (실 데이터) |
| 평균 펀드 결성 시간 | 2주 | **2주 유지** (9-step 위저드 검증) |
| 9-step 위저드 완주율 | (없음) | **≥80%** (Step 1 진입 → Step 9 완료) |
| LLM DD 노트 사용률 | (없음) | **GP가 매물 expand 시 80% 호출** |
| 자동 IR draft 채택률 | (없음) | **GP draft → LP 발송 ≥60%** (수정 후 발송 포함) |
| Secondary 거래 | (없음) | **1~3건** (PoC) |
| EXIT 4채 PoC | (없음) | **1~2채 1건 이상 매칭** |
| GP NPS | ≥60 | **≥65** |
| LP NPS (GP 평균) | ≥55 | **≥60** |
| 컴플라이언스 위반 | 0건 | **0건** (FR-A-24 자동 차단) |

## 8. Persuasion Through Usage — GP 신뢰 모먼트 (v0.3 추가)

| 시점 | 트리거 | 가치 reveal |
|---|---|---|
| GP 가입 직후 | K-AC 협회 API 실 동기화 (3초) | "내 자격이 진짜 연동된다" |
| 첫 9-step 위저드 시작 | KVIC e-제출까지 single flow 예측 시간 | "2주 안에 끝난다" |
| 매물 expand 첫 회 | LLM DD 노트 30초 생성 | "DD 부담 진짜 -90%" |
| 매물 pass 이유 작성 | thesis 자동 정제 제안 | "내 thesis가 자동 업데이트된다" |
| 분기 IR 시즌 | 자동 draft 생성 → GP 검토 | "30분 → 5분" |
| Secondary 양도 신청 받음 | 가격 시뮬레이터 + 양수자 풀 | "LP retention 무기" |
| EXIT 협상 시작 | 4채 PoC 동시 매칭 | "출구 옵션이 진짜 다양하다" |
| 분기 결산 | 세무 외주 위임 1-click | "운영 시간 추가 단축" |

## 9. Risks & Mitigations (v0.3)

| 리스크 | 완화 |
|---|---|
| **K-AC 협회 API 미공개** | manual upload + Joey가 직접 수기 입력 fallback |
| **외부 GP 영입 실패** | Joey 단독 Phase 1 진입 가능 (펀드 1개) |
| **법무 의견서 결과 부정** | 법무팀 대안 (보수적 약관) + 자문위 |
| **LLM hallucination DD 노트** | GP 검토 강제 (auto-send 차단) + audit log |
| **LLM API 장애** | cache fallback + manual override + GPT-4o backup |
| **LLM 비용 폭증** | GP당 월 token 한도 + 경고 + 비용 dashboard |
| **prompt injection** | 입력 sanitize + 화이트리스트 prompt + audit |
| **Secondary 가격 분쟁** | GP 동의 필수 + 외부 평가 의뢰 옵션 |
| **EXIT 4채 PoC 무성과** | 6개월 후 재조정. 1~2채만 정식 통합 |
| **KVIC e-제출 API 변경** | manual fallback + e-나라도움 담당자 매핑 |
| **세무 외주 부정확** | 4-eyes review + 외주 NDA + 7년 audit |
| (v0.2 모든 리스크 계승) | |

## 10. Out of Scope (v0.3)

- 글로벌 LP·외화·다국어
- 창업기획자 라이선스 신청
- 정식 벤처투자조합 (v0.4)
- LP voting governance
- 자체 secondary 마켓 (외부 매수자 포함) — v0.3은 K-AC LP 풀 내 거래만
- AI agent의 자동 의사결정 (DD·약정·EXIT은 모두 GP 결정)

## 11. Dependencies

- 창업가 PRD ([../founder/prd.md](../founder/prd.md)) — 자동 IR raw data·자동 매칭 input
- 투자자 PRD ([../investor/prd.md](../investor/prd.md)) — Secondary 양도자·K-AC 실 인증
- 외부 API: **K-AC 협회 / e-나라도움(KVIC) / 모두싸인(prod) / NICE / KCB / Acquire.com / Fello / Thrive / GC / Claude Anthropic / OpenAI**
- **법무 의견서** (Phase 0 완료 필수)
- **Joey K-AC 등록 완료** (Phase 0 완료 필수)
- **세무사·회계사 외주 풀 모집** (3~5인)
- **pgvector 확장 활성화** (PostgreSQL 16)

## 12. References (v0.3 추가)

- v0.2 references 모두 계승
- [Claude Opus API docs](https://docs.anthropic.com) — LLM DD 노트·IR draft·매칭
- [Acquire.com API](https://acquire.com/) — micro-EXIT 채널
- [Fello](https://fello.com/) — 한국 acqui-hire
- [e-나라도움](https://www.gosims.go.kr) — KVIC e-제출
- [모두싸인 API](https://modusign.co.kr/developers) — 전자서명 prod
- [pgvector](https://github.com/pgvector/pgvector) — vector embedding
- 자본시장법 시행령 2026년 4월 개정 (v0.3에서 반영)
- 조세특례제한법 16조 자동 신고 가이드 (국세청 2026 개정)
