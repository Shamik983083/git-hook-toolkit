import { spawnSync } from 'node:child_process';
import { join, extname } from 'node:path';
import { statSync } from 'node:fs';

function git(args, cwd) {
  const result = spawnSync('git', args, { encoding: 'utf8', cwd, maxBuffer: 50 * 1024 * 1024 });
  if (result.error) throw new Error(`git ${args[0]} failed: ${result.error.message}`);
  return result.stdout.trim();
}

export function getCurrentBranch(projectRoot) {
  return git(['rev-parse', '--abbrev-ref', 'HEAD'], projectRoot);
}

export function getStagedDiff(projectRoot) {
  return git(['diff', '--cached'], projectRoot);
}

export function getStagedFiles(projectRoot) {
  // -z: NUL-separated output (safe for filenames with spaces/special chars)
  // --diff-filter=ACDMR: Added, Copied, Deleted, Modified, Renamed
  const raw = git(
    ['diff', '--cached', '--name-status', '-z', '--diff-filter=ACDMR'],
    projectRoot
  );

  if (!raw) return [];

  const entries = raw.split('\0').filter(Boolean);
  const files = [];
  let i = 0;

  while (i < entries.length) {
    const statusCode = entries[i];
    if (!statusCode) { i++; continue; }

    const status = statusCode[0]; // A, M, D, R, C
    let filePath;

    if (status === 'R' || status === 'C') {
      // Rename/copy: next two entries are old path and new path
      filePath = entries[i + 2];
      i += 3;
    } else {
      filePath = entries[i + 1];
      i += 2;
    }

    if (!filePath) continue;

    const absolutePath = join(projectRoot, filePath);
    let content = null;
    let size = 0;
    let isBinary = false;

    if (status !== 'D') {
      // Use `git show :path` to read STAGED content, not working tree content.
      // This is critical: we check what's actually going into the commit.
      const showResult = spawnSync('git', ['show', `:${filePath}`], {
        cwd: projectRoot,
        encoding: 'buffer',
        maxBuffer: 10 * 1024 * 1024,
      });

      if (!showResult.error && showResult.status === 0) {
        const buf = showResult.stdout;
        // Detect binary by looking for null bytes in first 8KB
        const sample = buf.slice(0, 8192);
        isBinary = sample.includes(0);
        if (!isBinary) {
          content = buf.toString('utf8');
        }
        size = buf.length;
      } else {
        // Fall back to filesystem size if git show fails
        try { size = statSync(absolutePath).size; } catch { /* ignore */ }
      }
    }

    files.push({
      path: filePath,
      absolutePath,
      status,
      size,
      content,
      isBinary,
      extension: extname(filePath).toLowerCase(),
    });
  }

  return files;
}
