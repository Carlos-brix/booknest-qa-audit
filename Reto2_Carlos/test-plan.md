# BookNest — Test Plan

**App:** BookNest short-stay booking widget  
**Spec version:** `App/Client_Spec.md` v0.3  
**Requirements source:** `Reto2_Carlos/requirements.md`  
**Plan date:** 2026-06-03  
**Analyst:** Carlos Brixner

---

## Section 1 — Overview

BookNest is a single-page, client-side hotel booking widget. All pricing logic, discount calculations, and state management run in the browser — there is no backend. The testing objective is to answer the client's direct question: *is this ready for production?* Based on the requirements analysis, the answer is currently no — four Critical mismatches were identified, three of which interact correlational and compound each other's effects.

The testing approach follows the four QA pillars (Functionality, UX, UI, Accessibility) and is structured around three planning artifacts: a Risk Map that prioritizes areas of likely failure, a Coverage Map that maps each risk to specific test cases, and a Delegation Map that assigns each test to automated Playwright execution or human judgment. Because all pricing logic is client-side JavaScript, Playwright can exercise the full calculation engine deterministically — the bulk of high-risk tests are automatable.

Key constraint: the cancellation threshold tests (F-018, F-019) depend on `Date.now()` at runtime. These require Playwright's `page.clock` API to freeze the clock and assert the exact 48-hour boundary.

---

## Section 2 — Risk Map

Risks ordered by Priority (P1 = highest). Priority derives from Impact × Likelihood: HH = P1, HM/MH = P2, MM = P3, any L impact = P4.

| ID | Risk Area | Impact | Likelihood | Priority | Rationale |
|----|-----------|--------|-----------|----------|-----------|
| R-001 | Discount rate accuracy (Plus membership) | H | H | **P1** | MM-001 confirms the code uses `PLUS_DISCOUNT = 0.10` (10%) while the spec and UI both say 15%. Every Plus booking is miscalculated. Likelihood is confirmed, not theoretical |
| R-002 | Discount stacking rule | H | H | **P1** | MM-002 confirms stacking is broken: `totalDiscount = memberDiscount + couponDiscount` with no max/competition logic. The non-stacking rule (§5.3) is fully absent from the code. A Plus+coupon booking always stacks |
| R-003 | Tax calculation base | H | H | **P1** | MM-003 confirms tax is applied to the pre-discount subtotal (`tax = subtotal * TAX_RATE`) instead of the post-discount base the spec requires. Every discounted booking overcharges tax. Compounds with R-002 (stacked discounts make the overcharge worse) |
| R-004 | WEEKEND10 coupon eligibility | H | H | **P1** | MM-004 confirms the weekend condition is never checked. `isWeekend()` exists but is never called. WEEKEND10 is unconditionally accepted. Combines with R-002: a weekday booking can receive both Plus + WEEKEND10 stacked |
| R-005 | Add-on pricing model (late checkout) | H | H | **P1** | MM-006 confirms late checkout is charged `$25 × nights` instead of the $25 flat fee the spec mandates. For a 4-night stay: $100 charged vs $25 specified. MM-012 shows the display and the calculation disagree on the same screen |
| R-006 | Cancellation refund threshold | H | H | **P1** | MM-005 confirms the free-cancellation threshold is hardcoded at 72 hours (`hoursToCheckIn > 72`) not 48 hours. Guests cancelling in the 48–72h window receive a 50% penalty when they are entitled to a full refund |
| R-007 | Date range validation | H | H | **P1** | MM-007 (no advance booking check) and MM-008 (no checkout-after-checkin check) both confirmed. Today's date is accepted as check-in; checkout before checkin produces negative pricing and a bookable negative total. No guards exist in either the Search or Book handlers |
| R-008 | Guest capacity enforcement | H | M | **P2** | MM-009 confirmed: `state.guests` is never compared to `room.maxGuests` before booking. However likelihood is M because it requires selecting 3+ guests AND the Cozy Studio — partially masked by UI friction. MM-010 (no 30-night cap) and MM-011 (guests selector 1–10 vs max 5) are related |
| R-009 | Correlational discount interactions | H | H | **P1** | Three confirmed compound chains from requirements.md: (1) MM-001+MM-002: Plus member + SAVE15 gets 25% off instead of 15%; (2) MM-002+MM-003: stacked discounts make the tax base even further from spec; (3) MM-004+MM-002: weekday booking + Plus gets Plus+WEEKEND10 stacked = 20% off unchecked. These bugs are invisible in single-feature tests — they require multi-feature combinations to surface |
| R-010 | UI feedback accuracy | M | H | **P2** | IMP-005 (error on invalid coupon), IMP-001 (book button state), MM-004 side effect: WEEKEND10 shows a "success" message on weekday stays because the condition is never validated. High likelihood because multiple MM entries produce misleading UI state |
| R-011 | Post-booking state management | M | M | **P3** | IMP-008 (reset after cancellation), IMP-011 (confirmation before cancel), OQ-001 (refund pre/post-tax). Medium likelihood — state resets to pre-booking cleanly in the code, but the refund amount's tax treatment is ambiguous (OQ-001) |
| R-012 | Accessibility compliance | M | M | **P3** | The app uses semantic HTML but has no `aria-live` regions for dynamic coupon status, no explicit `min`/`max` on date inputs, and the selected room state is conveyed by border color alone |

