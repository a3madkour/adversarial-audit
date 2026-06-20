# adversarial-audit

A Claude Code plugin that adds a multi-lens **adversarial audit** to the
`superpowers` brainstorm → TDD flow, at two gates:

- **after the spec** (before the brainstorming user-review gate), and
- **after the implementation** (after TDD reaches GREEN).

Two modes: `single-pass` (one audit round, you decide) and `convergence`
(loop: audit → reconcile → revise until zero blocking findings or a round cap).
Four adversarial lenses: ambiguity, correctness/feasibility, scope/YAGNI,
edge-cases/failure-modes.

A SessionStart hook makes Claude proactively ask whether to enable the audit
before a brainstorm→implementation flow. You can also invoke it on demand:
`/adversarial-audit:adversarial-audit`.

## Requirements

- `jq` on PATH (the SessionStart hook emits its JSON via `jq`). Install with
  `brew install jq` / `apt install jq`. Without it the hook fails to load.

## Install (any machine)

```bash
claude plugin marketplace add a3madkour/adversarial-audit
claude plugin install adversarial-audit@adversarial-audit --scope user
```

Or interactively: `/plugin marketplace add a3madkour/adversarial-audit`
then `/plugin install adversarial-audit@adversarial-audit`.

This adds `"adversarial-audit@adversarial-audit": true` to your
`~/.claude/settings.json` `enabledPlugins`.

## Local development install

```bash
claude plugin marketplace add ~/Workspace/adversarial-audit
claude plugin install adversarial-audit@adversarial-audit --scope user
```
