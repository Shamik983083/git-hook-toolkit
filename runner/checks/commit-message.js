import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const id = 'commitMessage';
export const name = 'Commit Message';

export async function run({ projectRoot, config }) {
  const cfg = config.checks.commitMessage;

  // Git writes the message to .git/COMMIT_EDITMSG before running pre-commit hooks.
  const msgPath = join(projectRoot, '.git', 'COMMIT_EDITMSG');
  if (!existsSync(msgPath)) {
    return { status: 'skip', messages: ['  COMMIT_EDITMSG not found'], files: [] };
  }

  const raw = readFileSync(msgPath, 'utf8');
  // Strip comment lines (lines starting with #) and get the subject line
  const firstLine = raw.split('\n').find(l => l.trim() && !l.startsWith('#')) ?? '';

  const pattern = new RegExp(cfg.pattern);
  if (pattern.test(firstLine.trim())) {
    return { status: 'pass', messages: [], files: [] };
  }

  const status = cfg.severity === 'warn' ? 'warn' : 'fail';
  return {
    status,
    messages: [
      `  Commit message does not follow Conventional Commits format.`,
      `  Got:      "${firstLine.trim()}"`,
      `  Expected: "${cfg.exampleMessage}"`,
      `  Format:   <type>(<scope>): <description>`,
      `  Types: feat, fix, chore, docs, style, refactor, perf, test, build, ci, revert`,
    ],
    files: [],
  };
}