---

## Section 3 — Coverage Map

### 3.1 Functionality — `tests/functionality.spec.ts`

Standard functionality tests: pricing correctness, validation rules, booking flow, and state transitions.

| Test ID | Description | Risk covered | Priority |
|---------|-------------|-------------|----------|
| F-001 | Room price × nights = correct subtotal (Cozy Studio, 3 nights = $285) | R-001, R-003 | P1 |
| F-002 | Breakfast add-on: $15 × nights, not flat (3 nights = $45) | R-005 | P1 |
| F-003 | Parking add-on: $10 × nights (3 nights = $30) | R-005 | P1 |
| F-004 | Late checkout add-on: $25 flat regardless of night count (3 nights still = $25) | R-005 | P1 |
| F-005 | Tax = 12% applied to post-discount subtotal with no discount active | R-003 | P1 |
| F-006 | Plus membership discount = 15% of subtotal (not 10%) | R-001 | P1 |
| F-007 | SAVE15 coupon = 15% off on any stay | R-004 | P1 |
| F-008 | WEEKEND10 accepted when check-in is Friday | R-004 | P1 |
| F-009 | WEEKEND10 accepted when check-in is Saturday | R-004 | P1 |
| F-010 | WEEKEND10 accepted when check-in is Sunday | R-004 | P1 |
| F-011 | WEEKEND10 rejected when check-in is Monday (or any weekday) | R-004 | P1 |
| F-012 | Plus discount and SAVE15 do not stack — larger wins (both 15% → apply once) | R-002 | P1 |
| F-013 | Plus discount and WEEKEND10 on Fri/Sat/Sun do not stack — larger wins | R-002 | P1 |
| F-014 | Booking blocked when check-in = today | R-007 | P1 |
| F-015 | Booking blocked when check-in is in the past | R-007 | P1 |
| F-016 | Booking blocked when check-out date ≤ check-in date | R-007 | P1 |
| F-017 | Booking blocked when stay exceeds 30 nights | R-008 | P2 |
| F-018 | Booking blocked when selected guest count exceeds room capacity | R-008 | P2 |
| F-019 | Confirmation code format matches `BN-[A-Z0-9]{6}` | R-011 | P2 |
| F-020 | Free cancellation (>48h before check-in): full refund equals total paid | R-006 | P1 |
| F-021 | Late cancellation (≤48h before check-in): refund equals 50% of total paid | R-006 | P1 |

**Note on F-020 and F-021:** Both tests require controlling `Date.now()`. Implementation must use `page.clock.setFixedTime()` (Playwright v1.45+) to freeze time relative to the check-in date.

---

#### Correlational Test Cases — `tests/functionality.spec.ts`

These test cases cover interactions between two or more features simultaneously. They must be in a separate `describe` block to signal their nature to reviewers.

