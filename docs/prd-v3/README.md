# PRD v3 — 기능 깊이 완성 로드맵 (mock → real)

> **버전**: v3.0 · **작성일**: 2026-05-18 · **상태**: draft
> **범위**: v2가 정보구조(IA)를 고쳤다면, **v3는 "겉은 있고 속이 mock인" 기능의 깊이를 채운다.**
> v0.3 기능 명세(`docs/prd/`)가 *무엇을* 정의하고, 본 v3가 *어떤 순서·기준으로* 구현할지를 정한다.

---

## 1. 배경 — 현황 정정

초기 감사(v1)는 코드베이스를 "PRD 대비 ~30% 구현, 다수 페이지 WIP"로 평가했으나, **이후 직접 검증에서 과소평가로 확인**됐다.

| 감사 v1 주장 | 실제 (검증됨) |
|---|---|
| `/investor/commitments` 빈 페이지·약정 폼 없음 | **완전 구현** — 약정 생성·e-서명·입금·취소 모두 실 Prisma mutation |
| `/founder/messages`·`/admin/dm` WIP·404 | **완전 구현** — `_shared/dm` 공유 컴포넌트로 실 DM |
| 진단 결과 저장 안 됨 | **저장됨** — `saveDiagnose`가 `founderCase`·`Deal` 영속화 |

→ 페이지·라우팅·DB 계층은 **거의 완성**. 진짜 격차는 **"외부 연동·AI·계산 로직의 깊이"** 다.

### 1.1 정확한 구현 상태 (v3 기준선)

| 영역 | 상태 | 근거 |
|---|---|---|
| 3개 모드 페이지·네비게이션·온보딩 IA | ✅ 완료 (v2) | `docs/prd-v2/` |
| 약정·DM·진단·매물 허브·캡테이블·시뮬레이터 등 핵심 흐름 | ✅ 실 DB 동작 | 검증 완료 |
| **AI/LLM** (DD노트·자동 IR·GP매칭) | ❌ **미연동** — AI SDK 자체가 없음 | `package.json`에 anthropic/openai 부재 |
| e-서명 (모두싸인) | 🟡 실 드라이버 존재, **env-gated** (`ESIGN_PROVIDER=stub` 기본) | `src/lib/esign/index.ts` |
| R2 데이터룸 스토리지 | 🟡 실 구현 존재, **env-gated** (`storage.isConfigured`) | `src/lib/storage` |
| 펀드 결성 위저드 | 🟡 **7-step** (PRD는 9-step — 정관 자동생성·e-서명 step 부재) | `_steps/Step1~7` |
| KVIC e-제출 | ❌ mock | `Step6Kvic.tsx` |
| NICE/KCB AML·K-AC 협회 | ❌ mock | — |
| 포트폴리오 NAV·MOIC·IRR | 🟡 UI 있음, 실 계산 로직 부재 | `portfolio/_components` |
| Secondary 실거래 | 🟡 UI 있음, 거래 로직 부재 | `secondary/` |

범례: ✅ 완료 · 🟡 부분(겉은 있고 속 mock/gated) · ❌ 미구현

---

## 2. 우선순위 원칙

각 작업 항목을 **영향도 × 의존성 × 리스크**로 평가해 Phase에 배치한다.

1. **사용자 가치가 큰 차별점 먼저** — "AI 1인 창업자 OS"의 핵심은 AI 자동화. 이게 mock이면 제품 가설 자체가 검증 안 됨.
2. **의존성 역순** — AI 클라이언트 인프라(SDK·audit·캐싱)가 모든 AI 기능의 선행 조건.
3. **env-gated는 ops 작업, 코드 작업 아님** — e-서명·R2는 자격증명만 넣으면 동작 → 별도 Phase로 분리, 코드 우선순위 낮음.
4. **외부 API 미공개 리스크 흡수** — KVIC·K-AC·NICE는 어댑터 인터페이스 + mock fallback로 설계해 실 API 없이도 진행.
5. **계산 로직은 외부 의존 없음 = 안전한 병렬 작업** — NAV·IRR·Secondary 가격은 언제든 가능.

---

## 3. Phase 로드맵

```
P0 ─ IA 재구조화 + 확인된 결함 수정 ............ ✅ 완료 (v2 + 본 세션)
P1 ─ AI 자동화 깊이 (LLM) ...................... ✅ 완료 (V3-1~V3-4)
P2 ─ 펀드 결성 완주 (9-step 위저드·컴플라이언스) . ✅ 완료 (V3-5~V3-7)
P3 ─ 운용·정산 계산 로직 (NAV·IRR·Secondary) ... ✅ 완료 (V3-8~V3-10)
P4 ─ 외부 통합 (모두싸인·R2·AML 코드 실 구현) .... ✅ 완료 (V3-11~V3-13)
```

