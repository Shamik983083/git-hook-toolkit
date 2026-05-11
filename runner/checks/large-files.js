export const id = 'largeFiles';
export const name = 'Large Files';

export async function run({ stagedFiles, config }) {
  const cfg = config.checks.largeFiles;
  const maxBytes = (cfg.maxSizeKB ?? 500) * 1024;
  const excludeExtensions = new Set((cfg.excludeExtensions ?? []).map(e => e.toLowerCase()));

  const messages = [];
  const files = [];

  for (const file of stagedFiles) {
    if (file.status === 'D') continue;
    if (excludeExtensions.has(file.extension)) continue;
    if (file.size <= maxBytes) continue;

    const sizeKB = (file.size / 1024).toFixed(1);
    messages.push(`  ${file.path} — ${sizeKB} KB (limit: ${cfg.maxSizeKB} KB)`);
    files.push(file.path);
  }

  if (messages.length === 0) return { status: 'pass', messages: [], files: [] };

  const status = cfg.severity === 'warn' ? 'warn' : 'fail';
  messages.unshift('  Files exceeding size limit:');
  return { status, messages, files };
}
