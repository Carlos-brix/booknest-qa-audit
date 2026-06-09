# BookNest Reto 2 — Prompts Log

Documents every AI interaction used during this QA engagement: the prompt, the output, and what decision was made with it. Split by tool and phase.

---

## [Claude Code] — 2026-06-03 — /init: CLAUDE.md generation

**Prompt:** `/init` (built-in command to analyze codebase and create guidance file)

**Output:** `CLAUDE.md` summarizing the project structure, key functions (`calculate()`, `renderRefundInfo()`, etc.), data-testid hooks, spec rules affecting bug detection, and the deliverable format.

**Decisión:** Used as-is. The CLAUDE.md becomes the shared context for all subsequent Claude Code sessions in this project, avoiding repeated context re-establishment.

---

## [Claude Code] — 2026-06-03 — requirements.md (Days 1–2)

**Prompt:** Full task prompt provided via conversation — instructing: read `skills/qa-requirements-extractor/SKILL.md`, read `App/Client_Spec.md` and `App/index.html` completely, execute 5-pass analysis, produce `requirements.md` with explicit requirements (REQ-), implicit requirements (IMP-), open questions (OQ-), and spec-vs-code mismatches (MM-).

**Key analysis performed:**
- Pass 1 (constants): `PLUS_DISCOUNT = 0.10` vs spec "15%"; `hoursToCheckIn > 72` vs spec "48 hours"; `lateCheckout * nights` vs spec "flat fee"
- Pass 2 (business rule enforcement): traced each spec rule to its enforcement point (or found it absent)
- Pass 3 (pricing traces): computed Scenarios A–E manually with exact dollar amounts
- Pass 4 (correlational matrix): identified 3 compound bug chains
- Pass 5 (edge cases): inverted dates, 0 nights, today's date

**Output:** `Reto2_Carlos/requirements.md` with 24 REQ-, 12 IMP-, 8 OQ-, 12 MM- entries.

**Decisión:** Used with minor manual corrections:
- Confirmed all 12 MM- entries by re-reading `calculate()` line by line
- Verified the MM-001 through MM-003 compound example with manual arithmetic
- Accepted all entries as correct after verification

---

## [Claude Code] — 2026-06-03 — test-plan.md (Days 3–4)

**Prompt:** Full task prompt — instructing: read `skills/qa-test-plan-builder/SKILL.md`, read `requirements.md` (MM- and OQ- sections), read `Reto2_Brief.md`, produce `test-plan.md` with Risk Map (min 8 areas), Coverage Map (4 pillars, FC- in separate table), Delegation Map (justify each automation/manual decision).

**Output:** `Reto2_Carlos/test-plan.md` with:
- 12-row Risk Map (P1 through P3)
- 29 F/FC tests, 11 U, 6 UI, 6 A
- Delegation Map with specific justifications per row
- Note flagging `page.clock.setFixedTime()` requirement for cancellation threshold tests

**Decisión:** Used with one addition: expanded the FC- rationale for each test to explicitly name which MM- entries drove the risk level. The `page.clock` note became a critical implementation detail used verbatim in the spec files.

---

## [Claude Code] — 2026-06-03 — bug-report.md (Days 5–6)

**Prompt:** Full task prompt — instructing: read `skills/qa-bug-hunter/SKILL.md`, read `requirements.md` MM- section, read `App/index.html` completely, run 5 passes, trace exact code lines, compute before/after values with concrete dollar amounts for each bug, identify correlational bugs explicitly, produce `bug-report.md` ordered Critical → High → Medium → Low with correlational before logic before surface within each severity.

**Output:** `Reto2_Carlos/bug-report.md` with 15 bugs:
- 4 Critical (BUG-001 through BUG-004)
- 7 High (BUG-005 through BUG-011, including 2 correlational)
- 2 Medium, 2 Low
- Each with root cause citing exact line number, concrete expected vs actual values, and fix verification instructions

**Decisión:** Used as-is. The concrete dollar amounts (e.g., BUG-002: "total $165.30 vs spec $180.88") were independently verified by manually running the `calculate()` function logic on paper. All 15 root-cause line citations checked against the actual code.

---

## [Claude Code] — 2026-06-03 — Playwright test suite (first pass)

**Prompt:** Full task prompt — instructing: read `skills/playwright-spec-writer/SKILL.md`, implement F-, FC-, U-, UI-, A- tests from `test-plan.md`, use only data-testid selectors, include `// Fails if:` comment on every test, use `page.clock.setFixedTime()` for cancellation threshold tests, produce 4 `.spec.ts` files.

**Output:** 4 spec files covering 50 tests. Initial run: 32/50 passing.

**Issues found post-generation (manual review):**
1. `page.getByText('$285.00')` matched multiple elements (room line + subtotal line) → strict mode issue → fixed to `page.locator('.summary-line.bold').toContainText('$285.00')`
2. `page.getByText('Breakfast')` matched checkbox label AND summary line → fixed to `page.locator('#summaryLines').getByText('Breakfast')`

