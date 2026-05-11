// ANSI escape codes — no chalk dependency. Respects NO_COLOR and non-TTY environments.
const ESC = '\x1b[';
const ANSI = {
  reset:   `${ESC}0m`,
  bold:    `${ESC}1m`,
  dim:     `${ESC}2m`,
  red:     `${ESC}31m`,
  green:   `${ESC}32m`,
  yellow:  `${ESC}33m`,
  cyan:    `${ESC}36m`,
  bgRed:   `${ESC}41m`,
  white:   `${ESC}37m`,
};

const COLOR = process.stdout.isTTY && !process.env.NO_COLOR && process.env.TERM !== 'dumb';
const c = (codes, text) => COLOR ? `${codes}${text}${ANSI.reset}` : text;

const STATUS_ICON  = { pass: '✓', fail: '✗', warn: '⚠', skip: '–', error: '!' };
const STATUS_COLOR = {
  pass:  ANSI.green,
  fail:  ANSI.red,
  warn:  ANSI.yellow,
  skip:  ANSI.dim,
  error: ANSI.bgRed + ANSI.white,
};

const WIDTH = 50;

export class Reporter {
  constructor() {
    this._timers = {};
  }

  banner() {
    const line = '─'.repeat(WIDTH);
    console.log(`\n${c(ANSI.bold + ANSI.cyan, line)}`);
    console.log(`${c(ANSI.bold + ANSI.cyan, '  git-hook-toolkit')}`);
    console.log(`${c(ANSI.bold + ANSI.cyan, line)}\n`);
  }

  startCheck(name) {
    this._timers[name] = Date.now();
    // Print check name without newline — endCheck will complete the line
    process.stdout.write(`  ${c(ANSI.dim, '▸')} ${c(ANSI.bold, name.padEnd(28))} `);
  }

  endCheck(name, result) {
    const elapsed = Date.now() - (this._timers[name] ?? Date.now());
    const timing  = c(ANSI.dim, `(${elapsed}ms)`);
    const icon    = STATUS_ICON[result.status]  ?? '?';
    const color   = STATUS_COLOR[result.status] ?? ANSI.white;

    console.log(`${c(color, icon)} ${timing}`);

    if (result.messages?.length > 0) {
      for (const msg of result.messages) {
        console.log(c(color, msg));
      }
      console.log();
    }
  }

  summary(results) {
    const counts = { pass: 0, fail: 0, warn: 0, skip: 0, error: 0 };
    for (const r of results) {
      counts[r.status] = (counts[r.status] ?? 0) + 1;
    }
    const line = '─'.repeat(WIDTH);
    console.log(`\n${c(ANSI.dim, line)}`);
    console.log(
      `  ${c(ANSI.green,  `${counts.pass} passed`)}  ` +
      `${c(ANSI.red,    `${counts.fail} failed`)}  ` +
      `${c(ANSI.yellow, `${counts.warn} warned`)}  ` +
      `${c(ANSI.dim,    `${counts.skip} skipped`)}`
    );
  }

  fatal(message) {
    console.log(`\n${c(ANSI.bgRed + ANSI.bold, ' BLOCKED ')} ${c(ANSI.red, message)}\n`);
  }
}
