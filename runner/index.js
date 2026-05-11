#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { loadConfig } from './config.js';
import { Reporter } from './reporter.js';
import { getStagedFiles, getCurrentBranch, getStagedDiff } from './git.js';
import { FAST_CHECKS, SLOW_CHECKS } from './checks/index.js';

const { values: args } = parseArgs({
  options: {
    'project-root': { type: 'string' },
    'toolkit-root': { type: 'string' },
  },
  allowPositionals: true,
});

const projectRoot = args['project-root'] ?? process.cwd();
const toolkitRoot = args['toolkit-root'] ?? new URL('..', import.meta.url).pathname;

async function runCheck(check, context, reporter) {
  const checkConfig = context.config.checks[check.id];
  if (!checkConfig?.enabled) {
    return { status: 'skip', messages: [], files: [] };
  }
  try {
    reporter.startCheck(check.name);
    const result = await check.run(context);
    reporter.endCheck(check.name, result);
    return result;
  } catch (err) {
    const result = { status: 'error', messages: [`  Internal error: ${err.message}`], files: [] };
    reporter.endCheck(check.name, result);
    return result;
  }
}

async function main() {
  const reporter = new Reporter();
  reporter.banner();

  const config = await loadConfig(projectRoot, toolkitRoot);

  // Fetch git context in parallel — cheap I/O operations
  const [stagedFiles, branch, stagedDiff] = await Promise.all([
    getStagedFiles(projectRoot),
    getCurrentBranch(projectRoot),
    getStagedDiff(projectRoot),
  ]);

  const context = { projectRoot, toolkitRoot, stagedFiles, branch, stagedDiff, config };

  // FAST TIER: cheap checks — exit early if any fail to skip expensive lint/typecheck
  const fastResults = [];
  for (const check of FAST_CHECKS) {
    const result = await runCheck(check, context, reporter);
    fastResults.push({ check, result });
  }

  const hasFastFail = fastResults.some(({ result }) => result.status === 'fail');
  if (hasFastFail) {
    reporter.summary(fastResults.map(r => r.result));
    reporter.fatal('Commit blocked. Fix the issues above or use SKIP_HOOKS=1 to bypass.');
    process.exit(1);
  }

  // SLOW TIER: subprocess checks (lint, format, typecheck)
  const slowResults = [];
  for (const check of SLOW_CHECKS) {
    const result = await runCheck(check, context, reporter);
    slowResults.push({ check, result });
  }

  const allResults = [...fastResults, ...slowResults].map(r => r.result);
  reporter.summary(allResults);

  const hasBlocking = allResults.some(r => r.status === 'fail');
  if (hasBlocking) {
    reporter.fatal('Commit blocked. Fix the issues above or use SKIP_HOOKS=1 to bypass.');
    process.exit(1);
  }

  process.exit(0);
}

main().catch(err => {
  console.error('\nFatal error in hook runner:', err.message);
  process.exit(1);
});
