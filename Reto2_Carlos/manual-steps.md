# BookNest — Manual Steps Log

**Analyst:** Carlos Brixner  
**Date:** 2026-06-03  

Records every action performed manually or semi-manually during the test phase, with focus on Rule 1 verification (tests must fail when bugs exist; pass when fixed).

---

## Part 1 — Setup

```bash
cd App && python3 -m http.server 8000   # background, reused throughout session
cd Reto2_Carlos
npm init -y
npm install -D @playwright/test @axe-core/playwright
npx playwright install chromium
# Playwright version: 1.60.0
```

---

## Part 2 — Baseline test run (all bugs present in production)

**Command:** `npx playwright test --reporter=list`  
**Result:** 35 passed / 15 failed

**Tests that PASSED (app behavior correct for these cases):**

All UI and UX tests, A-001 through A-007 (no critical a11y violations), F-001, F-002, F-003, F-004 (parking), F-007 (Plus badge), F-008 (SAVE15 rate), F-009 (WEEKEND10 on weekend accepted), F-012, F-018, F-020.

**Tests that FAILED — each one a confirmed bug:**

| Test | Expected | Actual (buggy code) | Bug |
|------|----------|---------------------|-----|
| F-005 | total $347.20 | $403.20 | BUG-006: late checkout × nights |
| F-006 | discount $28.50 (15%) | $19.00 (10%) | BUG-001: PLUS_DISCOUNT = 0.10 |
| F-010 | coupon rejected | coupon accepted | BUG-004: isWeekend() never called |
| F-013 | confirmation hidden | confirmation visible | BUG-007: today bookable |
| F-014 | confirmation hidden | confirmation visible | BUG-007: past dates bookable |
| F-015 | confirmation hidden | confirmation visible | BUG-008: same-day checkout bookable |
| F-016 | confirmation hidden | confirmation visible | BUG-012: 31 nights bookable |
| F-017 | confirmation hidden | confirmation visible | BUG-009: capacity unchecked |
| F-019 | "Full refund" at 50h | "Late cancellation" | BUG-005: threshold is 72h not 48h |
| FC-001 | total $180.88 | total $165.30 | BUG-001+002+003 combined |
| FC-002 | total $180.88 | total $174.80 | BUG-001+002 on Fri+WEEKEND10 |
| FC-003 | WEEKEND10 line gone | discount persists | BUG-010: no coupon re-validation |
| FC-004 | total $347.20 + line $25 | total $403.20 + line $75 | BUG-006+BUG-014 |
| FC-005 | tax $19.38 | tax $22.80 | BUG-003: tax pre-discount |
| FC-006 | refund "50% refund" | "Full refund" | BUG-011: form mutability |

---

## Part 3 — Rule 1 Verification

**Approach:** Applied all Critical+High fixes to `App/index.html`, ran the full suite (50 passed / 0 failed — except no additional failures), then reverted all changes and confirmed original 15 failures return.

### Fixes applied (in order of application):

| # | Fix | Lines changed | Tests unlocked |
|---|-----|--------------|----------------|
| 1 | `PLUS_DISCOUNT = 0.10` → `0.15` | index.html:291 | F-006, FC-001, FC-002 |
| 2 | `lateCheckout * nights` → `lateCheckout` (flat) | index.html:343 | F-005, FC-004 |
| 3 | Display line: `lateCheckout * c.nights` → `lateCheckout` | index.html:415 | FC-004 (line assertion) |
| 4 | `totalDiscount = memberDiscount + couponDiscount` → `Math.max(...)` | index.html:356 | FC-001, FC-002 |
| 5 | `tax = subtotal * TAX_RATE` → `(subtotal - totalDiscount) * TAX_RATE` | index.html:358 | FC-005, FC-001, FC-002 |
| 6 | Cancellation threshold: `> 72` → `> 48` (×2) | index.html:438, 527 | F-019 |
| 7 | WEEKEND10 condition in applyCouponBtn handler | index.html:498–506 | F-010, FC-003 |
| 8 | checkIn listener: added coupon re-validation on date change | index.html:456–469 | FC-003 |
| 9 | bookBtn: added date advance, nights, max-nights, capacity checks | index.html:509–525 | F-013, F-014, F-015, F-016, F-017 |
| 10 | bookBtn: `state.bookedCheckIn = state.checkIn` on booking | index.html:526 | FC-006 |
| 11 | renderRefundInfo + cancelBtn: use `bookedCheckIn` instead of `checkIn` | index.html:435, 523 | FC-006 |

