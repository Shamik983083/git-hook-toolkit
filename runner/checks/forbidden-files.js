import { matchesGlob } from '../glob-match.js';

export const id = 'forbiddenFiles';
export const name = 'Forbidden Files';

export async function run({ stagedFiles, config }) {
  const cfg = config.checks.forbiddenFiles;
  const patterns = cfg.patterns ?? [];
  const messages = [];
  const files = [];

  for (const file of stagedFiles) {
    if (file.status === 'D') continue;

    // Match against both the full path and just the filename
    const filename = file.path.split('/').pop() ?? file.path;
    const isMatch = matchesGlob(file.path, patterns) || matchesGlob(filename, patterns);

    if (isMatch) {
      messages.push(`  ${file.path} — this file should never be committed`);
      files.push(file.path);
    }
  }

  if (messages.length === 0) return { status: 'pass', messages: [], files: [] };

  const status = cfg.severity === 'warn' ? 'warn' : 'fail';
  messages.unshift('  Forbidden files detected:');
  return { status, messages, files };
}
