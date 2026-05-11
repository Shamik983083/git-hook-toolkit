import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const id = 'format';
export const name = 'Formatting';

const FORMAT_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
  '.json', '.css', '.scss', '.html', '.vue', '.svelte', '.md',
]);

export async function run({ stagedFiles, projectRoot, config }) {
  const cfg = config.checks.format;
  const tool = resolveTool(cfg.tool, projectRoot);

  if (!tool) {
    return { status: 'skip', messages: ['  No formatter detected (no prettier/biome config found)'], files: [] };
  }

  const formattable = stagedFiles.filter(f =>
    f.status !== 'D' && FORMAT_EXTENSIONS.has(f.extension)
  );

  if (formattable.length === 0) {
    return { status: 'skip', messages: ['  No formattable staged files'], files: [] };
  }

  const filePaths = formattable.map(f => f.path);
  const result = spawnSync(
    tool.command,
    [...tool.args, ...(cfg.args ?? []), ...filePaths],
    { cwd: projectRoot, encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 }
  );

  if (result.status === 0) return { status: 'pass', messages: [], files: [] };

  const output = (result.stdout || result.stderr || '').trim();
  const messages = output.split('\n').filter(Boolean).slice(0, 30).map(l => `  ${l}`);
  if (messages.length === 0) messages.push('  Formatter reported unformatted files');
  messages.push(`  Run: ${tool.fixCommand} to auto-fix`);

  return {
    status: cfg.severity === 'warn' ? 'warn' : 'fail',
    messages,
    files: filePaths,
  };
}

function resolveTool(toolConfig, projectRoot) {
  if (!toolConfig || toolConfig === 'auto') {
    if (existsSync(join(projectRoot, 'biome.json')) || existsSync(join(projectRoot, 'biome.jsonc'))) {
      return {
        command: 'npx',
        args: ['biome', 'format', '--write=false'],
        fixCommand: 'npx biome format --write .',
      };
    }
    const prettierConfigs = [
      '.prettierrc', '.prettierrc.js', '.prettierrc.mjs', '.prettierrc.cjs',
      '.prettierrc.json', '.prettierrc.yaml', '.prettierrc.yml',
      'prettier.config.js', 'prettier.config.mjs', 'prettier.config.cjs',
    ];
    if (prettierConfigs.some(f => existsSync(join(projectRoot, f)))) {
      return {
        command: 'npx',
        args: ['prettier', '--check'],
        fixCommand: 'npx prettier --write .',
      };
    }
    return null;
  }

  const tools = {
    prettier: {
      command: 'npx',
      args: ['prettier', '--check'],
      fixCommand: 'npx prettier --write .',
    },
    biome: {
      command: 'npx',
      args: ['biome', 'format', '--write=false'],
      fixCommand: 'npx biome format --write .',
    },
  };
  return tools[toolConfig] ?? null;
}
