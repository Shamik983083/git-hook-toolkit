import { matchesGlob } from '../glob-match.js';

export const id = 'todoGuard';
export const name = 'TODO Guard';

export async function run({ stagedDiff, config }) {
  const cfg = config.checks.todoGuard;
  const keywords = cfg.keywords ?? ['TODO', 'FIXME', 'HACK', 'XXX'];
  const excludeFiles = cfg.excludeFiles ?? [];

  // Scan the staged diff for newly added lines (lines starting with +, not ++)
  // This avoids flagging pre-existing TODOs that weren't touched in this commit.
  const lines = stagedDiff.split('\n');
  const messages = [];
  let currentFile = '';

  for (const line of lines) {
    if (line.startsWith('diff --git')) {
      // Extract filename from: diff --git a/foo.js b/foo.js
      const match = line.match(/diff --git a\/.+ b\/(.+)$/);
      currentFile = match ? match[1] : '';
    }

    if (matchesGlob(currentFile, excludeFiles)) continue;

    // Only flag lines added in this commit (start with + but not ++)
    if (!line.startsWith('+') || line.startsWith('+++')) continue;

    const content = line.slice(1);
    for (const kw of keywords) {
      if (content.includes(kw)) {
        messages.push(`  ${currentFile} — new ${kw}: ${content.trim().slice(0, 80)}`);
        break;
      }
    }
  }

  if (messages.length === 0) return { status: 'pass', messages: [], files: [] };

  // todo-guard is always warn — never blocks by design
  messages.unshift(`  New ${keywords.join('/')} comments added (consider resolving before merging):`);
  return { status: 'warn', messages, files: [] };
}
