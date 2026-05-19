// UserPreference toggle map helpers — settings 페이지가 공유.
import type { UserPreference } from '@prisma/client';

export type Toggles = Record<string, boolean>;

export function mergeToggles(
  pref: UserPreference | null | undefined,
  defaults: Toggles,
): Toggles {
  const stored = (pref?.toggles ?? {}) as Toggles;
  return { ...defaults, ...stored };
}
