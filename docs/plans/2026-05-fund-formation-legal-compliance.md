# 조합 설립 — 법적 컴플라이언스 완성 계획 (Fund Formation Legal Compliance)

> **작성일**: 2026-05-19 · **상태**: draft · **소유**: Joey (GP)
> **범위**: `igotfund-ai-solo` 펀드 결성 위저드를 **중기부 등록 반려 0%**의 production 수준으로 끌어올린다.
> **법령 기준**: 「벤처투자 촉진에 관한 법률」 (2024.1.9 개정) · 「개인투자조합 등록 및 투자확인서 발급규정」 (2024.4.8 시행) · KBAN 「개인투자조합 규약 및 등록 매뉴얼」 (2023.12) · 「전자서명법」 (2020.12 개정)

---

## 0. 한 줄 요약

> 현재 9-step 위저드는 **AI Docs 4종(정관·LP약정·보수·방침) + 모두싸인 이메일 발송**만 수행. 중기부 등록에 필요한 **14종 첨부서류 중 약 4~5종만 자동화**되어 있고, 전자서명은 KBAN 매뉴얼이 **명시적으로 불인정**하는 이메일 인증 경로다. P0 5건을 보강하면 등록 반려 리스크 0이 된다.

---

## 1. 배경 — 법령상 필수 조건 (공식 출처 인용)

### 1.1 온라인 결성 — **명시적 합법**

「KBAN 개인투자조합 규약 및 등록 매뉴얼」(2023.12) 참고2 Q&A:

> **Q8. 결성총회는 꼭 대면으로 해야 하나요?**
> A8. **대면으로 하지 않으셔도 됩니다.**

근거: 벤처투자 촉진에 관한 법률 제12조 (2024.1.9 개정), 시행규칙 제5조. VICS(벤처투자종합정보시스템) 업로드로 모든 등록 절차 진행.

### 1.2 전자서명 인정 요건 (KBAN 매뉴얼 p.6 원문 인용)

> **※ 전자서명 유의사항 — 전자서명시 아래의 서류 모두 필요**
> 1. **GP 소명서**: 해당 조합원이 직접 서명하였다는 내용 포함 (자유양식, **GP 날인 必**)
> 2. **전자서명 본인확인** — 2가지 서류 중 **택 1**:
>    - (A) **전자본인서명확인서** (정부24)
>    - (B) **추가 본인인증(PASS 등) 내역 확인 가능한 서류 — 감사추적증명서 등**
>
> **\* 전자계약 플랫폼(모두싸인, 글로싸인 등)에서 제공하는 추가 인증수단 중, 전자서명인증사업자로 인정받은 기관의 인증만 인정 (이메일 인증 등은 불인정)**
> 전자서명인증사업자 확인: https://www.kisa.or.kr/1050609

### 1.3 등록 14종 첨부서류 (KBAN 매뉴얼 등록서류 작성 시 유의사항)

| # | 서류 | 양식 출처 | 핵심 요건 |
|---|---|---|---|
| 1 | 등록신청서 | 협회 홈페이지 양식 | GP명 (서명 또는 인), 14일 처리 |
| 2 | **규약(정관)** | KBAN 표준규약 | 첫 글자 한글, 출자 1좌 100만원↑, 총액 1억↑, GP 출자비중 3%↑, 49인↓, 5년↑ 존속, 등록 후 3년 내 50%↑ 창업자 투자 |
| 3 | **결성총회 의사록 + 의결서** | 협회 양식 + 자유 | 조합원 **전원** 기명날인 또는 서명. 비대면 가능. |
| 4 | **조합원명부** | 협회 양식 | **조합인감 날인** (GP 개인인감 X) |
| 5 | **출자증표** (LP 1인당 1매) | 협회 양식 | 조합인감 날인. 1좌 = 1백만원. |
| 6 | **조합인감등록부** | 협회 양식 | 조합인감 (네모/동그라미). 별도 등기 불요. |
| 7 | **개인(신용)정보 수집·이용·제공 동의서** | GP용/LP용 분리 양식 | GP 포함 조합원 **전원** 기명날인·서명 |
| 8 | 잔액증명서 | 금융기관 발급 | 신청일 전 7일 이내, 조합명·금액 포함 |
| 9 | 출자이행 증명서류 | 통장사본·거래내역 | 조합원·금액 일치 (불일치 시 GP 소명서) |
| 10 | 고유번호증 | 관할세무서 | 000-80-00000 형식 |
| 11 | GP 신용정보조회서 | credit4u 등 | 신청일 전 7일 이내. 3개월 이상 지난 1천만원 이상 채무 X |
| 12 | 신탁 위탁 증명서 | 신탁업자 | **조합 출자총액 20억 이상**일 때만 |
| 13 | 결성계획서 대비 변경내역 | 자유 | 결성계획 승인 후 규약 변경 시 |
| 14 | 법인 LP 사업자등록증 | 법인 LP | 법인 LP가 있을 때만 |

### 1.4 결성 2단계 + 외부 비동기 단계

```
[A] 결성계획 신청 (VICS 업로드)
    ├ 결성계획서 + 규약(안) + GP 개인신용정보 동의서
    └ 처리 14영업일 → 승인공문
        ↓
[B] 외부 단계 (시스템 외)
    ├ 세무서 방문 → 고유번호증 발급 (000-80-00000)
    ├ 은행 방문 → 조합명 계좌 개설
    └ LP 출자 입금 (※ 중기부 등록 승인 전 출금 불가)
        ↓
[C] 결성총회 개최 (대면 or 비대면) → 의사록·의결서
        ↓
[D] 등록 신청 (VICS 업로드, 결성총회 후 14일 이내)
    └ 14종 첨부서류 + 처리 2~3주 → 등록 승인 = 조합 성립
```

---

## 2. 현재 구현 상태 (검증 완료, 2026-05-19 기준)

### 2.1 ✅ 이미 구현되어 있는 것

