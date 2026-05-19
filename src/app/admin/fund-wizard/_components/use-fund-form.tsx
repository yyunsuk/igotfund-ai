'use client';

import { createContext, useCallback, useContext, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { FundTrack, GPScenario } from '@prisma/client';
import { createFundFromWizard, generateFundDocsAction } from '../actions';
import { TOTAL_STEPS } from './wizard-constants';
import {
  scanSuasionText,
  type SuasionScanResult,
} from '@/app/admin/lp-crm/_lib/suasion-scan';
import {
  validateCharterCompliance,
  firstCriticalMessage,
} from '@/lib/legal/charter-validation';

export interface FundDocsDraft {
  charter: string;
  lpAgreement: string;
  feeAgreement: string;
  investmentPolicy: string;
  summary: string;
  // P0-1 — KBAN 14종 필수 서류 (결성총회·동의서 계열)
  formationMinutes: string;
  resolution: string;
  privacyConsentGp: string;
  privacyConsentLp: string;
  model: string;
  source: 'llm' | 'mock';
  generatedAt: string;
}

export interface FundFormState {
  step: number;
  track: FundTrack;
  name: string;
  domain: string;
  thesis: string;
  targetSize: number;
  minCheck: number;
  maxCheck: number;
  durationMonths: number;
  rbiCapMultiple: number;
  targetCloseDays: number;
  maxLps: number;
  recruitedLps: number;
  // P1-5 — GP 본인 약정액 (KRW). KBAN 표준규약 제9조: 목표 결성액의 3% 이상.
  gpCommittedKrw: number;
  kvicChecks: Record<string, boolean>;
  // V3-5: AI Docs (Step 4)
  docs: FundDocsDraft | null;
  docsLoading: boolean;
  docsError: string | null;
  // V3-5: e-Signature (Step 7)
  esignGpSigned: boolean;
  esignLpSentCount: number;
  esignLpTarget: number; // 모집된 LP 수와 동기화
  // V0.3 PRD Step 5 — 청약권유 LLM 검수 (Step 6Recruit에서 사용)
  solicitationDraft: string;
  // V0.3 PRD Step 4 — LP 모집 3채널 분배 (자기/매칭/K-AC)
  channelMix: { self: number; match: number; kac: number };
}

interface FundFormContextValue {
  state: FundFormState;
  set: <K extends keyof FundFormState>(key: K, value: FundFormState[K]) => void;
  patch: (partial: Partial<FundFormState>) => void;
  next: () => void;
  back: () => void;
  goTo: (step: number) => void;
  canForward: boolean;
  forwardBlockedReason: string | null;
  pending: boolean;
  submitError: string | null;
  submit: () => void;
  context: WizardContextInfo;
  generateDocs: () => void;
  // V0.3 PRD Step 5 — 청약권유 검수 결과 (pure, 동기 계산)
  solicitationScan: SuasionScanResult;
}

export interface WizardContextInfo {
  gpName: string;
  scenario: GPScenario | null;
  kacVerified: boolean;
  activeFundCount: number;
  totalCommittedLps: number;
  availableLpPool: number;
  domainSuggestions: string[];
  // V3-7: 자본시장법 자동 검증 — 6개월 합산 LP 카운트
  sixMonthLpCount: number;
  remainingLpSeats: number; // 49 - sixMonthLpCount
}

const FundFormContext = createContext<FundFormContextValue | null>(null);

export function useFundForm(): FundFormContextValue {
  const ctx = useContext(FundFormContext);
  if (!ctx) throw new Error('useFundForm must be used within FundFormProvider');
  return ctx;
}

function defaultState(domainSuggestions: string[], remainingSeats: number): FundFormState {
  return {
    step: 1,
    track: 'A_BLIND_POOL',
    name: '',
    domain: domainSuggestions[0] ?? 'AI Agent',
    thesis: '',
    targetSize: 2_000_000_000,
    minCheck: 50_000_000,
    maxCheck: 300_000_000,
    durationMonths: 48,
    // P1-5 — 디폴트는 목표 결성액의 3.6% (KBAN 3% + 20% 여유) — 2_000_000_000 × 0.036 = 72_000_000
    gpCommittedKrw: 72_000_000,
    rbiCapMultiple: 1.5,
    targetCloseDays: 28,
    // V3-7: 49인 자동 클램프 — 잔여석 이하로만 모집 가능
    maxLps: Math.min(40, Math.max(0, remainingSeats)),
    recruitedLps: 0,
    kvicChecks: {
      articles: false,
      agreement: false,
      feeAgreement: false,
      investmentPlan: false,
      lpList: false,
      gpAuth: false,
      kacFiles: false,
    },
    docs: null,
    docsLoading: false,
    docsError: null,
    esignGpSigned: false,
    esignLpSentCount: 0,
    esignLpTarget: 0,
    solicitationDraft: '',
    channelMix: { self: 60, match: 25, kac: 15 },
  };
}

// 9-step gate. Step별 진행 조건 + 사유 메시지.
// solicitationScan은 provider에서 useMemo로 한 번만 계산 — evalForward는 그 결과를 받아 재스캔하지 않는다.
function evalForward(
  s: FundFormState,
  ctx: WizardContextInfo,
  solicitationScan: SuasionScanResult,
): { ok: boolean; reason: string | null } {
  switch (s.step) {
    case 1:
      return { ok: true, reason: null };
    case 2: {
      if (s.name.trim().length < 2) return { ok: false, reason: '펀드 이름을 2자 이상 입력하세요.' };
      if (s.thesis.trim().length < 10) return { ok: false, reason: 'thesis를 10자 이상 입력하세요.' };
      // P0-5 — 조합명 규약 검증 (첫 글자 한글, 금지 명칭). 다른 룰은 Step3에서 검증.
      const nameIssues = validateCharterCompliance({
        name: s.name,
        targetSize: s.targetSize > 0 ? s.targetSize : 100_000_000,
        minCheck: s.minCheck > 0 ? s.minCheck : 1_000_000,
        durationMonths: s.durationMonths > 0 ? s.durationMonths : 60,
      }).filter((i) => i.field === 'name');
      const firstName = firstCriticalMessage(nameIssues);
      if (firstName) return { ok: false, reason: firstName };
      return { ok: true, reason: null };
    }
    case 3: {
      if (s.targetSize <= 0) return { ok: false, reason: '목표 결성액이 0원 이상이어야 합니다.' };
      if (s.minCheck > s.maxCheck) return { ok: false, reason: 'minCheck는 maxCheck 이하여야 합니다.' };
      // P0-5 + P1-5 — 1좌·총액·존속기간·GP 출자비중 검증.
      const sizingIssues = validateCharterCompliance({
        name: s.name,
        targetSize: s.targetSize,
        minCheck: s.minCheck,
        durationMonths: s.durationMonths,
        gpCommittedKrw: s.gpCommittedKrw,
      });
      const firstSizing = firstCriticalMessage(sizingIssues);
      if (firstSizing) return { ok: false, reason: firstSizing };
      return { ok: true, reason: null };
    }
    case 4:
      // V3-5: AI docs 생성 후에만 다음 단계
      if (!s.docs) return { ok: false, reason: 'Docs 자동생성 버튼을 눌러 정관·약정서·방침서를 생성하세요.' };
      return { ok: true, reason: null };
    case 5:
      return { ok: true, reason: null }; // Terms 미리보기 — 진행만
    case 6: {
      // V3-7: 자본시장법 49인 차단
      if (ctx.remainingLpSeats <= 0) {
        return {
          ok: false,
          reason: `자본시장법 49인 한도 도달 — GP 6개월 합산 ${ctx.sixMonthLpCount}명. 신규 모집 불가.`,
        };
      }
      if (s.recruitedLps > ctx.remainingLpSeats) {
        return {
          ok: false,
          reason: `모집 LP(${s.recruitedLps}명)가 잔여석(${ctx.remainingLpSeats}석)을 초과합니다.`,
        };
      }
      if (s.recruitedLps < 5) return { ok: false, reason: '최소 5명 이상 모집해야 결성 가능합니다.' };
      // V0.3 PRD Step 5 — 청약권유 LLM 검수: critical 키워드 발견 시 forward 차단
      const critical = solicitationScan.issues.find((i) => i.severity === 'critical');
      if (critical) {
        return {
          ok: false,
          reason: `청약권유 자본시장법 위반: "${critical.phrase}" — ${critical.reason}`,
        };
      }
      return { ok: true, reason: null };
    }
    case 7:
      // V3-5: e-서명 — GP + 모집된 LP 전원 서명
      if (!s.esignGpSigned) return { ok: false, reason: 'GP 권한 위임 서명을 완료하세요.' };
      if (s.esignLpSentCount < s.esignLpTarget) {
        return {
          ok: false,
          reason: `LP ${s.esignLpTarget - s.esignLpSentCount}명에게 e-서명 발송이 남았습니다.`,
        };
      }
      return { ok: true, reason: null };
    case 8:
      if (!Object.values(s.kvicChecks).every(Boolean))
        return { ok: false, reason: 'KVIC 제출 패키지 항목을 모두 체크하세요.' };
      return { ok: true, reason: null };
    case 9:
      return { ok: true, reason: null };
    default:
      return { ok: true, reason: null };
  }
}

export function FundFormProvider({
  context,
  children,
}: {
  context: WizardContextInfo;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [state, setState] = useState<FundFormState>(() =>
    defaultState(context.domainSuggestions, context.remainingLpSeats),
  );
  const [pending, startTransition] = useTransition();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const set = useCallback(
    <K extends keyof FundFormState>(key: K, value: FundFormState[K]) => {
      setState((prev) => {
        if (Object.is(prev[key], value)) return prev;
        const nextS = { ...prev, [key]: value };
        if (key === 'recruitedLps') nextS.esignLpTarget = Number(value);
        return nextS;
      });
    },
    [],
  );

  const patch = useCallback((partial: Partial<FundFormState>) => {
    setState((prev) => ({ ...prev, ...partial }));
  }, []);

  // 청약권유 검수 결과 — solicitationDraft 변경 시에만 재계산.
  const solicitationScan = useMemo(
    () => scanSuasionText(state.solicitationDraft),
    [state.solicitationDraft],
  );

  const next = useCallback(() => {
    setState((s) => {
      const { ok } = evalForward(s, context, solicitationScan);
      return s.step < TOTAL_STEPS && ok ? { ...s, step: s.step + 1 } : s;
    });
  }, [context, solicitationScan]);

  const back = useCallback(() => {
    setState((s) => (s.step > 1 ? { ...s, step: s.step - 1 } : s));
  }, []);

  const goTo = useCallback((step: number) => {
    setState((s) => (step >= 1 && step <= s.step ? { ...s, step } : s));
  }, []);

  // V3-5: AI Docs 생성 — Step 4에서 호출.
  const generateDocs = useCallback(() => {
    const s = state;
    setState((prev) => ({ ...prev, docsLoading: true, docsError: null }));
    startTransition(async () => {
      const result = await generateFundDocsAction({
        fundName: s.name,
        domain: s.domain,
        thesis: s.thesis,
        track: s.track,
        targetSizeKrw: s.targetSize,
        minCheckKrw: s.minCheck,
        maxCheckKrw: s.maxCheck,
        maxLps: s.maxLps,
        durationMonths: s.durationMonths,
        rbiCapMultiple: s.rbiCapMultiple,
      });
      if (result.ok) {
        setState((prev) => ({
          ...prev,
          docs: result.docs,
          docsLoading: false,
          // 결성 서류 자동 체크 (KVIC step에서 4종)
          kvicChecks: {
            ...prev.kvicChecks,
            articles: true,
            agreement: true,
            feeAgreement: true,
            investmentPlan: true,
          },
        }));
      } else {
        setState((prev) => ({ ...prev, docsLoading: false, docsError: result.error }));
      }
    });
  }, [state]);

  const submit = useCallback(() => {
    setSubmitError(null);
    const s = state;
    startTransition(async () => {
      const result = await createFundFromWizard({
        name: s.name,
        domain: s.domain,
        thesis: s.thesis,
        track: s.track,
        targetSize: s.targetSize,
        minCheck: s.minCheck,
        maxCheck: s.maxCheck,
        durationMonths: s.durationMonths,
        rbiCapMultiple: s.rbiCapMultiple,
        targetCloseDays: s.targetCloseDays,
        maxLps: s.maxLps,
        docs: s.docs,
        recruitedLps: s.recruitedLps,
        solicitationDraft: s.solicitationDraft,
        channelMix: s.channelMix,
        gpCommittedKrw: s.gpCommittedKrw, // P1-5
      });
      if (result.ok) {
        router.push(`/admin/funds/${result.slug}`);
      } else {
        setSubmitError(result.error);
      }
    });
  }, [state, router]);

  const { ok: canForward, reason: forwardBlockedReason } = useMemo(
    () => evalForward(state, context, solicitationScan),
    [state, context, solicitationScan],
  );

  return (
    <FundFormContext.Provider
      value={{
        state,
        set,
        patch,
        next,
        back,
        goTo,
        canForward,
        forwardBlockedReason,
        pending,
        submitError,
        submit,
        context,
        generateDocs,
        solicitationScan,
      }}
    >
      {children}
    </FundFormContext.Provider>
  );
}
