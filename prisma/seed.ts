/**
 * igotfund-ai seed (v3.x)
 *
 * 시드 데이터 — 모든 케이스 커버:
 *   • 사용자 4종 (ADMIN / GP × 3 / LP × 8 / Founder × 6)
 *   • 펀드 4개 (RAISING / INVESTING / CLOSED)
 *   • 매물 6개 + DD 노트 + DM 채널 + 분기 raw data + LLM draft
 *   • 약정: NEW/SIGNED/FUNDED/3년이상 lock 만료
 *   • 분배: RBI / DIVIDEND / EXIT_PROCEEDS — 다양 시점
 *   • Secondary 매물: OPEN / MATCHING / SETTLED
 *   • EXIT 후보: 4채(Acquire/Fello/Thrive/GC) × 다양 stage
 *   • e-서명 발송 history: CREATED/SENT/SIGNED
 *   • KVIC 제출: UNSUBMITTED/SUBMITTED/ACCEPTED
 *   • AML / K-AC 검증 결과 audit
 *   • LLM 호출 audit (dd_note / ir_draft / fund_docs)
 */

import {
  PrismaClient,
  UserRole,
  GPScenario,
  FundTrack,
  FundStatus,
  CommitmentStatus,
  DealCase,
  DealStage,
  DistributionKind,
  ComplianceSeverity,
  InboxKind,
  SecondaryListingStatus,
  TaxScheduleKind,
  TaxScheduleStatus,
  DataRoomCategory,
  ViewerRole,
  LegalDocCategory,
  LegalDocStatus,
  IntegrationStatus,
  SystemEventLevel,
  CommunityEventKind,
  ExitChannel,
  ExitStage,
  EsignStatus,
  KvicStatus,
  AmlResult,
} from '@prisma/client';
import { hashSync } from 'bcrypt-ts';

const prisma = new PrismaClient();

// 시드 사용자 공통 password — dev에서만 사용. 운영 시 사용자별 reset 흐름 필요.
const SEED_PASSWORD = 'demo1357';
const SEED_PASSWORD_HASH = hashSync(SEED_PASSWORD, 10);

const KRW = (eok: number) => BigInt(Math.round(eok * 100_000_000));
const MAN = (man: number) => BigInt(Math.round(man * 10_000));
const day = 86_400_000;

