import { matchesGlob } from '../glob-match.js';

export const id = 'secrets';
export const name = 'Secret Detection';

// Ordered from high-precision (low false positives) to broader patterns
const BUILT_IN_PATTERNS = [
  { name: 'AWS Access Key ID',      re: /AKIA[0-9A-Z]{16}/ },
  { name: 'GitHub Token',           re: /gh[pousr]_[A-Za-z0-9]{36,}/ },
  { name: 'Stripe Live Key',        re: /sk_live_[A-Za-z0-9]{24,}/ },
  { name: 'Stripe Test Key',        re: /sk_test_[A-Za-z0-9]{24,}/ },
  { name: 'Slack Bot Token',        re: /xox[baprs]-[A-Za-z0-9\-]{10,}/ },
  { name: 'Private Key Header',     re: /-----BEGIN (RSA|EC|OPENSSH|PGP|DSA) PRIVATE KEY-----/ },
  { name: 'Database URL w/ creds',  re: /(?:postgres|postgresql|mysql|mongodb|redis):\/\/[^:@\s]+:[^@\s]+@/ },
  { name: 'Bearer Token (hardcoded)',re: /["\s]bearer\s+[A-Za-z0-9\-._~+/]{20,}=*/i },
  { name: 'Generic API Key assign', re: /(?:api[_-]?key|apikey|access[_-]?key)\s*[:=]\s*['"][A-Za-z0-9_\-]{20,}['"]/i },
  { name: 'Password assignment',    re: /(?:password|passwd|pwd)\s*[:=]\s*['"][^'"]{8,}['"]/i },
  { name: 'Generic secret assign',  re: /(?:secret|token)\s*[:=]\s*['"][A-Za-z0-9_\-/+]{20,}['"]/i },
];

export async function run({ stagedFiles, config }) {
  const cfg = config.checks.secrets;
  const customPatterns = (cfg.customPatterns ?? []).map((p, i) => ({
    name: `Custom pattern ${i + 1}`,
    re: new RegExp(p),
  }));
  const allPatterns = [...BUILT_IN_PATTERNS, ...customPatterns];
  const excludeFiles = cfg.excludeFiles ?? [];

  const messages = [];
  const files = [];

  for (const file of stagedFiles) {
    if (file.status === 'D' || !file.content || file.isBinary) continue;
    if (matchesGlob(file.path, excludeFiles)) continue;

    const lines = file.content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const { name, re } of allPatterns) {
        if (re.test(line)) {
          messages.push(`  ${file.path}:${i + 1} — ${name}`);
          if (!files.includes(file.path)) files.push(file.path);
          break; // one report per line is enough
        }
      }
    }
  }

  if (messages.length === 0) return { status: 'pass', messages: [], files: [] };

  const status = cfg.severity === 'warn' ? 'warn' : 'fail';
  messages.unshift('  Potential secrets detected:');
  return { status, messages, files };
}
