# PRD Index — igotfund-ai-solo  (v0.2)

> **v0.2 변경 요약 (2026-05-14)**
> R8 파티모드 논의 결과로 **운영 모델·페르소나 우선순위·매물 흐름**을 전면 재정의.
> 핵심 변화: ① **GP가 1순위 사용자** ② **Blind Pool 주력** ③ **단일 창구 GP 시스템 강제** ④ **Try Before Invest 모듈**

---

## 게임의 4가지 새 룰 (재조립 전제)

| # | 룰 | 의미 |
|---|---|---|
| **R1** | 온라인 결성 합법 (2024.1) | 펀드 결성 4주 → 2주, GP가 펀드 여러 개 동시 운영 가능 |
| **R2** | AI 서비스 즉시 체험 | 1분 데모로 매물 평가, DD 부담 90% ↓ |
| **R3** | GP가 단일 창구 (창업가 보호) | LP가 직접 창업가 연락 X → 시스템 강제 |
| **R4** | LP 본질 = 좋은 GP + 소득공제 | LP는 운용 의사결정 욕구 X, 신뢰할 GP만 있으면 됨 |

## 페르소나 우선순위 (v0.2)

```
🥇 GP        — 플랫폼의 1순위 사용자. GP가 잘 되면 모두 잘 된다
🥈 LP        — GP의 큐레이션을 신뢰. 환급·캐시·증빙 자동화 욕구
🥉 창업가    — GP만 보고 사업 집중. LP 49명 응대 절대 X
```

기존 v0.1 (LP·창업가 1·2, GP 사이드) → v0.2 (GP 1, LP·창업가는 GP 위에 얹힌 워크스페이스)

## 3-Track 비히클 (v0.2 핵심)

| Track | 사이즈 | 모델 | 비중 |
|---|---|---|---|
| **A. Domain Blind Pool** | 5~30억 | GP가 8~15개 분산투자, LP는 분기 보고 수신 | **🥇 70%** |
| **B. Per-Deal SPV** | 1~5억 | 1매물 1조합 (작은 club, 친밀 LP) | 🥈 20% |
| **C. Hybrid (Core + Side)** | 10억+ | Core Blind Pool + 큰 매물 Side SPV | 🥉 10% |

v0.1은 Track B만 가정했었음 (AngelList 한국화). v0.2는 Track A를 주력으로 재설계.

## 7가지 GP 시나리오 (v0.2 신규)

| # | GP 페르소나 | LP 출처 |
|---|---|---|
| **S1** | ETF 매니저형 (트랙레코드 보유) | 반복 LP 풀 |
| **S2** | Theme Fund (도메인 전문가) | thesis 동조 LP 신규 모집 |
| **S3** | Solo Capitalist (전업 GP) | 본인 네트워크 |
| **S4** | Co-GP (역할 분담 2~3인) | 합산 네트워크 |
| **S5** | Anchor LP 모델 | 큰 LP가 작은 LP 데려옴 |
| **S6** | Founder-GP (EXIT한 창업자) | EXIT 동료·임원 |
| **S7** | Domain Expert GP (의사·변호사·박사) | 동종 전문직 풀 |

플랫폼은 7개 시나리오 모두 지원해야 한다.

## 설계 철학 (v0.2)

### 1. GP-First Architecture
모든 화면·플로우·자동화의 1순위 사용자는 GP. GP의 페인이 풀리면 LP·창업가 자동 follow.

### 2. "Persuasion Through Usage" (v0.1 계승)
- GP: 펀드 결성 위저드 → 2주 만에 KVIC 등록 완료 — "이게 진짜 되네"
- LP: 약정 직후 → 환급 캘린더·체험 카드 즉시 노출 — "이거 안 하면 손해"
- 창업가: GP 매칭 직후 → IR·미팅·분기보고 자동 — "사업만 하면 되네"