| 영역 | 위치 | 비고 |
|---|---|---|
| 9-step 위저드 UI 골격 | `src/app/admin/fund-wizard/` | Track→Thesis→Sizing→Docs(AI)→Terms→LP모집→e서명→KVIC→완료 |
| AI Docs 4종 LLM 생성 | `src/lib/llm/fund-docs.ts` | charter / lpAgreement / feeAgreement / investmentPolicy + summary. Claude Opus 4.7. Mock fallback. |
| 청약권유 LLM 검수 | `src/app/admin/lp-crm/_lib/suasion-scan.ts` | client + server-side critical 키워드 차단 (`actions.ts:151-162`) |
| 49인 6개월 합산 race-safe 카운트 | `actions.ts:181-198` | 트랜잭션 내부 재카운트, concurrent 결성 race 차단 |
| 모두싸인 v2 API thin wrapper | `src/lib/esign/modusign.ts` | template-based 발송, status fetch, ESIGN_PROVIDER env-gated |
| 모두싸인 webhook + HMAC | `src/app/api/webhooks/esign/route.ts` | sha256 검증, EsignRequest status 자동 전이 |
| EsignRequest 모델 | `prisma/schema.prisma:961-997` | provider/doc/envelope/url/audit JSON |
| LegalDocument + LegalAuditLog hash chain | `prisma/schema.prisma:706-737`, `actions.ts:293-320` | `shortHash(body)` + `prevHash` 체인 |
| KvicSubmission JSON 패키지 + 상태 전이 | `prisma/schema.prisma:922`, `kvic/_lib/actions.ts` | UNSUBMITTED → SUBMITTED → ACCEPTED/REJECTED |
| AML NICE 어댑터 + mock fallback | `src/lib/aml/{nice,mock,index}.ts` | env-gated 실 호출 path |
| 출자확인서 템플릿 | `actions.ts:234-247` | 결성 시 1건 생성, LP별 사본은 FUNDED 시 |
| Step9 결성 트랜잭션 | `actions.ts:181-370` | Fund + LegalDocument×5 + KvicSubmission + SystemEvent + LegalAuditLog 원자성. 외부 sendEsign은 commit 이후. |

### 2.2 ❌ 미구현 — 법령 미충족 (등록 반려 리스크)

| # | 항목 | 현재 | 법령 요구 |
|---|---|---|---|
| G1 | **결성총회 의사록** | 없음 | KBAN p.6 필수 |
| G2 | **의결서(서면결의서)** | 없음 | 조합원 전원 서명 |
| G3 | **조합원명부** | 없음 | 조합인감 날인 |
| G4 | **출자증표** | 템플릿 1건만 (LP별 X) | LP 1인당 1매 |
| G5 | **조합인감등록부 + 조합인감 이미지** | 없음 | 조합인감 자체 부재 |
| G6 | **개인(신용)정보 동의서 (GP/LP 분리)** | 없음 | 조합원 전원 서명 |
| G7 | **GP 소명서** | 없음 | **전자서명 시 필수** (KBAN 매뉴얼 p.6) |
| G8 | **감사추적증명서 보존** | 모두싸인이 생성하나 LegalDocument 미연결 | 본인확인 증빙으로 필수 |
| G9 | **전자서명 본인인증(PASS·KB·카카오·금융인증서)** | EMAIL only | KBAN 매뉴얼 "이메일 인증 등은 **불인정**" |
| G10 | 전자본인서명확인서 업로드 슬롯 | 없음 | PASS 대안 경로 |
| G11 | 잔액증명서·출자이행 증명·고유번호증·GP 신용정보조회서 업로드 슬롯 | 없음 | 등록 시 필수 첨부 |
| G12 | 결성계획 vs 등록 2단계 분리 | 단일 흐름 | 법령은 2단계 |
| G13 | 표준규약 검증 가드 | `actions.ts:135-143` 기초 검증만 | 1좌 100만원·총액 1억·GP 3%·5년·금지명칭 |
| G14 | 14종 zip 자동 생성 | JSON 메타만 | VICS 압축파일 1개 제출 |

### 2.3 ⚠ 부분 구현 — 보강 필요

| 항목 | 상태 | 조치 |
|---|---|---|
| KvicSubmission `packageJson` | JSON 저장만 | zip 빌드 추가 (P1) |
| 출자확인서 | 템플릿 1건 | LP FUNDED 시 LP별 사본 자동 발급 (P1) |

### 2.4 🚨 발견된 구조적 결함 — `LegalDocument.body` 컬럼 부재

**위치**: `prisma/schema.prisma:706-723` — `LegalDocument` 모델에 `body` / `content` 컬럼이 없다 (`@db.Text` 컬럼 부재).

**현재 동작** (`src/app/admin/fund-wizard/actions.ts:222-307`):
- LLM이 생성한 charter/lpAgreement/feeAgreement/investmentPolicy 4종 본문은 `docsBody` 객체로 묶인다
- `docSeeds.body`로 forward — **`shortHash(seed.body)` 해시만 저장**, 본문 자체는 `LegalDocument`에 안 저장
- 본문은 `KvicSubmission.packageJson.docs`에 **JSON으로 중복 저장됨** (line 338)
- 결과: `LegalDocument`에서 본문 복원 불가. KVIC zip 빌드(P1-3)·LP 약정서 e-서명 발송 모두 KvicSubmission JSON에 의존하는 hidden coupling.

**영향**:
- ❌ 무결성 audit: hash chain은 있으나 hash가 검증할 원본이 LegalDocument에 없음 (KvicSubmission JSON이 손상되면 hash 검증 불가)
- ❌ LP별 LP_AGREEMENT 인스턴스화 불가 (totalRequired=N인데 1건만 생성됨)
- ❌ 출자증표·조합원명부 PDF 합성(P1-2) 입력 부재
- ❌ 신규 4종 추가(P0-1) 시 동일 문제 반복

**해결책**: P0-0 (선결) 추가 — `LegalDocument`에 body 컬럼 + R2 key 컬럼 추가 (텍스트는 body, PDF는 R2). 아래 P0-0 참조.

---

## 3. 우선순위 — P0 / P1 / P2

원칙:
1. **P0 = 등록 반려를 막는 것**. 법령 명시 위반이거나, 한 건이라도 빠지면 VICS 등록 신청을 못 한다.
2. **P1 = 결성 후 운영의 자동화**. 법령 충족은 P0로 가능하나, 실무 수동 보정이 많이 남는다.
3. **P2 = 점진 개선·DX**. 법무사 외주, 미성년 LP, 화상 녹화 등.

---

## 4. P0 — 즉시 (법령 명시 위반 해소)

### P0-0. LegalDocument 본문 저장 — 선결 (Prisma migration)

