#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# plugin.json must be valid JSON with the right name and a hooks pointer
jq -e '.name == "adversarial-audit"' "$ROOT/.claude-plugin/plugin.json" >/dev/null
jq -e '.version and .description and .author.name' "$ROOT/.claude-plugin/plugin.json" >/dev/null
jq -e '.hooks' "$ROOT/.claude-plugin/plugin.json" >/dev/null

# marketplace.json must list this plugin with a local source
jq -e '.name == "adversarial-audit"' "$ROOT/.claude-plugin/marketplace.json" >/dev/null
jq -e '.plugins[] | select(.name=="adversarial-audit") | .source == "./"' \
  "$ROOT/.claude-plugin/marketplace.json" >/dev/null

echo "PASS: manifests valid"
