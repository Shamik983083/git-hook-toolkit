#!/usr/bin/env bash
set -euo pipefail

TARGET_DIR="${1:-.}"

GIT_ROOT=$(git -C "$TARGET_DIR" rev-parse --show-toplevel 2>/dev/null) || {
  echo "✗ '$TARGET_DIR' is not inside a git repository."
  exit 1
}

HOOK_FILE="$GIT_ROOT/.git/hooks/pre-commit"

if [[ ! -f "$HOOK_FILE" && ! -L "$HOOK_FILE" ]]; then
  echo "No pre-commit hook found at $HOOK_FILE"
  exit 0
fi

rm -f "$HOOK_FILE"
echo "✓ Removed $HOOK_FILE"

# Restore backup if one exists
LATEST_BACKUP=$(ls -t "$GIT_ROOT/.git/hooks/pre-commit.backup."* 2>/dev/null | head -1 || true)
if [[ -n "$LATEST_BACKUP" ]]; then
  mv "$LATEST_BACKUP" "$HOOK_FILE"
  chmod +x "$HOOK_FILE"
  echo "✓ Restored previous hook from $LATEST_BACKUP"
fi

echo ""
echo "git-hook-toolkit uninstalled."