---

## 4. Phase별 상세 + 수용 기준

각 항목은 ID(`V3-n`) · 작업 · 수용 기준(AC)을 갖는다. 검증 루프는 AC를 기준으로 대조한다.

### ✅ Phase P0 — 완료

| ID | 작업 | 상태 |
|---|---|---|
| V3-0a | 3개 모드 IA 워크플로우 단계 재구조화 | ✅ ([prd-v2](../prd-v2/README.md)) |
| V3-0b | 멀티아이템 온보딩 (`RepeatableField`·`EntityListHub`) | ✅ |
| V3-0c | 홈 워크플로우 가이드 (`WorkflowStatus`·`OnboardingChecklist`) | ✅ |
| V3-0d | 약정 49인 한도 오류 메시지 누락 수정 | ✅ |
| V3-0e | 매물 상세 데모 URL 등록 폼 연결 | ✅ |

### Phase P1 — AI 자동화 깊이 (최우선)

| ID | 작업 | 수용 기준 | 상태 |
|---|---|---|---|
| **V3-1** | AI 클라이언트 인프라 — `@anthropic-ai/sdk` 도입, `src/lib/llm/` 래퍼 (adaptive thinking·prompt caching, 모델=`claude-opus-4-7`), 호출 audit 로그 모델 | `LlmCall` 테이블에 feature·model·status·token·latency 기록 / env 미설정 시 graceful mock fallback | ✅ |
| **V3-2** | LLM DD 노트 실 생성 — 매물별 thesis·market·product·team·risks + 추천 생성 | `deal-inbox`에서 `generateDdNote` 호출 → `DdNote` 영속화, GP 검토 전 auto-send 차단 | ✅ |
| **V3-3** | 자동 IR draft — 창업가 분기 raw data → GP-facing draft 4축(summary·highlights·risks·nextPlan) | `/founder/ir` 폼 제출 → `FounderQuarterReport` 영속화 + LLM draft 생성, GP 검토 전 LP 발송 차단(status=DRAFT) | ✅ |
| **V3-4** | GP↔창업가 매칭 강화 — 기존 rule-based score(도메인·시나리오·체크사이즈·NPS·K-AC)에 **thesis 텍스트 키워드 매칭** 가점 추가 | `gp-match` score가 thesis 텍스트에 반응, 근거 reasons에 노출 | ✅ |
| **공통 AC** | — | mock fallback · type-check·lint·build 통과 | ✅ |

### Phase P2 — 펀드 결성 완주 ✅

| ID | 작업 | 수용 기준 | 상태 |
|---|---|---|---|
| **V3-5** | 펀드 결성 위저드 7→9 step — ④정관·약정서·방침서 자동생성(LLM) step, ⑦e-서명 일괄 step 분리 | 9-step 네비게이션, Step4Docs가 Claude Opus 4.7로 결성 서류 3종 draft 생성·`LegalDocument` 영속화, Step7Esign가 GP+LP 모두싸인 일괄 흐름. 위저드 완료 시 GP 권한 위임 e-서명 자동 발송. | ✅ |
| **V3-6** | KVIC e-제출 — mock → 구조화된 신고 패키지(JSON) 생성 + 제출 상태 추적 + manual fallback | 결성 완료 시 `KvicSubmission` 패키지 자동 영속화. `/admin/kvic`에서 패키지 JSON 다운로드(`/admin/kvic/[id]/package.json`) + 상태 전이 `미제출→제출→수리/반려`. 수리 시 펀드 status `CLOSED`로 전환. | ✅ |
| **V3-7** | 자본시장법 49인 자동 검증 — 결성 위저드에서 위반 시 진행 차단 (FR-A-24) | `getWizardContext`에서 GP 6개월 합산 LP 수 + 잔여석 계산. Step6 모집 시 49인 한도 초과면 다음 step 차단. 서버 액션도 결성 시점 재검증. | ✅ |

### Phase P3 — 운용·정산 계산 로직 ✅

