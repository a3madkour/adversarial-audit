#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# plugin.json must be valid JSON with the right name/version/description/author.
# NOTE: do NOT declare a `hooks` pointer to the standard ./hooks/hooks.json — it is
# auto-discovered, and declaring the standard path double-loads it (load error).
jq -e '.name == "adversarial-audit"' "$ROOT/.claude-plugin/plugin.json" >/dev/null
jq -e '.version and .description and .author.name' "$ROOT/.claude-plugin/plugin.json" >/dev/null
jq -e 'has("hooks") | not' "$ROOT/.claude-plugin/plugin.json" >/dev/null

# marketplace.json must list this plugin with a local source
jq -e '.name == "adversarial-audit"' "$ROOT/.claude-plugin/marketplace.json" >/dev/null
jq -e '.plugins[] | select(.name=="adversarial-audit") | .source == "./"' \
  "$ROOT/.claude-plugin/marketplace.json" >/dev/null

echo "PASS: manifests valid"
