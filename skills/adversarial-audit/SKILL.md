---
name: adversarial-audit
description: Use to run a multi-lens adversarial audit of a spec or an implementation - at the post-spec gate (after a brainstorming design doc) or the post-implementation gate (after TDD reaches GREEN). Offers a single-pass review or a convergence loop (audit -> reconcile -> revise until no blocking findings or a round cap).
---

# Adversarial Audit

Stress-test a **spec** or an **implementation** by dispatching several
independent auditor agents, each with a distinct adversarial lens, then
either presenting the findings (single-pass) or looping to convergence.

## When to use

- **post-spec gate:** after a brainstorming design doc is written and
  self-reviewed, before the user-review gate.
- **post-implementation gate:** after TDD reaches GREEN — audit the diff + tests.
- On demand, any time, on any file or diff.

## Inputs to settle first

1. **target** — `spec` (a design/spec file) or `implementation` (the diff + tests).
2. **mode** — `single-pass` or `convergence`.
3. **target path** — the file to audit (for `implementation`, the spec/diff
   summary file or the path you want auditors to read; auditors may also run
   `git diff`).
4. **lenses** (default 4) and **maxRounds** (default 3, convergence only).

## The four lenses

Each lens is ONE independent auditor agent, told to be adversarial — to refute
and find real holes, not nitpicks. Each returns findings
`{ lens, severity, location, problem, suggested_fix }` with
`severity ∈ {blocking, nonblocking}`.

1. **ambiguity / underspecification** — interpretable two ways, undefined
   terms, missing acceptance criteria.
2. **correctness / feasibility** — does it actually work; hidden assumptions;
   infeasible or contradictory steps.
3. **scope / YAGNI** — over-engineering, unjustified features, scope creep.
4. **edge cases & failure modes** — unhandled errors, boundaries,
   ordering/concurrency, resource limits.

## Mode: single-pass (cheap)

1. Dispatch the four lens auditors in parallel (one agent each) over the target.
2. Dedup findings (same location + problem → merge).
3. Present a consolidated report grouped by severity. Do NOT auto-edit.
4. The user decides what to act on.

## Mode: convergence (expensive — the loop)

Run the bundled Workflow. From this skill's directory, invoke:

```
Workflow({
  scriptPath: "<this-skill-dir>/convergence-workflow.js",
  args: { targetPath: "<file>", target: "spec" | "implementation", maxRounds: 3 }
})
```

The loop per round: fan out the lens auditors → dedup → if **zero blocking
findings, converged, stop**; else a reconciliation agent rewrites the target
file in place (logging applied fixes and rejected findings + rationale) and the
next round re-audits the revised file. It stops at zero-blocking OR `maxRounds`,
whichever first. Rejected-with-rationale findings are fed back so auditors do
not re-raise them, which is what lets the loop actually converge.

After the Workflow returns, present:
- whether it **converged** and in how many **rounds**,
- if `converged === false`: surface `remainingBlocking` **loudly** — these are
  unresolved must-fix findings the loop hit the cap on; do NOT proceed as if the
  target is clean,
- a round-by-round summary (blocking/nonblocking counts, applied/rejected; a
  round flagged `partial` means a lens agent failed and the round didn't count
  toward convergence),
- the remaining **non-blocking** findings (never dropped silently),
- the path to the revised file (review the git diff).

## Integration with the brainstorm→TDD flow

This skill does not replace `superpowers` brainstorming/TDD — it augments them.
At the post-spec gate, run it BEFORE the brainstorming user-review gate; the
user still reviews the converged spec. At the post-implementation gate, run it
after GREEN; fixes still go through the TDD cycle.