async function reset() {
  // child 먼저 — 외래키 무결성
  await prisma.amlVerification.deleteMany();
  await prisma.esignRequest.deleteMany();
  await prisma.exitProspect.deleteMany();
  await prisma.kvicSubmission.deleteMany();
  await prisma.founderQuarterReport.deleteMany();
  await prisma.llmCall.deleteMany();
  await prisma.distribution.deleteMany();
  await prisma.commitment.deleteMany();
  await prisma.fundFavorite.deleteMany();
  await prisma.ddNote.deleteMany();
  await prisma.dealGpStatus.deleteMany();
  await prisma.fundDeal.deleteMany();
  await prisma.fundQA.deleteMany();
  await prisma.irReport.deleteMany();
  await prisma.inboxMessage.deleteMany();
  await prisma.userPreference.deleteMany();
  await prisma.secondaryListing.deleteMany();
  await prisma.revenue.deleteMany();
  await prisma.taxSchedule.deleteMany();
  await prisma.accountant.deleteMany();
  await prisma.dataRoomViewer.deleteMany();
  await prisma.dataRoomFile.deleteMany();
  await prisma.legalAuditLog.deleteMany();
  await prisma.legalDocument.deleteMany();
  await prisma.integration.deleteMany();
  await prisma.systemEvent.deleteMany();
  await prisma.fundChannel.deleteMany();
  await prisma.domainReport.deleteMany();
  await prisma.eventRsvp.deleteMany();
  await prisma.communityEvent.deleteMany();
  await prisma.gpReview.deleteMany();
  await prisma.dmMessage.deleteMany();
  await prisma.dmChannel.deleteMany();
  await prisma.kAcApplication.deleteMany();
  await prisma.fund.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.complianceEvent.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  console.log('🧹 Resetting database...');
  await reset();

  console.log('👤 Seeding users...');

  // ── ADMIN — 플랫폼 운영자 (impersonate 가능)
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@igotfund.io',
      name: '운영자',
      passwordHash: SEED_PASSWORD_HASH,
      role: UserRole.ADMIN,
    },
  });

  // ── GP
  const gpJung = await prisma.user.create({
    data: {
      email: 'gp.jung@igotfund.io',
      name: '정한울',
      passwordHash: SEED_PASSWORD_HASH,
      role: UserRole.GP,
      gpScenario: GPScenario.S1_ETF_MANAGER,
      gpThesis:
        'AI Agent 도메인 시드 ₩2~5억. 카카오벤처스 7년, 2 EXIT. 회의록·법률·HR·CS 영역의 1인 SaaS 8~15개 분산.',
      gpKacVerified: true,
      gpKacAt: new Date('2025-08-01'),
      gpYearsExp: 7,
      gpPriorExits: 2,
      gpLpNps: 78,
      gpResponseSlaHours: 24,
    },
  });
  const gpChoi = await prisma.user.create({
    data: {
      email: 'gp.choi@igotfund.io',
      name: '최서희',
      passwordHash: SEED_PASSWORD_HASH,
      role: UserRole.GP,
      gpScenario: GPScenario.S2_THEME_FUND,
      gpThesis: 'B2B SaaS — 한국 SMB·중견기업 영업 자동화. 전 세일즈포스 PM.',
      gpKacVerified: true,
      gpKacAt: new Date('2025-11-10'),
      gpYearsExp: 9,
      gpPriorExits: 1,
      gpLpNps: 65,
      gpResponseSlaHours: 48,
    },
  });
  const gpLee = await prisma.user.create({
    data: {
      email: 'gp.lee@igotfund.io',
      name: '이서연',
      passwordHash: SEED_PASSWORD_HASH,
      role: UserRole.GP,
      gpScenario: GPScenario.S6_FOUNDER_GP,
      gpThesis: 'Solo founder가 직접 운영하는 작은 펀드. EXIT 경험자 위주.',
      gpKacVerified: true,
      gpKacAt: new Date('2026-02-12'),
      gpYearsExp: 4,
      gpPriorExits: 1,
      gpLpNps: 72,
    },
  });

  // ── LP
  const lpData = [
    { name: '김재현', email: 'lp.kim@example.com', tax: 49.5, qualified: true },
    { name: '박소영', email: 'lp.park@example.com', tax: 41.8, qualified: true },
    { name: '이민호', email: 'lp.minho@example.com', tax: 38.5, qualified: true },
    { name: '조윤정', email: 'lp.yoon@example.com', tax: 35.2, qualified: false },
    { name: '한지수', email: 'lp.han@example.com', tax: 41.8, qualified: true },
    { name: '서민재', email: 'lp.seo@example.com', tax: 26.4, qualified: false },
    { name: '윤다은', email: 'lp.yun@example.com', tax: 49.5, qualified: true },
    { name: '강우진', email: 'lp.kang@example.com', tax: 41.8, qualified: true },
  ];
  const lps = await Promise.all(
    lpData.map((d, i) =>
      prisma.user.create({
        data: {
          email: d.email,
          name: d.name,
          passwordHash: SEED_PASSWORD_HASH,
          role: UserRole.LP,
          lpKycPassed: true,
          lpKycAt: new Date(Date.now() - (60 - i * 4) * day),
          lpTaxRate: d.tax,
          lpQualified: d.qualified,
        },
      }),
    ),
  );

  // ── Founder
  const founders = await Promise.all(
    [
      { name: '권영민', email: 'f.kwon@example.com', case: DealCase.A_REVENUE_NO_CORP },
      { name: '문지훈', email: 'f.moon@example.com', case: DealCase.B_IDEA_TRACK },
      { name: '백나래', email: 'f.baek@example.com', case: DealCase.C_MVP_CORP },
      { name: '오현수', email: 'f.oh@example.com', case: DealCase.A_REVENUE_NO_CORP },
      { name: '신유진', email: 'f.shin@example.com', case: DealCase.MATURE },
      { name: '장민혁', email: 'f.jang@example.com', case: DealCase.B_IDEA_TRACK },
    ].map((d) =>
      prisma.user.create({
        data: {
          email: d.email,
          name: d.name,
          passwordHash: SEED_PASSWORD_HASH,
          role: UserRole.FOUNDER,
          founderCase: d.case,
        },
      }),
    ),
  );

  // ─────────────────────────────────────────────────────────────────
  // Funds — RAISING / INVESTING / CLOSED 모두 포함
  // ─────────────────────────────────────────────────────────────────
  console.log('💰 Seeding funds...');
  const fundAgent = await prisma.fund.create({
    data: {
      name: 'Agent Seed Fund 2026',
      slug: 'agent-seed-2026',
      domain: 'AI Agent',
      thesis:
        'Agent SaaS 시드 단계 — ₩2~5억 분산투자. 회의록·법률·HR·CS 영역의 AI agent 8~12개 포트폴리오.',
      track: FundTrack.A_BLIND_POOL,
      status: FundStatus.RAISING,
      targetSize: KRW(15),
      raisedAmount: KRW(8.7),
      minCheck: MAN(3000),
      maxCheck: MAN(50000),
      raisingOpenAt: new Date('2026-04-01'),
      targetCloseAt: new Date('2026-06-30'),
      durationMonths: 48,
      maxLps: 49,
      gpId: gpJung.id,
    },
  });
  const fundB2B = await prisma.fund.create({
    data: {
      name: 'B2B SaaS Korea Fund I',
      slug: 'b2b-saas-korea-i',
      domain: 'B2B SaaS',
      thesis: 'SMB·중견 영업 자동화 8개 분산. 평균 체크 ₩3억.',
      track: FundTrack.A_BLIND_POOL,
      status: FundStatus.RAISING,
      targetSize: KRW(20),
      raisedAmount: KRW(11),
      minCheck: MAN(5000),
      raisingOpenAt: new Date('2026-03-15'),
      targetCloseAt: new Date('2026-07-15'),
      durationMonths: 60,
      gpId: gpChoi.id,
    },
  });
  const fundExit = await prisma.fund.create({
    data: {
      name: 'Solo Founder Micro Fund 2025',
      slug: 'solo-founder-2025',
      domain: 'Cross-domain',
      thesis: 'EXIT 경험 창업자가 운영하는 micro fund. 5~7개 분산.',
      track: FundTrack.C_HYBRID,
      status: FundStatus.INVESTING,
      targetSize: KRW(8),
      raisedAmount: KRW(8),
      minCheck: MAN(3000),
      raisingOpenAt: new Date('2025-09-01'),
      targetCloseAt: new Date('2025-12-15'),
      durationMonths: 48,
      gpId: gpLee.id,
    },
  });
  const fundSpv = await prisma.fund.create({
    data: {
      name: 'Pictalk Series Seed SPV',
      slug: 'pictalk-spv',
      domain: 'AI Agent',
      thesis: '단일 매물 SPV — Pictalk (회의록 AI agent).',
      track: FundTrack.B_PER_DEAL,
      status: FundStatus.CLOSED,
      targetSize: KRW(2),
      raisedAmount: KRW(2),
      minCheck: MAN(2000),
      raisingOpenAt: new Date('2026-01-10'),
      targetCloseAt: new Date('2026-02-10'),
      durationMonths: 48,
      gpId: gpJung.id,
    },
  });

  // ── Legacy CLOSED fund — 3년 이상 운용 → Secondary 양도 가능 시드
  const fundLegacy = await prisma.fund.create({
    data: {
      name: 'Vertical AI Pre-A 2022',
      slug: 'vertical-ai-2022',
      domain: 'Vertical AI',
      thesis: '의료·법률·교육 Vertical AI 시드. 2022 결성, 회수 진행 중.',
      track: FundTrack.A_BLIND_POOL,
      status: FundStatus.INVESTING,
      targetSize: KRW(10),
      raisedAmount: KRW(10),
      minCheck: MAN(3000),
      raisingOpenAt: new Date('2022-06-01'),
      targetCloseAt: new Date('2022-08-31'),
      durationMonths: 60,
      gpId: gpJung.id,
    },
  });

  console.log('📦 Seeding deals...');
  const deals = await Promise.all(
    [
      {
        slug: 'pictalk',
        name: 'Pictalk',
        oneLiner: '회의 라이브 요약 + 액션아이템 추출 AI agent',
        domain: 'AI Agent',
        case: DealCase.A_REVENUE_NO_CORP,
        mrr: 720,
        growth: 18.4,
        users: 412,
        founder: founders[0],
        round: 'Seed',
        roundSize: KRW(2),
        valuation: KRW(20),
        demoUrl: 'https://demo.example.com/pictalk',
        blurb: 'Agent SaaS · MRR ₩720만 · MoM 18% · 검토 중인 GP 3',
      },
      {
        slug: 'lawmate',
        name: 'LawMate',
        oneLiner: '계약서 LLM 리뷰 + 위험조항 하이라이트',
        domain: 'AI Agent',
        case: DealCase.B_IDEA_TRACK,
        mrr: 0,
        users: 0,
        founder: founders[1],
        round: 'Pre-seed',
        roundSize: KRW(1.5),
        valuation: KRW(15),
        blurb: 'Agent SaaS · 베타 · 시리얼 창업자',
      },
      {
        slug: 'hrnow',
        name: 'HRNow',
        oneLiner: '온보딩·근태·연차 자동 — Slack agent',
        domain: 'AI Agent',
        case: DealCase.C_MVP_CORP,
        mrr: 320,
        growth: 9.2,
        users: 88,
        founder: founders[2],
        round: 'Seed',
        roundSize: KRW(3),
        valuation: KRW(28),
        blurb: 'Agent SaaS · MRR ₩320만 · MoM 9%',
      },
      {
        slug: 'salesform',
        name: 'SalesForm',
        oneLiner: 'B2B 영업 데이터 자동수집 + LLM 인사이트',
        domain: 'B2B SaaS',
        case: DealCase.A_REVENUE_NO_CORP,
        mrr: 1500,
        growth: 12.1,
        users: 38,
        founder: founders[3],
        round: 'Seed',
        roundSize: KRW(4),
        valuation: KRW(35),
        blurb: 'B2B SaaS · MRR ₩1,500만 · 38 paid teams',
      },
      {
        slug: 'cscopilot',
        name: 'CSCopilot',
        oneLiner: '고객문의 LLM 자동분류·1차응대 agent',
        domain: 'AI Agent',
        case: DealCase.A_REVENUE_NO_CORP,
        mrr: 980,
        growth: 22.5,
        users: 142,
        founder: founders[4],
        round: 'Pre-A',
        roundSize: KRW(8),
        valuation: KRW(80),
        blurb: 'Agent SaaS · MRR ₩980만 · MoM 22%',
      },
      {
        slug: 'devco',
        name: 'DevCo',
        oneLiner: '코드리뷰 자동화 — PR-bot agent',
        domain: 'AI Agent',
        case: DealCase.B_IDEA_TRACK,
        mrr: 0,
        users: 0,
        founder: founders[5],
        round: 'Pre-seed',
        roundSize: KRW(1),
        valuation: KRW(10),
        blurb: 'Agent SaaS · 베타 · 전직 PM',
      },
    ].map((d) =>
      prisma.deal.create({
        data: {
          companyName: d.name,
          slug: d.slug,
          oneLiner: d.oneLiner,
          domain: d.domain,
          caseType: d.case,
          mrrKrw: d.mrr ? MAN(d.mrr) : null,
          arrKrw: d.mrr ? MAN(d.mrr * 12) : null,
          mrrGrowth30d: d.growth ?? null,
          paidUsers: d.users ?? null,
          roundType: d.round,
          roundSize: d.roundSize,
          valuation: d.valuation,
          demoUrl: d.demoUrl ?? null,
          blurb: d.blurb,
          founderId: d.founder.id,
        },
      }),
    ),
  );

  console.log('🔗 Linking funds ↔ deals...');
  await Promise.all([
    prisma.fundDeal.create({
      data: {
        fundId: fundAgent.id,
        dealId: deals[0].id,
        stage: DealStage.COMMITTED,
        investedAmount: KRW(2),
        investedAt: new Date('2026-02-12'),
      },
    }),
    prisma.fundDeal.create({
      data: { fundId: fundAgent.id, dealId: deals[1].id, stage: DealStage.DD },
    }),
    prisma.fundDeal.create({
      data: { fundId: fundAgent.id, dealId: deals[2].id, stage: DealStage.NEGOTIATING },
    }),
    prisma.fundDeal.create({
      data: { fundId: fundAgent.id, dealId: deals[4].id, stage: DealStage.SCREENING },
    }),
    prisma.fundDeal.create({
      data: { fundId: fundAgent.id, dealId: deals[5].id, stage: DealStage.SCREENING },
    }),
    prisma.fundDeal.create({
      data: { fundId: fundB2B.id, dealId: deals[3].id, stage: DealStage.DD },
    }),
    prisma.fundDeal.create({
      data: { fundId: fundB2B.id, dealId: deals[4].id, stage: DealStage.SCREENING },
    }),
    prisma.fundDeal.create({
      data: {
        fundId: fundSpv.id,
        dealId: deals[0].id,
        stage: DealStage.COMMITTED,
        investedAmount: KRW(2),
        investedAt: new Date('2026-02-10'),
      },
    }),
    // Legacy 2022 fund — 4개 매물 투자 완료
    prisma.fundDeal.create({
      data: {
        fundId: fundLegacy.id,
        dealId: deals[2].id,
        stage: DealStage.COMMITTED,
        investedAmount: KRW(1.5),
        investedAt: new Date('2022-11-20'),
      },
    }),
    prisma.fundDeal.create({
      data: {
        fundId: fundLegacy.id,
        dealId: deals[4].id,
        stage: DealStage.COMMITTED,
        investedAmount: KRW(2),
        investedAt: new Date('2023-02-10'),
      },
    }),
  ]);

  console.log('🧠 Seeding GP deal statuses + DD notes...');
  for (const deal of deals) {
    await prisma.dealGpStatus.create({
      data: {
        gpId: gpJung.id,
        dealId: deal.id,
        stage:
          deal.slug === 'pictalk'
            ? DealStage.COMMITTED
            : deal.slug === 'hrnow'
              ? DealStage.NEGOTIATING
              : deal.slug === 'lawmate'
                ? DealStage.DD
                : DealStage.SCREENING,
        score:
          deal.slug === 'pictalk'
            ? 88
            : deal.slug === 'hrnow'
              ? 76
              : deal.slug === 'cscopilot'
                ? 81
                : 64,
        starred: ['pictalk', 'cscopilot', 'salesform'].includes(deal.slug),
      },
    });
  }
  await prisma.ddNote.create({
    data: {
      dealId: deals[0].id,
      gpId: gpJung.id,
      thesis:
        'Agent Seed Fund의 회의생산성 thesis와 정확히 fit. 라이브 요약이 GTM 시점의 magic moment.',
      market:
        '한국 100인 이하 SaaS 4.7만개 × ARPU ₩50만 = TAM 약 ₩2,800억.',
      product:
        'Whisper.cpp on-device + Claude 3.5 요약. 회의 끝 5초 내 액션아이템 Slack post.',
      team: '권영민 (전 라인 PM, 회의문화 토픽 4년) + CTO 채용 진행 중.',
      risks:
        'Notion AI / Granola 한국 진출 시 압박. 가격 sensitivity 검증 필요.',
      recommendation: 'INVEST',
      llmModel: 'claude-opus-4-7',
    },
  });
  await prisma.ddNote.create({
    data: {
      dealId: deals[2].id,
      gpId: gpJung.id,
      thesis: 'HR agent로 thesis 좁다. Side SPV 검토 가능.',
      market: '국내 HR SaaS 시장 ₩900억, 2026 CAGR 14%.',
      product: 'Slack-first agent. 어드민 대시보드는 약함.',
      team: '백나래 — 전 직장 HR 8년, 사내 첫 AI 도입 주도.',
      risks: '플렉스·시프티가 본격 LLM 진입 시 차별화 약화.',
      recommendation: 'MORE_DATA',
      llmModel: 'claude-opus-4-7',
    },
  });
  await prisma.ddNote.create({
    data: {
      dealId: deals[4].id,
      gpId: gpJung.id,
      thesis: 'CSCopilot는 GTM 검증된 매물 — Agent fund thesis 정중앙.',
      market: 'CS 자동화 글로벌 TAM $4.2B. 한국 ₩1,200억.',
      product: 'Slack/Channeltalk 양방향 + AI 분류 정확도 92%.',
      team: '신유진 — 전 토스CS 5년, GTM 직접 진두지휘.',
      risks: 'CS 외주 영역 확장 시 가격 압박. churn 검증 필요.',
      recommendation: 'INVEST',
      llmModel: 'claude-opus-4-7',
    },
  });

  console.log('✍️  Seeding commitments...');
  // 최근 commitment + 3년 이상 lock 만료 commitment (Secondary 시드용)
  const commits = await Promise.all([
    // 최근 Agent fund
    prisma.commitment.create({
      data: {
        fundId: fundAgent.id,
        lpId: lps[0].id,
        amount: MAN(5000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2026-04-08'),
        fundedAt: new Date('2026-04-12'),
        expectedTaxRefund: MAN(2475),
      },
    }),
    prisma.commitment.create({
      data: {
        fundId: fundAgent.id,
        lpId: lps[1].id,
        amount: MAN(3000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2026-04-15'),
        fundedAt: new Date('2026-04-18'),
        expectedTaxRefund: MAN(1254),
      },
    }),
    prisma.commitment.create({
      data: {
        fundId: fundAgent.id,
        lpId: lps[2].id,
        amount: MAN(2000),
        status: CommitmentStatus.SIGNED,
        signedAt: new Date('2026-05-02'),
      },
    }),
    prisma.commitment.create({
      data: {
        fundId: fundAgent.id,
        lpId: lps[4].id,
        amount: MAN(4000),
        status: CommitmentStatus.SIGNED,
        signedAt: new Date('2026-05-05'),
      },
    }),
    // B2B
    prisma.commitment.create({
      data: {
        fundId: fundB2B.id,
        lpId: lps[0].id,
        amount: MAN(5000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2026-04-01'),
        fundedAt: new Date('2026-04-05'),
        expectedTaxRefund: MAN(2475),
      },
    }),
    prisma.commitment.create({
      data: {
        fundId: fundB2B.id,
        lpId: lps[6].id,
        amount: MAN(3000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2026-03-22'),
        fundedAt: new Date('2026-03-25'),
        expectedTaxRefund: MAN(1485),
      },
    }),
    // Solo Founder fund — INVESTING (시작 1.5년 경과)
    prisma.commitment.create({
      data: {
        fundId: fundExit.id,
        lpId: lps[0].id,
        amount: MAN(3000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2025-11-15'),
        fundedAt: new Date('2025-11-20'),
        expectedTaxRefund: MAN(1485),
      },
    }),
    prisma.commitment.create({
      data: {
        fundId: fundExit.id,
        lpId: lps[7].id,
        amount: MAN(5000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2025-11-10'),
        fundedAt: new Date('2025-11-14'),
        expectedTaxRefund: MAN(2475),
      },
    }),
    // SPV (Pictalk) — 단일 매물
    prisma.commitment.create({
      data: {
        fundId: fundSpv.id,
        lpId: lps[1].id,
        amount: MAN(2000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2026-01-25'),
        fundedAt: new Date('2026-01-28'),
        expectedTaxRefund: MAN(990),
      },
    }),
    // Legacy Vertical AI 2022 — 3.5년 lock 만료 (Secondary 가능)
    prisma.commitment.create({
      data: {
        fundId: fundLegacy.id,
        lpId: lps[0].id,
        amount: MAN(5000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2022-09-01'),
        fundedAt: new Date('2022-09-15'),
        expectedTaxRefund: MAN(2475),
      },
    }),
    prisma.commitment.create({
      data: {
        fundId: fundLegacy.id,
        lpId: lps[2].id,
        amount: MAN(3000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2022-09-05'),
        fundedAt: new Date('2022-09-20'),
        expectedTaxRefund: MAN(1485),
      },
    }),
    prisma.commitment.create({
      data: {
        fundId: fundLegacy.id,
        lpId: lps[3].id,
        amount: MAN(2000),
        status: CommitmentStatus.FUNDED,
        signedAt: new Date('2022-10-15'),
        fundedAt: new Date('2022-10-25'),
        expectedTaxRefund: MAN(990),
      },
    }),
  ]);

  console.log('💸 Seeding distributions (RBI/DIVIDEND/EXIT_PROCEEDS)...');
  await Promise.all([
    // Solo Founder fund RBI 분배 (lp.kim)
    prisma.distribution.create({
      data: {
        commitmentId: commits[6].id,
        kind: DistributionKind.RBI,
        amount: MAN(42),
        paidAt: new Date('2026-01-10'),
        note: 'Pictalk Q4 2025 RBI 분배',
      },
    }),
    prisma.distribution.create({
      data: {
        commitmentId: commits[6].id,
        kind: DistributionKind.RBI,
        amount: MAN(58),
        paidAt: new Date('2026-04-10'),
        note: 'Pictalk Q1 2026 RBI 분배',
      },
    }),
    prisma.distribution.create({
      data: {
        commitmentId: commits[7].id,
        kind: DistributionKind.RBI,
        amount: MAN(95),
        paidAt: new Date('2026-04-10'),
        note: 'Pictalk Q1 2026 RBI 분배',
      },
    }),
    // Legacy 2022 fund — 3년+ 누적 분배
    prisma.distribution.create({
      data: {
        commitmentId: commits[9].id,
        kind: DistributionKind.RBI,
        amount: MAN(120),
        paidAt: new Date('2023-12-15'),
        note: 'Vertical AI 1차년 RBI 분배',
      },
    }),
    prisma.distribution.create({
      data: {
        commitmentId: commits[9].id,
        kind: DistributionKind.RBI,
        amount: MAN(180),
        paidAt: new Date('2024-12-15'),
        note: 'Vertical AI 2차년 RBI 분배',
      },
    }),
    prisma.distribution.create({
      data: {
        commitmentId: commits[9].id,
        kind: DistributionKind.EXIT_PROCEEDS,
        amount: MAN(2400),
        paidAt: new Date('2025-08-20'),
        note: 'LegalGPT 매각 (LP 80% 분배)',
      },
    }),
    prisma.distribution.create({
      data: {
        commitmentId: commits[10].id,
        kind: DistributionKind.RBI,
        amount: MAN(70),
        paidAt: new Date('2023-12-15'),
      },
    }),
    prisma.distribution.create({
      data: {
        commitmentId: commits[10].id,
        kind: DistributionKind.EXIT_PROCEEDS,
        amount: MAN(1440),
        paidAt: new Date('2025-08-20'),
        note: 'LegalGPT 매각 분배',
      },
    }),
    prisma.distribution.create({
      data: {
        commitmentId: commits[11].id,
        kind: DistributionKind.RBI,
        amount: MAN(45),
        paidAt: new Date('2023-12-15'),
      },
    }),
    prisma.distribution.create({
      data: {
        commitmentId: commits[11].id,
        kind: DistributionKind.EXIT_PROCEEDS,
        amount: MAN(960),
        paidAt: new Date('2025-08-20'),
        note: 'LegalGPT 매각 분배',
      },
    }),
  ]);

  console.log('📰 Seeding IR reports + QA...');
  await prisma.irReport.create({
    data: {
      fundId: fundExit.id,
      authorId: gpLee.id,
      quarter: '2026-Q1',
      title: 'Solo Founder Micro Fund 2025 — 1분기 보고',
      body: '5개 매물 중 3개 NDR 견조, Pictalk 매출 18% MoM. RBI 분배 ₩100만 합산 송금 완료.',
      publishedAt: new Date('2026-04-15'),
    },
  });
  await prisma.irReport.create({
    data: {
      fundId: fundLegacy.id,
      authorId: gpJung.id,
      quarter: '2025-Q3',
      title: 'Vertical AI Pre-A 2022 — LegalGPT 매각 정산 완료',
      body: 'LegalGPT 매각가 ₩48억 — LP 80% 분배 완료. 잔여 3개 매물 운용 중.',
      publishedAt: new Date('2025-08-25'),
    },
  });
  await prisma.fundQA.create({
    data: {
      fundId: fundAgent.id,
      askedById: lps[0].id,
      question: 'IPO/M&A 한 건도 없으면 4년 후 회수율은?',
      answer:
        'RBI default tier가 1.5x cap이므로 신주 + RBI 합산 가정 시 분산 8~12개 기준 약 1.2~1.4x 기대.',
      askedAt: new Date('2026-04-10'),
      answeredAt: new Date('2026-04-10'),
    },
  });

  console.log('⚐ Seeding compliance events...');
  await prisma.complianceEvent.createMany({
    data: [
      {
        fundId: fundAgent.id,
        kind: '49_THRESHOLD',
        severity: ComplianceSeverity.WARN,
        message: '49인 한도 중 11명 약정. 잔여 38슬롯.',
        metadata: { commitments: 11, max: 49 },
      },
      {
        fundId: fundAgent.id,
        kind: 'SUSPICIOUS_LANG',
        severity: ComplianceSeverity.DANGER,
        message: '"확정 수익률" 표현 발견 (LP 발송 초안). 자동 차단됨.',
        metadata: { phrase: '확정 수익률 25%' },
      },
      {
        fundId: fundLegacy.id,
        kind: 'SIX_MONTH_AGG',
        severity: ComplianceSeverity.SAFE,
        message: '6개월 합산 unique LP 13명 — 안전',
        metadata: { count: 13 },
      },
    ],
  });

  console.log('⭐ Favorites...');
  await prisma.fundFavorite.createMany({
    data: [
      { userId: lps[1].id, fundId: fundAgent.id },
      { userId: lps[3].id, fundId: fundB2B.id },
      { userId: lps[5].id, fundId: fundLegacy.id },
    ],
  });

  // ─────────────────────────────────────────────────────────────────
  // PRD v3 신규 모델 — KvicSubmission / EsignRequest / ExitProspect / AmlVerification
  // FounderQuarterReport / LlmCall
  // ─────────────────────────────────────────────────────────────────

  console.log('🅺 KVIC submissions...');
  await prisma.kvicSubmission.createMany({
    data: [
      {
        fundId: fundLegacy.id,
        gpId: gpJung.id,
        status: KvicStatus.ACCEPTED,
        externalRef: 'KVIC-2022-08812',
        submittedAt: new Date('2022-08-12'),
        acceptedAt: new Date('2022-08-20'),
        packageJson: {
          fundName: fundLegacy.name,
          domain: 'Vertical AI',
          maxLps: 49,
          recruitedLps: 18,
          generatedAt: '2022-08-10',
        },
      },
      {
        fundId: fundExit.id,
        gpId: gpLee.id,
        status: KvicStatus.ACCEPTED,
        externalRef: 'KVIC-2025-11203',
        submittedAt: new Date('2025-11-04'),
        acceptedAt: new Date('2025-11-12'),
        packageJson: {
          fundName: fundExit.name,
          domain: 'Cross-domain',
          maxLps: 30,
          recruitedLps: 12,
        },
      },
      {
        fundId: fundSpv.id,
        gpId: gpJung.id,
        status: KvicStatus.SUBMITTED,
        externalRef: 'KVIC-2026-00541',
        submittedAt: new Date('2026-02-08'),
        packageJson: {
          fundName: fundSpv.name,
          maxLps: 10,
          recruitedLps: 6,
        },
      },
      {
        fundId: fundAgent.id,
        gpId: gpJung.id,
        status: KvicStatus.UNSUBMITTED,
        packageJson: {
          fundName: fundAgent.name,
          domain: 'AI Agent',
          maxLps: 49,
          recruitedLps: 11,
          generatedAt: new Date().toISOString(),
        },
      },
      {
        fundId: fundB2B.id,
        gpId: gpChoi.id,
        status: KvicStatus.UNSUBMITTED,
        packageJson: {
          fundName: fundB2B.name,
          maxLps: 49,
          recruitedLps: 9,
        },
      },
    ],
  });

  console.log('✍ EsignRequests (모두싸인 prod stub history)...');
  // 진행 다양: CREATED/SENT/SIGNED/EXPIRED
  await prisma.esignRequest.createMany({
    data: [
      {
        fundId: fundLegacy.id,
        signerEmail: gpJung.email,
        signerName: gpJung.name,
        signerRole: 'GP',
        docTitle: 'Vertical AI 2022 — GP 위임',
        docCategory: 'GP_AGREEMENT',
        provider: 'modusign',
        providerDocId: 'modusign-2022-A001',
        status: EsignStatus.SIGNED,
        sentAt: new Date('2022-08-10'),
        signedAt: new Date('2022-08-11'),
      },
      {
        fundId: fundLegacy.id,
        commitmentId: commits[9].id,
        signerEmail: lps[0].email,
        signerName: lps[0].name,
        signerRole: 'LP_COMMITTED',
        docTitle: 'Vertical AI 2022 — LP 약정서',
        docCategory: 'LP_AGREEMENT',
        provider: 'modusign',
        providerDocId: 'modusign-2022-B091',
        status: EsignStatus.SIGNED,
        sentAt: new Date('2022-08-30'),
        signedAt: new Date('2022-09-01'),
      },
      {
        fundId: fundExit.id,
        signerEmail: gpLee.email,
        signerName: gpLee.name,
        signerRole: 'GP',
        docTitle: 'Solo Founder Micro 2025 — GP 위임',
        docCategory: 'GP_AGREEMENT',
        provider: 'modusign',
        providerDocId: 'modusign-2025-C334',
        status: EsignStatus.SIGNED,
        sentAt: new Date('2025-11-01'),
        signedAt: new Date('2025-11-02'),
      },
      {
        fundId: fundSpv.id,
        signerEmail: gpJung.email,
        signerName: gpJung.name,
        signerRole: 'GP',
        docTitle: 'Pictalk SPV — GP 위임',
        docCategory: 'GP_AGREEMENT',
        provider: 'stub',
        providerDocId: 'stub-2026-spv',
        status: EsignStatus.SIGNED,
        sentAt: new Date('2026-01-22'),
        signedAt: new Date('2026-01-22'),
      },
      {
        fundId: fundAgent.id,
        signerEmail: gpJung.email,
        signerName: gpJung.name,
        signerRole: 'GP',
        docTitle: 'Agent Seed 2026 — GP 위임 (발송 대기)',
        docCategory: 'GP_AGREEMENT',
        provider: 'modusign',
        providerDocId: 'modusign-2026-X017',
        signUrl: 'https://app.modusign.co.kr/sign/2026-X017',
        status: EsignStatus.SENT,
        sentAt: new Date(Date.now() - 0.2 * day),
      },
      {
        fundId: fundAgent.id,
        commitmentId: commits[0].id,
        signerEmail: lps[0].email,
        signerName: lps[0].name,
        signerRole: 'LP_COMMITTED',
        docTitle: 'Agent Seed 2026 — LP 약정',
        docCategory: 'LP_AGREEMENT',
        provider: 'modusign',
        providerDocId: 'modusign-2026-Y211',
        status: EsignStatus.VIEWED,
        sentAt: new Date(Date.now() - 0.5 * day),
        viewedAt: new Date(Date.now() - 0.3 * day),
      },
      {
        fundId: fundAgent.id,
        commitmentId: commits[1].id,
        signerEmail: lps[1].email,
        signerName: lps[1].name,
        signerRole: 'LP_COMMITTED',
        docTitle: 'Agent Seed 2026 — LP 약정',
        docCategory: 'LP_AGREEMENT',
        provider: 'modusign',
        providerDocId: 'modusign-2026-Y212',
        status: EsignStatus.EXPIRED,
        sentAt: new Date(Date.now() - 32 * day),
        rejectReason: 'LP 응답 없음 30일 경과 — 자동 만료',
      },
    ],
  });

  console.log('↗ ExitProspects (4채 × 다양 stage)...');
  // 매물별로 4채 매수자 후보를 다양한 stage 로 시드
  const memoDeal = deals[0]; // Pictalk
  const csDeal = deals[4]; // CSCopilot
  const salesDeal = deals[3]; // SalesForm
  await prisma.exitProspect.createMany({
    data: [
      // Pictalk - 4채 모두
      {
        dealId: memoDeal.id,
        channel: ExitChannel.ACQUIRE,
        stage: ExitStage.SCREENING,
        buyerName: 'Acquire.com SaaS Marketplace',
        buyerHint: '글로벌 SMB SaaS 인수 platform',
        indicatedPriceKrw: KRW(35),
        notes: 'ARR 5x — 매수자 풀 3건 매칭 완료',
        contactedAt: new Date(Date.now() - 14 * day),
        createdById: gpJung.id,
      },
      {
        dealId: memoDeal.id,
        channel: ExitChannel.FELLO,
        stage: ExitStage.DUE_DILIGENCE,
        buyerName: '일본 회의록 SaaS 인수자 A',
        buyerHint: 'Tokyo-listed, ARR ₩200억',
        indicatedPriceKrw: KRW(48),
        notes: '데이터룸 열람 완료, 재무 실사 진행 중',
        contactedAt: new Date(Date.now() - 28 * day),
        createdById: gpJung.id,
      },
      {
        dealId: memoDeal.id,
        channel: ExitChannel.THRIVE,
        stage: ExitStage.TERM_SHEET,
        buyerName: 'Thrive Capital 한국 전략 LP',
        buyerHint: '전략적 투자자 — AI Agent thesis',
        indicatedPriceKrw: KRW(60),
        agreedPriceKrw: KRW(58),
        notes: 'Term Sheet 1차 — RBI cap + 매각가 합의',
        contactedAt: new Date(Date.now() - 45 * day),
        createdById: gpJung.id,
      },
      {
        dealId: memoDeal.id,
        channel: ExitChannel.GC,
        stage: ExitStage.PASSED,
        buyerName: 'General Catalyst (Roll-up)',
        buyerHint: 'Roll-up — minimum ARR ₩30억 요구',
        notes: 'ARR 기준 미달 — 거절',
        contactedAt: new Date(Date.now() - 60 * day),
        closedAt: new Date(Date.now() - 35 * day),
        createdById: gpJung.id,
      },
      // CSCopilot - 매각 진행 중
      {
        dealId: csDeal.id,
        channel: ExitChannel.ACQUIRE,
        stage: ExitStage.CLOSING,
        buyerName: 'CS Tech Acquirer B',
        buyerHint: '글로벌 CS SaaS 통합 인수자',
        indicatedPriceKrw: KRW(180),
        agreedPriceKrw: KRW(175),
        notes: 'SPA 서명 직전. 5월 말 클로징 예정',
        contactedAt: new Date(Date.now() - 90 * day),
        createdById: gpJung.id,
      },
      {
        dealId: csDeal.id,
        channel: ExitChannel.THRIVE,
        stage: ExitStage.SCREENING,
        buyerName: 'Vertical SaaS PE — Backup',
        notes: 'Backup buyer — 1차 거절 시 활성화',
        contactedAt: new Date(Date.now() - 12 * day),
        createdById: gpJung.id,
      },
      // SalesForm - 초기 단계
      {
        dealId: salesDeal.id,
        channel: ExitChannel.FELLO,
        stage: ExitStage.SCREENING,
        buyerName: '국내 영업자동화 인수자',
        buyerHint: '코스닥 상장 IT 기업',
        indicatedPriceKrw: KRW(60),
        contactedAt: new Date(Date.now() - 5 * day),
        createdById: gpChoi.id,
      },
      {
        dealId: salesDeal.id,
        channel: ExitChannel.ACQUIRE,
        stage: ExitStage.SCREENING,
        buyerName: 'Acquire.com 매수자 P-001',
        notes: '플랫폼 자동 매칭',
        contactedAt: new Date(Date.now() - 2 * day),
        createdById: gpChoi.id,
      },
      // Pictalk CLOSED 예제 (Legacy fund 회수 case 시뮬레이션 — 같은 deal 재사용)
      {
        dealId: deals[2].id,
        channel: ExitChannel.ACQUIRE,
        stage: ExitStage.CLOSED,
        buyerName: '플렉스 (인수)',
        buyerHint: 'HR SaaS 1위 — 전략적 인수',
        agreedPriceKrw: KRW(80),
        contactedAt: new Date(Date.now() - 180 * day),
        closedAt: new Date(Date.now() - 30 * day),
        notes: 'HRNow 매각 — ₩80억 클로징 완료',
        createdById: gpJung.id,
      },
    ],
  });

  console.log('🪙 Secondary listings — OPEN/MATCHING/SETTLED 모두...');
  // OPEN — 다른 LP가 매수 가능
  await prisma.secondaryListing.create({
    data: {
      sellerId: lps[0].id,
      commitmentId: commits[9].id, // lp.kim의 Legacy 2022 commitment (3.5년 만료)
      askPrice: MAN(6500),
      navAtListing: MAN(7000),
      reason: '주택 구매 자금 수요',
      status: SecondaryListingStatus.OPEN,
    },
  });
  // MATCHING — 매수 의향자 등록됨
  await prisma.secondaryListing.create({
    data: {
      sellerId: lps[2].id,
      commitmentId: commits[10].id,
      askPrice: MAN(3800),
      navAtListing: MAN(4200),
      reason: '포트폴리오 리밸런싱',
      status: SecondaryListingStatus.MATCHING,
      buyerCount: 1,
      buyerId: lps[6].id,
      proposedAt: new Date(Date.now() - 1.5 * day),
    },
  });
  // SETTLED — 이미 양도 완료
  await prisma.secondaryListing.create({
    data: {
      sellerId: lps[3].id,
      commitmentId: commits[11].id,
      askPrice: MAN(2500),
      navAtListing: MAN(2700),
      reason: '본인 사정',
      status: SecondaryListingStatus.SETTLED,
      buyerCount: 1,
      buyerId: lps[4].id,
      proposedAt: new Date(Date.now() - 22 * day),
      approvedAt: new Date(Date.now() - 18 * day),
      approvedBy: gpJung.id,
      settledAt: new Date(Date.now() - 15 * day),
      sellerFeeKrw: MAN(2500 * 0.005), // 12.5만원
      buyerFeeKrw: MAN(2500 * 0.005),
    },
  });

  console.log('📝 FounderQuarterReport (AI draft history)...');
  // 권영민 (Pictalk) Q1 2026 — DRAFT 상태로 GP 검토 대기
  await prisma.founderQuarterReport.create({
    data: {
      founderId: founders[0].id,
      dealId: deals[0].id,
      quarter: '2026 Q1',
      mrrText: '₩720만 / ARR ₩8,640만',
      paidUsersText: '+124명 (412 → 536)',
      highlight: 'Slack 워크스페이스 채택 3건',
      comment: '다음 분기 CTO 채용 완료 후 Pro tier 출시 예정',
      draftSummary:
        '2026 Q1 Pictalk는 MRR ₩720만/ARR ₩8,640만으로 분기 마감. 유료 사용자 +124명(412 → 536), Slack 워크스페이스 채택 3건의 트랙션을 기록. 단일 창구 GP를 통한 운영으로 창업가는 제품·고객에 집중.',
      draftHighlights:
        'Slack 워크스페이스 채택 3건. 유료 사용자 +124명 증가. MRR 18% MoM 성장 — Agent SaaS 평균 대비 우수.',
      draftRisks:
        '창업가 코멘트: "다음 분기 CTO 채용 완료 후 Pro tier 출시 예정". A_REVENUE_NO_CORP 단계 매물의 통상적 리스크(트랙션 지속성·경쟁 강도)와 함께 GP가 함께 점검.',
      draftNextPlan:
        '다음 분기에는 CTO 채용 완료, Pro tier 출시. GP가 LP 49명을 backstage로 응대해 창업가의 시간을 보호.',
      draftModel: 'claude-opus-4-7',
      draftAt: new Date(Date.now() - 2 * day),
      status: 'DRAFT',
    },
  });
  // 신유진 (CSCopilot) — SENT 상태
  await prisma.founderQuarterReport.create({
    data: {
      founderId: founders[4].id,
      dealId: deals[4].id,
      quarter: '2026 Q1',
      mrrText: '₩980만 / ARR ₩1.18억',
      paidUsersText: '+18명 (124 → 142)',
      highlight: 'NPS 72, 토스 CS 사례 발표',
      comment: 'CS 자동화 정확도 92% — 안정 단계',
      draftSummary: '2026 Q1 CSCopilot — MRR ₩980만, 22% MoM 성장. NPS 72 안정적.',
      draftHighlights: 'NPS 72 달성. 토스 CS 사례 발표. 자동화 정확도 92%.',
      draftRisks: 'CS 외주 영역 확장 시 가격 압박 가능.',
      draftNextPlan: 'Acquire.com 매각 협상 진행 — 8월 클로징 목표.',
      draftModel: 'claude-opus-4-7',
      draftAt: new Date(Date.now() - 35 * day),
      status: 'SENT',
    },
  });

  console.log('⌖ AML / K-AC verification audit...');
  await prisma.amlVerification.createMany({
    data: [
      // PASS — 정상 LP
      {
        subjectId: lps[0].id,
        driver: 'mock',
        result: AmlResult.PASS,
        score: 92,
        externalRef: 'mock-pass-lp-kim',
        checkedAt: new Date(Date.now() - 30 * day),
      },
      {
        subjectId: lps[1].id,
        driver: 'mock',
        result: AmlResult.PASS,
        score: 88,
        externalRef: 'mock-pass-lp-park',
        checkedAt: new Date(Date.now() - 22 * day),
      },
      {
        subjectId: lps[2].id,
        driver: 'mock',
        result: AmlResult.PASS,
        score: 84,
        externalRef: 'mock-pass-lp-minho',
        checkedAt: new Date(Date.now() - 12 * day),
      },
      // WARN — 수동 검토
      {
        subjectId: lps[5].id,
        driver: 'mock',
        result: AmlResult.WARN,
        score: 58,
        externalRef: 'mock-warn-lp-seo',
        errorText: '특이 거래 패턴 — 수동 검토 필요',
        checkedAt: new Date(Date.now() - 5 * day),
      },
      // FAIL — 차단
      {
        subjectId: lps[3].id,
        driver: 'mock',
        result: AmlResult.FAIL,
        score: 18,
        externalRef: 'mock-fail-lp-yoon',
        errorText: 'PEP 명단 일치 — 청약 차단',
        checkedAt: new Date(Date.now() - 8 * day),
      },
      // GP — PASS
      {
        subjectId: gpJung.id,
        driver: 'mock',
        result: AmlResult.PASS,
        score: 95,
        externalRef: 'mock-pass-gp-jung',
        checkedAt: new Date(Date.now() - 90 * day),
      },
    ],
  });

  console.log('🧠 LlmCall audit history...');
  await prisma.llmCall.createMany({
    data: [
      {
        feature: 'dd_note',
        model: 'claude-opus-4-7',
        status: 'ok',
        inputChars: 1240,
        outputChars: 2080,
        inputTokens: 320,
        outputTokens: 540,
        latencyMs: 8240,
        refType: 'deal',
        refId: deals[0].id,
        createdAt: new Date(Date.now() - 12 * day),
      },
      {
        feature: 'dd_note',
        model: 'claude-opus-4-7',
        status: 'ok',
        inputChars: 1180,
        outputChars: 1940,
        inputTokens: 304,
        outputTokens: 510,
        latencyMs: 7820,
        refType: 'deal',
        refId: deals[2].id,
        createdAt: new Date(Date.now() - 8 * day),
      },
      {
        feature: 'ir_draft',
        model: 'claude-opus-4-7',
        status: 'ok',
        inputChars: 820,
        outputChars: 1650,
        inputTokens: 220,
        outputTokens: 430,
        latencyMs: 6480,
        refType: 'deal',
        refId: deals[0].id,
        createdAt: new Date(Date.now() - 2 * day),
      },
      {
        feature: 'fund_docs',
        model: 'mock',
        status: 'mock',
        inputChars: 380,
        outputChars: 1800,
        latencyMs: 12,
        refType: null,
        refId: null,
        createdAt: new Date(Date.now() - 1 * day),
      },
      {
        feature: 'dd_note',
        model: 'claude-opus-4-7',
        status: 'error',
        inputChars: 1200,
        outputChars: 0,
        latencyMs: 32000,
        error: 'timeout — Anthropic API 32s',
        refType: 'deal',
        refId: deals[5].id,
        createdAt: new Date(Date.now() - 3 * day),
      },
    ],
  });

  // ─────────────────────────────────────────────────────────────────
  // Phase D/E seed (기존)
  // ─────────────────────────────────────────────────────────────────

  console.log('📥 Inbox messages (LP)...');
  const inboxBase = [
    {
      kind: InboxKind.DIST,
      title: 'RBI 분배 입금 완료',
      preview: 'Vertical AI Pre-A 2022에서 5월 RBI 분배가 입금되었습니다.',
      fundName: 'Vertical AI Pre-A 2022',
      amount: MAN(740),
      ctaLabel: '분배 캐시 보기',
      ctaHref: '/investor/cashflow',
      offsetDays: 0.05,
      unread: true,
      pinned: true,
    },
    {
      kind: InboxKind.GP_MSG,
      title: '정 GP — Memo.run 매각 협상 진행 상황',
      preview: '4개 매수자 후보 중 SPA 1차 회신을 받았습니다.',
      fundName: 'Agent Seed Fund 2026',
      ctaLabel: 'GP 페이지',
      ctaHref: '/investor/funds/agent-seed-2026',
      offsetDays: 0.4,
      unread: true,
    },
    {
      kind: InboxKind.IR,
      title: '2026 1Q IR — Vertical AI Pre-A 2022',
      preview: '포트폴리오 합산 MRR 12% YoY 성장. 1건 매각 협상 진입.',
      fundName: 'Vertical AI Pre-A 2022',
      ctaLabel: '1-Pager 열기',
      ctaHref: '/investor/funds/vertical-ai-2022',
      offsetDays: 1.2,
      unread: true,
    },
    {
      kind: InboxKind.SYSTEM,
      title: '5월 종합소득세 환급 자동 신고 완료',
      preview: '조특법 16조 10% 소득공제 — 환급 예정액이 분배 캐시에 반영되었습니다.',
      amount: MAN(280),
      ctaLabel: '환급 내역',
      ctaHref: '/investor/cashflow',
      offsetDays: 5.1,
      unread: false,
    },
    {
      kind: InboxKind.DIST,
      title: 'EXIT 분배 — LegalGPT 매각 정산',
      preview: 'cap 한도 초과분 LP 80% / GP carry 20% 분배 완료.',
      fundName: 'Vertical AI Pre-A 2022',
      amount: MAN(2400),
      ctaLabel: '분배 내역',
      ctaHref: '/investor/cashflow',
      offsetDays: 9.4,
      unread: false,
    },
  ];
  await prisma.inboxMessage.createMany({
    data: inboxBase.map((m) => ({
      recipientId: lps[0].id,
      kind: m.kind,
      title: m.title,
      preview: m.preview,
      fundName: m.fundName ?? null,
      amount: m.amount ?? null,
      ctaLabel: m.ctaLabel ?? null,
      ctaHref: m.ctaHref ?? null,
      receivedAt: new Date(Date.now() - m.offsetDays * day),
      unread: m.unread,
      pinned: m.pinned ?? false,
    })),
  });

  console.log('⚙ User preferences (defaults)...');
  await prisma.userPreference.createMany({
    data: [gpJung.id, founders[0].id, lps[0].id, adminUser.id].map((id) => ({
      userId: id,
    })),
  });

  console.log('💵 Founder revenue / tax schedule / accountants (모든 founder)...');
  const monthsAgo = (n: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() - n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  // 모든 founder 에게 매출 데이터 시드 (메트릭 차트용)
  for (const [idx, f] of founders.entries()) {
    const baseMrr = [1280, 0, 540, 2400, 1620, 0][idx]; // 만원
    if (!baseMrr) continue;
    const months = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    await prisma.revenue.createMany({
      data: months.map((m) => ({
        founderId: f.id,
        month: monthsAgo(m),
        amount: MAN(
          // 점진적 성장 — 12개월 전 35%부터 현재까지
          Math.round(baseMrr * (0.35 + ((12 - m - 1) * (1 - 0.35)) / 11)),
        ),
        source: 'MRR · subs',
      })),
    });
  }

  // 권영민 — 가장 풍부한 세무 일정
  await prisma.taxSchedule.createMany({
    data: [
      {
        founderId: founders[0].id,
        kind: TaxScheduleKind.VAT,
        title: '1기 부가세 확정 신고',
        dueAt: new Date(Date.now() + 12 * day),
        status: TaxScheduleStatus.IN_PROGRESS,
        amountKrw: MAN(420),
      },
      {
        founderId: founders[0].id,
        kind: TaxScheduleKind.WITHHOLDING,
        title: '5월분 원천세 신고',
        dueAt: new Date(Date.now() + 5 * day),
        status: TaxScheduleStatus.PENDING,
        amountKrw: MAN(85),
      },
      {
        founderId: founders[0].id,
        kind: TaxScheduleKind.INCOME_TAX,
        title: '종합소득세 (5월 31일 마감)',
        dueAt: new Date(Date.now() + 17 * day),
        status: TaxScheduleStatus.PENDING,
        amountKrw: MAN(1240),
      },
      {
        founderId: founders[0].id,
        kind: TaxScheduleKind.WITHHOLDING,
        title: '4월분 원천세 신고',
        dueAt: new Date(Date.now() - 6 * day),
        status: TaxScheduleStatus.DONE,
        amountKrw: MAN(72),
      },
      // 다른 founder
      {
        founderId: founders[2].id,
        kind: TaxScheduleKind.VAT,
        title: '1기 부가세 확정 신고',
        dueAt: new Date(Date.now() + 14 * day),
        status: TaxScheduleStatus.PENDING,
        amountKrw: MAN(98),
      },
      {
        founderId: founders[3].id,
        kind: TaxScheduleKind.CORP_TAX,
        title: '법인세 신고 (3월 마감)',
        dueAt: new Date(Date.now() + 25 * day),
        status: TaxScheduleStatus.PENDING,
        amountKrw: MAN(880),
      },
      {
        founderId: founders[4].id,
        kind: TaxScheduleKind.VAT,
        title: '1기 부가세 확정 신고',
        dueAt: new Date(Date.now() + 9 * day),
        status: TaxScheduleStatus.IN_PROGRESS,
        amountKrw: MAN(620),
      },
    ],
  });
  await prisma.accountant.createMany({
    data: [
      {
        name: '김도윤 세무사',
        firmName: '도윤 세무회계',
        specialty: '스타트업 / SaaS',
        yearsExp: 9,
        hourlyKrw: MAN(15),
        matchScore: 92,
        introLine: '5년 이상 시드 단계 SaaS 전담 — RBI 분배 회계 처리 경험',
        contactEmail: 'doyun@accounting.example',
      },
      {
        name: '이수민 세무사',
        firmName: '플라이 세무법인',
        specialty: '벤처기업 / 조특법',
        yearsExp: 14,
        hourlyKrw: MAN(22),
        matchScore: 86,
        introLine: '조특법 16조 환급 / R&D 세액공제 / 벤촉법 신고 전문',
        contactEmail: 'sumin@flytax.example',
      },
      {
        name: '박재현 세무사',
        firmName: '윈드 세무회계',
        specialty: '1인 개인사업자 / 초기 스타트업',
        yearsExp: 6,
        hourlyKrw: MAN(10),
        matchScore: 78,
        introLine: '월 15만원 종합 기장 — 부가세·원천세 자동화',
        contactEmail: 'jaehyun@windtax.example',
      },
    ],
  });

  console.log('📁 Founder data room...');
  const dataRoomSpecs = [
    {
      founderIdx: 0,
      category: DataRoomCategory.PITCH,
      name: 'Pitch Deck v3.1.pdf',
      fileSize: '2.4 MB',
      version: 'v3.1',
      shared: true,
    },
    {
      founderIdx: 0,
      category: DataRoomCategory.PITCH,
      name: '1분 데모 영상 (mp4)',
      fileSize: '18 MB',
      version: 'v2.0',
      shared: true,
    },
    {
      founderIdx: 0,
      category: DataRoomCategory.FINANCIALS,
      name: '재무제표 2025 (Excel).xlsx',
      fileSize: '186 KB',
      version: 'v1.4',
      shared: true,
    },
    {
      founderIdx: 0,
      category: DataRoomCategory.PRODUCT,
      name: 'Product Roadmap H2 2026.pdf',
      fileSize: '512 KB',
      version: 'v1.0',
      shared: false,
    },
    {
      founderIdx: 0,
      category: DataRoomCategory.LEGAL,
      name: '주주명부.pdf',
      fileSize: '88 KB',
      version: 'v1.0',
      shared: true,
    },
    {
      founderIdx: 0,
      category: DataRoomCategory.CAP_TABLE,
      name: 'Cap Table v2.xlsx',
      fileSize: '64 KB',
      version: 'v2.0',
      shared: true,
    },
    // 다른 founder도 일부
    {
      founderIdx: 4,
      category: DataRoomCategory.PITCH,
      name: 'CSCopilot Pitch v2.pdf',
      fileSize: '3.1 MB',
      version: 'v2.0',
      shared: true,
    },
    {
      founderIdx: 3,
      category: DataRoomCategory.FINANCIALS,
      name: 'SalesForm ARR 2026 (Excel).xlsx',
      fileSize: '142 KB',
      version: 'v1.0',
      shared: false,
    },
  ];
  const dataRoomFiles = await Promise.all(
    dataRoomSpecs.map((f, i) =>
      prisma.dataRoomFile.create({
        data: {
          founderId: founders[f.founderIdx].id,
          category: f.category,
          name: f.name,
          fileSize: f.fileSize,
          version: f.version,
          shared: f.shared,
          uploadedAt: new Date(Date.now() - (3 + i * 2) * day),
        },
      }),
    ),
  );

  const viewerSeeds: { hint: string; role: ViewerRole }[] = [
    { hint: 'GP-A2…', role: ViewerRole.GP },
    { hint: 'GP-B7…', role: ViewerRole.GP },
    { hint: 'LP-K9…', role: ViewerRole.LP_COMMITTED },
    { hint: 'LP-P3…', role: ViewerRole.LP_COMMITTED },
    { hint: 'LP-EXT-M1…', role: ViewerRole.LP_EXTERNAL },
    { hint: 'GP-C4…', role: ViewerRole.GP },
    { hint: 'LP-EXT-Y8…', role: ViewerRole.LP_EXTERNAL },
  ];
  await prisma.dataRoomViewer.createMany({
    data: viewerSeeds.map((v, i) => ({
      fileId: dataRoomFiles[i % dataRoomFiles.length].id,
      viewerHint: v.hint,
      viewerRole: v.role,
      viewedAt: new Date(Date.now() - (i * 0.5 + 0.1) * day),
      durationSec: 60 + i * 35,
      pagesViewed: 3 + (i % 5),
    })),
  });

  console.log('⚖ Legal documents + audit chain...');
  const legalSeeds = [
    {
      category: LegalDocCategory.LP_AGREEMENT,
      name: 'Agent Seed Fund 2026 — LP 약정서',
      fundName: 'Agent Seed Fund 2026',
      version: 'v2.1',
      signedCount: 11,
      totalRequired: 14,
      uploadedAt: new Date('2026-04-08'),
      signedAt: null,
      status: LegalDocStatus.SIGNING,
      hash: '0x4f7a8c…b291',
      fileSize: '482 KB',
    },
    {
      category: LegalDocCategory.CHARTER,
      name: 'Agent Seed Fund 2026 — 정관',
      fundName: 'Agent Seed Fund 2026',
      version: 'v1.0',
      signedCount: 1,
      totalRequired: 1,
      uploadedAt: new Date('2026-03-22'),
      signedAt: new Date('2026-03-25'),
      status: LegalDocStatus.COMPLETED,
      hash: '0x9b2e1a…ff04',
      fileSize: '128 KB',
    },
    {
      category: LegalDocCategory.GP_AGREEMENT,
      name: 'Vertical AI Pre-A 2022 — GP 운용약정',
      fundName: 'Vertical AI Pre-A 2022',
      version: 'v1.2',
      signedCount: 1,
      totalRequired: 1,
      uploadedAt: new Date('2022-08-12'),
      signedAt: new Date('2022-08-14'),
      status: LegalDocStatus.COMPLETED,
      hash: '0x1ce4a7…3812',
      fileSize: '312 KB',
    },
    {
      category: LegalDocCategory.PRIVACY,
      name: '플랫폼 개인정보처리방침',
      fundName: null,
      version: 'v3.0',
      signedCount: 0,
      totalRequired: 0,
      uploadedAt: new Date('2026-02-14'),
      signedAt: new Date('2026-02-14'),
      status: LegalDocStatus.COMPLETED,
      hash: '0xa9f0d4…5e21',
      fileSize: '78 KB',
    },
    {
      category: LegalDocCategory.TERMS,
      name: '플랫폼 이용약관',
      fundName: null,
      version: 'v3.0',
      signedCount: 0,
      totalRequired: 0,
      uploadedAt: new Date('2026-02-14'),
      signedAt: new Date('2026-02-14'),
      status: LegalDocStatus.COMPLETED,
      hash: '0x3d18f6…aa90',
      fileSize: '64 KB',
    },
  ];
  const legalDocs = await Promise.all(
    legalSeeds.map((s) => prisma.legalDocument.create({ data: s })),
  );
  const lpAgree = legalDocs[0];
  await prisma.legalAuditLog.createMany({
    data: [
      {
        docId: lpAgree.id,
        at: new Date(Date.now() - 0.4 * day),
        actor: '김재현 LP',
        action: 'e-서명 완료',
        hash: '0x4f7a8c…b291',
        prevHash: '0x4f7a8c…b290',
      },
      {
        docId: lpAgree.id,
        at: new Date(Date.now() - 0.6 * day),
        actor: '박소영 LP',
        action: 'e-서명 완료',
        hash: '0x4f7a8c…b290',
        prevHash: '0x4f7a8c…b28f',
      },
      {
        docId: lpAgree.id,
        at: new Date(Date.now() - 2.1 * day),
        actor: '정 GP',
        action: 'v2.1 업로드 (조특법 16조 조항 보강)',
        hash: '0x4f7a8c…b28e',
        prevHash: '0x4f7a8c…b28d',
      },
    ],
  });

  console.log('🔌 System integrations + events...');
  await prisma.integration.createMany({
    data: [
      { vendor: 'NICE', category: 'KYC', status: IntegrationStatus.HEALTHY, latencyMs: 142, note: '실명 인증' },
      { vendor: 'KCB', category: 'KYC', status: IntegrationStatus.HEALTHY, latencyMs: 188, note: '신용 정보' },
      { vendor: 'DART', category: 'DATA', status: IntegrationStatus.HEALTHY, latencyMs: 412, note: '공시 정보' },
      { vendor: '홈택스', category: 'TAX', status: IntegrationStatus.HEALTHY, latencyMs: 624, note: '환급 자동 신고' },
      { vendor: 'KIBO', category: 'POLICY', status: IntegrationStatus.DEGRADED, latencyMs: 1850, note: '기보 보증 — 응답 지연' },
      { vendor: 'KVIC', category: 'POLICY', status: IntegrationStatus.HEALTHY, latencyMs: 320, note: '한국벤처투자' },
      { vendor: '모두싸인', category: 'SIGN', status: IntegrationStatus.HEALTHY, latencyMs: 240, note: 'e-서명' },
      { vendor: 'Toss', category: 'PAY', status: IntegrationStatus.HEALTHY, latencyMs: 96, note: '에스크로' },
    ],
  });
  await prisma.systemEvent.createMany({
    data: [
      {
        level: SystemEventLevel.INFO,
        source: 'BILLING',
        message: '5월 정산 batch 완료 (LP 47, ₩142M)',
        createdAt: new Date(Date.now() - 0.05 * day),
      },
      {
        level: SystemEventLevel.WARN,
        source: 'INTEGRATION',
        message: 'KIBO API p95 latency 1.8s 초과',
        createdAt: new Date(Date.now() - 0.18 * day),
      },
      {
        level: SystemEventLevel.INFO,
        source: 'AUTH',
        message: 'K-AC 신규 인증 1건 (LP)',
        createdAt: new Date(Date.now() - 0.4 * day),
      },
      {
        level: SystemEventLevel.INFO,
        source: 'COMPLIANCE',
        message: '49인 한도 자동 점검 — 모든 펀드 안전',
        createdAt: new Date(Date.now() - 0.6 * day),
      },
    ],
  });

  console.log('💬 Community channels / reports / events / reviews...');
  await prisma.fundChannel.createMany({
    data: [
      {
        fundId: fundAgent.id,
        name: 'Agent Seed Fund 2026',
        memberCount: 12,
        unreadCount: 3,
        lastMessage: '정 GP — 5월 deal flow 정리 공유',
        lastMessageAt: new Date(Date.now() - 0.3 * day),
      },
      {
        fundId: fundB2B.id,
        name: 'B2B SaaS Korea Fund I',
        memberCount: 8,
        unreadCount: 0,
        lastMessage: '최 GP — Term Sheet 2건 공유',
        lastMessageAt: new Date(Date.now() - 1.4 * day),
      },
      {
        fundId: fundExit.id,
        name: 'Solo Founder Micro 2025',
        memberCount: 18,
        unreadCount: 1,
        lastMessage: '이 GP — 분기 포트폴리오 업데이트',
        lastMessageAt: new Date(Date.now() - 0.7 * day),
      },
    ],
  });
  await prisma.domainReport.createMany({
    data: [
      {
        domain: 'AI Agent',
        title: '2026 1Q AI Agent SaaS 시장 리포트',
        summary: '국내 30+ Agent SaaS 매출·MAU 분석. 평균 MRR 2.3배 성장, churn 4.1%.',
        authorName: '정 GP',
        publishedAt: new Date('2026-04-22'),
        pages: 24,
      },
      {
        domain: 'B2B SaaS',
        title: 'Sales Tech 한국형 PMF 사례 5선',
        summary: '도입율 70% 이상 달성한 5개 SaaS의 GTM 전략 분석.',
        authorName: '최 GP',
        publishedAt: new Date('2026-04-08'),
        pages: 18,
      },
    ],
  });
  const events = await Promise.all([
    prisma.communityEvent.create({
      data: {
        kind: CommunityEventKind.DINNER,
        title: '5월 LP 디너 — 강남',
        hostName: '정 GP · 최 GP 공동 호스트',
        startsAt: new Date(Date.now() + 8 * day),
        location: '강남 한일관 별관',
        capacity: 16,
        rsvpCount: 11,
        description: '반복 LP + 신규 K-AC LP 대상 — 1Q deal flow 회고 + 2Q thesis 공유.',
      },
    }),
    prisma.communityEvent.create({
      data: {
        kind: CommunityEventKind.DEMO_DAY,
        title: 'Agent Seed Fund 2026 — Demo Day',
        hostName: '정 GP',
        startsAt: new Date(Date.now() + 18 * day),
        location: '온라인 (Zoom) + 성수 D-Camp',
        capacity: 60,
        rsvpCount: 38,
        description: '포트폴리오 5개사 1분 데모 + Q&A. 약정 LP 우선 초대.',
      },
    }),
  ]);
  await prisma.eventRsvp.create({
    data: { eventId: events[0].id, userId: lps[0].id },
  });
  await prisma.gpReview.createMany({
    data: [
      {
        reviewerId: lps[0].id,
        reviewerHint: 'K-AC LP · 반복',
        gpName: '정한울',
        rating: 5,
        body: '월 1회 정기 업데이트 + 매각 협상 단계마다 즉시 공유.',
      },
      {
        reviewerId: lps[1].id,
        reviewerHint: 'K-AC LP · 신규',
        gpName: '최서희',
        rating: 4,
        body: 'B2B SaaS 도메인 전문성 우수. IR 1-pager 형식이 깔끔.',
      },
    ],
  });

  console.log('💬 DM channels (Founder ↔ GP only)...');
  const channelKwonJung = await prisma.dmChannel.create({
    data: {
      founderId: founders[0].id,
      gpId: gpJung.id,
      lastMessageAt: new Date(Date.now() - 0.5 * day),
    },
  });
  const channelMoonJung = await prisma.dmChannel.create({
    data: {
      founderId: founders[1].id,
      gpId: gpJung.id,
      lastMessageAt: new Date(Date.now() - 1.2 * day),
    },
  });
  const channelShinJung = await prisma.dmChannel.create({
    data: {
      founderId: founders[4].id,
      gpId: gpJung.id,
      lastMessageAt: new Date(Date.now() - 0.3 * day),
    },
  });
  await prisma.dmMessage.createMany({
    data: [
      {
        channelId: channelKwonJung.id,
        senderId: gpJung.id,
        body: '권영민님, MRR 자료 잘 봤습니다. 이번 주 화요일 14시에 30분 미팅 가능하실까요?',
        createdAt: new Date(Date.now() - 2 * day),
        readAt: new Date(Date.now() - 1.9 * day),
      },
      {
        channelId: channelKwonJung.id,
        senderId: founders[0].id,
        body: '네 가능합니다. 데이터룸에 최근 5월 retention 코호트 자료 추가해 두었어요.',
        createdAt: new Date(Date.now() - 1.8 * day),
        readAt: new Date(Date.now() - 1.7 * day),
      },
      {
        channelId: channelKwonJung.id,
        senderId: gpJung.id,
        body: 'Term sheet 초안 공유드립니다. RBI 1.5x cap + 36개월.',
        createdAt: new Date(Date.now() - 0.5 * day),
      },
      {
        channelId: channelMoonJung.id,
        senderId: gpJung.id,
        body: '문지훈님 — 트랙 레코드 자료 받았습니다.',
        createdAt: new Date(Date.now() - 1.2 * day),
      },
      {
        channelId: channelShinJung.id,
        senderId: gpJung.id,
        body: '신유진님 — CSCopilot 매각 협상 상황 공유드립니다. Acquire B 매수자 SPA 직전.',
        createdAt: new Date(Date.now() - 0.3 * day),
      },
    ],
  });

  console.log('✅ Seed complete.');
  console.log('');
  console.log('🔑 Demo accounts (password: demo1357)');
  console.log(`   ADMIN   ${adminUser.email}`);
  console.log(`   GP      ${gpJung.email}  (정한울, 5 펀드 운용)`);
  console.log(`   LP      ${lps[0].email}  (김재현, 5 commitment + Secondary)`);
  console.log(`   FOUNDER ${founders[0].email}  (권영민, Pictalk · MRR ₩720만)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
