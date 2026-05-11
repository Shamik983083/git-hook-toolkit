import { matchesGlob } from '../glob-match.js';

export const id = 'conflictMarkers';
export const name = 'Conflict Markers';

const MARKERS = ['<<<<<<<', '=======', '>>>>>>>'];

export async function run({ stagedFiles }) {
  const messages = [];
  const files = [];

  for (const file of stagedFiles) {
    if (file.status === 'D' || !file.content || file.isBinary) continue;

    const lines = file.content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (MARKERS.some(m => line.startsWith(m))) {
        messages.push(`  ${file.path}:${i + 1} — conflict marker: ${line.slice(0, 40)}`);
        if (!files.includes(file.path)) files.push(file.path);
      }
    }
  }

  if (messages.length === 0) return { status: 'pass', messages: [], files: [] };
  return { status: 'fail', messages, files };
}
