#!/usr/bin/env bash
set -euo pipefail

# Drain stdin (hook input JSON); we don't need its contents.
cat >/dev/null 2>&1 || true

read -r -d '' CTX <<'EOF' || true
The `adversarial-audit` plugin is installed. Before starting any brainstorm -> implementation (TDD) flow, ask the user ONCE whether to enable adversarial audit, offering three choices: off / single-pass / convergence. Record their choice for this flow.

If enabled, invoke the `adversarial-audit:adversarial-audit` skill at TWO gates:
  1. post-spec gate: after the brainstorming design doc is written and self-reviewed, BEFORE the user-review gate.
  2. post-implementation gate: after TDD reaches GREEN (all tests pass), targeting the diff + tests.

single-pass = one multi-lens audit round, present findings, user decides. convergence = loop (audit -> reconcile -> revise) until zero blocking findings or the round cap. Do NOT ask again once the user has chosen for the current flow.
EOF

# Emit context as JSON via jq for safe escaping.
jq -n --arg ctx "$CTX" '{continue: true, additionalContext: $ctx}'
