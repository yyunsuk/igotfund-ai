---
doc: Features — 관리자 & GP 콘솔
project: igotfund-ai-solo
version: 0.3
date: 2026-05-15
---

# Features: 관리자·GP 콘솔 v0.3 — 대메뉴별 기능 명세

> **v0.3 변경**: v0.2가 정의한 GP 워크스페이스 위에 **실데이터 + LLM + 외부 PoC + Secondary + 9-step 위저드**를 통합. v0.2 features는 모두 유지, 11개 신규 + 6개 강화.

## 사이트맵 (v0.3)

```
🛡️ ADMIN / GP CONSOLE
├── 0. 로그인·권한·2FA          (Auth, v0.1 동일)
├── 1. 컴플라이언스 대시보드      (v0.2 동일)
├── 2. GP 워크스페이스            (v0.3 — 강화)
│   ├── 2.1 GP 자격·트랙 프로필   (v0.3 — K-AC 실연동)
│   ├── 2.2 내 펀드들              (동일)
│   ├── 2.3 내 LP 풀 (CRM)         (동일)
│   ├── 2.4 매물 인박스 + AI 매칭  (v0.3 — LLM embedding)
│   ├── 2.5 캐리·보수 정산         (동일)
│   ├── 2.6 평점·NPS               (동일)
│   ├── 2.7 시나리오 워크플로우    (동일)
│   └── 2.8 LP 행동 분석           (v0.3 NEW — 약정 likelihood)
├── 3. 매물 큐레이션 (Admin scope)
│   ├── 3.1 전체 매물 인박스
│   ├── 3.2 자동 진단·심사
│   ├── 3.3 **AI GP 매칭 추천**    (v0.3 — Claude embedding)
│   └── 3.4 매물 라이프사이클
├── 4. 펀드 결성·운영 (Syndicates) (v0.3 — 전면 강화)
│   ├── 4.1 **9-step 결성 위저드** (v0.3 — 통합)
│   ├── 4.2 LP 모집·청약권유
│   ├── 4.3 49인·6개월 카운터
│   ├── 4.4 **KVIC 정식 e-제출**   (v0.3 — 실연동)
│   ├── 4.5 출자집행
│   ├── 4.6 펀드 라이프사이클
│   ├── 4.7 Side SPV (per-deal)
│   └── 4.8 **Secondary 거래 운영** (v0.3 NEW)
├── 5. 회계·정산                   (v0.3 — 외주 풀)
│   ├── 5.1 조합 회계
│   ├── 5.2 플랫폼 P&L
│   ├── 5.3 분기 결산
│   ├── 5.4 RBI 분배 집행
│   ├── 5.5 EXIT waterfall
│   ├── 5.6 GP 캐리·보수
│   └── 5.7 **세무 외주 marketplace** (v0.3 NEW)
├── 6. 법무                        (v0.3 — 의견서 통합)
│   ├── 6.1 약관 라이브러리
│   ├── 6.2 hash chain audit
│   └── 6.3 **자본시장법 자동 검증** (v0.3 NEW)
├── 7. 세무 자료 발급              (v0.3 — 자동 신고)
│   ├── 7.1 출자확인서 자동
│   ├── 7.2 환급 캘린더
│   ├── 7.3 종합소득세 매핑
│   └── 7.4 **조특법 16조 자동 신고** (v0.3 NEW)
├── 8. EXIT 지원                   (v0.3 — 4채 PoC)
│   ├── 8.1 협상룸
│   ├── 8.2 Waterfall 시뮬
│   ├── 8.3 매수자 실사룸
│   ├── 8.4 **EXIT 채널 PoC 4채**  (v0.3 NEW)
│   │   ├── Acquire.com
│   │   ├── Fello
│   │   ├── Thrive Capital
│   │   └── GC (Going Concern)
│   └── 8.5 채널별 success rate
├── 9. 사용자·권한 (RBAC)
├── 10. 결제·청구                  (GP SaaS + Secondary 수수료)
├── 11. 분석·KPI                   (v0.3 — LLM token 추가)
│   ├── 11.1 플랫폼 KPI
│   ├── 11.2 GP 단위
│   ├── 11.3 **LLM token dashboard** (v0.3 NEW)
│   └── 11.4 **외부 PoC 채널 성과** (v0.3 NEW)
├── 12. 감사 로그                  (v0.3 — LLM 호출 history)
│   ├── 12.1~12.4 (v0.2 동일)
│   └── 12.5 **LLM 호출 audit**    (v0.3 NEW)
├── 13. 시스템 모니터링            (v0.3 — LLM 상태)
│   └── 13.6 **LLM API 상태**      (v0.3 NEW)
├── 14. 설정
└── 15. **AI 도구 패널**           (v0.3 NEW)
    ├── 15.1 LLM DD 노트 (실시간)
    ├── 15.2 자동 IR draft 작성
    ├── 15.3 thesis 자동 정제
    └── 15.4 GP↔창업가 매칭 추천
```

