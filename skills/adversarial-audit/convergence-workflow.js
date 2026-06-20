export const meta = {
  name: 'adversarial-audit-converge',
  description: 'Loop: multi-lens adversarial audit -> reconcile -> revise the target file until zero blocking findings or a round cap.',
  phases: [{ title: 'Audit-Converge', detail: 'parallel lens auditors + reconciler per round' }],
}

const LENSES = (args && args.lenses) || [
  { key: 'ambiguity',   prompt: 'ambiguity / underspecification: requirements interpretable two ways, undefined terms, missing acceptance criteria' },
  { key: 'correctness', prompt: 'correctness / feasibility: does the approach actually work; hidden assumptions; infeasible or contradictory steps' },
  { key: 'scope',       prompt: 'scope / YAGNI: over-engineering, unjustified features, scope creep relative to the stated goal' },
  { key: 'edgecases',   prompt: 'missing edge cases & failure modes: unhandled errors, boundary conditions, ordering/concurrency, resource limits' },
]
if (!args || !args.targetPath) {
  throw new Error('adversarial-audit convergence-workflow: args.targetPath is required (the file to audit)')
}
const TARGET_PATH = args.targetPath
const TARGET_KIND = args.target || 'spec'
const MAX_ROUNDS  = args.maxRounds || 3
// NOTE: the spec also envisioned a `budget`-based stop (halt when remaining token
// budget is low). Intentionally deferred — `maxRounds` is the hard cost guard for now.

const FINDINGS_SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          lens:          { type: 'string' },
          severity:      { enum: ['blocking', 'nonblocking'] },
          location:      { type: 'string' },
          problem:       { type: 'string' },
          suggested_fix: { type: 'string' },
        },
        required: ['lens', 'severity', 'location', 'problem', 'suggested_fix'],
      },
    },
  },
  required: ['findings'],
}

const RECON_SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    applied:  { type: 'array', items: { type: 'string' } },
    rejected: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: { finding: { type: 'string' }, rationale: { type: 'string' } },
        required: ['finding', 'rationale'],
      },
    },
  },
  required: ['applied', 'rejected'],
}

function keyOf(f) {
  return (f.location + '|' + f.problem).toLowerCase().replace(/\s+/g, ' ').trim()
}
function dedup(list) {
  const m = new Map()
  for (const f of list) { const k = keyOf(f); if (!m.has(k)) m.set(k, f) }
  return [...m.values()]
}

const auditLog = []
const priorRejections = []   // {finding, rationale} accumulated across rounds
let converged = false
let lastRound = 0
let remainingNonBlocking = []
let remainingBlocking = []   // unresolved blocking findings from the final round (non-empty when NOT converged)

for (let round = 1; round <= MAX_ROUNDS; round++) {
  lastRound = round
  const rejectionNote = priorRejections.length
    ? `\n\nThese concerns were raised in earlier rounds and CONSCIOUSLY REJECTED with rationale. Do NOT re-raise them as blocking unless you have genuinely new evidence:\n${JSON.stringify(priorRejections, null, 2)}`
    : ''

  const results = await parallel(LENSES.map((lens) => () =>
    agent(
      `Adversarially audit the ${TARGET_KIND} at \`${TARGET_PATH}\`. Read the file first. ` +
      `Apply ONLY this lens — ${lens.prompt}. Try to REFUTE the ${TARGET_KIND}: find real holes, not nitpicks. ` +
      `Mark a finding 'blocking' ONLY if it must be fixed before proceeding; otherwise 'nonblocking'. ` +
      `Set \`lens\` to "${lens.key}".${rejectionNote}`,
      { label: `audit:${lens.key}#${round}`, phase: 'Audit-Converge', schema: FINDINGS_SCHEMA }
    )
  ))

  // Drop failed lens agents; a round missing any lens is "partial" — we must not
  // declare convergence on incomplete coverage (a missing lens could hold the
  // blocking finding). `r.findings || []` guards a result that slipped the schema.
  const okResults = results.filter(Boolean)
  const partial = okResults.length < LENSES.length
  const all = dedup(okResults.flatMap((r) => r.findings || []))
  const blocking = all.filter((f) => f.severity === 'blocking')
  remainingNonBlocking = all.filter((f) => f.severity === 'nonblocking')
  remainingBlocking = blocking
  const entry = { round, partial, blocking: blocking.length, nonblocking: remainingNonBlocking.length, findings: all }
  auditLog.push(entry)
  log(`round ${round}: ${blocking.length} blocking, ${remainingNonBlocking.length} nonblocking${partial ? ` (PARTIAL — ${LENSES.length - okResults.length} lens agent(s) failed)` : ''}`)

  if (blocking.length === 0 && !partial) { converged = true; break }
  if (blocking.length === 0 && partial) {
    log(`round ${round}: 0 blocking but round was partial — re-auditing, NOT converging`)
    continue   // nothing to reconcile; re-run a full audit next round
  }

  const rejectionMemo = priorRejections.length
    ? `You previously rejected these findings with rationale — stay consistent and do NOT apply fixes for them again unless there is genuinely new evidence:\n${JSON.stringify(priorRejections, null, 2)}\n\n`
    : ''
  const recon = await agent(
    `You are reconciling an adversarial audit of the ${TARGET_KIND} at \`${TARGET_PATH}\`. Read the file. ` +
    `Resolve each BLOCKING finding below by REWRITING ${TARGET_PATH} in place (use your file tools). ` +
    `If a finding is invalid, do NOT change the file for it — record it as rejected with a clear rationale. ` +
    `${rejectionMemo}` +
    `BLOCKING findings:\n${JSON.stringify(blocking, null, 2)}`,
    { label: `reconcile#${round}`, phase: 'Audit-Converge', schema: RECON_SCHEMA }
  )
  entry.reconcile = recon
  priorRejections.push(...recon.rejected)
  log(`round ${round}: applied ${recon.applied.length}, rejected ${recon.rejected.length}`)
}

return {
  converged,
  rounds: lastRound,
  targetPath: TARGET_PATH,
  auditLog,
  remainingBlocking,      // non-empty when converged === false — surface these LOUDLY
  remainingNonBlocking,
}
