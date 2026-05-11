// Minimal glob matcher — supports *, **, and ? without dependencies.
// Used by checks to filter files against excludeFiles patterns.
export function matchesGlob(filePath, patterns) {
  if (!patterns || patterns.length === 0) return false;
  const normalized = filePath.replace(/\\/g, '/');
  return patterns.some(pattern => globMatch(pattern, normalized));
}

function globMatch(pattern, str) {
  // Convert glob to regex
  const escaped = pattern
    .replace(/\\/g, '/')
    .replace(/[.+^${}()|[\]]/g, '\\$&') // escape regex special chars (not * or ?)
    .replace(/\*\*\//g, '(?:.+/)?')       // **/ matches zero or more path segments
    .replace(/\*\*/g,  '.*')              // ** matches anything
    .replace(/\*/g,    '[^/]*')           // * matches within a segment
    .replace(/\?/g,    '[^/]');           // ? matches single char within segment
  return new RegExp(`^${escaped}$`).test(str);
}
