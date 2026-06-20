#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SKILL="$ROOT/skills/adversarial-audit/SKILL.md"

test -f "$SKILL"
# frontmatter name
head -5 "$SKILL" | grep -q '^name: adversarial-audit$'
head -8 "$SKILL" | grep -q '^description:'
# required concepts present
for needle in "single-pass" "convergence" "spec" "implementation" \
              "ambiguity" "correctness" "scope" "edge" \
              "convergence-workflow.js" "blocking" "maxRounds"; do
  grep -qi "$needle" "$SKILL" || { echo "MISSING in SKILL.md: $needle"; exit 1; }
done
echo "PASS: skill documents modes, targets, lenses, workflow wiring"
