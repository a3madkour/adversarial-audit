#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$(echo '{"hook_event_name":"SessionStart","source":"startup"}' \
  | bash "$ROOT/scripts/session-start-trigger.sh")"

# valid JSON, continue:true, and additionalContext present
echo "$OUT" | jq -e '.continue == true' >/dev/null
echo "$OUT" | jq -e '.additionalContext | type == "string" and length > 0' >/dev/null

# the instruction must mention the two gates and the three modes
CTX="$(echo "$OUT" | jq -r '.additionalContext')"
for needle in "adversarial-audit" "before" "brainstorm" "off" "single-pass" "convergence" "post-spec" "implementation"; do
  echo "$CTX" | grep -qi "$needle" || { echo "MISSING in additionalContext: $needle"; exit 1; }
done
echo "PASS: hook emits valid trigger context"