| Test ID | Description | Features combined | Risks covered | Priority |
|---------|-------------|------------------|---------------|----------|
| FC-001 | Plus active + SAVE15 applied (both 15%): total discount = 15%, not 30%; single discount line in summary | Plus × coupon stacking | R-002, R-009 | P1 |
| FC-002 | Plus active + SAVE15 active: tax calculated on subtotal after the 15% discount, not on full subtotal | Plus × SAVE15 × tax base | R-002, R-003, R-009 | P1 |
| FC-003 | Plus active + WEEKEND10 on valid Fri check-in: larger wins (both 10%) — applied once; no stacking | Plus × WEEKEND10 (weekend) | R-002, R-009 | P1 |
| FC-004 | Plus active + WEEKEND10 on weekday check-in: WEEKEND10 rejected; only Plus 15% applied | Plus × WEEKEND10 (weekday) | R-002, R-004, R-009 | P1 |
| FC-005 | WEEKEND10 applied on Fri, then check-in changed to Mon: coupon automatically invalidated, discount removed from summary | WEEKEND10 × date change | R-004, R-009 | P1 |
| FC-006 | Late checkout selected on a 5-night stay: addon cost = $25 flat (not $125); summary shows $25 | Late checkout × multi-night | R-005, R-009 | P1 |
| FC-007 | SAVE15 applied + tax line: tax amount = 12% × (subtotal − 15% discount), not 12% × subtotal | Coupon × tax base | R-003, R-009 | P1 |
| FC-008 | Booking confirmed: date and room inputs remain visible but re-selection does not mutate the confirmed booking | Booking state × form inputs | R-011 | P2 |

---

### 3.2 UX — `tests/ux.spec.ts`

User experience flows: does the interface communicate correctly, update responsively, and guide users through errors?

| Test ID | Description | Risk covered | Priority |
|---------|-------------|-------------|----------|
| U-001 | Summary panel updates immediately when check-in or check-out date changes | R-010 | P2 |
| U-002 | Summary panel updates immediately when a room is selected or deselected | R-010 | P2 |
| U-003 | Summary panel updates immediately when an add-on is toggled | R-010 | P2 |
| U-004 | Invalid promo code entry shows a visible error message in the coupon status element | R-010 | P2 |
| U-005 | Valid coupon entry shows a success message that includes the coupon description | R-010 | P2 |
| U-006 | Coupon input accepts lowercase codes and applies them identically to uppercase (`save15` = `SAVE15`) | R-010 | P3 |
| U-007 | Clicking "Book now" without a room selected shows an error, not a silent booking | R-010 | P2 |
| U-008 | Clicking "Book now" without dates selected shows an error, not a silent booking | R-010 | P2 |
| U-009 | After cancellation, confirmation panel is hidden, cancel button is hidden, and form is in a usable state | R-011 | P2 |
| U-010 | Plus member badge appears in the header when Plus toggle is active; disappears when toggled off | R-010 | P3 |
| U-011 | Empty summary state ("Pick dates and a room...") shown before room and dates are selected | R-010 | P3 |

---

### 3.3 UI — `tests/ui.spec.ts`

Visual and layout correctness. These assertions focus on CSS state classes and element visibility — they verify that structure matches design intent, not subjective aesthetics.

| Test ID | Description | Priority |
|---------|-------------|----------|
| UI-001 | Selected room card has the CSS `selected` class and a distinct visual border/background | P3 |
| UI-002 | Discount line in the summary has a distinct CSS class that renders it in the teal/green accent color | P3 |
| UI-003 | Confirmation panel (`data-testid="confirmation"`) is not visible before booking and becomes visible after | P3 |
| UI-004 | Cancel section is not visible before booking and becomes visible after booking | P3 |
| UI-005 | Summary empty-state message is visible when no room is selected; hidden once a room is selected | P3 |
| UI-006 | Plus membership badge is hidden when Plus is off; renders as visible inline element when Plus is on | P3 |

---

### 3.4 Accessibility — `tests/accessibility.spec.ts`

| Test ID | Description | Priority |
|---------|-------------|----------|
| A-001 | All `<input>` and `<select>` elements have an associated `<label>` (by `for`/`id` or wrapping) | P2 |
| A-002 | The Plus member checkbox has a visible label that is programmatically associated | P2 |
| A-003 | "Book now", "Apply", and "Cancel booking" buttons are keyboard-focusable and activatable via Enter/Space | P2 |
| A-004 | The coupon status message element has an `aria-live` attribute or equivalent so screen readers announce changes | P2 |
| A-005 | Selected room state is conveyed by text or aria attribute, not border color alone | P3 |
| A-006 | Check-in and check-out date inputs have `aria-label` or visible associated labels that describe their purpose | P2 |

---

## Section 4 — Delegation Map