### 3. AI 매물 = 즉시 검증 가능 (R2 활용)
- 매물 페이지에 **1분 데모 임베드** + **LLM DD 노트**
- GP의 deal flow 처리량 10x (분기 50~100건 screening)
- LP는 펀드 약정 후 '체험 카드'로 투자처 직접 사용

### 4. 단일 창구 GP 강제 (R3)
- LP가 창업가 직접 연락 불가 (UI에 연락처 노출 X)
- 모든 Q&A는 GP 경유
- 분기 IR은 GP가 작성 (창업가가 raw 데이터만 제공)
- 미팅 신청은 GP 승인 (창업가 시간 보호)

### 5. 펀드 단위 가치 사슬
```
[매물 풀] ← GP가 sourcing
   ↓
[GP 마켓플레이스] ← LP가 GP·thesis 선택
   ↓
[펀드 결성] ← 온라인 2주
   ↓
[GP가 분산투자] ← 분기 8~15개
   ↓
[분기 보고 + 분배]
   ↓
[EXIT 또는 RBI 만기]
```

LP는 펀드 단위로 약정, 매물 단위 청약은 Side SPV에서만.

## 벤치마크 통합 (v0.2 재매핑)

| 영역 | 벤치마크 | v0.2 통합 |
|---|---|---|
| 펀드 운영 SaaS | **Carta Fund Admin** | GP의 운영 backbone (1순위) |
| Blind Pool LP | **Tinyseed / Calm Company** | 분기 보고·LP voting |
| Per-Deal SPV | AngelList Syndicates | Side SPV 옵션 |
| Cap Table | Carta | 캡테이블 표준 |
| 마이크로 EXIT | Acquire.com / Fello | Tier 2 EXIT 채널 |
| 한국 조합 결성 | 엔젤리그 | 결성 위저드 reference |
| RBI | Earnest / Tinyseed / Pipe | 매출쉐어 옵션 |
| KYC/AML | Sumsub / Persona | LP 신원확인 |
| e-서명 | 모두싸인 | 한국 효력 |
| 결제 | Toss / 오픈뱅킹 | 출자·분배 |
| 매물 데모 | Iframe + Video | Try Before Invest 신규 |

## 디렉토리 구조

```
docs/prd/
├── README.md                       # (이 파일, v0.2)
├── founder/                        # 창업가 (3순위) — GP와만 대화
│   ├── prd.md
│   ├── features.md
│   └── wireframes.md
├── investor/                       # 투자자(LP) (2순위) — 펀드 약정
│   ├── prd.md
│   ├── features.md
│   └── wireframes.md
└── admin/                          # 관리자/GP 콘솔 (1순위) — 플랫폼의 핵심
    ├── prd.md
    ├── features.md
    └── wireframes.md
```

## North Star (v0.2)

**활성 GP 수 × 평균 GP당 AUM**

| KPI | Y1 | Y3 |
|---|---|---|
| 활성 GP | 1~3명 | 30명 |
| GP당 평균 펀드 | 1.5개 | 3개 |
| GP당 평균 AUM | 5억 | 30억 |
| 총 AUM | 10억 | 900억 |
| 매물 등재 | 50건 | 1,000건 |
| LP 활성 | 100명 | 5,000명 |
| 평균 펀드 결성 | 4주 | 2주 |

## 비기능 요구사항 (Cross-cutting)

| 카테고리 | 요구 |
|---|---|
| 보안 | SOC2 Type II 준비, AES-256, TLS 1.3 |
| 컴플라이언스 | 개인정보보호법·자본시장법·전자금융·신용정보법 |
| 감사 | immutable log·7년 보관·hash chain |
| 성능 | LCP < 2.5s, 컴플라이언스 카운터 < 100ms |
| 가용성 | 99.9% SLA, 다중 AZ, RTO 1h / RPO 15min |
| 국제화 | i18n ready (Phase 4 글로벌) |

---

*v0.2 작성일: 2026-05-14*
*다음 갱신: 법무 의견서 + 첫 GP 등록 + 첫 펀드 결성 후 v0.3*
