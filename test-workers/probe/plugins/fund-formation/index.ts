/**
 * fund-formation plugin — drives the 9-step fund creation wizard.
 *
 * Capabilities:
 *   - fund-formation             createFundFromWizard / generateFundDocs server actions
 *   - 49-counter                 6-month unique LP count + remaining seats
 *   - kvic-package               KvicSubmission packageJson integrity
 *   - solicitation-scan          Suasion regex scan (FR-A-07)
 *   - legal-audit-chain          LegalAuditLog hash chain integrity
 */

import { join } from 'path';
import { definePlugin, type ProbePlugin } from '../../core';
import { drivers } from './drivers';
import { inspectors } from './inspectors';
import { scorers } from './scorers';
import { seeders } from './seeders';

export const fundFormationPlugin: ProbePlugin = definePlugin({
  name: 'fund-formation',
  version: '0.1.0',
  capabilities: [
    'fund-formation',
    '49-counter',
    'kvic-package',
    'solicitation-scan',
    'legal-audit-chain',
  ],
  drivers,
  inspectors,
  scorers,
  seeders,
  onRegister(core) {
    core.registerScenarioDir(join(__dirname, 'scenarios'));
  },
});

export default fundFormationPlugin;
