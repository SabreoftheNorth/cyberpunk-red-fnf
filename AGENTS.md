# Agent instructions — Cyberpunk RED FNF

This is an existing local-first solo tabletop companion, not a new game. Preserve the implementation and the owner's decisions. Cyberpunk RED Core Rulebook is the authority; XCOM and classic Fallout are interface inspiration ONLY. Never import their action points, cover bonuses, hit percentages or combat systems.

## Working agreements
- Inspect actual source, nearby tests, package scripts and Git status before editing. Preserve unrelated and uncommitted changes. Historical documentation is not proof of current code.
- For a new phase, read PROJECT_CONTEXT.md, ROADMAP.md, DEVELOPMENT_LOG.md and the relevant sections of RULES_REFERENCE.md. For small fixes read only relevant material.
- Begin each new phase with a read-only preflight and a proposed bounded plan. Obtain owner approval of gameplay decisions and phase scope; then implement and run local checks without asking for every file edit.
- Consult the locally supplied Core Rulebook before implementing each rule. Cite printed page numbers in specifications and relevant rule comments/tests. If unavailable or ambiguous, report the gap; do not invent rules. Distinguish official mechanics, app conventions, and explicitly approved house rules.
- Preserve pure TypeScript domain logic independent of React, Zustand, Konva, browser storage and UI. Keep immutable state transitions, explicit validation, injectable dice and structured events. Use existing models/factories/schemas rather than parallel replacements.
- Keep UI desktop-first, dark tactical, readable and accessible. Do not replace the stack or redesign the workspace without approval.
- Use focused Vitest tests for success, failure, boundary conditions and regression cases. Run relevant tests during work and `npm run check` at phase acceptance (inspect package.json for exact scripts). Never weaken tests to hide failures. Report actual counts, failures and unverified manual checks.
- The owner controls all combatants; automation is optional and deferred. Do not silently adjudicate ambiguous rules, spend Luck, choose targets or advance turns on the owner's behalf.
- No destructive Git commands, commits, tags, pushes, deployments, dependency changes or external transfers without owner approval. Local tests and scoped source edits within approved tasks are permitted. Never commit purchased rulebook PDFs, secrets or personal campaign data.
- Keep DEVELOPMENT_LOG.md current after each accepted batch: changed files, decisions, rule references, observed checks, limitations, next step. Update ROADMAP.md when scope changes. Do not mark manual acceptance complete until owner confirms.
- Stop at the approved milestone. Report changes, tests, limitations and decisions made. Prefer consolidated complete batches over unnecessary micro-steps; correctness outranks the aspirational one-phase-per-day schedule.
