import { matchesGlob } from '../glob-match.js';

export const id = 'debugStatements';
export const name = 'Debug Statements';

const BUILT_IN_PATTERNS = [
  // JavaScript / TypeScript
  { name: 'console.log',         re: /\bconsole\.(log|debug|info|warn|error|dir|table|trace)\s*\(/ },
  { name: 'debugger statement',  re: /\bdebugger\b/ },
  // Python
  { name: 'print()',             re: /\bprint\s*\(/ },
  { name: 'pdb / breakpoint',   re: /\b(pdb\.set_trace|breakpoint)\s*\(/ },
  { name: 'ipdb / pudb',        re: /\b(ipdb|pudb)\.set_trace\s*\(/ },
  // PHP
  { name: 'var_dump / die',     re: /\b(var_dump|print_r|die|dd|dump)\s*\(/ },
  // Ruby
  { name: 'binding.pry',        re: /\bbinding\.pry\b/ },
  // General
  { name: 'TODO debug marker',  re: /\/\/\s*DEBUG\s*:/ },
];

// Extensions to skip entirely (non-code files)
const SKIP_EXTENSIONS = new Set(['.md', '.txt', '.json', '.yaml', '.yml', '.toml', '.csv', '.svg', '.html', '.css', '.scss', '.lock']);

export async function run({ stagedFiles, config }) {
  const cfg = config.checks.debugStatements;
  const extraPatterns = (cfg.extraPatterns ?? []).map((p, i) => ({
    name: `Custom debug pattern ${i + 1}`,
    re: new RegExp(p),
  }));
  const allPatterns = [...BUILT_IN_PATTERNS, ...extraPatterns];
  const excludeFiles = cfg.excludeFiles ?? [];

  const messages = [];
  const files = [];

  for (const file of stagedFiles) {
    if (file.status === 'D' || !file.content || file.isBinary) continue;
    if (SKIP_EXTENSIONS.has(file.extension)) continue;
    if (matchesGlob(file.path, excludeFiles)) continue;

    const lines = file.content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Skip commented-out lines (basic heuristic for // and # styles)
      const trimmed = line.trimStart();
      if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('*')) continue;

      for (const { name, re } of allPatterns) {
        if (re.test(line)) {
          messages.push(`  ${file.path}:${i + 1} — ${name}`);
          if (!files.includes(file.path)) files.push(file.path);
          break;
        }
      }
    }
  }

  if (messages.length === 0) return { status: 'pass', messages: [], files: [] };

  const status = cfg.severity === 'warn' ? 'warn' : 'fail';
  messages.unshift('  Debug statements found in staged files:');
  return { status, messages, files };
}