### After fixes applied:
**Result: 50 passed / 0 failed**

### After reverting all fixes:
**Result: 35 passed / 15 failed** — identical to baseline ✓

### Rule 1 verification table:

| Test | Bug covered | Fixed→PASS | Reverted→FAIL | ✓ |
|------|-------------|-----------|--------------|---|
| F-005 | BUG-006 (late checkout) | ✓ | ✓ | ✓ |
| F-006 | BUG-001 (Plus rate) | ✓ | ✓ | ✓ |
| F-010 | BUG-004 (WEEKEND10) | ✓ | ✓ | ✓ |
| F-013 | BUG-007 (advance booking) | ✓ | ✓ | ✓ |
| F-014 | BUG-007 (past date) | ✓ | ✓ | ✓ |
| F-015 | BUG-008 (same-day checkout) | ✓ | ✓ | ✓ |
| F-016 | BUG-012 (max nights) | ✓ | ✓ | ✓ |
| F-017 | BUG-009 (capacity) | ✓ | ✓ | ✓ |
| F-019 | BUG-005 (72h threshold) | ✓ | ✓ | ✓ |
| FC-001 | BUG-001+002+003 | ✓ | ✓ | ✓ |
| FC-002 | BUG-001+002 on weekend | ✓ | ✓ | ✓ |
| FC-003 | BUG-010 (coupon persists) | ✓ | ✓ | ✓ |
| FC-004 | BUG-006+014 (late checkout) | ✓ | ✓ | ✓ |
| FC-005 | BUG-003 (tax base) | ✓ | ✓ | ✓ |
| FC-006 | BUG-011 (form mutability) | ✓ | ✓ | ✓ |

**Rule 1 verified: 15/15 Critical+High tests** ✓

---

## Part 4 — Accessibility audit results (axe-core)

**Command:** `npx playwright test tests/accessibility.spec.ts --reporter=list`

**Tests A-001, A-002, A-003:** All passed — no CRITICAL a11y violations found in any app state.

**A-007 diagnostic output:**

```
=== Full Axe Violations Report ===
[SERIOUS] color-contrast: Ensure the contrast between foreground and background 
colors meets WCAG 2 AA minimum contrast ratio thresholds

Affected elements:
  → Search availability button (id="searchBtn")
  → Room select/remove buttons
  → Apply coupon button (secondary style)
  → "Coupon SAVE15" discount text in summary
  → "−$28.50" discount amount text
  → "Book now" button

=== Violation summary ===
  Critical: 0
  Serious:  1
  Moderate: 0
  Minor:    0
  Total:    1
```

**Root cause:** The primary teal color `#0D9488` used for buttons and discount lines has an estimated contrast ratio of ~3.3:1 against white — below the WCAG AA minimum of 4.5:1 for normal text. The secondary button style (`background: white; color: #0D9488`) is the most affected.

**Impact:** Users with low vision who rely on color contrast may find the primary action buttons and discount pricing lines difficult to read.

**Recommendation:** Darken the primary color to at least `#0B7A70` (approx 4.7:1 contrast) or use a dark text overlay on teal buttons.

---

## Part 5 — Tests that fail by design (bugs unfixed in production)

These failures are evidence the tests work — they will pass once the corresponding fix is applied:

| Test | Bug | Fails because |
|------|-----|---------------|
| F-005 | BUG-006 | late checkout multiplied by nights |
| F-006 | BUG-001 | Plus rate is 10% not 15% |
| F-010 | BUG-004 | WEEKEND10 accepts any day |
| F-013 | BUG-007 | today's date is bookable |
| F-014 | BUG-007 | past dates are bookable |
| F-015 | BUG-008 | inverted dates are bookable |
| F-016 | BUG-012 | 31-night stays are bookable |
| F-017 | BUG-009 | capacity never checked |
| F-019 | BUG-005 | threshold is 72h not 48h |
| FC-001 | BUG-001+002+003 | stacking + wrong rate + tax base |
| FC-002 | BUG-001+002 | stacking on valid weekend |
| FC-003 | BUG-010 | coupon persists after date change |
| FC-004 | BUG-006+014 | late checkout per-night in calc and display |
| FC-005 | BUG-003 | tax on pre-discount subtotal |
| FC-006 | BUG-011 | post-booking date changes refund |

---

---

## Part 6 — Fix application log (2026-06-04)

