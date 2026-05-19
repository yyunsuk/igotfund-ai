// LLM 펀드 결성 서류 자동생성 — PRD v3 V3-5
// 정관(charter) / 약정서(lpAgreement) / 투자방침서(investmentPolicy) 3종 draft를 한 번에 생성.
// thesis·sizing·terms 파라미터를 받아 Claude Opus 4.7로 한국어 초안을 만든다.
// 실제 결성 신고용은 LegalDocument 에 영속화 + 모두싸인 e-서명 단계로 이어진다.
import type { FundTrack } from '@prisma/client';
import { generateStructured, type GenerateResult } from './generate';

export interface FundDocsContent {
  charter: string;          // 정관(조합 계약서) 전문
  lpAgreement: string;      // LP 투자 약정서
  feeAgreement: string;     // 보수약정서 (관리보수 2% + 성과보수 20% hurdle 8%)
  investmentPolicy: string; // 투자 방침서
  summary: string;          // 한 단락 요약 — GP가 LP에게 공유할 핵심 포인트
  // P0-1 — KBAN 14종 필수 서류 (결성총회·동의서 계열)
  formationMinutes: string;     // 결성총회 의사록 (안건: 규약 승인 / GP 선임 / 투자방법)
  resolution: string;           // 의결서(서면결의서) — 조합원 전원 서명 슬롯 포함
  privacyConsentGp: string;     // 개인(신용)정보 수집·이용·제공 동의서 (GP용)
  privacyConsentLp: string;     // 개인(신용)정보 수집·이용·제공 동의서 (LP용)
}

const SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    charter: {
      type: 'string',
      description:
        '조합 계약서(정관) 전문 한국어. KBAN 표준규약 양식. 제1조 명칭·목적 ~ 부칙까지 조항 번호 포함. 출자 1좌 100만원·총액 1억원 이상·존속 5년 이상·GP 출자비중 3% 이상·등록 후 3년 내 출자총액 50% 이상 창업자(7년 내)·벤처기업 투자 의무 명시. 자본시장법·벤처투자법 준수, 49인 LP 한도 명시.',
    },
    lpAgreement: {
      type: 'string',
      description: 'LP 투자 약정서 — 약정액·캡콜·미납 처분·환매 제한 3년·전매 제한 등.',
    },
    feeAgreement: {
      type: 'string',
      description:
        '보수약정서 — 관리보수(연 2%, 결성액 기준, 분기 후취), 성과보수(잔여이익 20%, hurdle 8% IRR, catch-up 100%), 청산 시 정산·미수 보수 처리·중도 해지 시 일할 계산을 한국어 조항으로 명시.',
    },
    investmentPolicy: {
      type: 'string',
      description: '투자 방침서 — 도메인·thesis·분산 원칙·체크 사이즈 밴드·EXIT 전략.',
    },
    summary: {
      type: 'string',
      description: '한 단락(3~5문장) 요약. GP가 LP에게 첨부할 핵심 포인트.',
    },
    formationMinutes: {
      type: 'string',
      description:
        '결성총회 의사록 — 일시·장소(비대면 화상회의 가능)·참석 조합원·안건(규약 승인, GP 선임, 투자방법 결정)·표결 결과·결의사항·작성자 GP를 포함한 한국어 의사록. 비대면 결성총회를 명시적으로 기록.',
    },
    resolution: {
      type: 'string',
      description:
        '의결서(서면결의서) — 결성총회 안건에 대한 조합원 전원의 동의 의사 표시 양식. 조합원별 서명/날인 슬롯 포함. 미참석 조합원의 위임장 처리 안내.',
    },
    privacyConsentGp: {
      type: 'string',
      description:
        'GP용 개인(신용)정보 수집·이용·제공 동의서. 「개인정보보호법」·「신용정보의 이용 및 보호에 관한 법률」 준수. 수집 항목·이용 목적·보유 기간·동의 거부 권리 명시. GP 서명 슬롯.',
    },
    privacyConsentLp: {
      type: 'string',
      description:
        'LP용 개인(신용)정보 수집·이용·제공 동의서. LP의 개인정보(성명·주민번호·연락처·계좌)와 신용정보(신용평가 결과) 수집·이용·제3자 제공(중기부·KVIC·세무서)에 대한 동의. LP 서명 슬롯.',
    },
  },
  required: [
    'charter',
    'lpAgreement',
    'feeAgreement',
    'investmentPolicy',
    'summary',
    'formationMinutes',
    'resolution',
    'privacyConsentGp',
    'privacyConsentLp',
  ],
  additionalProperties: false,
};

