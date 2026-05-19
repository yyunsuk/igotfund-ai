---
doc: Features — 창업가(Founder) 워크스페이스
project: igotfund-ai-solo
version: 0.3
date: 2026-05-15
---

# Features: 창업가(Founder) v0.3 — 대메뉴별 기능 명세

> **v0.3 변경**: v0.2의 진단·매물 등재·캡테이블 위에 **AI GP 매칭·AI 자동 IR draft·R2 prod·DART 연동·KIBO 실연동·EXIT 4채 PoC**를 통합. v0.2 features 모두 유지, 7개 신규 + 4개 강화.

## 사이트맵 (v0.3)

```
🚀 FOUNDER WORKSPACE
├── 0. 로그인 (OAuth)
├── 1. 진단·온보딩                  (v0.3 — AI 매칭)
│   ├── 1.1 Case 판정 (A/B/C)
│   ├── 1.2 자본·매출·인력 input
│   └── 1.3 **AI GP 자동 매칭 3~5명**  (v0.3 NEW)
├── 2. 회사 프로필                  (v0.3 — R2 prod)
│   ├── 2.1 회사 정보·팀
│   ├── 2.2 **R2 데이터룸 prod**     (v0.3 변경)
│   ├── 2.3 권한 그룹 3종
│   └── 2.4 **DART 등기부 자동 import** (v0.3 NEW)
├── 3. 매물 등재
│   ├── 3.1 매물 정보
│   ├── 3.2 1분 데모 임베드
│   ├── 3.3 IR pitch deck
│   ├── 3.4 자동 진단 결과
│   └── 3.5 매칭 GP 우선 노출          (v0.3 강화)
├── 4. GP 매칭·협상
│   ├── 4.1 매칭 GP list (Match score)
│   ├── 4.2 협상룸 (DM)
│   ├── 4.3 Term Sheet
│   └── 4.4 매칭 history
├── 5. 법인 설립 위저드 (Case B/C)
├── 6. 자본금 증자 + 벤처 인증
│   ├── 6.1 자본금 증자 위저드
│   ├── 6.2 등기 자동
│   └── 6.3 **KIBO 벤처 인증 자동 신청** (v0.3 변경)
├── 7. 캡테이블
│   ├── 7.1 시각화
│   ├── 7.2 **DART 등기부 자동 sync** (v0.3)
│   └── 7.3 Dilution 시뮬
├── 8. RBI 분배
├── 9. **분기 IR**                  (v0.3 — AI 자동 draft)
│   ├── 9.1 분기 raw data 업로드
│   ├── 9.2 **AI 자동 IR draft 작성** (v0.3 NEW)
│   ├── 9.3 GP 검토 (창업가는 발송 후 read only)
│   └── 9.4 LP 코멘트 수신 (GP 경유 응답)
├── 10. **EXIT 4채 PoC**            (v0.3 NEW)
│   ├── 10.1 4채 매수자 매칭
│   ├── 10.2 채널별 실사룸
│   └── 10.3 GP 협상 주도
├── 11. 정산·세무
│   ├── 11.1 사업소득·법인세 분기
│   ├── 11.2 Case별 자동 분기
│   └── 11.3 세금계산서 자동
├── 12. GP 채널 (DM)
└── 13. 설정
```

---

## 1. 진단·온보딩 (v0.3 — AI 매칭)

### 1.3 AI GP 자동 매칭 3~5명 (v0.3 NEW)
- Case 판정 + 도메인 + 자본 + 필요 자금 → thesis embedding
- Claude Opus 5초 SLA
- 추천 GP 3~5명 + relevance score (0~100)
- GP 카드: 이름·트랙·NPS·평균 체크사이즈·응답 SLA
- "GP에게 매칭 요청 보내기" CTA (협상룸 자동 생성)

---

## 2. 회사 프로필 (v0.3)

### 2.2 R2 데이터룸 prod 모드 (v0.3 변경)
- 25MB stream 업로드 (메모리 spike 회피)
- 카테고리: financial / legal / product / team / governance
- 권한 그룹 3종 (GP full / 자기 펀드 LP shared / 외부 LP anonymized)
- 업로드 history audit
- 자동 versioning (v1.0·v1.1·...)

