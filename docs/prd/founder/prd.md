---
doc: PRD — 창업가(Founder) 워크스페이스
project: igotfund-ai-solo
version: 0.3
date: 2026-05-15
status: draft
audience: 1인·1~5인 AI 창업가 (Case A·B·C)
priority: 3rd persona — GP만 보고 사업 집중, LP 49명 응대 X
---

# PRD: 창업가(Founder) 워크스페이스 — v0.3

## v0.3 핵심 변화

> 🔁 **v0.2 → v0.3**
> - v0.2가 정의한 단일 창구 GP·매물 등재·분기 raw data 위에서, **AI 자동 IR draft·GP 자동 매칭·EXIT 4채 PoC·R2 데이터룸 prod**을 통합.
> - **AI 자동 IR draft** (분기 raw data → LLM이 GP-facing draft 작성 → GP 30초 검토 후 LP 발송)
> - **GP 자동 매칭** (창업가 진단 결과 → thesis embedding 기반 3~5 GP 추천)
> - **EXIT 4채 PoC** (Acquire/Fello/Thrive/GC 매수자 자동 매칭)
> - **R2 데이터룸 prod 모드** (v0.2 ENV 미설정 → 정식 25MB stream 업로드)
> - **DART 등기부 자동 연동** (캡테이블·법인 정보 자동 import)
> - **벤처기업 인증 자동 신청** (v0.2 mock → 실 KIBO API)

## 1. 비전 & 미션

> **"창업가는 사업만 한다. GP·LP·EXIT 채널·KVIC·세무·법무 모두 단일 OS가 자동 처리."**

창업가 1년 운영 시간 (IR·LP 응대·법무·세무·EXIT 협상) v0.2 80시간 → **v0.3 40시간**.

## 2. 목표 페르소나

### Primary (v0.2 동일)
- **Case A** (매출有, 무법인) — 솔로 SaaS 운영자
- **Case B** (아이디어, MVP 없음) — 자본금 1억 미만
- **Case C** (MVP·법인有) — 시드 후 시리즈 A 준비

### Secondary
- **EXIT 단계 창업가** (v0.3 — 4채 PoC 매수자 매칭)
- **2번째 매물 등재 창업가** (반복 사용자)

### Anti-Personas (v0.2 동일)
- LP 49명 직접 응대 시도 (단일 창구 GP)
- 매물 마켓플레이스 자체 노출 (GP 경유)

## 3. Core User Journey — 창업가 입장 (v0.3)

```
[1] 진단 (Case A/B/C)    → [2] AI GP 자동 매칭 3~5명
   30초                    thesis embedding 추천
        ↓
[3] 회사 프로필 + R2     → [4] 매물 등재 (1분 데모)
   데이터룸 prod           GP 풀 노출 (LP는 GP 경유)
        ↓
[5] GP 매칭 + 협상룸     → [6] Term Sheet 협상
   LP는 GP 경유            GP 주도
        ↓
[7] 자본금 증자·법인     → [8] 벤처기업 인증 (KIBO 실)
   위저드                  자동 신청
        ↓
[9] 분기 raw data 업로드 → [10] AI 자동 IR draft → GP 검토
   GP가 LP-facing 작성     LLM 60초 SLA
        ↓
[11] EXIT 시점 도래      → [12] 4채 PoC 매수자 매칭
   Acquire/Fello 등        GP 협상 주도
```

**창업가 운영 시간**: v0.2 80시간 → **v0.3 40시간** (50% 추가 단축).

## 4. User Stories (v0.3)

### EPIC F1: 진단·온보딩 (v0.3 — AI 매칭 강화)

- **F1.1** Case 자동 판정 (Case A/B/C) — v0.2 동일
- **F1.2** 자본금·매출·인력 raw 입력 — v0.2 동일
- **F1.3 [v0.3 NEW]** **AI GP 자동 매칭 3~5명**
  - 창업가 도메인 + 필요 자금 + Case → thesis embedding 매칭
  - relevance score 표시
  - GP 트랙·NPS·평균 체크사이즈 비교
- **F1.4** 진단 후 회사 프로필 작성 (v0.2 동일)

### EPIC F2: 회사 프로필 + 데이터룸 (v0.3 — R2 prod)

