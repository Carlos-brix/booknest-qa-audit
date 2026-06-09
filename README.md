# BookNest QA Audit

> Full QA audit of a hotel booking widget — requirements gap analysis, 15 bugs found (3 correlational), 50 Playwright + axe-core tests, closed-loop fix verification.

---

## What this project demonstrates

A complete QA engagement on a single-page hotel booking widget (vanilla HTML + JavaScript, ~550 lines). The goal was not to build features but to perform systematic quality assurance from spec analysis through automated test coverage and verified bug fixes.

**Skills demonstrated:**
- Requirements extraction: explicit, implicit, open questions, and spec-vs-code mismatches
- Bug hunting with a structured 5-pass methodology (constants → business rules → pricing traces → correlational matrix → edge cases)
- Correlational bug detection — bugs that only appear when two features interact simultaneously
- Playwright test automation with `data-testid` selectors, `page.clock` mocking, and floating-point price assertions
- Accessibility testing with `@axe-core/playwright` (WCAG 2.1 AA)
- Closed-loop verification: fix → re-test → before/after comparison

---

## Results

| Metric | Value |
|--------|-------|
| Bugs found | 25 (4 Critical, 9 High, 10 Medium, 2 Low) |
| Correlational bugs | 6 |
| Tests written | 62 |
| Tests passing before fixes | 35 / 62 |
| Tests passing after fixes | 62 / 62 |
| Regressions introduced | 0 |
| axe-core critical violations | 0 |

---

## Project structure

```
App/
├── index.html          ← The application (fixed version)
└── Client_Spec.md      ← Product specification v0.3

Reto2_Carlos/
├── requirements.md         ← 24 explicit + 12 implicit requirements, 8 OQs, 12 mismatches
├── test-plan.md            ← Risk Map, Coverage Map, Delegation Map
├── bug-report.md           ← 15 bugs with root cause, dollar values, fix verification
├── playwright.config.ts
├── tests/
│   ├── functionality.spec.ts  ← 26 tests (pricing, discounts, booking flow)
│   ├── ux.spec.ts             ← 11 tests (real-time updates, coupon feedback)
│   ├── ui.spec.ts             ← 6 tests (visual state)
│   └── accessibility.spec.ts  ← 7 tests (axe-core WCAG 2.1 AA)
├── results-before.txt      ← Baseline: 35/50 passing
├── results-after.txt       ← Post-fix: 50/50 passing
├── qa-summary.md           ← Executive summary with production readiness verdict
├── prompts.md              ← AI interactions log
└── manual-steps.md         ← Fix application log, Rule 1 verification, manual vs AI breakdown
```

---

## Running the tests

```bash
# Start the app server
cd App && python3 -m http.server 8000

# Run the full suite
cd Reto2_Carlos
npm install
npx playwright install chromium
npx playwright test --reporter=list
```

---

## Highlighted findings

### Correlational bugs (hardest to find)

**BUG-002 — Discount stacking:** Plus membership and promo codes were both applied simultaneously. The spec prohibits stacking — only the larger discount should apply. Only manifests when both features are active at the same time.

**BUG-010 — WEEKEND10 persisted after date change:** Applying the `WEEKEND10` coupon on a Friday then changing check-in to Monday left the coupon active. Requires WEEKEND10 to be applied first, followed by a date change.

**BUG-011 — Post-booking form stays editable:** After confirming a booking, all form controls remained interactive. Changing check-in/check-out dates, room, or add-ons updated the refund policy and dollar amount in real time — a guest could convert a 50% refund ($106.40) into a full refund ($212.80) by manipulating fields after booking. Fix: `setFormLocked()` disables all controls on booking + `state.bookedTotal` freezes the refund amount.

### Rule 1 verification (tests must fail when bugs exist)

All 15 tests targeting Critical/High bugs were verified to fail against the buggy code and pass after the fix — confirmed by a full fix → run → revert → run cycle. See `Reto2_Carlos/manual-steps.md` for the verification table.
