#!/usr/bin/env bash
set -euo pipefail

TOOLKIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${1:-.}"

# ─── Resolve git root of target directory ─────────────────────────────────
GIT_ROOT=$(git -C "$TARGET_DIR" rev-parse --show-toplevel 2>/dev/null) || {
  echo "✗ '$TARGET_DIR' is not inside a git repository."
  echo "  Run: git init $TARGET_DIR"
  exit 1
}

HOOKS_DIR="$GIT_ROOT/.git/hooks"
HOOK_SOURCE="$TOOLKIT_DIR/hooks/pre-commit"
HOOK_TARGET="$HOOKS_DIR/pre-commit"

echo ""
echo "Installing git-hook-toolkit into: $GIT_ROOT"
echo ""

# ─── Backup any existing pre-commit hook ──────────────────────────────────
if [[ -f "$HOOK_TARGET" && ! -L "$HOOK_TARGET" ]]; then
  BACKUP="$HOOK_TARGET.backup.$(date +%s)"
  cp "$HOOK_TARGET" "$BACKUP"
  echo "  Backed up existing hook → $BACKUP"
fi

# ─── Install: symlink preferred, copy as fallback ─────────────────────────
if ln -sf "$HOOK_SOURCE" "$HOOK_TARGET" 2>/dev/null; then
  echo "  ✓ Hook installed (symlink)"
  echo "    $HOOK_TARGET → $HOOK_SOURCE"
else
  cp "$HOOK_SOURCE" "$HOOK_TARGET"
  echo "  ✓ Hook installed (copy)"
  echo "    $HOOK_TARGET"
fi

chmod +x "$HOOK_TARGET"

# ─── Scaffold .hookrc.json if not already present ─────────────────────────
HOOKRC="$GIT_ROOT/.hookrc.json"
if [[ ! -f "$HOOKRC" ]]; then
  cp "$TOOLKIT_DIR/.hookrc.json" "$HOOKRC"
  echo "  ✓ Created .hookrc.json (customize checks per-project)"
else
  echo "  – .hookrc.json already exists (skipping)"
fi

echo ""
echo "Done! The pre-commit hook is now active."
echo ""
echo "  Skip hooks for one commit:  SKIP_HOOKS=1 git commit ..."
echo "  Disable color output:        NO_COLOR=1 git commit ..."
echo "  Uninstall:                   bash $TOOLKIT_DIR/uninstall.sh [$TARGET_DIR]"
echo ""
