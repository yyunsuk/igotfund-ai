/**
 * aml plugin — AML/K-AC 어댑터 (mock driver 회귀).
 *
 * Capabilities:
 *   - aml-mock         AML mock 드라이버 결정적 분류
 *   - kac-mock         K-AC mock 드라이버 자격 검증
 */
import { join } from 'path';
import { definePlugin, type ProbePlugin } from '../../core';
import { drivers } from './drivers';

export const amlPlugin: ProbePlugin = definePlugin({
  name: 'aml',
  version: '0.1.0',
  capabilities: ['aml-mock', 'kac-mock'],
  drivers,
  onRegister(core) {
    core.registerScenarioDir(join(__dirname, 'scenarios'));
  },
});

export default amlPlugin;
