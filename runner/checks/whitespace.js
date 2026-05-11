export const id = 'whitespace';
export const name = 'Whitespace';

export async function run({ stagedFiles, config }) {
  const cfg = config.checks.whitespace;
  const excludeExts = new Set((cfg.excludeExtensions ?? []).map(e => e.toLowerCase()));

  const messages = [];
  const files = [];

  for (const file of stagedFiles) {
    if (file.status === 'D' || !file.content || file.isBinary) continue;
    if (excludeExts.has(file.extension)) continue;

    const lines = file.content.split('\n');
    let fileReported = false;

    // Check for CRLF line endings (\r\n)
    if (cfg.checkCRLF) {
      const crlfLine = lines.findIndex(l => l.endsWith('\r'));
      if (crlfLine !== -1) {
        messages.push(`  ${file.path}:${crlfLine + 1} — CRLF line ending (expected LF)`);
        if (!fileReported) { files.push(file.path); fileReported = true; }
      }
    }

    // Check for trailing whitespace
    if (cfg.checkTrailing) {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].replace(/\r$/, ''); // strip CR before checking
        if (/[ \t]+$/.test(line)) {
          messages.push(`  ${file.path}:${i + 1} — trailing whitespace`);
          if (!fileReported) { files.push(file.path); fileReported = true; }
          break; // one report per file to avoid noise
        }
      }
    }
  }

  if (messages.length === 0) return { status: 'pass', messages: [], files: [] };
  return { status: cfg.severity === 'warn' ? 'warn' : 'fail', messages, files };
}
