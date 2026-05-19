# PRD Index — igotfund-ai-solo  (v0.3)

> **v0.3 변경 요약 (2026-05-15)**
> v0.2가 정의한 GP-First 아키텍처 + Blind Pool + 단일 창구 + Try Before Invest 위에서,
> **첫 펀드 결성·LP 모집·매물 sourcing을 실제로 돌리기 위한 5개 신규 영역**을 묶었다.
>
> 핵심 변화: ① **실데이터 온보딩**(K-AC·외부 GP·법무 의견서) ② **Secondary 실거래** ③ **외부 통합 PoC** ④ **AI 추천 강화** ⑤ **조합 온라인 설립 위저드 완성**

---

## v0.2 → v0.3 변화 한 눈 (재조립이 아닌 점진적 강화)

| 축 | v0.2 (MVP) | v0.3 (Phase 1 가동) |
|---|---|---|
| GP 자격 | 가설·수기 입력 | **K-AC 협회 API 연동** + Joey 본인 등록 데이터 반영 |
| LP K-AC | 5단계 신청 wizard (placeholder) | **실 K-AC 협회 발송** + 자동 갱신 캘린더 |
| 외부 GP | 본인 1명 가정 | **외부 GP 1명 실제 온보딩 워크플로우** (Founder-GP 시나리오 검증) |
| Secondary | I13 placeholder 카드만 | **LP-LP 지분 양도** 실 거래 + 가격 결정 + KVIC 신고 |
| EXIT 채널 | manual mock | **Acquire.com / Fello / Thrive / GC 4채 PoC API + manual matching** |
| KVIC | UI mock | **정식 e-제출 연동** (e-나라도움·KVIC OAuth) |
| 세무 외주 | 가설만 | **세무사·회계사 풀 marketplace** (Admin에서 위임) |
| GP↔창업가 매칭 | 정적 (도메인만 비교) | **LLM 기반 3~5명 자동 매칭** (thesis·도메인·체크사이즈·이력 N-gram) |
| LLM DD 노트 | placeholder 텍스트 | **실 LLM 호출** (Claude Opus) + 강점·약점·질문 자동 생성 |
| 자동 IR 작성 | 미지원 | **창업가 raw data → GP 작성 보조 draft** (LLM) |
| 조합 설립 | A3 결성 위저드 일부 | **조합 정관·약정·LP 모집·등기·KVIC**까지 단일 위저드 (2024.1 합법화 활용) |

---

## v0.3 5가지 신규 영역 (사용자 합의)

### A. 운영 진입 — 실데이터 (Phase 1 실행 인프라)

- **Joey K-AC 자격 등록 결과** 반영 → admin A0 워크플로우의 mock → real
- **외부 GP 1명 실제 온보딩** (Founder-GP S6 우선) — 자기 LP 풀·EXIT 동료 import
- **법무 의견서 결과** → 자본시장법·집합투자업·단일 창구 GP 해석 명문화
- **Joey 외 첫 LP 5명** KYC·증빙 자동화 흐름

### B. Secondary 실구현 (v0.2 placeholder → 실 거래)

- LP-LP 펀드 지분 양도 (3년 lock-up 만료분만)
- **가격 결정** 메커니즘 (지분 평가 시뮬레이터 + 양도 합의 거래)
- 양도 동의·KVIC 신고·세무 자료 자동
- 거래 수수료 모델 (양도자·양수자 각 0.5%)
- 양수자 KYC 사전 검증 (자기 펀드 LP 풀 우선)

### C. 외부 통합 PoC

- **EXIT 채널 4채**:
  - Acquire.com (SaaS micro-EXIT, $5만~$5M) — API 연동 또는 manual matching
  - Fello (한국 acqui-hire 채널) — manual
  - Thrive Capital (M&A 한국) — partner 1명 manual
  - GC (Going Concern 매수) — partner 1명 manual
- **KVIC 정식 e-제출** (현재 mock → 실 OAuth + API)
- **세무사·회계사 풀** (조합 회계 전문 외주 3~5인 marketplace, admin에서 위임)
- **모두싸인 webhook 수신** (현재 stub → prod 모드)
- **NICE/KCB AML 스코어링** (현재 mock → 실 호출)

### D. AI 추천 강화

- **GP↔창업가 자동 매칭**: thesis Markdown + 도메인 + 체크사이즈 + 이력 임베딩 (Claude/OpenAI) → 3~5명 추천 with relevance score
- **LLM DD 노트 실 호출**: 매물 페이지 expand 시 Claude Opus로 강점/약점/질문 30초 생성
- **자동 IR 작성 보조**: 창업가가 분기 raw data 업로드 → LLM이 GP-facing draft 작성 → GP 검토·수정 후 LP 발송
- **GP thesis 자동 정제**: GP가 매물 pass 시 이유 댓글 → LLM이 collated → GP thesis Markdown 자동 업데이트 제안
- **LP 행동 분석**: 다음 펀드 약정 likelihood 예측 (과거 약정·NPS·열람 패턴)

