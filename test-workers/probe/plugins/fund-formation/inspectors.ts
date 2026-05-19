/**
 * fund-formation inspectors — read-only state probes for assertions.
 *
 * `$captures.X` 표기는 자동 해소되지 않으므로 inspector가 직접 `resolveString`로 해소한다
 * (driver/inspector가 자기 payload를 책임 — fantalk 컨벤션).
 */
import type { Inspector } from '../../core/types';
import { resolveString } from '../../core/expr';
import { prisma } from './lib';

export const countLegalDocsForFund: Inspector<{ fundName: string }> = async (ctx, p) => {
  const fundName = resolveString(ctx, p.fundName);
  const db = prisma();
  const count = await db.legalDocument.count({ where: { fundName } });
  return { count, fundName };
};

export const countAuditLogsForFund: Inspector<{ fundName: string }> = async (ctx, p) => {
  const fundName = resolveString(ctx, p.fundName);
  const db = prisma();
  const docs = await db.legalDocument.findMany({
    where: { fundName },
    select: { id: true, hash: true },
  });
  const logs = await db.legalAuditLog.findMany({
    where: { docId: { in: docs.map((d) => d.id) } },
    select: { docId: true, hash: true, prevHash: true, action: true },
    orderBy: { at: 'asc' },
  });
  return { logsCount: logs.length, docsCount: docs.length, logs };
};

export const verifyAuditChain: Inspector<{ fundName: string }> = async (ctx, p) => {
  const fundName = resolveString(ctx, p.fundName);
  const db = prisma();
  const docs = await db.legalDocument.findMany({
    where: { fundName },
    select: { id: true, hash: true },
  });
  const docHashes = new Set(docs.map((d) => d.hash));
  const logs = await db.legalAuditLog.findMany({
    where: { docId: { in: docs.map((d) => d.id) } },
    select: { hash: true, prevHash: true },
    orderBy: { at: 'asc' },
  });
  const validHashes = logs.every((l) => docHashes.has(l.hash));
  const prevLinks = logs.slice(1).every((l, idx) => l.prevHash === logs[idx].hash);
  return { validHashes, prevLinks, logsCount: logs.length };
};

export const countKvicForFund: Inspector<{ fundName: string }> = async (ctx, p) => {
  const fundName = resolveString(ctx, p.fundName);
  const db = prisma();
  const sub = await db.kvicSubmission.findFirst({
    where: { fund: { name: fundName } },
    select: { id: true, status: true, packageJson: true },
  });
  return {
    exists: Boolean(sub),
    status: sub?.status ?? null,
    schemaVersion:
      sub && sub.packageJson && typeof sub.packageJson === 'object' && !Array.isArray(sub.packageJson)
        ? (sub.packageJson as Record<string, unknown>).schemaVersion ?? null
        : null,
  };
};

export const inspectors = {
  'count-legal-docs-for-fund': countLegalDocsForFund,
  'count-audit-logs-for-fund': countAuditLogsForFund,
  'verify-audit-chain': verifyAuditChain,
  'count-kvic-for-fund': countKvicForFund,
};