- **F2.1** 회사 정보·팀·도메인 (v0.2 동일)
- **F2.2 [v0.3 변경]** **R2 데이터룸 prod 모드** (v0.2 ENV 미설정 mock → 정식 25MB stream 업로드)
- **F2.3** 권한 그룹 3종 (GP full / 자기 펀드 LP shared / 외부 LP anonymized) — v0.2 동일
- **F2.4 [v0.3 NEW]** **DART 등기부 자동 import** (법인 정보·자본금 변경 자동 동기화)

### EPIC F3: IR 자동 생성 (v0.3 — AI 자동 draft)

- **F3.1** 분기 raw data 업로드 (매출·KPI·이벤트) — v0.2 동일
- **F3.2 [v0.3 NEW]** **AI 자동 IR draft 작성** (Claude Opus 60초 SLA)
  - 창업가 raw data + 매물 thesis + 분기 KPI → LP-facing draft
  - 강점·약점·다음 분기 plan 3축
- **F3.3** GP에게 draft 전송 → GP가 검토·수정 → LP 발송
- **F3.4 [v0.3 NEW]** **IR 발송 후 LP 코멘트 수신** (창업가는 읽기만, GP 경유로 응답)

### EPIC F4: 매물 등재 (v0.2 동일, F5 매칭과 연동)

- **F4.1~F4.5** v0.2 동일
- **F4.6 [v0.3 변경]** **자동 매칭 GP 우선 노출** (F1.3에서 매칭된 GP 풀에 우선 등재)

### EPIC F5: GP 매칭 (v0.3 — F1.3과 통합)

- v0.2 EPIC F5 그대로 + AI 매칭 score 노출

### EPIC F6: Term Sheet 협상 (v0.2 동일)

### EPIC F7: 법인 설립 위저드 (v0.2 동일)

### EPIC F8: 자본금 증자 + 벤처기업 인증 (v0.3 — KIBO 실연동)

- **F8.1~F8.3** v0.2 동일
- **F8.4 [v0.3 변경]** **벤처기업 인증 자동 신청** (KIBO 실 API)
  - v0.2 mock → 실 호출
  - 신청 결과 자동 수신 + 인증서 자동 dataroom 첨부

### EPIC F9: 캡테이블 (v0.3 — DART 연동)

- **F9.1** 캡테이블 시각화 (v0.2 동일)
- **F9.2 [v0.3 변경]** **DART API 등기부 자동 import** (지분 변경·자본금 변경 자동)
- **F9.3** Dilution 시뮬레이션 (v0.2 동일)

### EPIC F10: RBI 분배 (v0.2 동일)

### EPIC F11: 분기 IR — Founder 시점 (v0.3 — 자동화)

- v0.2 EPIC F11 + AI draft 통합 (F3.2)

### EPIC F12: EXIT — 4채 PoC (v0.3 — 핵심)

- **F12.1~F12.3** v0.2 동일
- **F12.4 [v0.3 NEW]** **4채 EXIT 매수자 자동 매칭**
  - Acquire.com·Fello·Thrive·GC
  - 매물 성격에 따라 자동 채널 우선순위
  - 매수자 후보 list (Match score)
- **F12.5 [v0.3 NEW]** EXIT 채널별 매수자 실사룸 (NDA·permission 격리)
- **F12.6** GP 협상 주도 (창업가는 GP 통해서만 매수자 소통)

### EPIC F13: 정산·세무 (v0.2 동일)

### EPIC F14: GP 채널 (v0.2 동일, DM)

## 5. Functional Requirements (v0.3)

| ID | Requirement | v0.2 변경 |
|---|---|---|
| FR-F-00 | 진단·Case 판정 | 동일 |
| FR-F-01 | **AI GP 자동 매칭** | **NEW** |
| FR-F-02 | 회사 프로필 + 데이터룸 (R2 prod) | **강화** |
| FR-F-03 | **DART 등기부 자동 import** | **NEW** |
| FR-F-04 | 매물 등재·1분 데모 | 동일 |
| FR-F-05 | Term Sheet 협상 | 동일 |
| FR-F-06 | 법인 설립 위저드 | 동일 |
| FR-F-07 | 자본금 증자 | 동일 |
| FR-F-08 | **벤처기업 인증 자동 신청** (KIBO 실) | **변경** |
| FR-F-09 | 캡테이블·dilution | 동일 |
| FR-F-10 | **AI 자동 IR draft 작성** | **NEW** |
| FR-F-11 | RBI 분배 | 동일 |
| FR-F-12 | **EXIT 4채 PoC** | **NEW** |
| FR-F-13 | 정산·세무 자료 | 동일 |
| FR-F-14 | GP 채널 (DM) | 동일 |