| Area | Tests | Who | Justification |
|------|-------|-----|---------------|
| Pricing calculations (room, add-ons, tax) | F-001 to F-005 | **Playwright** | Pure arithmetic against deterministic inputs — automation is both faster and more reliable than manual math checks. A human cannot verify $21.60 vs $24.00 tax accurately at scale |
| Discount logic (rate, rules, coupon acceptance) | F-006 to F-013 | **Playwright** | All outcomes derive from known state (`PLUS_DISCOUNT`, `COUPONS`, `state`) with no rendering ambiguity. These are the highest-priority tests and the most important to keep regression-safe |
| Correlational discount scenarios | FC-001 to FC-007 | **Playwright** | Correlational bugs only manifest under specific multi-feature state combinations. Automating them is the only reliable way to prevent regressions after fixes — a human repeating all six combinations on every change is not sustainable |
| Date validation | F-014 to F-017 | **Playwright** | Date manipulation is easily scripted with `page.fill()` on `data-testid` inputs. Playwright can generate today's date and edge-case values programmatically |
| Cancellation threshold (48h boundary) | F-020, F-021 | **Playwright** (with `page.clock`) | Threshold math is deterministic. However, `Date.now()` must be controlled — use `page.clock.setFixedTime()` to freeze time at exactly 49h and 47h before check-in and assert each side of the boundary |
| Guest capacity and booking state | F-018, F-019, FC-008 | **Playwright** | State-based assertions on whether booking completes or is blocked — no visual judgment required |
| Real-time summary updates | U-001 to U-003, U-011 | **Playwright** | DOM text content changes in response to input events — Playwright's `toHaveText()` and `toBeVisible()` handle this precisely |
| Error messages and feedback | U-004 to U-008 | **Playwright** | Error text is assertable visible content. These tests catch the MM-004 side effect (WEEKEND10 showing "Applied" on a weekday) and IMP-005 |
| Post-cancellation UX | U-009, U-010 | **Playwright** | Element visibility toggling after a click sequence — deterministic, automatable |
| Visual layout and color correctness | UI-001 to UI-006 | **Manual** | CSS class names can be asserted but whether the resulting visual output *looks correct* (correct color, spacing, contrast) requires a human eye. Automated assertions on `.selected` class don't catch a designer accidentally making the highlight invisible |
| Structural accessibility | A-001 to A-003, A-006 | **Playwright** | `for`/`id` label associations, button roles, and ARIA attributes are assertable DOM properties — no runtime screen reader behavior needed |
| Announced accessibility (screen reader) | A-004, A-005 | **Manual** | Whether an `aria-live` region is *announced correctly* by VoiceOver or NVDA cannot be reliably verified without a human using an actual screen reader. Playwright can assert the attribute exists; only a human can confirm the announcement fires and reads correctly |
| Exploratory / undiscovered combinations | — | **Manual** | Automation covers known paths. A human tester freely exploring edge cases (e.g., applying a coupon mid-booking, rapidly toggling Plus, entering non-ASCII characters in the coupon field) finds unknown ones that no test plan anticipated |

---

## Section 5 — Out of Scope

| Area | Reason |
|------|--------|
| Backend / API calls | No backend exists — all logic runs client-side |
| Payment processing | Explicitly out of scope per spec §8 |
| Email confirmation | Explicitly out of scope per spec §8 |
| Mobile layout | Explicitly out of scope per spec §8 |
| Multi-room bookings | Explicitly out of scope per spec §8 |
| Cross-browser compatibility | Not specified in this engagement; app was tested in Chromium/Firefox/WebKit per brief |
| Performance / load testing | Single-user, in-browser widget with no server — not applicable |
| Internationalization | USD/English only per spec §8 |
| Persistent data / session recovery | No storage mechanism exists (no localStorage, no cookies) |

---

## Summary

| Pillar | File | Test count |
|--------|------|-----------|
| Functionality (F-) | `functionality.spec.ts` | 21 |
| Functionality correlational (FC-) | `functionality.spec.ts` | 8 |
| UX (U-) | `ux.spec.ts` | 11 |
| UI (UI-) | `ui.spec.ts` | 6 |
| Accessibility (A-) | `accessibility.spec.ts` | 6 |
| **Total** | | **52** |

| Execution mode | Tests | Share |
|---------------|-------|-------|
| Playwright (automated) | 43 | 83% |
| Manual | 9 | 17% |

Correlational test cases (FC-): **8**

The 9 manual tests are: all 6 UI tests (visual color/layout judgment) + A-004 and A-005 (actual screen reader announcement) + one ongoing exploratory session.
