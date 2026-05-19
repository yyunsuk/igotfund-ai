/**
 * Shared PrismaClient singleton for all probe plugins.
 *
 * 한 process 안에서 fund-formation·kac·commitments 등 모든 플러그인이 동일한
 * connection pool을 공유한다. 기존엔 각 플러그인의 lib.ts가 자기 PrismaClient를
 * `new` 했는데, 이는 (1) max_connections 압박 (2) 콜드 스타트 N배 라는 비용만
 * 발생시켰다. 격리 이득은 없음 — 같은 process 내 시퀀셜 실행이므로.
 */
import { PrismaClient } from '@prisma/client';

let _prisma: PrismaClient | null = null;
export function prisma(): PrismaClient {
  if (!_prisma) _prisma = new PrismaClient();
  return _prisma;
}