const SYSTEM = `당신은 한국 마이크로 벤처투자조합(SPC/조합)의 결성 서류를 작성하는 법률·재무 AI다.
- 산출물은 자본시장법·벤처투자촉진법·민법상 조합 규정에 부합하는 표준 양식(KBAN 표준규약)을 따른다.
- 49인 LP 한도, 6개월 합산 원칙, 3년 환매 제한, 청약권유 규제를 명시적으로 반영한다.
- 모든 조항은 한국어 격식체. 숫자는 천 단위 콤마 + (KRW) 표기.
- 본 산출물은 **draft**이며 GP·법무 검토·서명을 거쳐야 효력이 발생한다는 점을 분명히 밝힌다.
- 결성총회는 비대면(화상회의)도 합법이며 의사록·의결서에 명시적으로 기록한다.
- 산출 형식은 사용자 요청 schema에 맞춰 JSON으로만 응답.`;

const TRACK_LABEL: Record<FundTrack, string> = {
  A_BLIND_POOL: 'Blind Pool (8~15개 분산)',
  B_PER_DEAL: 'Per-Deal SPV (단일 매물)',
  C_HYBRID: 'Hybrid (Blind + Side SPV)',
};

export interface FundDocsInput {
  fundName: string;
  gpName: string;
  domain: string;
  thesis: string;
  track: FundTrack;
  targetSizeKrw: number;
  minCheckKrw: number;
  maxCheckKrw: number;
  maxLps: number;
  durationMonths: number;
  rbiCapMultiple: number;
}

function buildPrompt(i: FundDocsInput): string {
  return [
    `## 펀드 결성 정보`,
    `- 펀드명: ${i.fundName}`,
    `- 운용 GP: ${i.gpName}`,
    `- 트랙: ${TRACK_LABEL[i.track]}`,
    `- 도메인: ${i.domain}`,
    `- thesis: ${i.thesis}`,
    `- 목표 결성액: KRW ${i.targetSizeKrw.toLocaleString()}원`,
    `- LP 약정 단위: KRW ${i.minCheckKrw.toLocaleString()} ~ ${i.maxCheckKrw.toLocaleString()}원`,
    `- LP 한도: ${i.maxLps}명 (자본시장법 49인 준수)`,
    `- 존속기간: ${i.durationMonths}개월 (${Math.round(i.durationMonths / 12)}년)`,
    `- RBI cap: ${i.rbiCapMultiple.toFixed(1)}x (출자금 ${i.rbiCapMultiple.toFixed(1)}배까지 매출쉐어 분배 후 잔여이익 GP carry 20%, hurdle 8%)`,
    ``,
    `위 정보로 한국어 결성 서류 8종(charter·lpAgreement·feeAgreement·investmentPolicy·formationMinutes·resolution·privacyConsentGp·privacyConsentLp) + summary를 JSON으로 작성하라.`,
  ].join('\n');
}