### E. 조합 온라인 설립 위저드 완성 (R1 완전 활용)

2024.1 온라인 결성 합법화의 잠재력을 v0.2는 일부만 구현했음. v0.3에서 **GP가 새 펀드 결성 클릭 → 2주 내 KVIC 등록 완료**까지 단일 위저드.

- **Step 1**: 펀드 기본 정보 (이름·도메인·thesis·사이즈·기간·보수·캐리)
- **Step 2**: 펀드 타입 선택 (Blind Pool / Per-Deal / Hybrid)
- **Step 3**: 정관·약정서·보수약정서·투자방침서 **자동 생성** (LLM + 템플릿 hybrid)
- **Step 4**: LP 모집 (자기 풀 + 플랫폼 매칭 + 외부 초대)
- **Step 5**: 49인 카운터 실시간 + 청약권유 LLM 검수
- **Step 6**: e-서명 일괄 (모두싸인 webhook)
- **Step 7**: 출자 일괄 (오픈뱅킹 + Toss + 수기 확인)
- **Step 8**: **KVIC 정식 e-제출** (자동) + 등기 가속
- **Step 9**: 결성 완료 → 매물 sourcing 자동 시작

---

## 게임의 룰 (v0.2 R1~R4 + v0.3 R5~R6)

| # | 룰 | 의미 |
|---|---|---|
| **R1** | 온라인 결성 합법 (2024.1) | v0.2 가설 → v0.3 **9-step 위저드 완성** |
| **R2** | AI 서비스 즉시 체험 | v0.2 mock → v0.3 **실 LLM 호출** |
| **R3** | GP가 단일 창구 (창업가 보호) | v0.2 UI 강제 → v0.3 **법무 의견서 명문화** |
| **R4** | LP 본질 = 좋은 GP + 소득공제 | v0.2 wizard → v0.3 **K-AC 협회 실연동** |
| **R5 (NEW)** | Secondary는 LP 출구 시그널 | 3년 lock 만료분 양도 = LP 신뢰 retention 무기 |
| **R6 (NEW)** | 외부 채널 PoC = 매출 leverage | EXIT·세무·KVIC를 단일 OS에 묶으면 LP·GP·창업가 모두 lock-in |

---

## 페르소나 우선순위 (v0.2 동일 유지)

```
🥇 GP        — 1순위. v0.3은 실 외부 GP 1명 온보딩까지 검증
🥈 LP        — Secondary로 retention 강화. K-AC 협회 실 연동
🥉 창업가    — AI 자동 IR로 운영 시간 추가 단축
```

## 3-Track 비히클 (v0.2 동일)

| Track | 사이즈 | 모델 | v0.3 변화 |
|---|---|---|---|
| **A. Domain Blind Pool** | 5~30억 | GP가 분산투자 | 9-step 위저드로 결성 8주→2주 |
| **B. Per-Deal SPV** | 1~5억 | 1매물 1조합 | Secondary 양도 가능 (v0.3 NEW) |
| **C. Hybrid (Core + Side)** | 10억+ | Core + Side SPV | Side SPV도 Secondary 대상 |

## 7가지 GP 시나리오 (v0.2 동일)

S1~S7 모두 v0.2 그대로. v0.3 추가:
- **S6 Founder-GP** = v0.3 첫 외부 GP 영입 우선 채널
- **S2 Theme Fund** = LLM thesis 자동 정제 우선 수혜

---

## 설계 철학 (v0.2 + v0.3 추가)

### 1. GP-First Architecture (v0.2 계승)
변하지 않음. v0.3은 GP의 운영 시간 60시간 → **40시간**(추가 30% 단축, AI 자동 IR + 자동 매칭 + 정규 9-step 위저드).

### 2. AI는 도구, GP가 의사결정자 (v0.3 NEW)
- LLM DD 노트는 GP screening 시간을 5분 → 30초로 줄이지만, 투자 결정 = GP
- 자동 IR draft는 GP가 30초 검토 후 발송 (auto-send X)
- LP↔GP 매칭 추천은 score 표시, 최종 청약권유 발송 = GP 결정

### 3. 외부 채널은 PoC, 단계적 통합 (v0.3 NEW)
- 4채 EXIT 채널 중 PoC 1~2개만 실 API
- 나머지는 manual matching + 담당자 매핑
- 6개월 후 사용량 기반 우선순위 재조정

### 4. Secondary는 LP 출구 + retention (v0.3 NEW)
- 3년 lock-up 만료 LP가 secondary로 일부 회수 가능 → 다음 펀드 약정 재투입 유도
- 양수자는 K-AC LP 풀에서만 (외부 익명 LP 차단)

