/**
 * Logger — re-export of the shared test-workers logger so probe/core
 * has a single import surface (probe/core/lib/logger).
 */

import logger from '../../../lib/logger';
import type { ProbeLogger } from '../types';

export { logger as default };

/** Build a per-scenario logger that prefixes messages with the scenario name. */
export function scopedLogger(scenarioName: string): ProbeLogger {
  const prefix = `[${scenarioName}]`;
  return {
    debug: (m, meta) => logger.debug(`${prefix} ${m}`, meta),
    info:  (m, meta) => logger.info(`${prefix} ${m}`, meta),
    warn:  (m, meta) => logger.warn(`${prefix} ${m}`, meta),
    error: (m, meta) => logger.error(`${prefix} ${m}`, meta),
  };
}