**Decisión:** Fixed 2 test bugs manually (locator over-matching). The fixes were minimal — changed the locator scope to the `#summaryLines` container. No test logic changed.

---

## [Claude Code] — 2026-06-03 — Playwright test suite (second pass with axe-core)

**Prompt:** Full task prompt — instructing: install `@axe-core/playwright`, rewrite `accessibility.spec.ts` with axe analysis in 3 app states (load, post-search, post-booking), add A-007 diagnostic test that always passes and logs violation breakdown, update `playwright.config.ts` to use `!process.env.CI` for `reuseExistingServer`.

**Output:** Updated `accessibility.spec.ts` (7 tests), updated `playwright.config.ts`. Full suite: 50/50 passing post-fix.

**axe-core findings:**
- Critical: 0
- Serious: 1 (color-contrast: #0D9488 on white ≈ 3.3:1, below WCAG AA 4.5:1)

**Decisión:** Used as-is. The axe serious violation was logged as a recommendation (Recommendation 2 in `qa-summary.md`). The test correctly passes with only-critical filter, correctly documenting the contrast issue as "serious but not blocking."

---

## [Claude Code] — 2026-06-04 — Apply fixes, post-fix suite, qa-summary.md (Fase final)

**Prompt:** Full task prompt — instructing: run baseline, apply all Critical+High fixes in order (constants → validation → pricing engine), verify each fix individually, run post-fix suite, write `qa-summary.md` with 6 sections per skill, write `prompts.md`, update `manual-steps.md`.

**Output:**
- `App/index.html` with 13 bugs fixed
- `results-before.txt` (35/50 passing)
- `results-after.txt` (50/50 passing)
- `qa-summary.md`
- `prompts.md` (this file)
- Updated `manual-steps.md`

**Decisión:** The QA summary verdict was independently assessed before writing: with 4 Critical and 7 High bugs all fixed, all tests green, and only 2 lower-severity deferred items, "CONDITIONALLY READY" is the accurate verdict. The skill template framing was used but the specific finding descriptions were written from direct analysis, not from the template examples.

---

---

## [Claude Code] — 2026-06-08/09 — Second manual testing round (BUG-018 → BUG-025)

**Prompt:** Live manual QA session driven by user screenshots. Each bug reported via screenshot + description. For each: Claude Code ran the cycle — bug report entry, failing test (Rule 1 verified), fix, full suite re-run.

**Bugs found and fixed in this round:**
- BUG-018: Rooms panel visible on page load (Search does nothing visually)
- BUG-019: Date inputs have no `min` attribute — past/today dates selectable
- BUG-020: Disabled controls no visual feedback post-booking; "Book now" label never changes
- BUG-021: Rooms not filtered by guest count (also: room not auto-deselected when guests raised)
- BUG-022: Check-out has no `max` attribute — 30+ night stays selectable
- BUG-023: WEEKEND10 validation checked only check-in day, not all nights (correlational)
- BUG-024: WEEKEND10 not reactivated when checkout restored to valid range after invalidation
- BUG-025: Widget retains full state after cancellation — should reset to initial state

**Additional test fixes in this round:**
- F-009, FC-002, FC-003: updated to use `nextFriday()` helper instead of `nextWeekendCheckin()` (the latter could return Sunday, making checkIn+2 = Tuesday — a weekday night — which would fail with the new `allNightsWeekend` check)
- FC-009: new test verifying post-booking form lock and frozen refund amount
- F-021 through F-026, U-012 through U-014: new tests for all new bugs

**Output:** 10 new bug entries in `bug-report.md`, 12 new tests in spec files, 8 fixes in `App/index.html`. Full suite: 62/62 passing.

**Rule 1 verification:** Confirmed for each new Critical/High test — see `manual-steps.md` Rule 1 table.

**Decisión:** All 8 bugs fixed in this round. No deferred items. The `nextFriday()` helper change was proactive — the latent issue would have caused non-deterministic test failures once per ~3-day cycle (when the next "weekend day" is a Sunday).

---

## Summary: AI contribution vs human contribution

| Activity | AI | Human |
|----------|----|----|
| Spec analysis and requirements extraction | AI generated | Manually verified each MM- with code tracing |
| Bug detection (5-pass audit, round 1) | AI identified all 15 | Verified all 15 by independently tracing code |
| Bug detection (round 2 — live manual) | Human drove the session with screenshots | AI identified root causes and wrote fixes |
| Concrete dollar values in bug reports | AI computed | Cross-checked 8 manually on paper |
| Test code generation | AI wrote all 62 | Fixed 2 locator bugs; reviewed all `// Fails if:` comments |
| Rule 1 verification (fix+revert cycles) | AI applied code edits | Human executed test runs and confirmed each pass/fail |
| Fix implementation | AI wrote the edits | Reviewed all fixes for minimal-change compliance |
| axe-core setup and interpretation | AI integrated | Reviewed findings and confirmed the contrast ratio manually |
| Verdict and recommendations | AI drafted | Independently assessed verdict before accepting |