**Why**: §2.4의 구조적 결함 해소. 이게 없으면 P0-1·P0-3·P1-2·P1-3 모두 KvicSubmission JSON에 의존하는 fragile coupling으로 쌓인다.

**파일**:
- `prisma/schema.prisma:706-723` — `LegalDocument` 모델 수정

```prisma
model LegalDocument {
  id            String           @id @default(cuid())
  category      LegalDocCategory
  name          String
  fundId        String?          // ★ 신규 (현재 fundName만 있음 — relation 부재)
  fund          Fund?            @relation(fields: [fundId], references: [id])
  fundName      String?
  version       String
  signedCount   Int              @default(0)
  totalRequired Int              @default(0)
  uploadedAt    DateTime         @default(now())
  signedAt      DateTime?
  status        LegalDocStatus   @default(DRAFT)
  hash          String
  fileSize      String
  body          String?          @db.Text  // ★ 신규 — 텍스트 본문 (서명 전 DRAFT/SIGNING)
  bodyR2Key     String?                    // ★ 신규 — R2 PDF key (서명 완료/감사추적 PDF)
  contentType   String           @default("text/plain") // 'text/plain' | 'application/pdf'

  audits        LegalAuditLog[]

  @@index([category])
  @@index([fundId])  // ★ 신규
}
```

migration 단계:
```bash
pnpm prisma migrate dev --name legal_document_body_and_fund_relation
```

- `body` nullable로 추가 (기존 row 무영향)
- `fundId` nullable로 추가, 기존 데이터는 `fundName`으로 backfill 가능 (별도 script)
- `contentType` 디폴트 `text/plain`

**`actions.ts:296-309` 수정**:
```typescript
const created = await tx.legalDocument.create({
  data: {
    category: seed.category,
    name: seed.name,
    fundId: fund.id,           // ★ 신규
    fundName: fund.name,
    version: seed.version,
    totalRequired: seed.totalRequired,
    signedAt: null,
    status: LegalDocStatus.DRAFT,
    hash: h,
    fileSize: `${Math.round(seed.body.length / 1024)} KB`,
    body: seed.body,           // ★ 신규
    contentType: 'text/plain',
  },
  select: { id: true },
});
```

**KvicSubmission `packageJson.docs` 중복 제거**:
- 신규 작성 코드는 `LegalDocument.body`만 읽도록
- 기존 `packageJson.docs` 필드는 read-only legacy로 1~2 release 유지 후 제거

**AC**:
- [ ] migration 성공 + 기존 row 정상 (`fileSize`·`hash` 유지)
- [ ] 결성 트랜잭션에서 `LegalDocument.body` 채워짐
- [ ] 신규 헬퍼 `getLegalDocBody(docId): Promise<string>` 추가 — body 또는 bodyR2Key 자동 분기
- [ ] Unit test: hash가 body 내용과 일치하는지 검증 (`shortHash(doc.body) === doc.hash`)

**예상 작업량**: 0.5일

---

### P0-1. AI Docs 생성을 4종 → **8종**으로 확장

**Why**: 결성총회 의사록·의결서·동의서 3종은 등록 14종 필수. LLM이 fund 컨텍스트(GP명·LP명·날짜)로 한 번에 생성하는 게 운영비 가장 낮다.

**파일**:
- `src/lib/llm/fund-docs.ts` — schema·prompt·mock 확장
- `src/app/admin/fund-wizard/_components/use-fund-form.tsx` — `FundDocsDraft` 타입 확장
- `src/app/admin/fund-wizard/actions.ts:249-290` — `docSeeds` 배열에 신규 4건 추가
- `prisma/schema.prisma` — `LegalDocCategory` enum에 신규 카테고리 추가:
  - `FORMATION_MINUTES` (결성총회 의사록)
  - `RESOLUTION` (의결서)
  - `MEMBER_ROSTER` (조합원명부)
  - `CAPITAL_RECEIPT` (출자증표 — 이미 LP_AGREEMENT 카테고리에 들어 있는 것 분리)
  - `PRIVACY_CONSENT` (개인정보 동의서 — GP/LP 변종)
  - `GP_EXPLANATION` (GP 소명서)

신규 LLM 출력 필드:
```typescript
interface FundDocsContent {
  // 기존
  charter: string;
  lpAgreement: string;
  feeAgreement: string;
  investmentPolicy: string;
  summary: string;
  // 신규
  formationMinutes: string;       // 결성총회 의사록 (안건: 규약 승인·GP 선임·투자방법)
  resolution: string;              // 의결서 (조합원 전원 서명 슬롯)
  privacyConsentGp: string;        // 개인정보 동의서 (GP용)
  privacyConsentLp: string;        // 개인정보 동의서 (LP용)
  memberRosterTemplate: string;    // 조합원명부 (LP 자동 채움 placeholder)
  capitalReceiptTemplate: string;  // 출자증표 (LP별 사본 발급용)
}
```

신규 데이터:
- `Fund.formationMeetingAt: DateTime?` (결성총회 일자)
- `Fund.formationVenue: String?` (장소 또는 "비대면 — 화상회의")

**AC**:
- [ ] `Step4Docs` UI에 신규 4종 미리보기 추가 (총 8종 + summary)
- [ ] 결성 트랜잭션에서 `LegalDocument` 8건 (기존 5 → 9건, hash chain 유지) 생성
- [ ] mock fallback이 KBAN 양식 예제 그대로 생성하여 LLM 장애에도 등록 진행 가능

**예상 작업량**: 1.5일

---

### P0-2. 전자서명 본인인증 강화 — 모두싸인 + KISA 인증

**Why**: KBAN 매뉴얼 p.6 명시 — "이메일 인증 등은 불인정". 현재 `modusign.ts:55-71`은 `signingMethod: { type: 'EMAIL' }` 만 사용. 그대로 결성 신고하면 **VICS 등록 반려 100%**.

**파일**:
- `src/lib/esign/modusign.ts` — 본인인증 옵션 추가
- `src/lib/esign/types.ts` — `SignRequest` 인터페이스에 `auth: 'PASS' | 'CERTIFICATE' | 'KAKAO' | 'KB_MOBILE' | 'EMAIL'`
- `src/lib/esign/send.ts` — `docCategory: 'LP_AGREEMENT' | 'CHARTER'` 일 때 `auth='PASS'` 디폴트, EMAIL은 거절

