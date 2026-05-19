import { UserRole } from '@prisma/client';

export type Workspace = 'lp' | 'gp' | 'founder';

export const ROLE_LABEL: Record<UserRole, string> = {
  GP: 'GP',
  LP: 'LP',
  FOUNDER: 'Founder',
  ADMIN: 'Admin',
};

export const ROLE_DOT_BG: Record<UserRole, string> = {
  GP: 'bg-[var(--gp-trust)]',
  LP: 'bg-[var(--primary)]',
  FOUNDER: 'bg-[var(--try-amber)]',
  ADMIN: 'bg-[var(--ink-muted)]',
};

export const WORKSPACE_ACCENT_COLOR: Record<Workspace, string> = {
  lp: 'var(--primary)',
  gp: 'var(--gp-trust)',
  founder: 'var(--try-amber)',
};
