// Explicit import order controls execution order within each tier.
//
// FAST TIER: cheap checks run first. If any fail, the runner exits immediately
// and skips the slow tier (lint, format, typecheck). This avoids wasting 10-30s
// on a TypeScript type check when a secret is already staged.
//
// SLOW TIER: subprocess checks that may take several seconds each.

import * as conflictMarkers  from './conflict-markers.js';
import * as forbiddenFiles   from './forbidden-files.js';
import * as branchProtection from './branch-protection.js';
import * as largeFiles       from './large-files.js';
import * as secrets          from './secrets.js';
import * as debugStatements  from './debug-statements.js';
import * as whitespace       from './whitespace.js';
import * as commitMessage    from './commit-message.js';
import * as todoGuard        from './todo-guard.js';
import * as lint             from './lint.js';
import * as format           from './format.js';
import * as typecheck        from './typecheck.js';

export const FAST_CHECKS = [
  conflictMarkers,  // trivial string scan
  forbiddenFiles,   // glob match on filenames only
  branchProtection, // regex on branch name, no file I/O
  largeFiles,       // check file.size, no content scan
  secrets,          // regex scan on file content
  debugStatements,  // regex scan on file content
  whitespace,       // line-by-line scan
  commitMessage,    // read one small file
  todoGuard,        // scan staged diff string
];

export const SLOW_CHECKS = [
  format,           // spawns prettier/biome
  lint,             // spawns eslint/biome/oxlint
  typecheck,        // spawns tsc (often the slowest)
];
