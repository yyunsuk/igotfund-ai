/**
 * kac plugin — K-AC 적격 LP 신청 위자드 회귀 검증.
 *
 * Capabilities:
 *   - kac-criteria     자격 게이트 (소득 1억 OR 자산 5억)
 *   - kac-terms        약관 4종 동의 게이트
 *   - kac-normalize    입력 정규화 (음수 floor, BigInt, trim)
 *   - kac-persistence  Prisma upsert + 검토 inbox 라우팅
 */

import { join } from 'path';
import { definePlugin, type ProbePlugin } from '../../core';
import { drivers } from './drivers';
import { inspectors } from './inspectors';
import { seeders } from './seeders';

export const kacPlugin: ProbePlugin = definePlugin({
  name: 'kac',
  version: '0.1.0',
  capabilities: ['kac-criteria', 'kac-terms', 'kac-normalize', 'kac-persistence'],
  drivers,
  inspectors,
  seeders,
  onRegister(core) {
    core.registerScenarioDir(join(__dirname, 'scenarios'));
  },
});

export default kacPlugin;
