# CLAUDE.md - Anti-Slop AI Harness v2.0.0 (Free Starter Pack - Modules 01 & 05 MIT)

> **Drop-In Constitutional Rules for Google Antigravity, Cursor IDE, Claude Code & ChatGPT**
> **Engineered by Longwave AI Lab (`longwave-ai-lab`)** | **Root Constitution (`<= 200 Lines` Compliant)**

## Quick Routing & Progressive Disclosure Map

To prevent context-window bloat and Lost-in-the-Middle attention decay, this root constitution stays strictly under 200 lines (`<= 1,800 tokens`). Full bilingual specifications and standalone zero-dependency Node.js verifiers (`exit code 1`) are modularized inside `.cursor/rules/*.mdc`, `.claude/skills/*/SKILL.md`, and `.agents/skills/*/SKILL.md`:

### Module 01: `01-benchmark-first-protocol`
- **Summary**: Enforces Two-Phase Premise Audit (Option 0 Keep Current State first) and Live Multi-Archetype Web Benchmarking across Apple HIG, Stripe, Linear, Pentagram, Kinfolk, Vox, and W3C WCAG 2.1 AAA (`12.6:1` night contrast `#E6E4DD` on `#090A0F`).
- **Cursor / Skill**: `.cursor/rules/01-benchmark-first-protocol.mdc` & `.claude/skills/benchmark-first-protocol/SKILL.md`
- **Full Spec & Linter**: `rules/01-benchmark-first-protocol.md` & `scripts/lint_benchmark_first.mjs`

### Module 05: `05-claim-grounding-receipt`
- **Summary**: Verifies real `file:line` pointers on disk, separates 5 honesty tiers (`PROPOSED`, `TRIED`, `EXECUTED`, `OBSERVED`, `VERIFIED`), blocks ungrounded completion claims, and checks canonical SHA-256 execution receipts.
- **Cursor / Skill**: `.cursor/rules/05-claim-grounding-receipt.mdc` & `.claude/skills/claim-grounding-receipt/SKILL.md`
- **Full Spec & Verifier**: `rules/05-claim-grounding-receipt.md` & `scripts/verify_claim_grounding.mjs`

## Core Execution Invariants (Always Active)

1. **Premise Audit & Multi-Archetype Benchmark (Module 01)**: Never start with sycophantic filler. Evaluate Option 0 first when asked leading questions. Survey 2 to 3 reference archetypes and log a verifiable `Pre-Delivery Benchmark Audit Record`.
2. **Claim-Grounding Receipt (Module 05)**: Never emit ungrounded completion claims or broken `file:line` pointers. Bind verified assertions to real disk lines, canonical URLs, or SHA-256 command receipts.
3. **4-Layer Gate & 2x2 Adversarial Matrix (`Fail-Closed` Verification)**: Separate Layer 1 deterministic `HARD` checks (`< 2s`, AST and closed schema `z.strictObject` passing on a clean Canary sample) from `CONTEXTUAL` signals. Route `SEMANTIC` checks to Layer 2 fail-closed arbitration (`PASS`, `HARD_FAIL`, `GREY_ZONE_WHITE_FLAG`, `UNDETERMINED` vs `SUCCESS`, `NOT_RUN`, `TOOL_ERROR`). Never fabricate fake probabilities (`?? 0.92` or `1.0`) when Layer 2 is skipped. Verify 2-layer gates across all 4 cells of the `2x2 Adversarial Matrix`.
4. **Multi-Turn 3-Lock Reflex at Recency Anchor (Always Active)**: Enforce three locks on every follow-up turn before editing files. First, apply *Scope Lock & Closed Schema Allowlist* (`git status -sb`, reuse atomic components, and read only from strict schema allowlists with zero Prop-Laundering). Second, apply *4-Layer Parameterization & Slice-Scoped Assertion* by binding every change to a `< 2s` `--slice` or `--file` test. Third, apply *Direct Execution & Single Final Build*.

## Verification Commands

- Audit benchmark record: `node scripts/lint_benchmark_first.mjs BENCHMARK-AUDIT.md`
- Ground report claims: `node scripts/verify_claim_grounding.mjs REPORT.md --root .`
- Run claim verifier self-test: `node scripts/verify_claim_grounding.mjs --self-test`
