import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { matchesGlob } from '../glob-match.js';

export const id = 'lint';
export const name = 'Lint Gate';

const LINT_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.vue', '.svelte']);

export async function run({ stagedFiles, projectRoot, config }) {
  const cfg = config.checks.lint;
  const tool = resolveTool(cfg.tool, projectRoot);

  if (!tool) {
    return { status: 'skip', messages: ['  No linter detected (no eslint/biome/oxlint config found)'], files: [] };
  }

  const lintable = stagedFiles.filter(f =>
    f.status !== 'D' &&
    LINT_EXTENSIONS.has(f.extension) &&
    !matchesGlob(f.path, cfg.excludeFiles ?? [])
  );

  if (lintable.length === 0) {
    return { status: 'skip', messages: ['  No lintable staged files'], files: [] };
  }

  const filePaths = lintable.map(f => f.path);
  const result = spawnSync(
    tool.command,
    [...tool.args, ...(cfg.args ?? []), ...filePaths],
    { cwd: projectRoot, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
  );

  if (result.status === 0) return { status: 'pass', messages: [], files: [] };

  const output = (result.stdout || result.stderr || '').trim();
  const messages = output
    .split('\n')
    .filter(Boolean)
    .slice(0, 50) // cap output lines to avoid flooding terminal
    .map(l => `  ${l}`);

  if (messages.length === 0) messages.push('  Linter exited with errors (no output captured)');

  return {
    status: cfg.severity === 'warn' ? 'warn' : 'fail',
    messages,
    files: filePaths,
  };
}

function resolveTool(toolConfig, projectRoot) {
  if (!toolConfig || toolConfig === 'auto') {
    // Detection order: Biome > Oxlint > ESLint
    if (existsSync(join(projectRoot, 'biome.json')) || existsSync(join(projectRoot, 'biome.jsonc'))) {
      return { command: 'npx', args: ['biome', 'lint', '--no-errors-on-unmatched'] };
    }
    if (existsSync(join(projectRoot, 'oxlint.json')) || existsSync(join(projectRoot, '.oxlintrc'))) {
      return { command: 'npx', args: ['oxlint'] };
    }
    const eslintConfigs = [
      'eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs',
      '.eslintrc.js', '.eslintrc.cjs', '.eslintrc.json', '.eslintrc.yml', '.eslintrc.yaml', '.eslintrc',
    ];
    if (eslintConfigs.some(f => existsSync(join(projectRoot, f)))) {
      return { command: 'npx', args: ['eslint', '--max-warnings=0'] };
    }
    return null;
  }

  const tools = {
    eslint:  { command: 'npx', args: ['eslint', '--max-warnings=0'] },
    biomejs: { command: 'npx', args: ['biome', 'lint', '--no-errors-on-unmatched'] },
    oxlint:  { command: 'npx', args: ['oxlint'] },
  };
  return tools[toolConfig] ?? null;
}