### 5. 컴플라이언스 자동화 = 거래 차단 가능 (v0.3 강화)
- 49인 한도 도달 시 신규 청약 UI 차단 (v0.2 동일)
- v0.3 추가: 자본시장법 자동 검증 fail 시 펀드 결성 위저드 진행 차단
- 조특법 16조 자동 신고 (5월 종합소득세 신고 시기)

---

## 벤치마크 통합 (v0.2 + v0.3 추가)

| 영역 | 벤치마크 | v0.3 통합 |
|---|---|---|
| 펀드 운영 SaaS | Carta Fund Admin | 9-step 위저드 reference (v0.3) |
| AI DD | 21.co · Harmonic | LLM DD 노트 prompt 설계 (v0.3) |
| Secondary 거래 | Forge · Hiive (US 비상장 secondary) | 가격 결정 메커니즘 reference (v0.3) |
| EXIT 채널 | **Acquire.com · Fello · Thrive · GC** | 4채 PoC (v0.3) |
| 세무 외주 | 자비스 · 삼쩜삼 | 세무사 풀 marketplace (v0.3) |
| AI 매칭 | LinkedIn · Crunchbase | thesis-fit embedding (v0.3) |
| KVIC 연동 | e-나라도움 OAuth | 정식 e-제출 (v0.3) |
| AML | Sumsub · Persona · NICE · KCB | 실 API 호출 (v0.3) |

(v0.2 벤치마크 11개는 README v0.2 참조, 모두 계승)

---

## 디렉토리 구조 (v0.2 동일)

```
docs/prd/
├── README.md                       # (이 파일, v0.3)
├── founder/                        # 창업가 (3순위)
│   ├── prd.md
│   ├── features.md
│   └── wireframes.md
├── investor/                       # 투자자(LP) (2순위)
│   ├── prd.md
│   ├── features.md
│   └── wireframes.md
└── admin/                          # 관리자/GP 콘솔 (1순위)
    ├── prd.md
    ├── features.md
    └── wireframes.md

docs/prd-v0.2/                      # v0.2 archive
docs/prd-v0.1/                      # v0.1 archive
```

---

## North Star (v0.3 — Phase 1 진입)

**활성 GP 수 × 평균 GP당 AUM** (v0.2 동일)

| KPI | v0.2 Y1 | **v0.3 Y1 (Phase 1 가동 6개월)** |
|---|---|---|
| 활성 GP | 3명 (Joey+2) | **2명 (Joey + 외부 GP 1)** |
| 결성 펀드 | 1.5개/GP | **2개 (Blind Pool 1 + Per-Deal 1)** |
| 첫 펀드 AUM | 5억 | **10억** (LP 20명 평균 5천만) |
| 매물 등재 | 50건 | **30건** (Joey + 외부 GP 합산) |
| LP 활성 | 100명 | **20명** (실 K-AC 인증 LP) |
| 첫 펀드 결성 시간 | 4주 | **2주** (9-step 위저드 실증) |
| Secondary 거래 | 0건 | **1~3건** (v0.3 PoC) |
| EXIT PoC | 0 | **1~2채 (Acquire / Fello)** 1건 이상 매칭 |

## 비기능 요구사항 (v0.2 + v0.3 추가)

| 카테고리 | 요구 | v0.3 추가 |
|---|---|---|
| 보안 | SOC2 Type II 준비, AES-256, TLS 1.3 | LLM API key 격리, prompt injection 방어 |
| 컴플라이언스 | 개인정보·자본시장·전자금융·신용정보법 | **자본시장법 자동 검증** (FR-A-24) |
| 감사 | immutable log·7년 보관·hash chain | LLM 호출 history 별도 로그 (인풋·아웃풋·model 버전) |
| 성능 | LCP < 2.5s | **LLM DD 노트 30초 SLA** + 비동기 generation 안내 UI |
| 가용성 | 99.9% SLA | LLM API 장애 시 cache fallback + manual override |
| 데이터 | Prisma + PostgreSQL | **vector 검색** (pgvector) for GP↔창업가 매칭 |
| AI | (신규) | Claude Opus 1차, GPT-4o backup. token usage 분석 dashboard |

---

## Out of Scope (v0.3에서 제외)

- **글로벌 LP·외화·다국어** → v0.4 (Phase 4)
- **창업기획자 라이선스 신청** → v0.4 (Phase 4)
- **벤처투자조합 정식 출시** → v0.4
- **LP 커뮤니티 voting governance** → v0.5+
- **Crypto·STO 토큰화 펀드** → 무한정 보류

---

*v0.3 작성일: 2026-05-15*
*전제: v0.2 PRD 모두 구현 완료(MVP 코드 베이스). Phase 1(첫 펀드 2개·LP 20명·AUM 10억) 가동 직전.*
*다음 갱신: v0.3 6개월 가동 결과 + 외부 GP 2명 추가 영입 후 v0.4*