```typescript
// modusign.ts 변경 예시
body: JSON.stringify({
  templateId: args.templateId,
  document: {
    title: args.title,
    participantMappings: [
      {
        role: args.signer.role ?? 'signer',
        signingMethod: { type: 'EMAIL', value: args.signer.email },
        name: args.signer.name,
        // ★ 신규
        authentications: args.signer.auth
          ? [{ type: args.signer.auth }]  // 'PASS' | 'CERTIFICATE' | ...
          : undefined,
      },
    ],
  },
}),
```

**AC**:
- [ ] `LP_AGREEMENT` 카테고리 발송 시 `auth` 미지정이면 server-side에서 `'PASS'` 강제 주입
- [ ] `EsignRequest`에 `authMethod: String?` 컬럼 추가하여 어떤 인증으로 서명됐는지 기록
- [ ] e-서명 admin 페이지(`src/app/admin/esign/page.tsx`)에 본인인증 수단 컬럼 표시
- [ ] webhook payload의 `authentication` 필드를 `lastWebhookJson`에서 추출하여 `authMethod` 컬럼에 영속화
- [ ] 환경별 디폴트: `LP_AGREEMENT='PASS'`, `CHARTER='PASS'`, `GP_AGREEMENT='EMAIL'` (GP는 본인 계정)

**예상 작업량**: 1일

---

### P0-3. GP 소명서 자동 생성

**Why**: KBAN 매뉴얼이 **택1이 아니라 무조건 필수** (전자서명 사용 시). 전자본인서명확인서를 받든 PASS를 쓰든 GP 소명서는 별도로 필요.

**파일**:
- `src/lib/llm/fund-docs.ts` — P0-1과 함께 진행. `gpExplanation` 필드 추가.
- `src/app/admin/fund-wizard/actions.ts` — 결성 트랜잭션 마지막에 LP 전원 서명 완료 확인 후 GP 소명서 LegalDocument 자동 생성. 단, LP 서명은 **결성 직후가 아니라 비동기 webhook**으로 채워지므로 별도 cron이나 manual trigger 필요.

설계:
- **결성 시점**: GP 소명서 **template** 생성 (LP 리스트 비어있음, 'PENDING' 상태)
- **모든 LP 서명 완료(webhook) 시점**: cron 또는 webhook handler에서 GP 소명서 자동 'FINALIZED' 전이. LP명단 + 모두싸인 documentId + authentication 수단 + signedAt 자동 채움. GP에게 e-서명 발송 (`auth='CERTIFICATE'` 또는 `auth='PASS'`로 GP 본인이 1회 서명)
- 영속화: `LegalDocument.category=GP_EXPLANATION`, `version='v1.0-auto'`, body는 LLM 또는 결정적 template

소명서 양식 (결정적):
```
【 GP 소명서 】

본 GP {GP명}은 본 조합 "{조합명}" 결성에 있어
유한책임조합원 {LP1, LP2, ..., LPn}이 모두싸인 전자서명 플랫폼을 통해
자필 서명한 사실을 확인합니다.

각 LP의 본인확인 수단 및 서명 일시는 첨부 감사추적증명서로 갈음합니다.

  LP명          | 본인확인 수단   | 서명 일시            | Modusign doc ID
  -------------|--------------|---------------------|--------------------
  {LP1.name}   | PASS         | 2026-05-19 14:32   | doc_abc...
  ...

{날짜}
GP {GP명} (조합인감 날인)
```

**AC**:
- [ ] 결성 시점 — `LegalDocument(category=GP_EXPLANATION, status=DRAFT)` 1건 생성 (LP 리스트 placeholder)
- [ ] 모든 `LP_AGREEMENT` 카테고리 `EsignRequest.status=SIGNED` 시 자동 finalize (webhook handler 확장 또는 별도 endpoint)
- [ ] GP 소명서에 GP가 e-서명 1회 (auth='CERTIFICATE') 후 'COMPLETED'
- [ ] KvicSubmission `packageJson`에 `gpExplanationDocId` 필드 추가

**예상 작업량**: 1일

---

### P0-4. 감사추적증명서 자동 다운로드 + LegalDocument 영속화

**Why**: KBAN 매뉴얼 "추가 본인인증 내역 확인 가능한 서류(감사추적증명서 등)" — VICS 제출 의무. 모두싸인이 PDF를 생성하지만 현재 시스템은 다운로드/보존하지 않음 → 등록 시 GP가 수동으로 다운받아 수동 첨부해야 함 (실수 발생 시 반려).

**파일**:
- `src/lib/esign/modusign.ts` — `modusignFetchAuditTrail(documentId): Promise<Buffer>` 추가
- `src/app/api/webhooks/esign/route.ts` — SIGNED 이벤트 수신 시 audit trail PDF 다운로드 → R2 저장 → `LegalDocument` 1건 생성 (`category=AUDIT_TRAIL`, hash 체인 추가)
- `prisma/schema.prisma` — `EsignRequest.auditTrailUrl: String?`, `EsignRequest.auditTrailDocId: String?` 추가

```typescript
// modusign.ts 신규
export async function modusignFetchAuditTrail(
  documentId: string,
): Promise<{ pdfBuffer: Buffer; filename: string }> {
  const res = await fetch(
    `${API_BASE}/documents/${documentId}/audit-trail`,
    { headers: authHeaders() },
  );
  if (!res.ok) throw new Error(`Audit trail fetch failed (${res.status})`);
  const blob = await res.arrayBuffer();
  return {
    pdfBuffer: Buffer.from(blob),
    filename: `audit-trail-${documentId}.pdf`,
  };
}
```

**AC**:
- [ ] webhook SIGNED 시 audit trail PDF 자동 다운로드 → R2 업로드 (storage 어댑터 활용)
- [ ] `LegalDocument(category=AUDIT_TRAIL)` 1건 생성, hash 체인에 편입
- [ ] R2 unconfigured 환경(`storage.isConfigured===false`)이면 in-memory 저장 + warning SystemEvent
- [ ] KvicSubmission `packageJson.auditTrailDocIds: string[]` 채움

**예상 작업량**: 1일 (R2 어댑터 이미 존재 가정)

---

### P0-5. 표준규약 검증 가드 (server + client)

**Why**: 현재 `actions.ts:135-143`는 기초 검증만 함. KBAN 표준규약 위반 시 결성계획 단계에서 반려. **fail-fast 원칙으로 결성 신청 전 차단해야 LP 모집 후 손해를 방지**.

