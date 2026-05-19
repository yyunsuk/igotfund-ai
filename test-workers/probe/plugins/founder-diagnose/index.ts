/**
 * founder-diagnose plugin — F1 진단 위자드 (5문항 → DealCase 자동 분류).
 *
 * Capabilities:
 *   - diagnose-classify     classifyFounder() 결정성·정확성 검증
 *
 * 순수 함수 분류기이므로 inspectors/seeders/scorers 없음.
 */
import { join } from 'path';
import { definePlugin, type ProbePlugin } from '../../core';
import { drivers } from './drivers';

export const founderDiagnosePlugin: ProbePlugin = definePlugin({
  name: 'founder-diagnose',
  version: '0.1.0',
  capabilities: ['diagnose-classify'],
  drivers,
  onRegister(core) {
    core.registerScenarioDir(join(__dirname, 'scenarios'));
  },
});

export default founderDiagnosePlugin;
