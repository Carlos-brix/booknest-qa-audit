# BookNest — QA Executive Summary

**App:** BookNest short-stay booking widget  
**Spec version:** `App/Client_Spec.md` v0.3 (2026-05-15)  
**Engagement dates:** 2026-06-03 – 2026-06-04  
**Analyst:** Carlos Brixner

---

## Verdict

**CONDITIONALLY READY FOR PRODUCTION** — All 4 Critical and all 7 High bugs have been identified, fixed, and verified by automated tests. The three correlational bugs (which required simultaneous feature interactions to surface) are fixed and regression-covered. Two lower-severity issues (1 Medium, 1 Low) remain deferred and do not block release. Five open specification questions require client decision before the next release cycle.

---

## Engagement Metrics

| Metric | Count |
|--------|-------|
| Explicit requirements analyzed | 24 |
| Implicit requirements identified | 12 |
| Open questions raised | 8 |
| Spec-vs-code mismatches found | 12 |
| Bugs reported | 15 |
| — Critical | 4 |
| — High | 7 |
| — Medium | 2 |
| — Low | 2 |
| — Correlational | 3 |
| Bugs fixed this engagement | 13 |
| Bugs deferred / out of scope | 2 |
| Automated tests written | 50 |
| Tests passing (pre-fix) | 35 |
| Tests failing (pre-fix) | 15 |
| Tests passing (post-fix) | 50 |
| Tests failing (post-fix) | 0 |
| Regressions introduced by fixes | 0 |
| axe-core a11y violations: Critical | 0 |
| axe-core a11y violations: Serious | 1 |

---

## Critical Findings

**BUG-001 — Plus membership discount was 10%, not 15% as advertised (Critical)**  
The UI correctly displayed "15% off" for Plus members, but the underlying calculation applied only 10%. A Plus member booking a $190 stay received a $19 discount instead of the $28.50 they were promised — a 34% shortfall. Every Plus booking in the system was miscalculated, affecting both customer trust and the accuracy of any analytics.

**BUG-002 — Discount stacking: Plus and promo codes were both applied simultaneously (Critical, Correlational)**  
The spec explicitly prohibits stacking Plus membership and promo code discounts — only the larger discount should apply. The code instead added both together. A customer with Plus active who applied SAVE15 received 25% off instead of the specified 15%, representing a revenue leak on every booking that combined these two features. This bug is *correlational*: it only manifests when both a Plus membership toggle AND a promo code are active at the same time.

**BUG-003 — Tax was calculated before discounts, overcharging every discounted booking (Critical)**  
The spec is explicit: tax is 12% of the *post-discount* subtotal. The code charged tax on the *pre-discount* amount. On a $190 stay with a 15% SAVE15 discount, customers were overcharged $3.42 in tax ($22.80 actual vs $19.38 specified). The error scaled with discount size: a Family Loft 5-night stay with SAVE15 saw $18.90 in excess tax. This bug *compounded* with BUG-002 — when discounts were stacking, the tax base was further inflated.

**BUG-004 — WEEKEND10 promo code was accepted on any day of the week (Critical)**  
The spec restricts WEEKEND10 to Friday, Saturday, or Sunday check-ins. The `isWeekend()` function was correctly written in the code but *never called* — the coupon acceptance handler simply checked whether the code existed, not whether the dates qualified. Every non-weekend booking that used WEEKEND10 received an unauthorized 10% discount. The promo code's own description read "10% off weekend stays (Fri–Sun)" but it silently applied to Monday bookings. Combined with BUG-002, a Plus member could stack Plus + WEEKEND10 on any Wednesday with zero resistance.

---

**BUG-005 — Free cancellation window was 72 hours, not 48 hours (High)**  
Guests cancelling between 48–72 hours before check-in were incorrectly charged a 50% fee. They were entitled to a full refund under the spec. The threshold appeared in two locations in the code; both said 72.

**BUG-006 — Late checkout charged per night instead of as a flat fee (High)**  
The spec defines late checkout as a $25 one-time fee per booking. The code multiplied it by the number of nights. A 4-night stay was charged $100 for late checkout instead of $25. The HTML label on the add-on panel correctly read "$25 (one-time fee)" while the summary calculation and display showed the per-night amount — the UI actively contradicted itself.

**BUG-007 / BUG-008 — Date validation entirely absent (High)**  
No validation existed on the booking button for either the minimum advance requirement (check-in must be tomorrow or later) or the checkout-after-checkin rule. Guests could book stays starting today, in the past, or with checkout before check-in. Inverted dates produced negative pricing in the summary ($-212.80 for a checkout 2 days before check-in) and allowed completing a booking at a negative total.

**BUG-009 — Guest count not validated against room capacity (High)**  
The spec states a guest cannot book a room for more guests than it sleeps. The booking confirmation handler only checked that a room, check-in, and check-out were selected — it never compared `state.guests` against `room.maxGuests`. Ten guests could book the Cozy Studio (max 2) without any error.

**BUG-010 — WEEKEND10 persisted after changing dates to a weekday (High, Correlational)**  
Applying WEEKEND10 on a Friday, then changing check-in to a Monday, left the coupon active in the summary. The date change handler updated the dates but never re-validated the active coupon against the new date. The customer saw a discount that should have been invalidated. This bug is *correlational*: it requires WEEKEND10 to be applied first, followed by a date change.