function buildMock(i: FundDocsInput): FundDocsContent {
  const yrs = Math.round(i.durationMonths / 12);
  const tn = (n: number) => n.toLocaleString();
  const charter = `【 ${i.fundName} 조합 계약서 (정관) — DRAFT 】

제1조 (명칭 및 목적)
본 조합은 "${i.fundName}"이라 칭하며, ${i.domain} 도메인의 AI 1인 창업가에 분산투자할 목적으로 결성한다.

제2조 (총 결성액 및 약정)
1. 총 결성액: KRW ${tn(i.targetSizeKrw)}원
2. LP 1인당 최소 약정: KRW ${tn(i.minCheckKrw)}원
3. LP 1인당 최대 약정: KRW ${tn(i.maxCheckKrw)}원
4. 총 LP 수: ${i.maxLps}인 이하 (자본시장법 6개월 합산 49인 한도 준수)

제3조 (존속기간)
본 조합은 결성일로부터 ${i.durationMonths}개월(${yrs}년) 이내에 청산을 완료한다.

제4조 (운용)
운용 GP: ${i.gpName}. GP는 thesis에 따라 8~15개 매물에 분산투자한다.
thesis: ${i.thesis}

제5조 (분배 우선순위)
1순위: LP 출자원금 회수
2순위: RBI 분배 (출자액의 ${i.rbiCapMultiple.toFixed(1)}배 cap)
3순위: GP 관리보수 (총 결성액 × 2.0% × ${yrs}년)
4순위: GP 성과보수 (잔여이익 × 20%, hurdle 8% IRR)

제6조 (환매 제한)
LP는 결성일로부터 3년간 출자지분의 양도·환매를 청구할 수 없다.

부칙
본 정관은 GP·LP 전원 서명일로부터 효력을 발한다.
※ 본 문서는 LLM이 생성한 DRAFT 이며 법무 검토·서명 후 효력이 발생합니다.`;

  const lpAgreement = `【 ${i.fundName} LP 투자 약정서 — DRAFT 】

제1조 (약정)
LP는 본 약정에 따라 KRW ${tn(i.minCheckKrw)} ~ ${tn(i.maxCheckKrw)}원 범위 내에서
GP에게 출자약정한다.

제2조 (캡콜)
GP는 약정금액을 결성일로부터 ${i.durationMonths}개월 이내에 분할 또는 일시 납입 요청할 수 있다.
LP는 캡콜 통지 후 14영업일 이내에 납입한다.

제3조 (미납 시 처분)
LP가 캡콜에 응하지 못할 경우, GP는 해당 약정 지분을 잔여 LP에게 우선 배정하거나 외부 양수자에게 매도할 수 있다.

제4조 (환매·전매 제한)
LP는 결성일로부터 3년간 출자지분의 양도·환매를 청구할 수 없다.
3년 경과 후 GP 승인 하에 Secondary 시장을 통해 양도 가능하다.

제5조 (정보 제공)
GP는 분기 IR 보고서를 LP에게 발송하며, LP는 데이터룸을 통해 매물 상세를 열람할 수 있다.

※ 본 약정은 모두싸인 e-서명으로 체결됩니다. 본 문서는 DRAFT.`;

  const mgmtFeeAnnualKrw = Math.round(i.targetSizeKrw * 0.02);
  const feeAgreement = `【 ${i.fundName} 보수약정서 — DRAFT 】

제1조 (관리보수)
1. 관리보수율: 연 2.0% (총 결성액 KRW ${tn(i.targetSizeKrw)}원 기준)
2. 연간 관리보수: KRW ${tn(mgmtFeeAnnualKrw)}원 (= ${tn(i.targetSizeKrw)} × 2.0%)
3. 지급 주기: 분기 말 후취, 분기 운영 종료 후 14영업일 이내 GP 계좌로 출금
4. 정산: 결성일 ~ 청산일 기준 일할 계산. 중도 해지·청산 시 잔여 기간은 환급한다.

제2조 (성과보수)
1. 성과보수율: 잔여이익(LP 출자원금 + RBI cap 분배 후 잔액)의 20%
2. Hurdle: 연환산 IRR 8% (이를 초과한 부분에 대해서만 성과보수 산정)
3. Catch-up: 100% (hurdle 초과분은 GP가 catch-up할 때까지 우선 분배)
4. 산정 시점: ${i.durationMonths}개월 청산 시점 (분기 분배 시는 적립만, 청산 시 일괄 정산)

제3조 (분배 우선순위 — 보수 관점)
1순위: LP 출자원금 회수
2순위: RBI 분배 (출자액의 ${i.rbiCapMultiple.toFixed(1)}배 cap)
3순위: GP 관리보수 (연 2% × ${yrs}년)
4순위: GP 성과보수 (잔여 20%, hurdle 8% IRR, catch-up 100%)

제4조 (미수·환급)
1. LP의 캡콜 미납으로 발생한 보수 손실은 미납 LP 지분에서 우선 차감한다.
2. GP의 결성 합법성 사유로 중도 해지 시 기지급 보수의 일할분만 환급한다.
3. 보수 분쟁은 한국상사중재원 중재로 해결한다.

부칙
본 약정은 GP·LP 전원 e-서명일로부터 효력을 발한다.
※ 본 문서는 LLM이 생성한 DRAFT이며 법무·세무 검토 후 효력이 발생합니다.`;

  const investmentPolicy = `【 ${i.fundName} 투자 방침서 — DRAFT 】

1. 투자 도메인
${i.domain}

2. Thesis
${i.thesis}

3. 분산 원칙
- ${TRACK_LABEL[i.track]}
- 1매물당 약정 단위: KRW ${tn(Math.round(i.targetSizeKrw / 8))}원 (총 결성액의 1/8 평균)
- 최소 8개 ~ 최대 15개 매물 분산

4. 체크 사이즈
- 최소: KRW ${tn(i.minCheckKrw)}원
- 최대: KRW ${tn(i.maxCheckKrw)}원

5. EXIT 전략
- 1차: M&A (Acquire/Fello/Thrive/GC 4채 매칭)
- 2차: Secondary 매도 (3년 lock 만료 후)
- 3차: 청산 분배

※ 본 방침은 LLM이 생성한 DRAFT입니다.`;

  const summary = `${i.fundName}는 ${TRACK_LABEL[i.track]} 트랙으로 ${i.domain} 도메인 AI 1인 창업가에 KRW ${tn(i.targetSizeKrw)}원을 ${i.maxLps}명 LP로부터 모집하여 분산투자한다. 존속 ${yrs}년, RBI ${i.rbiCapMultiple.toFixed(1)}x cap + GP carry 20%(hurdle 8%) 구조. 본 결성 서류 8종은 LLM draft이며 법무 검토·모두싸인 e-서명 후 효력 발생.`;

  // P0-1 — KBAN 14종 필수 서류 mock generator.
  // 실제 결성 시 GP명·LP명단·날짜는 결성 트랜잭션 후 자동 fill-in.
  const formationMinutes = `【 ${i.fundName} 결성총회 의사록 (DRAFT) 】

1. 일시: (결성총회 종료 후 자동 채움)
2. 장소: 비대면 — 화상회의 (KBAN 매뉴얼 p.5 — 결성총회 비대면 가능)
3. 의장: ${i.gpName} (업무집행조합원)
4. 참석 조합원: (조합원명부 기준 전원 — 위임장 제출자 포함)

【 안건 】

  제1호 의안: 규약(정관) 승인의 건
    - 본 결성총회에 첨부된 「${i.fundName} 정관」을 원안대로 승인한다.
    - 승인 시 조합원 전원의 동의를 갈음하며, 별도 동의서는 생략한다 (KBAN p.6).

  제2호 의안: 업무집행조합원(GP) 선임의 건
    - GP: ${i.gpName}
    - GP 출자비중: 출자금 총액의 3% 이상 (제9조)
    - 권한 위임: 정관·투자방침서에 따른 운용 전권

  제3호 의안: 투자 방법 및 매물 선정 기준의 건
    - 도메인: ${i.domain}
    - thesis: ${i.thesis}
    - 분산 원칙: ${TRACK_LABEL[i.track]}
    - 등록 후 3년 내 출자총액 50% 이상을 창업자(7년 내) 또는 벤처기업에 투자 (제32조)

【 결의 결과 】

  모든 안건 만장일치 가결.

【 작성 】
  ${i.gpName} (의장 / 업무집행조합원)
  (작성일: 결성총회 종료 후 자동)

※ 본 의사록은 LLM이 생성한 DRAFT이며, 실제 결성총회 종료 후 일시·참석자·결의 결과를 GP가 자동 채워 최종본으로 확정한다.`;

  const resolution = `【 ${i.fundName} 결성총회 의결서 (서면결의서) — DRAFT 】

본 의결서는 ${i.fundName} 결성총회에 부의된 아래 안건에 대한 조합원 전원의 동의 의사 표시이다.

  제1호 의안: 규약(정관) 승인 — [ 동의 ] [ 부동의 ]
  제2호 의안: 업무집행조합원(GP) ${i.gpName} 선임 — [ 동의 ] [ 부동의 ]
  제3호 의안: 투자 방법 및 매물 선정 기준 — [ 동의 ] [ 부동의 ]

【 조합원 서명 / 날인 】

  연번  조합원명          서명/날인        본인확인 수단
  ----  ----------------  ---------------  ---------------------------
  1     ${i.gpName} (GP)  ___________      (모두싸인 + PASS / 또는 인감)
  2     (LP1)             ___________      (모두싸인 + PASS)
  ...   ...               ...              ...

(미참석 조합원은 위임장 첨부)

※ 본 의결서는 조합원 전원 기명날인 또는 서명 필수 (KBAN 매뉴얼 p.6).
※ 전자서명 사용 시: 본인인증 수단(PASS 등 KISA 등록 전자서명인증사업자) + GP 소명서 + 감사추적증명서 첨부.

작성일: (결성총회 종료 후 자동)
조합인감: ㅤㅤ(조합인감 등록 후 자동 합성)`;

  const privacyConsentGp = `【 ${i.fundName} 개인(신용)정보 수집·이용·제공 동의서 (GP용) — DRAFT 】

본인은 「개인정보 보호법」 및 「신용정보의 이용 및 보호에 관한 법률」에 따라 아래와 같이 본인의 개인(신용)정보를 ${i.fundName} 업무집행조합원(GP) 및 관련 기관이 수집·이용·제공하는 것에 동의합니다.

1. 수집·이용 항목
   - 성명, 생년월일, 주민등록번호, 주소, 연락처
   - 신용정보(신용평가 점수, 채무 현황 — 신청일 전 7일 이내 신용정보조회서 발급용)
   - 출자 정보(출자좌수, 출자금, 입금 계좌)

2. 수집·이용 목적
   - 개인투자조합 결성·등록 신청 (벤처투자 촉진에 관한 법률 제12조)
   - 중소벤처기업부·KVIC·관할세무서·금융기관 제출용
   - GP 자격 검증 (출자비중 3% 이상, 채무 1천만원 초과 채무 부재)

3. 보유·이용 기간
   - 조합 청산 후 7년 (벤처투자법 시행규칙)

4. 제3자 제공
   - 중소벤처기업부 (VICS 등록)
   - 한국벤처투자(KVIC) (결성 신고)
   - 관할 세무서 (고유번호증 발급)
   - 금융기관 (조합 계좌 개설·잔액증명)

5. 동의 거부 권리
   - 본인은 동의를 거부할 수 있으나, 거부 시 조합 결성·운영이 불가합니다.

위 사항에 동의합니다.

  GP 성명: ${i.gpName} (서명/날인 _______)
  작성일: (결성총회 종료 후 자동)

※ 본 동의서는 LLM이 생성한 DRAFT이며 실제 결성 시 GP가 서명·날인하여 효력 발생.`;

  const privacyConsentLp = `【 ${i.fundName} 개인(신용)정보 수집·이용·제공 동의서 (LP용) — DRAFT 】

본인은 「개인정보 보호법」 및 「신용정보의 이용 및 보호에 관한 법률」에 따라 아래와 같이 본인의 개인(신용)정보를 ${i.fundName}이(가) 수집·이용·제공하는 것에 동의합니다.

1. 수집·이용 항목
   - 성명, 생년월일, 주민등록번호 (조특법 16조 소득공제 신고용)
   - 주소, 연락처, 이메일
   - 출자 정보(출자좌수, 약정금액, 납입금액, 입금 계좌)
   - K-AC 전문개인투자자 자격 정보(해당 시)

2. 수집·이용 목적
   - LP 약정서 체결 및 출자 처리
   - 개인투자조합 등록 신청 첨부 (벤처투자 촉진에 관한 법률 제12조)
   - 조특법 16조 소득공제 신고용 출자확인서 발급
   - 분기 IR 보고서 발송 및 분배금 지급

3. 보유·이용 기간
   - 조합 청산 후 7년 (벤처투자법 시행규칙)

4. 제3자 제공
   - 중소벤처기업부 (VICS 등록 — 조합원명부)
   - 관할 세무서 (조특법 16조 소득공제)
   - 한국엔젤투자협회(KBAN) (전문개인투자자 자격 확인 — 해당 시)
   - 금융기관 (출자 입금 확인)

5. 동의 거부 권리
   - 본인은 동의를 거부할 수 있으나, 거부 시 LP 가입 및 출자가 불가합니다.

6. 미성년자 (만 19세 미만)
   - 미성년 LP는 법정대리인의 동의 및 서명/날인 필수 (KBAN 매뉴얼 p.6).

위 사항에 동의합니다.

  LP 성명: ____________ (서명/날인 _______)
  생년월일: ____________
  작성일: ____________

※ 본 동의서는 LLM이 생성한 DRAFT이며 LP 가입 시 LP가 서명·날인하여 효력 발생.
※ 전자서명 사용 시 모두싸인 + PASS/KB모바일/카카오/금융인증서 본인인증 후 서명.`;

  return {
    charter,
    lpAgreement,
    feeAgreement,
    investmentPolicy,
    summary,
    formationMinutes,
    resolution,
    privacyConsentGp,
    privacyConsentLp,
  };
}

export async function generateFundDocsContent(
  i: FundDocsInput,
): Promise<GenerateResult<FundDocsContent>> {
  return generateStructured<FundDocsContent>({
    feature: 'fund_docs',
    system: SYSTEM,
    prompt: buildPrompt(i),
    schema: SCHEMA,
    mock: buildMock(i),
    maxTokens: 8000,
  });
}
