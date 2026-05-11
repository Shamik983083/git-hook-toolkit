import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const id = 'typecheck';
export const name = 'TypeScript';

export async function run({ stagedFiles, projectRoot, config }) {
  const cfg = config.checks.typecheck;

  // Only run if the project has TypeScript staged files or a tsconfig
  const hasTsFiles = stagedFiles.some(f =>
    f.status !== 'D' && (f.extension === '.ts' || f.extension === '.tsx')
  );

  const tsconfigPath = cfg.tsconfig
    ? join(projectRoot, cfg.tsconfig)
    : join(projectRoot, 'tsconfig.json');

  if (!existsSync(tsconfigPath)) {
    return { status: 'skip', messages: ['  No tsconfig.json found'], files: [] };
  }

  if (!hasTsFiles) {
    return { status: 'skip', messages: ['  No TypeScript files staged'], files: [] };
  }

  const args = ['tsc', '--noEmit'];
  if (cfg.tsconfig) args.push('--project', cfg.tsconfig);

  const result = spawnSync('npx', args, {
    cwd: projectRoot,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });

  if (result.status === 0) return { status: 'pass', messages: [], files: [] };

  const output = (result.stdout || result.stderr || '').trim();
  const messages = output.split('\n').filter(Boolean).slice(0, 40).map(l => `  ${l}`);
  if (messages.length === 0) messages.push('  TypeScript type errors detected (no output captured)');

  return {
    status: cfg.severity === 'warn' ? 'warn' : 'fail',
    messages,
    files: [],
  };
}