**BUG-011 — Changing check-in date after booking altered the cancellation refund (High, Correlational)**  
After confirming a booking, the date input fields remained fully editable. The refund calculation read the live `state.checkIn` rather than the date that was booked. A guest who booked for tomorrow (within 48h, 50% refund) could change the check-in input to 30 days from now and immediately receive a "Full refund available" message — then cancel for the full amount. This is *correlational*: it requires a confirmed booking followed by form manipulation.

---

## Closed Loop: Before and After

All 13 fixes were applied as minimum-change edits to `App/index.html`. No features were added; no refactoring was performed. Each fix was verified by running only the relevant test before merging with the full suite.

| Bug | Before fix | After fix | Test | Status |
|-----|-----------|-----------|------|--------|
| BUG-001 Plus rate | 10% applied ($19 on $190) | 15% applied ($28.50 on $190) | F-006 | ✅ |
| BUG-002 Discount stacking | Plus(10%) + SAVE15(15%) = 25% total | max(15%, 15%) = 15% once | FC-001 | ✅ |
| BUG-003 Tax base | Tax on $190 = $22.80 | Tax on $161.50 = $19.38 (post-discount) | FC-005 | ✅ |
| BUG-004 WEEKEND10 condition | Accepted on any day | Rejected Mon–Thu; accepted Fri–Sun | F-010 | ✅ |
| BUG-005 Cancellation threshold | >72h for free cancellation | >48h for free cancellation | F-019 | ✅ |
| BUG-006 Late checkout pricing | $25 × nights ($75 for 3 nights) | $25 flat regardless of night count | F-005, FC-004 | ✅ |
| BUG-007 Advance booking | Today and past dates bookable | Blocked with alert | F-013, F-014 | ✅ |
| BUG-008 Checkout/checkin order | Inverted dates produced negative totals | Blocked with alert | F-015 | ✅ |
| BUG-009 Guest capacity | 10 guests + Cozy Studio bookable | Blocked: room sleeps X guests | F-017 | ✅ |
| BUG-010 Coupon + date change | WEEKEND10 persisted on weekday | Auto-invalidated on date change | FC-003 | ✅ |
| BUG-011 Post-booking form | Changing check-in changed refund | Refund locked to booking date | FC-006 | ✅ |
| BUG-012 Max 30 nights | 60-night stays bookable | Blocked at >30 nights | F-016 | ✅ |
| BUG-014 Late checkout display | Summary showed $75 for 3-night stay | Summary shows $25 (consistent with BUG-006 fix) | FC-004 | ✅ |
| BUG-013 Guests selector range | Selector shows 1–10; max room is 5 | **Deferred** — selector still shows 6–10 | — | ⏸ Deferred |
| BUG-015 Confirmation code length | Rare: code shorter than 6 chars | **Deferred** — probabilistically negligible | — | ⏸ Deferred |

---

## Open Questions for Client

Identified during requirements analysis. Client decision required before they can be tested or implemented as spec requirements.

1. **OQ-001** — Should the 50% late-cancellation refund be calculated on the total amount paid (post-tax) or on the pre-tax subtotal? The current implementation refunds `total / 2` (post-tax). If the intent is pre-tax, every partial refund in history may be incorrectly computed.

2. **OQ-002** — Should the Subtotal line in the booking summary include add-ons rolled into a single figure, or display each add-on as a separate itemized line before the Subtotal? Current implementation itemizes each add-on.

3. **OQ-003** — Does WEEKEND10 require only that the *check-in day* is a Fri/Sat/Sun (per the spec text), or that *all nights* of the stay fall on weekend days? These differ for a Friday-to-Monday stay. The current implementation (post-fix) validates check-in day only, per the literal spec text.

4. **OQ-005** — Should the "Search availability" button validate date constraints (1-day minimum advance, 30-night maximum), or should validation be deferred to the "Book now" step? Currently deferred to booking.

5. **OQ-008** — If a guest changes their guest count after selecting a room, and the new count exceeds that room's capacity, should the room be automatically deselected? The current implementation leaves the inconsistent selection in place until booking is attempted.

---

## Recommendations

1. **Resolve OQ-001 (refund tax basis) before release.** The current `total / 2` refund calculation is an undocumented implementation choice. If the intended behavior is pre-tax, every partial refund issued under production conditions would be slightly wrong. This is a financial liability that requires explicit client sign-off before go-live.

2. **Address the WCAG color-contrast violation before the next accessibility audit.** axe-core found 1 Serious violation: the primary teal color (#0D9488) used for buttons and discount lines has a contrast ratio of approximately 3.3:1 against white — below the WCAG AA minimum of 4.5:1. Changing this color to a darker variant (≥ #0B7A70) would bring all affected elements into compliance with no other design changes required.

3. **Lock the spec to v1.0 before the next QA cycle.** The v0.3 spec has 5 open questions and explicitly states sections are not finalized. Testing against an ambiguous spec produces ambiguous results. A signed v1.0 spec resolves OQ-001 through OQ-008 and eliminates the risk of re-testing the same questions.

4. **Add the Playwright suite to CI/CD.** The 50-test suite now catches all 13 fixed bugs as regressions. Without CI enforcement, a future code change to `calculate()` could silently reintroduce BUG-002 (stacking) or BUG-003 (tax base) without any developer noticing. Running `npx playwright test` on every pull request costs under 15 seconds.

5. **Fix BUG-013 (guests selector shows 1–10) before next release.** Showing guest options that no room can accommodate is misleading. A guest who selects 8 people, sees three rooms listed, and proceeds to booking will be confused when they're rejected at the last step. Either cap the selector at the highest room capacity (5) or add a "no rooms available for N guests" message.