## 6. Non-Functional Requirements (v0.3)

- v0.2 모두 계승
- **AI 자동 IR draft SLA**: 60초
- **GP 매칭 추천 SLA**: 5초
- **R2 데이터룸 업로드**: 25MB stream, 메모리 spike 회피
- **DART API 호출 주기**: 24시간 자동 + 수동 트리거
- **EXIT 4채 매칭 SLA**: 24시간 (매수자 풀 사전 검색)

## 7. Success Metrics (v0.3)

| KPI | v0.2 Y1 | **v0.3 Y1 (6개월)** |
|---|---|---|
| 진단 후 30일 내 매물 등재 | 70% | **80%** |
| AI 매칭 → GP 응답률 | (없음) | **≥60%** |
| 매물 등재 → GP 매칭 시간 | 7일 | **3일** (AI 매칭) |
| R2 업로드 성공률 | (mock) | **99.5%** |
| AI 자동 IR draft 채택률 | (없음) | **≥60%** (GP 수정 후 발송) |
| 분기 IR 발송 SLA | 14일 | **5일** (AI draft) |
| EXIT 4채 매수자 매칭 | 0건 | **1~2건** |
| KIBO 벤처 인증 평균 시간 | (mock) | **30일** |
| Founder 운영 시간 | 80h/year | **40h/year** |
| Founder NPS | ≥70 | **≥75** |

## 8. Persuasion Through Usage — Founder 신뢰 모먼트 (v0.3)

| 시점 | 트리거 | 가치 reveal |
|---|---|---|
| 진단 직후 (30초) | AI GP 매칭 3~5명 즉시 표시 | "내 thesis에 맞는 GP가 진짜 있다" |
| 데이터룸 첫 업로드 | 25MB PDF 5초 안에 R2 저장 | "메모리 spike 없는 stream 업로드" |
| 분기 raw data 업로드 | LLM이 60초 안에 IR draft 작성 | "IR 30분 → 5분" |
| EXIT 시점 도래 | 4채 매수자 후보 자동 표시 | "출구 옵션이 4개나 된다" |
| 벤처 인증 신청 | KIBO 실 API 자동 + 인증서 자동 첨부 | "정부 절차도 자동" |
| 캡테이블 변경 | DART 등기부 자동 동기화 | "수기 입력 사라진다" |

## 9. Risks & Mitigations (v0.3)

| 리스크 | 완화 |
|---|---|
| **AI 매칭 정확도 낮음** | GP 응답률 모니터링 + thesis embedding 재훈련 |
| **AI IR draft hallucination** | GP 검토 강제 (auto-send 차단) |
| **R2 prod 비용 폭증** | 25MB 한도 + 월 용량 한도 + 분기 정리 |
| **DART API 변경** | 24시간 자동 + 변경 감지 알림 |
| **KIBO 벤처 인증 거절** | 수기 fallback + 보완 가이드 |
| **EXIT 채널 비활성** | 4채 중 1~2채 정식 통합 + 나머지 manual |
| (v0.2 모든 리스크 계승) | |

## 10. Out of Scope (v0.3)

- 다국어 (영/일) — v0.4
- 외국 법인 (미국·일본 SaaS 진출) — v0.5
- 자동 사업계획서 LLM 작성 — v0.4 (현재 IR만)
- 자동 marketing 작성 — out
- 외부 invest 직접 노출 (LP 49명 룰 위반) — 영구 out

## 11. Dependencies

- 관리자 PRD ([../admin/prd.md](../admin/prd.md)) — GP·매물 큐레이션·IR 검토
- 투자자 PRD ([../investor/prd.md](../investor/prd.md)) — LP IR 수신·1분 데모 평점
- 외부 API: **DART (등기부) / KIBO (벤처 인증) / Acquire.com / Fello / Thrive / GC / Cloudflare R2 / Claude Anthropic**

## 12. References (v0.3 추가)

- v0.2 references 모두 계승
- [DART OpenAPI](https://opendart.fss.or.kr) — 등기부 자동 import
- [KIBO 벤처기업 확인](https://www.kibo.or.kr) — 인증 자동 신청
- [Cloudflare R2 stream](https://developers.cloudflare.com/r2) — prod 모드
- v0.2 product-brief.md 참조