---

## 2. GP 워크스페이스 (v0.3 강화)

### 2.1 GP 자격·트랙 프로필 (v0.3 — K-AC 실연동)
- **K-AC 협회 API 실 동기화** (3초 SLA)
- 자격 만료 90일 전 알림 + 갱신 마법사 (협회 fee 자동 계산)
- 트랙 프로필 (v0.2 동일)
- 시나리오 자가 분류 (v0.2 동일)
- 외부 GP 영입 흐름 (Founder-GP 시나리오 우선) — admin이 초대 링크 생성 → GP가 자기 LP 풀 import

### 2.2 내 펀드들 (v0.2 동일)

### 2.3 내 LP 풀 CRM (v0.2 동일)

### 2.4 매물 인박스 + AI 매칭 (v0.3 — LLM embedding)
- 도메인 매칭 (v0.2 동일)
- **GP↔창업가 자동 매칭 점수** (Claude Opus thesis embedding)
- **LLM DD 노트 실 호출** (30초 SLA, expand 시)
- LLM 호출 history 표시 (이전 DD 노트 비교)
- LLM 모델 선택 (Claude Opus 1차, GPT-4o backup)
- pass 이유 댓글 → thesis Markdown 자동 업데이트 제안

### 2.5 캐리·보수 정산 (v0.2 동일)

### 2.6 평점·NPS (v0.2 동일)

### 2.7 시나리오 워크플로우 (v0.2 동일)

### 2.8 LP 행동 분석 (v0.3 NEW)
- 다음 펀드 약정 likelihood 예측 (0~100 점수)
- 과거 약정·NPS·열람 패턴 기반
- 휴면 LP 자동 detection + reminder 예정 표시
- LP별 LTV 추정

---

## 3. 매물 큐레이션 (Admin scope, v0.3)

### 3.3 AI GP 매칭 추천 (v0.3 NEW)
- 신규 매물 등재 시 자동 매칭 추천 3~5 GP
- thesis embedding + 도메인 + 체크사이즈 + 이력 N-gram
- relevance score 0~100
- Admin이 매칭 결과 검토 후 GP 배정 (수동 override 가능)

(3.1·3.2·3.4 v0.2 동일)

---

## 4. 펀드 결성·운영 (v0.3 핵심 강화)

### 4.1 9-step 결성 위저드 (v0.3 — 통합)
v0.2의 결성 위저드를 **결성→KVIC e-제출**까지 9-step single flow로 통합.

| Step | 내용 | v0.2 변경 |
|---|---|---|
| 1 | 펀드 기본 정보 | 동일 |
| 2 | 펀드 타입 (Blind/Per-Deal/Hybrid) | 동일 |
| 3 | **정관·약정·보수약정·투자방침서 자동 생성** (LLM + 템플릿) | **NEW** |
| 4 | LP 모집 3채널 | 동일 |
| 5 | 49인 카운터 + 청약권유 LLM 검수 | 동일 |
| 6 | **e-서명 일괄 (모두싸인 prod)** | **NEW** (stub→real) |
| 7 | 출자 일괄 (오픈뱅킹·Toss·수기) | 동일 |
| 8 | **KVIC 정식 e-제출** (e-나라도움 OAuth) | **NEW** (mock→real) |
| 9 | 결성 완료 + 출자확인서 자동 발급 | 동일 |

