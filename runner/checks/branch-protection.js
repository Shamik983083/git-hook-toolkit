export const id = 'branchProtection';
export const name = 'Branch Protection';

export async function run({ branch, config }) {
  const cfg = config.checks.branchProtection;
  const patterns = (cfg.protectedBranches ?? []).map(p => new RegExp(p));
  const isProtected = patterns.some(re => re.test(branch));

  if (!isProtected) return { status: 'pass', messages: [], files: [] };

  const status = cfg.severity === 'warn' ? 'warn' : 'fail';
  return {
    status,
    messages: [
      `  Direct commits to '${branch}' are not allowed.`,
      `  Create a feature branch: git checkout -b feat/your-change`,
    ],
    files: [],
  };
}