**파일**:
- `src/lib/legal/charter-validation.ts` (신규) — pure functions
- `src/app/admin/fund-wizard/actions.ts:135-143` — server-side hard gate
- `src/app/admin/fund-wizard/_components/use-fund-form.tsx:130-196` — client-side step 진행 가드 (`evalForward`)

```typescript
// charter-validation.ts (신규)
export interface CharterIssue {
  severity: 'critical' | 'warn';
  code: string;
  message: string;
  field: keyof FundFormState;
}

export function validateCharterCompliance(state: FundFormState): CharterIssue[] {
  const issues: CharterIssue[] = [];

  // 출자 1좌 = 100만원 이상 (KBAN 표준규약 제8조①)
  if (state.minCheck < 1_000_000) {
    issues.push({
      severity: 'critical', code: 'MIN_UNIT',
      message: '출자 1좌의 금액은 100만원 이상이어야 합니다 (KBAN 표준규약 제8조①).',
      field: 'minCheck',
    });
  }

  // 출자금 총액 1억 이상 (제8조②)
  if (state.targetSize < 100_000_000) {
    issues.push({
      severity: 'critical', code: 'MIN_TOTAL',
      message: '출자금 총액은 1억원 이상이어야 합니다 (KBAN 표준규약 제8조②).',
      field: 'targetSize',
    });
  }

  // 존속기간 5년 이상 (제14조)
  if (state.durationMonths < 60) {
    issues.push({
      severity: 'critical', code: 'MIN_DURATION',
      message: '존속기간은 5년(60개월) 이상이어야 합니다 (KBAN 표준규약 제14조).',
      field: 'durationMonths',
    });
  }

  // 조합명 첫 글자 한글
  if (!/^[가-힣]/.test(state.name)) {
    issues.push({
      severity: 'critical', code: 'NAME_KO_FIRST',
      message: '조합명의 첫 글자는 한글이어야 합니다 (KBAN p.3).',
      field: 'name',
    });
  }

  // 금지 명칭
  const FORBIDDEN = /(벤처투자조합|신기술사업투자조합|홀딩스|파트너스|인베스트먼트)/;
  if (FORBIDDEN.test(state.name)) {
    issues.push({
      severity: 'critical', code: 'NAME_FORBIDDEN',
      message: '벤처투자조합/신기술사업투자조합/홀딩스/파트너스/인베스트먼트 명칭 사용 불가 (KBAN p.3).',
      field: 'name',
    });
  }

  // GP 출자비중 ≥ 3% (제9조) — gpCommittedKrw가 state에 추가되면 검증
  // (P1에서 위저드에 gpCommitment 필드 추가 시 활성화)

  return issues;
}
```

**AC**:
- [ ] Step 2 (Thesis) 진행 시 조합명 검증, Step 3 (Sizing) 진행 시 출자/존속/총액 검증
- [ ] `actions.ts:createFundFromWizard` 진입 시 `validateCharterCompliance` 재실행, critical 1건이라도 있으면 `{ok: false, error}` 반환
- [ ] Unit test: `src/lib/__tests__/charter-validation.test.ts` — 각 위반 케이스 + happy path

**예상 작업량**: 0.5일

---

### P0 요약

| ID | 항목 | 작업량 | 의존 |
|---|---|---|---|
| **P0-0** | **LegalDocument.body 컬럼 (선결)** | **0.5일** | — |
| P0-1 | AI Docs 4종 → 8종 | 1.5일 | **P0-0** |
| P0-2 | 본인인증 강화 (PASS) | 1일 | — |
| P0-3 | GP 소명서 자동 생성 | 1일 | P0-0, P0-1 |
| P0-4 | 감사추적증명서 보존 | 1일 (R2 미설정 시 in-memory fallback) | P0-0, (R2 어댑터) |
| P0-5 | 표준규약 검증 가드 | 0.5일 | — |
| **합계** | | **~5.5일** | |

### P0-3 timing 명확화 (자가 검토 결과)

원안: "모든 LP 서명 webhook 후 자동 finalize" — 그러나 LP가 며칠에 걸쳐 서명하면 finalize 시점이 모호.

**개정**: GP가 명시적으로 결성 위저드의 신규 step (또는 admin 페이지) "결성총회 종료 + GP 소명서 발행" 버튼을 누를 때 finalize. 사전 조건: 모집 LP 전원 SIGNED. 미충족 시 버튼 disabled + 누락 LP 표시.

자동 cron은 P1으로 이동.

### P0-4 R2 미설정 fallback (자가 검토 결과)

원안: 단순히 "R2 unconfigured 시 in-memory" — 구체적 미명.

**개정**:
- R2 미설정 환경: 모두싸인 audit trail PDF를 LegalDocument.body (base64) 또는 bodyR2Key=null + 별도 `inMemoryBlob` field에 저장
- 프로덕션 가드: `process.env.NODE_ENV === 'production' && !storage.isConfigured` 이면 결성계획 제출 server action에서 명시적 차단 (`STORAGE_NOT_CONFIGURED`)
- dev/staging에서는 warning SystemEvent만 + 진행 허용

**P0 끝나면**: GP가 첫 펀드 결성 시 VICS 등록 신청 가능. 단, 외부 단계(세무서·은행·결성총회)는 GP가 수동 진행 후 결과를 시스템에 업로드해야 함 → P1.

---

## 5. P1 — 4주 내 (운영 자동화)

### P1-1. 결성계획 위저드 + 등록 위저드 — 2단계 분리

**Why**: 법령은 [A]결성계획 신청 → [B]세무서·은행 → [C]결성총회 → [D]등록 신청의 2단계 비동기 흐름. 현재 9-step는 한 번에 끝나는 단일 위저드로 설계되어, Step 9가 즉시 `RAISING`으로 만들지만 법적으로는 **등록 승인 전 투자 집행 불가**.

**설계**:

```
[기존] 단일 9-step
  ↓ 분리
[신규] 결성계획 wizard (5-step) → 외부 비동기 → 등록 wizard (7-step)

결성계획 (5-step):
  ① Track
  ② Thesis (조합명·도메인)
  ③ Sizing + 표준규약 검증
  ④ AI Docs 8종 생성
  ⑤ 결성계획 제출 (VICS 업로드 — KvicSubmission stage='PLAN_SUBMITTED')

  → 외부 14영업일 대기 → GP가 승인공문 수령 시 시스템에 업로드 → stage='PLAN_APPROVED'

외부 단계 트래커 (admin/kvic/[fundId]):
  □ 세무서 방문 → 고유번호증 발급 → 업로드 (stage='TAX_NO_ISSUED')
  □ 은행 계좌 개설 → 통장사본 업로드 (stage='BANK_ACCOUNT')
  □ LP 모집 + e-서명 (Step6+7 — 기존 LP_AGREEMENT 흐름)
  □ LP 출자 입금 → 잔액증명서 + 거래내역 업로드 (stage='FUNDED')
  □ 결성총회 개최 → 의사록·의결서 자동 생성 + 조합원 전원 e-서명 (stage='FORMATION_MEETING')

등록 (7-step):
  ① 조합인감 등록 (이미지 업로드 → 조합원명부·출자증표 자동 합성)
  ② 조합원명부·출자증표·동의서·소명서 자동 finalize
  ③ 14종 zip 빌드
  ④ VICS 제출 (stage='REGISTRATION_SUBMITTED')
  ⑤ 외부 2~3주 대기 → GP가 등록 승인 시 stage='REGISTERED'
  ⑥ Fund.status = CLOSED, 매물 sourcing 자동 시작
  ⑦ LP에게 출자확인서 자동 발급 (조특법 16조)
```

**파일**:
- `prisma/schema.prisma` — `KvicSubmission.stage: KvicStage` enum 확장 (현재 4-state → 11-state)
- `src/app/admin/fund-wizard/` → `src/app/admin/funds/[fundId]/formation/` 으로 흐름 이동 (URL 단순화)
- 기존 `fund-wizard`는 deprecated 경고만 표시하고 `formation` 으로 redirect

**AC**:
- [ ] `Fund.status` enum 확장: `DRAFT` (결성계획 작성 중), `PLAN_SUBMITTED`, `PLAN_APPROVED`, `RAISING` (LP 모집 중), `FUNDED` (출자 완료), `REGISTERING` (등록 신청), `CLOSED` (등록 완료) (현재: `DRAFT|RAISING|CLOSED|LIQUIDATED`)
- [ ] 등록 승인 전 deal investment 시도하면 server action에서 차단 (`InvestmentDenied: NOT_REGISTERED`)
- [ ] 각 외부 단계 GP 미완료 시 dashboard 상단 todo card 표시

**예상 작업량**: 5일

---

### P1-2. 조합인감 등록 + 조합원명부·출자증표 자동 합성

**Why**: 조합인감은 별도 등기 불요지만 조합원명부·출자증표에 **시각적으로 날인이 찍혀 있어야** VICS 검수 통과. GP가 매번 손으로 PNG 합성하는 건 비현실적.

**파일**:
- `src/app/admin/funds/[fundId]/formation/stamp/page.tsx` (신규) — 조합인감 이미지 업로드 UI
- `prisma/schema.prisma` — `Fund.stampImageKey: String?` (R2 key)
- `src/lib/legal/render-roster.ts` (신규) — 조합원명부 PDF 생성 (`pdf-lib` 또는 `puppeteer`)
- `src/lib/legal/render-receipt.ts` (신규) — 출자증표 PDF 생성 (LP별 1매)

LP가 FUNDED 전이될 때 자동 출자증표 발급:
```typescript
// src/app/admin/lp-crm/_lib/actions.ts (또는 기존 funded transition)
async function onLpFunded(commitmentId: string) {
  const c = await prisma.commitment.findUnique(...);
  const pdfBytes = await renderCapitalReceipt({
    fundName, lpName, lpBirthDate, totalCommitted, totalUnits, paidAmount, paidUnits, stampImageKey,
  });
  const r2Key = await storage.upload(`receipts/${c.id}.pdf`, pdfBytes);
  await prisma.legalDocument.create({
    data: { category: 'CAPITAL_RECEIPT', name: `${fundName} 출자증표 — ${lpName}`, hash, ... },
  });
}
```

**AC**:
- [ ] 조합인감 PNG/SVG 업로드 (네모/동그라미 자동 인식 또는 GP 선택)
- [ ] 조합원명부 PDF: 한글 폰트(나눔/Pretendard) 내장, KBAN 양식 1:1 매칭 (연번·조합원명·생년월일·주소·연락처·출자좌수·계 100), GP 인감 footer
- [ ] 출자증표 PDF: 약정 vs 출자 변종 모두 지원 (LP에 약정금액 있을 때 5필드 vs 3필드)
- [ ] LP FUNDED 시 LP별 출자증표 자동 생성 + LegalDocument 영속화
- [ ] LP가 자기 commitment 페이지에서 본인 출자증표 다운로드 가능 (LP-only RBAC)

**예상 작업량**: 4일

---

### P1-3. 14종 첨부서류 zip 자동 빌드

**Why**: VICS는 **압축파일 1개**로 제출. 현재 `KvicSubmission.packageJson`은 메타 JSON만 보관 — GP가 매번 14개 파일을 수동 zip 해야 함.

**파일**:
- `src/app/admin/kvic/[id]/package.zip/route.ts` (신규, 기존 `package.json/route.ts` 옆)
- `src/lib/legal/build-vics-package.ts` (신규)

```typescript
// build-vics-package.ts
import JSZip from 'jszip';

export async function buildVicsPackage(submissionId: string): Promise<Buffer> {
  const sub = await prisma.kvicSubmission.findUnique({
    where: { id: submissionId },
    include: { fund: { include: { legalDocuments: true } } },
  });
  const zip = new JSZip();
  // 별첨 1: 등록신청서
  zip.file('01_등록신청서.pdf', await renderRegistrationForm(sub.fund));
  // 별첨 2: 규약
  zip.file('02_규약.pdf', await pdfFromLegalDoc(sub.fund, 'CHARTER'));
  // 별첨 3: 결성총회의사록 + 의결서
  zip.file('03_결성총회의사록.pdf', ...);
  zip.file('03_의결서.pdf', ...);
  // ...별첨 14까지
  return zip.generateAsync({ type: 'nodebuffer' });
}
```

