/**
 * Structured console logger for test-workers.
 *
 * Outputs one-line JSON-ish messages that are easy to parse
 * while remaining human-readable in the terminal.
 */

type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'step' | 'result';

const COLORS: Record<LogLevel, string> = {
  info: '\x1b[36m',   // cyan
  warn: '\x1b[33m',   // yellow
  error: '\x1b[31m',  // red
  debug: '\x1b[90m',  // gray
  step: '\x1b[35m',   // magenta
  result: '\x1b[32m', // green
};
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

function formatTime(): string {
  return new Date().toISOString().slice(11, 23); // HH:mm:ss.SSS
}

function log(level: LogLevel, message: string, meta?: Record<string, unknown>) {
  const color = COLORS[level];
  const prefix = `${color}[${level.toUpperCase().padEnd(6)}]${RESET}`;
  const time = `\x1b[90m${formatTime()}${RESET}`;
  const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
  console.log(`${time} ${prefix} ${message}${metaStr}`);
}

export const logger = {
  info: (msg: string, meta?: Record<string, unknown>) => log('info', msg, meta),
  warn: (msg: string, meta?: Record<string, unknown>) => log('warn', msg, meta),
  error: (msg: string, meta?: Record<string, unknown>) => log('error', msg, meta),
  debug: (msg: string, meta?: Record<string, unknown>) => log('debug', msg, meta),

  /** Log a scenario step header */
  step: (stepNum: number, name: string, action: string) => {
    const prefix = `${COLORS.step}[STEP  ]${RESET}`;
    const time = `\x1b[90m${formatTime()}${RESET}`;
    console.log(
      `${time} ${prefix} ${BOLD}Step ${stepNum}${RESET}: ${name} ${COLORS.debug}(${action})${RESET}`
    );
  },

  /** Log a step result (pass/fail) */
  result: (stepNum: number, passed: boolean, detail?: string) => {
    const icon = passed ? '\x1b[32m✓' : '\x1b[31m✗';
    const prefix = `${COLORS.result}[RESULT]${RESET}`;
    const time = `\x1b[90m${formatTime()}${RESET}`;
    const msg = `${icon} Step ${stepNum}${RESET}${detail ? ` — ${detail}` : ''}`;
    console.log(`${time} ${prefix} ${msg}`);
  },

  /** Divider for scenario start/end */
  divider: (text: string) => {
    console.log(`\n${'═'.repeat(60)}`);
    console.log(`  ${BOLD}${text}${RESET}`);
    console.log(`${'═'.repeat(60)}\n`);
  },
};

export default logger;