- 완주율 ≥80% 목표
- 각 Step 진입 시 estimated time 표시
- Step 실패 시 manual fallback 경로

### 4.2~4.7 (v0.2 동일)

### 4.8 Secondary 거래 운영 (v0.3 NEW)
- 3년 lock-up 만료 LP의 양도 신청 list
- 가격 결정 (지분 평가 시뮬레이터 + GP 동의 필수)
- 양도 동의·KVIC 신고·세무 자료 자동
- 양수자 사전 검증 (자기 펀드 LP 풀 우선, K-AC LP 풀 외)
- 거래 수수료 0.5% × 2 (양도·양수)
- 거래 history audit (7년)

---

## 5. 회계·정산 (v0.3 — 외주 풀)

### 5.1~5.6 (v0.2 동일)

### 5.7 세무 외주 marketplace (v0.3 NEW)
- 조합 회계 전문 외주 3~5인 풀
- Admin이 GP·펀드별로 외주 위임 (분기 결산 / 종합소득세 / 양도소득 / 부가세)
- 외주 담당자 NDA 자동 + 데이터 접근 격리
- 외주 fee 자동 청구 (위임 GP 부담)
- 외주 결과 4-eyes review (외주 → Admin 검수 → 발송)

---

## 6. 법무 (v0.3 — 자동 검증)

### 6.1·6.2 (v0.2 동일)

### 6.3 자본시장법 자동 검증 (v0.3 NEW)
- 펀드 결성 위저드 진행 시 실시간 검증:
  - 사모 49인 한도 / 6개월 합산
  - 청약권유 키워드 (수익 보장·확정 등)
  - 단일 창구 GP 원칙 (LP가 창업가 직접 연락 차단)
  - 자기책임 원칙 명시
- 위반 자동 차단 + GP 알림 + audit log
- 법무 의견서 결과 약관에 통합

---

## 7. 세무 자료 발급 (v0.3 — 자동 신고)

### 7.1~7.3 (v0.2 동일)

### 7.4 조특법 16조 자동 신고 (v0.3 NEW)
- 5월 종합소득세 신고 시기 자동 알림
- LP별 출자확인서 + 조특법 16조 신고서 자동 생성
- 국세청 e-출 (LP 동의 후) 또는 수동 다운로드
- 신고 history 7년 보관

---

## 8. EXIT 지원 (v0.3 — 4채 PoC)

### 8.1~8.3 (v0.2 동일)

### 8.4 EXIT 채널 PoC 4채 (v0.3 NEW)

| 채널 | 유형 | 연동 | 담당자 |
|---|---|---|---|
| **Acquire.com** | SaaS micro-EXIT ($5만~$5M) | API or manual | Admin (Joey) |
| **Fello** | 한국 acqui-hire | manual + 담당자 매핑 | partner 1명 |
| **Thrive Capital** | M&A 한국 | manual | partner 1명 |
| **GC (Going Concern)** | 매수 in-place | manual | partner 1명 |

- 채널별 매물 등록·실사 자료 grant
- 매수자 후보 list + 매칭 score
- 실사룸 격리 (NDA·permission)

### 8.5 채널별 success rate (v0.3 NEW)
- 6개월별 우선순위 재조정 dashboard
- 평균 매각가·매칭 시간·success rate

---

## 11. 분석·KPI (v0.3 추가)

### 11.3 LLM token dashboard (v0.3 NEW)
- 모델별 (Claude Opus / GPT-4o) token usage
- 기능별 (DD 노트 / IR draft / 매칭 / thesis 정제)
- GP별 (월 한도 + 경고 임계치)
- 비용 추세 + 알림

### 11.4 외부 PoC 채널 성과 (v0.3 NEW)
- EXIT 4채·세무 외주·KVIC·모두싸인·NICE·KCB
- 채널별 status (PoC / 정식 / 폐기)
- 사용량·success rate·error rate
- 6개월 재조정 schedule

