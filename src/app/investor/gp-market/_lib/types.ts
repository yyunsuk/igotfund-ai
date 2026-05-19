import { DealCase, DealStage, FundStatus, GPScenario } from '@prisma/client';

export type GpScenarioKey = GPScenario;

export interface GpDealPreview {
  id: string;
  blurb: string;
  domain: string;
  caseType: DealCase;
  stage: DealStage;
}

export interface GpActiveFund {
  id: string;
  slug: string;
  name: string;
  domain: string;
  thesis: string;
  status: FundStatus;
  targetSize: bigint;
  raisedAmount: bigint;
  minCheck: bigint;
  maxCheck: bigint | null;
  targetCloseAt: Date;
  durationMonths: number;
  maxLps: number;
  committedLps: number;
  dDay: number;
  pctRaised: number;
  urgent: boolean;
  isFavorite: boolean;
  deals: GpDealPreview[];
}

export interface GpOperatingFund {
  id: string;
  slug: string;
  name: string;
  status: FundStatus;
  investedCount: number;
}

export interface GpCardData {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarColor: string;
  scenario: GPScenario | null;
  scenarioLabel: string;
  scenarioFull: string;
  domain: string;
  thesis: string;
  bio: string;
  kacVerified: boolean;
  kacAt: Date | null;
  yearsExp: number | null;
  priorExits: number | null;
  lpNps: number | null;
  responseSlaHours: number | null;
  fundCount: number;
  raisingFund: GpActiveFund | null;
  operatingFunds: GpOperatingFund[];
  checkRangeLabel: string;
  totalAum: bigint;
  totalLpSeats: number;
}

export interface GpMarketFilters {
  scenario?: GPScenario;
  domain?: string;
  status?: 'raising' | 'investing' | 'all';
  fav?: boolean;
}

export interface GpMarketData {
  currentLpId: string | null;
  currentLpName: string;
  gpCards: GpCardData[];
  allDomains: string[];
  filters: GpMarketFilters;
  meta: {
    totalGps: number;
    raisingFunds: number;
    investingFunds: number;
    activeLpSeats: number;
    favoritesCount: number;
    matchedGps: number;
  };
}

export interface GpReview {
  id: string;
  lpName: string;
  lpInitial: string;
  rating: number;
  fundName: string;
  text: string;
  daysAgo: number;
}

export interface GpFundHistory {
  id: string;
  slug: string;
  name: string;
  status: FundStatus;
  vintage: number;
  raisedAmount: bigint;
  domain: string;
  invested: number;
  exits: number;
  multipleX: number;
}

export interface GpDetail {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarColor: string;
  scenario: GPScenario | null;
  scenarioLabel: string;
  scenarioFull: string;
  thesis: string;
  thesisLong: string;
  bio: string;
  kacVerified: boolean;
  kacAt: Date | null;
  yearsExp: number | null;
  priorExits: number | null;
  lpNps: number | null;
  responseSlaHours: number | null;
  totalAum: bigint;
  totalLpSeats: number;
  fundCount: number;
  raisingFund: GpActiveFund | null;
  fundHistory: GpFundHistory[];
  reviews: GpReview[];
}

export type ToggleFavoriteResult = {
  ok: boolean;
  favored: boolean;
  error?: string;
};
