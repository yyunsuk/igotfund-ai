/**
 * esign plugin — e-서명 어댑터 + audit chain hash.
 *
 * Capabilities:
 *   - esign-hash      nextHash 결정성·체인 무결성
 *   - esign-stub      stub driver 결과 (dev 환경 회귀)
 */
import { join } from 'path';
import { definePlugin, type ProbePlugin } from '../../core';
import { drivers } from './drivers';

export const esignPlugin: ProbePlugin = definePlugin({
  name: 'esign',
  version: '0.1.0',
  capabilities: ['esign-hash', 'esign-stub'],
  drivers,
  onRegister(core) {
    core.registerScenarioDir(join(__dirname, 'scenarios'));
  },
});

export default esignPlugin;