### 2.4 DART 등기부 자동 import (v0.3 NEW)
- 법인 등록번호 입력 → DART API 등기부 자동 가져오기
- 자본금·주주 변경·이사 변경 24시간 주기 자동 동기화
- 캡테이블에 자동 반영 (7.2)

---

## 6. 자본금 증자 + 벤처 인증 (v0.3)

### 6.3 KIBO 벤처 인증 자동 신청 (v0.3 변경)
- v0.2 mock → 실 KIBO API
- 신청서 자동 작성 (R2 데이터룸 첨부 자동)
- 신청 결과 자동 수신 (평균 30일)
- 인증서 자동 dataroom 첨부
- 신청 실패 시 사유 + 보완 가이드

---

## 7. 캡테이블 (v0.3)

### 7.2 DART 등기부 자동 sync (v0.3)
- 24시간 주기 자동 + 수동 트리거
- 변경 감지 시 알림
- 변경 history audit

---

## 9. 분기 IR (v0.3 — AI 자동 draft)

### 9.1 분기 raw data 업로드
- KPI·매출·이벤트·고객 list·CAC·Churn·ARR raw
- 안전 입력 (LP 직접 노출 X)

### 9.2 AI 자동 IR draft 작성 (v0.3 NEW)
- 분기 raw + 매물 thesis + 과거 IR → LLM draft (Claude Opus 60초)
- 강점·약점·다음 분기 plan 3축
- GP-facing draft (창업가는 read only)
- 자동 발송 차단 (GP가 검토·수정·발송)

### 9.3 GP 검토 (창업가 시점)
- draft 전송 상태 표시 ("정한울 GP가 검토 중")
- GP가 발송 후 LP 발송 결과 표시
- 창업가는 LP에게 직접 발송 X

### 9.4 LP 코멘트 수신 (창업가)
- LP Q&A 수신 (read only)
- 응답은 GP 경유만
- GP가 raw data 추가 요청 시 알림

---

## 10. EXIT 4채 PoC (v0.3 NEW)

### 10.1 4채 매수자 매칭
| 채널 | 유형 | 자동 매칭 |
|---|---|---|
| Acquire.com | SaaS micro-EXIT | API 자동 검색 |
| Fello | 한국 acqui-hire | manual + partner |
| Thrive | M&A 한국 | partner 1명 |
| GC | Going Concern 매수 | partner 1명 |

- 매물 성격에 따라 채널 우선순위 자동
- 매수자 후보 list + Match score

### 10.2 채널별 실사룸
- NDA 자동 체결 (모두싸인 prod)
- 데이터룸 권한 grant (외부 매수자 전용)
- 격리 access (다른 매수자 X)

### 10.3 GP 협상 주도
- 창업가는 매수자와 직접 소통 X
- GP가 매수자와 협상룸에서 소통
- 창업가는 GP 통해서만 매수자 정보 수신

---

## v0.3 신규 Feature 요약 (7개 NEW)

| Feature | 위치 | 우선순위 |
|---|---|---|
| AI GP 자동 매칭 | 1.3 | **M** |
| R2 데이터룸 prod | 2.2 | **M** |
| DART 등기부 자동 import | 2.4·7.2 | **M** |
| KIBO 벤처 인증 자동 신청 | 6.3 | **M** |
| AI 자동 IR draft 작성 | 9.2 | **M** |
| EXIT 4채 매수자 매칭 | 10.1 | **M** |
| 채널별 실사룸 (격리) | 10.2 | S |

## v0.2 → v0.3 변경 요약

| v0.2 | v0.3 |
|---|---|
| GP 매칭 (정적) | **AI thesis embedding 매칭** |
| R2 mock (ENV 미설정) | **prod stream 업로드** |
| 등기부 수기 | **DART 자동 sync** |
| KIBO mock | **실 API** |
| IR 수동 작성 | **LLM draft → GP 검토** |
| EXIT manual | **4채 PoC + 자동 매수자** |

## Feature Phase 분류 (v0.3)

### MVP (Phase 1, 6개월)
1.3, 2.2·2.4, 6.3, 7.2, 9.2·9.3·9.4, 10.1·10.2·10.3

### Phase 2 (6~12개월)
10.2 매수자 풀 확장 (5채로)

### Phase 3+ (v0.4)
다국어·외국 법인·자동 사업계획서·marketing 자동
