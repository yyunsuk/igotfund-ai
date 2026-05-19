/**
 * commitments plugin — LP 출자 약정 / 상태 전이 / 49인 게이트.
 *
 * Capabilities:
 *   - commitment-lifecycle    DRAFT → SIGNED → FUNDED 머신
 *   - commitment-49-gate      49인 한도 차단
 *   - commitment-raised-sum   FUNDED 시 raisedAmount 증가
 */
import { join } from 'path';
import { definePlugin, type ProbePlugin } from '../../core';
import { drivers } from './drivers';
import { inspectors } from './inspectors';
import { seeders } from './seeders';

export const commitmentsPlugin: ProbePlugin = definePlugin({
  name: 'commitments',
  version: '0.1.0',
  capabilities: ['commitment-lifecycle', 'commitment-49-gate', 'commitment-raised-sum'],
  drivers,
  inspectors,
  seeders,
  onRegister(core) {
    core.registerScenarioDir(join(__dirname, 'scenarios'));
  },
});

export default commitmentsPlugin;
