/**
 * finance plugin — 결정적·순수 finance 계산 (DB 없음).
 *
 * Capabilities:
 *   - waterfall          EXIT 분배 (LP/RBI/GP carry/LP extra)
 *   - portfolio-metrics  NAV/MOIC/DPI/RVPI/TVPI/IRR
 *   - simulator-calc     LP 시뮬레이터 환급·분배·시나리오·RBI cap
 */
import { join } from 'path';
import { definePlugin, type ProbePlugin } from '../../core';
import { drivers } from './drivers';

export const financePlugin: ProbePlugin = definePlugin({
  name: 'finance',
  version: '0.1.0',
  capabilities: ['waterfall', 'portfolio-metrics', 'simulator-calc'],
  drivers,
  onRegister(core) {
    core.registerScenarioDir(join(__dirname, 'scenarios'));
  },
});

export default financePlugin;