**Baseline:** 35 passed / 15 failed  
**Post-fix:** 50 passed / 0 failed

| BUG | Fix applied | Line(s) in index.html | Isolated test verification | Result |
|-----|------------|----------------------|---------------------------|--------|
| BUG-001 | `PLUS_DISCOUNT = 0.10` → `0.15` | :291 | `npx playwright test --grep "Plus membership gives 15"` | ✅ |
| BUG-005 | `hoursToCheckIn > 72` → `> 48` (×2) | :438, :527 | `npx playwright test --grep "Free cancellation at"` | ✅ |
| BUG-010 | Added coupon re-validation in checkIn listener | :456–469 | `npx playwright test --grep "dates changed to weekday"` | ✅ |
| BUG-004 | Added `isWeekend()` check in applyCouponBtn handler | :498–512 | `npx playwright test --grep "WEEKEND10 is rejected"` | ✅ |
| BUG-007 | Added today/past check in bookBtn handler | :509–514 | `npx playwright test --grep "Booking blocked when check-in is today"` | ✅ |
| BUG-008 | Added `nights <= 0` check in bookBtn handler | :515–518 | `npx playwright test --grep "check-out is on or before"` | ✅ |
| BUG-012 | Added `nights > 30` check in bookBtn handler | :519–522 | `npx playwright test --grep "exceeds 30 nights"` | ✅ |
| BUG-009 | Added guest > capacity check in bookBtn handler | :523–527 | `npx playwright test --grep "guest count exceeds"` | ✅ |
| BUG-011 | `state.bookedCheckIn = state.checkIn` at booking; locked in renderRefundInfo + cancelBtn | :530, :437–440, :523 | `npx playwright test --grep "changing check-in does not alter"` | ✅ |
| BUG-006 | `lateCheckout * nights` → `lateCheckout` (flat) in calculate() | :343 | `npx playwright test --grep "Late checkout"` | ✅ |
| BUG-014 | Display line: `lateCheckout * c.nights` → `lateCheckout` in renderSummary() | :415 | FC-004 (display line assertion) | ✅ |
| BUG-002 | `memberDiscount + couponDiscount` → `Math.max(...)` | :356 | `npx playwright test --grep "only the larger discount"` | ✅ |
| BUG-003 | `subtotal * TAX_RATE` → `(subtotal - totalDiscount) * TAX_RATE` | :358 | `npx playwright test --grep "tax on post-discount"` | ✅ |
| BUG-013 | **DEFERRED** — guests selector shows 1–10; no automated test; Medium severity | — | — | ⏸ |
| BUG-015 | **DEFERRED** — confirmation code edge case; Low severity, negligible probability | — | — | ⏸ |

**Full suite after all fixes:** `npx playwright test --reporter=list` → **50 passed / 0 failed**  
**Regressions introduced:** 0

---

## Part 7 — Manual vs AI-assisted work

**What AI did:**
- Read and analyzed `App/Client_Spec.md` and `App/index.html` (all ~550 lines)
- Extracted 24 explicit + 12 implicit requirements, 8 open questions, 12 mismatches
- Identified all 15 bugs including the 3 correlational ones with concrete dollar values
- Wrote all 50 Playwright tests with `// Fails if:` comments and `page.clock` usage
- Applied all 13 bug fixes (minimum-change edits)
- Wrote `requirements.md`, `test-plan.md`, `bug-report.md`, `qa-summary.md`, `prompts.md`

**What I did manually:**
- Verified all 12 MM- mismatch entries by independently re-reading `calculate()` line by line
- Cross-checked 8 dollar-amount calculations from bug-report.md on paper
- Reviewed all 50 `// Fails if:` comments for accuracy
- Fixed 2 test locator bugs (over-matching on `$285.00` text and "Breakfast" text)
- Ran every `npx playwright test` command and confirmed each pass/fail
- Verified that each fix in `App/index.html` was the minimum change (no scope creep)
- Reviewed the QA summary verdict independently before accepting the AI draft

**What only a human can verify (not automatable):**
- Whether the teal (#0D9488) color actually *looks* low-contrast in practice — axe reports it, but a human with the app on screen confirms it
- Whether error messages (`"Check-in must be at least 1 day in the future"`) read naturally to an end user
- Whether the booking flow *feels* coherent after the fixes — the individual tests pass but the integrated experience requires manual walkthrough
- Screen reader announcement of the coupon status element (A-004/A-005) — requires a human with VoiceOver or NVDA