**AC**:
- [ ] `GET /admin/kvic/[id]/package.zip` → 14종 zip 다운로드
- [ ] 누락 서류 있으면 400 응답 + 누락 항목 리스트
- [ ] zip 빌드 시 audit log (`LegalAuditLog action='VICS_PACKAGE_BUILT'`)
- [ ] e2e test: 결성 → LP 출자 → VICS zip 다운로드 → unzip 14개 검증

**예상 작업량**: 2일

---

### P1-4. 외부 단계 업로드 슬롯

**Why**: 잔액증명서·고유번호증·통장거래내역·GP 신용정보조회서는 외부에서 받아 업로드해야 함. 현재 슬롯 없음.

**파일**:
- `src/app/admin/funds/[fundId]/formation/uploads/page.tsx` (신규)
- `prisma/schema.prisma` — `FundDocumentUpload` 모델 (또는 `LegalDocument`에 sourceType 추가)
- `src/lib/storage/index.ts` — 이미 존재한다고 가정 (R2 어댑터)

업로드 슬롯 (FE):
- 잔액증명서 (PDF, 7일 이내 발급일 자동 검증)
- 고유번호증 (PDF/JPG)
- 출자이행 증명서류 (통장사본·거래내역, 멀티)
- GP 신용정보조회서 (PDF, 7일 이내)
- 법인 LP 사업자등록증 (해당 LP만)
- 신탁 위탁계약서 (출자총액 20억 이상 자동 노출)
- 결성계획 승인공문 (PDF)

**AC**:
- [ ] 업로드 슬롯 7개, 각 검증 룰 (확장자·크기·발급일)
- [ ] 7일 이내 발급일 검증 — OCR 또는 GP 수동 입력
- [ ] 업로드 → R2 → LegalDocument 영속화 → KvicSubmission `packageJson` 자동 갱신
- [ ] 누락 시 KVIC 제출 버튼 disabled + 누락 리스트 표시

**예상 작업량**: 3일

---

### P1-5. GP 출자비중 검증 + GP 약정 흐름

**Why**: KBAN 표준규약 제9조 — GP 출자비중 3% 이상. 현재 위저드는 GP 자기 약정을 받지 않아 검증 불가.

**파일**:
- `src/app/admin/fund-wizard/_components/_steps/Step3Sizing.tsx` — GP 약정 입력 추가
- `src/app/admin/fund-wizard/_components/use-fund-form.tsx` — `gpCommittedKrw` 필드 추가
- `src/lib/legal/charter-validation.ts` — `gpCommittedKrw / targetSize >= 0.03` 검증
- 결성 트랜잭션에서 GP 본인 Commitment 자동 생성 (status=SIGNED)

**AC**:
- [ ] Step 3에 "GP 약정액" 슬라이더 추가 (디폴트 targetSize × 3% + 약간 여유)
- [ ] charter-validation에 `MIN_GP_STAKE` 룰 추가
- [ ] 결성 시 GP Commitment 1건 자동 생성 (gpId=lpId 동일, role 구분)

**예상 작업량**: 0.5일

---

### P1 요약

| ID | 항목 | 작업량 | 의존 |
|---|---|---|---|
| P1-1 | 2단계 분리 (결성계획 + 등록) | 5일 | P0-1 |
| P1-2 | 조합인감 + 조합원명부·출자증표 PDF | 4일 | P0-1, P1-1 |
| P1-3 | 14종 zip 빌드 | 2일 | P0-1, P0-3, P0-4, P1-2 |
| P1-4 | 외부 단계 업로드 슬롯 | 3일 | P1-1 |
| P1-5 | GP 출자비중 검증 | 0.5일 | P0-5 |
| **합계** | | **~14.5일** | |

---

## 6. P2 — 점진 개선

| ID | 항목 | 비고 |
|---|---|---|
| P2-1 | 전자본인서명확인서 업로드 대안 경로 | PASS 안 쓰는 LP를 위한 fallback |
| P2-2 | 법무사·세무사 marketplace | 1-click 외주 의뢰 (PRD 5.7) |
| P2-3 | 결성총회 화상회의 녹화 자동 보존 | 의사록 첨부 |
| P2-4 | 미성년 LP 대응 | 법정대리인 + 가족관계증명서 슬롯 |
| P2-5 | OCR 7일 이내 발급일 자동 추출 | GP 수기 입력 → OCR 자동 |
| P2-6 | 결성계획서 대비 변경내역 자동 diff | regulation 변경 시 자동 비교 |
| P2-7 | 자본시장법 자동 검증 (PRD 6.3) 확장 | 현재 청약권유만 — 단일 창구 GP·자기책임 명시 등 |

---

## 7. 리스크 · 트레이드오프

### 7.1 모두싸인 API의 `authentications` 옵션 실제 사양

**리스크**: KBAN 매뉴얼이 "PASS 등 KISA 등록 전자서명인증사업자"를 요구하지만, 모두싸인 v2 API의 `authentications` 필드가 실제로 PASS·KB모바일·카카오·금융인증서를 모두 지원하는지 코드 작성 전 확인 필요.

**완화**: P0-2 착수 전 모두싸인 영업/지원에 문서 요청. 미지원이면 글로싸인 등 대체 플랫폼 검토 (KBAN 매뉴얼이 명시적으로 글로싸인도 인정).

### 7.2 결성계획 vs 등록 2단계 분리의 UX 영향

**리스크**: 단일 위저드를 2단계로 쪼개면 "펀드 결성, 4주 → 2주" 마케팅 메시지에 영향. 실제 결성은 [A]14영업일 + [D]2~3주 = **법령상 최소 4~5주**.

**완화**: 마케팅을 "GP 작업 시간 4주 → 2주" (외부 대기는 자동 추적)로 재구성. 등록 위저드는 자동화되어 GP 손이 안 가니까 실제 GP 시간은 줄어듦.

### 7.3 LLM이 KBAN 표준규약을 정확히 모사 가능한가

**리스크**: 정관은 32개 조항 + 부칙으로 구성. LLM이 표준 양식을 100% 따르지 않으면 등록 반려.

**완화**:
1. Mock template을 KBAN 표준규약 전문(31KB)으로 교체 — LLM은 입력 변수(GP명·targetSize·domain·thesis)만 채움
2. 표준규약 변경(중기부 고시)에 대비해 `STANDARD_CHARTER_VERSION` 상수 + version 1년 1회 검토 cron
3. P2-2 법무사 검토 marketplace로 등록 전 한 번 더 review

