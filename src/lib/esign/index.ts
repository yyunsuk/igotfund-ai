import { createHash } from 'crypto';
import { stubDriver } from './stub';
import { modusignDriver } from './modusign';
import type { EsignDriver } from './types';

const provider = (process.env.ESIGN_PROVIDER ?? 'stub').toLowerCase();

export const esign: EsignDriver =
  provider === 'modusign' ? modusignDriver : stubDriver;

export function nextHash(prevHash: string, payload: string): string {
  return createHash('sha256').update(`${prevHash}|${payload}`).digest('hex').slice(0, 12);
}