| ID | 작업 | 수용 기준 | 상태 |
|---|---|---|---|
| **V3-8** | 포트폴리오 NAV·MOIC·IRR 실 계산 — 약정·분배·평가액 기반 | `src/lib/finance/metrics.ts`에 `computeMetrics`, `estimateNav`, `xirr`(이분탐색) 구현. `/investor/portfolio` KPI tile이 MOIC·DPI·RVPI·IRR 실 산출(NAV 추정 + 분배 cashflow). 검증: -100→+130/2y XIRR=14.03%. | ✅ |
| **V3-9** | Secondary 실거래 — 3년 lock 만료분 양도 신청·NAV 비교·양수자 매칭·수수료 0.5%×2 | LP가 OPEN→다른 LP `proposeBuy`→GP `approveTransfer`/`rejectTransfer`→`settleTransfer` 시 commitment ownership 이전 + 0.5%×2 수수료 영속화 + NAV 비교. `/investor/secondary` OPEN MARKET 패널, `/admin/secondary` GP 승인 보드. 3년 lock·K-AC 검증 모두 enforce. | ✅ |
| **V3-10** | EXIT 채널 — 4채(Acquire/Fello/Thrive/GC) 매칭 보드 + 진행 stage 추적 | `ExitProspect` 모델 + `ExitChannel` enum(ACQUIRE/FELLO/THRIVE/GC) + `ExitStage` (SCREENING/DUE_DILIGENCE/TERM_SHEET/CLOSING/CLOSED/PASSED). `ProspectBoard` kanban + `AddProspectForm`이 `/founder/exit`·`/admin/exit` 양쪽에서 작동. GP만 stage 전이·합의가 입력. | ✅ |

### Phase P4 — 외부 통합 ✅ (코드 실 구현 — 자격증명만 추가하면 prod 활성화)

| ID | 작업 | 수용 기준 | 상태 |
|---|---|---|---|
| **V3-11** | 모두싸인 prod 통합 — `ESIGN_PROVIDER=modusign` 경로 + webhook 수신 | `modusignSendTemplate`이 v2 API(`request-with-template`) 호출, `sendEsign`이 `EsignRequest` 영속화 + provider 분기, `POST /api/webhooks/esign` HMAC 검증 + 상태 자동 갱신. `/admin/esign` 발송 history. 펀드 결성 시 GP 위임 서명 자동 발송. | ✅ |
| **V3-12** | R2 데이터룸 prod — presigned 다운로드 + 25MB stream 업로드 + 열람 로그 | `DataRoomFile`에 `storageKey`·`mimeType`·`fileBytes` 추가, R2 driver에 `presignedGetUrl`·`head` 추가, `GET /api/dataroom/[id]/download`가 권한 검증 + `DataRoomViewer` 로깅 + presigned URL(TTL 5분) redirect. `/admin/dataroom` R2 헬스·열람 audit. | ✅ |
| **V3-13** | AML·K-AC 어댑터 + 실 드라이버 슬롯 | `src/lib/aml/`에 `AmlDriver`/`KacDriver` 인터페이스, mock+NICE 드라이버 + KCB/K-AC 슬롯. `runAmlAndPersist`/`runKacAndPersist`가 `AmlVerification` 영속화 + User.gpKacVerified/lpQualified 갱신. `/admin/aml` 운영 콘솔에서 드라이버 활성 상태·검증 실행·결과 audit. | ✅ |

---

## 5. 실행 방식

- Phase는 **P1 → P2 → P3 → P4** 순. P3는 외부 의존이 없어 P1/P2와 병렬 가능.
- 각 Phase 완료 시 **AC 체크리스트 대조 검증 루프** (v2와 동일 방식: type-check·lint·build·런타임 스모크).
- 각 항목은 독립 커밋 단위로 진행.
- 데이터 모델 추가(`LlmCall` 등)는 `prisma db push`로 dev DB 동기화.

## 6. Out of Scope (v3)

- 글로벌 LP·외화·다국어 (v4)
- 창업기획자 라이선스, 정식 벤처투자조합 (v4)
- LP voting governance, Crypto/STO (보류)
- 실 KVIC/e-나라도움 정식 OAuth 연동 — v3는 어댑터 + 패키지 생성까지, 정식 연동은 협회 API 공개 후

## 7. 리스크

| 리스크 | 완화 |
|---|---|
| 외부 API(KVIC·K-AC·NICE) 미공개 | 어댑터 인터페이스 + mock 드라이버 — 실 API 없이도 P1~P3 완주 |
| LLM 비용·환각 | 호출 audit·토큰 한도, GP 검토 강제(auto-send 차단) |
| AI SDK 도입이 빌드에 미치는 영향 | `src/lib/llm/`로 격리, env 미설정 시 mock fallback로 빌드 무관 |