### 7.4 R2 storage 가용성

**리스크**: P0-4, P1-2, P1-3, P1-4 모두 R2 어댑터 의존. env-gated 상태에서 실 R2 자격증명이 없으면 audit trail·출자증표 등이 영속화 안 됨.

**완화**:
- 개발 환경: in-memory blob + LegalDocument에 base64 fallback (현재 fileSize 컬럼 활용)
- 프로덕션 직전: R2 자격증명 발급 + storage smoke test
- 미설정 시 결성계획 제출 단계에서 명시적 차단 (`STORAGE_NOT_CONFIGURED`)

### 7.5 VICS 직접 통합 (PRD V3-6 "정식 e-제출 연동") 미진행

**리스크**: KVIC OAuth API가 공개되지 않으면 GP가 결성 zip을 다운받아 VICS 웹에 수동 업로드. 자동화 핵심이 빠짐.

**완화**: P1-3까지 끝나면 GP의 작업은 "zip 다운로드 → VICS 웹 업로드" 1분 작업. VICS OAuth는 협회 협의 후 P2 또는 다음 분기.

---

## 8. 수용 기준 (Definition of Done)

P0 + P1 모두 끝나면:

- [ ] GP가 첫 펀드 결성 시 **VICS 등록 신청 zip 1개 + 클릭 5회 이내** 완료
- [ ] 14종 첨부서류 100% 자동 또는 업로드 슬롯
- [ ] 전자서명 본인확인 = PASS or KB모바일 or 카카오 or 금융인증서 (이메일 단독 불가, server-side 강제)
- [ ] GP 소명서 자동 finalize (LP 전원 서명 후)
- [ ] 감사추적증명서 자동 보존 (LegalDocument hash chain 편입)
- [ ] 표준규약 검증 가드 (5+개 critical 룰)
- [ ] e2e test (`e2e/fund-formation.spec.ts`):
  - 결성계획 제출 → 외부 단계 시뮬레이션 → 등록 zip 다운로드 → unzip 14개 확인
- [ ] 등록 반려 0건 — 외부 GP 1명 alpha test (PRD A 항목)

---

## 9. 우선 작업 순서 (제안)

```
Week 1 (5일):
  Day 1 — P0-0 (LegalDocument.body migration, 선결) + P0-5 (검증 가드)
  Day 2-3 — P0-1 (8종 docs)
  Day 4 — P0-2 (본인인증) + P0-3 시작
  Day 5 — P0-3 (GP 소명서) 마무리 + P0-4 (audit trail)

Week 2 (5일):
  P1-1 (2단계 분리) ─→ P1-4 (업로드 슬롯)
  P1-5 (GP 출자비중) — 0.5일

Week 3 (5일):
  P1-2 (조합인감 + PDF 합성)

Week 4 (3일):
  P1-3 (zip 빌드)
  e2e test + 외부 GP alpha

총 ~18.5 영업일 (3.7주)
```

### UI 노출 — 신규 8종 docs가 어느 step에 보이는가 (자가 검토 결과)

원안에서 Step4 Docs UI에 "신규 4종 미리보기 추가"만 명시. Step5 Terms·Step6 LP 모집·Step7 e-서명·Step8 KVIC 노출은 미정의.

**개정**:
| 신규 문서 | Step4 Docs (생성·미리보기) | Step5 Terms (요약 미리보기) | Step6 LP 모집 (LP에 안내) | Step7 e-서명 (서명 대상) | Step8 KVIC (체크리스트) |
|---|---|---|---|---|---|
| 결성총회 의사록 | ✅ | — | — | — | ✅ (의사록) |
| 의결서 | ✅ | — | — | ✅ 조합원 전원 | ✅ (의결서) |
| 조합원명부 | (Step6 자동 채움) | — | ✅ LP 추가 시 갱신 | — | ✅ |
| 출자증표 | (FUNDED 시 LP별) | — | — | — | ✅ |
| 동의서 (GP/LP) | ✅ | — | ✅ LP 가입 시 첨부 | ✅ 조합원 전원 | ✅ |
| GP 소명서 | (자동 생성, 미리보기만) | — | — | ✅ GP 1회 | ✅ |
| 감사추적증명서 | — | — | — | (자동 생성·webhook) | ✅ |

Step8 KVIC 체크리스트는 현재 7개 → 14개로 확장 (KBAN 14종 1:1 매칭). `wizard-constants.ts:106-114`의 `KVIC_ITEMS` 수정.

---

## 10. 참고 자료

법령·매뉴얼:
- 벤처투자 촉진에 관한 법률 (현행) — https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=214203
- 개인투자조합 등록 및 투자확인서 발급규정 (2024.4.8 시행) — https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000238996
- 중기부 개인투자조합 등록 매뉴얼 (2023.04) — https://inpyeonglaw.com/wp-content/uploads/2023/05/개인투자조합등록매뉴얼2023.4.pdf
- KBAN 개인투자조합 규약 및 등록 매뉴얼 (2023.12) — https://www.kban.or.kr/download2.do?idx=427
- 전자서명법 (국가법령정보센터) — https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=102472
- KISA 전자서명인증사업자 목록 — https://www.kisa.or.kr/1050609

플랫폼 docs:
- 모두싸인 감사 추적 인증서 — https://support.modusign.co.kr/ko/articles/감사-추적-인증서-9650e038
- 모두싸인 본인/위변조 확인 — https://modusign.co.kr/identify
- 정부24 전자본인서명확인서 — https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=13110000048

실무 해설:
- ZUZU 결성등록 FAQ — https://zuzu.network/resource/guide/establish-angel-association-faq/
- 쿼타북 개인투자조합 결성 절차 — https://quotabook.com/ko-blog/individual-investment-association-3
- 화음 법률도서관 — https://library.cello.bz/article/78-private-invest-spc-registry

내부 참조:
- 현재 위저드: `src/app/admin/fund-wizard/`
- 모두싸인 통합: `src/lib/esign/modusign.ts`
- 결성 트랜잭션: `src/app/admin/fund-wizard/actions.ts:181-370`
- Prisma 스키마: `prisma/schema.prisma:99~1072`
- v0.3 PRD 4.1: `docs/prd/admin/features.md:137-156`
- v3 V3-5~7 (결성 위저드 phase): `docs/prd-v3/README.md`
