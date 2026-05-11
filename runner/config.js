import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export function loadConfig(projectRoot, toolkitRoot) {
  const defaultsPath = join(toolkitRoot, '.hookrc.json');
  const defaults = JSON.parse(readFileSync(defaultsPath, 'utf8'));

  const projectConfigPath = join(projectRoot, '.hookrc.json');
  if (!existsSync(projectConfigPath)) {
    return defaults;
  }

  let projectConfig;
  try {
    projectConfig = JSON.parse(readFileSync(projectConfigPath, 'utf8'));
  } catch (err) {
    throw new Error(`Failed to parse .hookrc.json in project root: ${err.message}`);
  }

  return deepMerge(defaults, projectConfig);
}

// Objects are merged recursively. Arrays and scalars are REPLACED by the override,
// giving the project full control without fighting inherited lists.
function deepMerge(base, override) {
  if (override === null || typeof override !== 'object' || Array.isArray(override)) {
    return override;
  }
  const result = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = deepMerge(base[key] ?? {}, value);
    } else {
      result[key] = value;
    }
  }
  return result;
}