---

## 12. 감사 로그 (v0.3 — LLM 호출)

### 12.5 LLM 호출 audit (v0.3 NEW)
- input·output·model 버전·token usage·latency
- prompt injection 시도 자동 감지
- 7년 보관 + hash chain

---

## 13. 시스템 모니터링 (v0.3 — LLM 상태)

### 13.6 LLM API 상태 (v0.3 NEW)
- Claude Anthropic + GPT-4o backup 상태
- 응답 시간·rate limit·error rate
- 장애 시 fallback 경로 표시

---

## 15. AI 도구 패널 (v0.3 NEW)

전 화면 공통 sticky panel (우측 collapsible).

### 15.1 LLM DD 노트 (실시간)
- 매물 선택 시 expand → 30초 SLA 호출
- 강점·약점·질문 3축
- 모델·token·latency 표시
- 수정 history (GP가 수정한 내용 별도 저장)

### 15.2 자동 IR draft 작성
- 분기 raw data 업로드 → LLM draft 60초 SLA
- GP 검토·수정 후 LP 발송
- auto-send 차단

### 15.3 thesis 자동 정제
- pass 이유 누적 → LLM이 thesis Markdown 자동 업데이트 제안
- GP가 채택·거절·수정

### 15.4 GP↔창업가 매칭 추천
- 신규 매물 등재 시 자동 매칭 3~5명 + score
- thesis embedding + 도메인 + 체크사이즈

---

## v0.3 신규 Feature 요약 (11개 NEW)

| Feature | 위치 | 우선순위 |
|---|---|---|
| K-AC 협회 API 실연동 | 2.1 | **M** |
| GP↔창업가 LLM 매칭 | 2.4·3.3·15.4 | **M** |
| LLM DD 노트 실 호출 | 2.4·15.1 | **M** |
| 자동 IR draft 작성 | 15.2 | **M** |
| 9-step 결성 위저드 | 4.1 | **M** |
| KVIC 정식 e-제출 | 4.4 | **M** |
| Secondary 거래 운영 | 4.8 | **M** |
| 세무 외주 marketplace | 5.7 | S |
| 자본시장법 자동 검증 | 6.3 | **M** |
| 조특법 16조 자동 신고 | 7.4 | S |
| EXIT 4채 PoC | 8.4 | **M** |
| LP 행동 분석 | 2.8 | C |
| LLM token dashboard | 11.3 | S |
| 외부 PoC 성과 dashboard | 11.4 | S |
| LLM 호출 audit | 12.5 | **M** |
| LLM API 상태 | 13.6 | S |
| thesis 자동 정제 | 15.3 | C |

## v0.2 → v0.3 변경 요약

| v0.2 | v0.3 |
|---|---|
| K-AC mock 입력 | **협회 API 실연동** |
| 결성 위저드 (general) | **9-step 통합 위저드** |
| KVIC mock | **e-나라도움 OAuth 실연동** |
| 모두싸인 stub | **prod webhook** |
| LLM DD 노트 placeholder | **Claude Opus 실 호출** |
| Secondary placeholder | **실 거래 운영** |
| EXIT manual mock | **4채 PoC 통합** |
| 세무 자체 | **외주 marketplace** |
| 자본시장법 수동 | **자동 검증 + 차단** |
| GP 매칭 (도메인만) | **thesis embedding** |
| 자동 IR 미지원 | **LLM draft + GP 검토** |

## Feature Phase 분류 (v0.3)

### MVP (Phase 1 가동, 6개월 안)
2.1·2.4·2.8, 3.3, 4.1·4.4·4.8, 5.7, 6.3, 7.4, 8.4·8.5, 11.3, 12.5, 15.1·15.2·15.4

### Phase 2 (6~12개월)
11.4, 13.6, 15.3, 외부 GP 2명 추가 영입

### Phase 3 (12개월+)
글로벌 LP·다국어·창업기획자 라이선스 → v0.4
