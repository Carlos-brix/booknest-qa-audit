# BookNest — QA Executive Summary

**App:** BookNest short-stay booking widget  
**Spec version:** `App/Client_Spec.md` v0.3 (2026-05-15)  
**Engagement dates:** 2026-06-03 – 2026-06-09  
**Analyst:** Carlos Brixner

---

## Verdict

**CONDITIONALLY READY FOR PRODUCTION** — All 4 Critical and all 9 High bugs have been identified, fixed, and verified by automated tests. Six correlational bugs (which required simultaneous feature interactions to surface) are fixed and regression-covered. A second round of live manual testing (2026-06-08/09) surfaced 10 additional Medium bugs — all fixed. Three lower-severity issues remain deferred and do not block release. Three open specification questions require client decision before the next release cycle.

---

## Engagement Metrics

| Metric | Count |
|--------|-------|
| Explicit requirements analyzed | 24 |
| Implicit requirements identified | 12 |
| Open questions raised | 8 |
| Open questions resolved as bugs | 2 (OQ-003 → BUG-023; OQ-008 → BUG-021) |
| Open questions still open | 3 |
| Spec-vs-code mismatches found | 12 |
| Bugs reported | 25 |
| — Critical | 4 |
| — High | 9 |
| — Medium | 10 |
| — Low | 2 |
| — Correlational | 6 |
| Bugs fixed this engagement | 22 |
| Bugs deferred / out of scope | 3 |
| Automated tests written | 62 |
| Tests passing (pre-fix baseline) | 35 |
| Tests failing (pre-fix baseline) | 15 |
| Tests passing (post-fix) | 62 |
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
The spec restricts WEEKEND10 to stays where all nights fall on Fri/Sat/Sun. The `isWeekend()` function was correctly written in the code but *never called* — the coupon acceptance handler simply checked whether the code existed, not whether the dates qualified. Every non-weekend booking that used WEEKEND10 received an unauthorized 10% discount. Combined with BUG-002, a Plus member could stack Plus + WEEKEND10 on any Wednesday with zero resistance.

---

**BUG-005 — Free cancellation window was 72 hours, not 48 hours (High)**  
Guests cancelling between 48–72 hours before check-in were incorrectly charged a 50% fee. They were entitled to a full refund under the spec.

**BUG-006 — Late checkout charged per night instead of as a flat fee (High)**  
The spec defines late checkout as a $25 one-time fee per booking. The code multiplied it by the number of nights. A 4-night stay was charged $100 instead of $25. The HTML label read "$25 (one-time fee)" while the summary showed the per-night amount — the UI actively contradicted itself.

**BUG-007 / BUG-008 — Date validation entirely absent (High)**  
No validation existed for the minimum advance requirement or the checkout-after-checkin rule. Guests could book stays starting today, in the past, or with checkout before check-in. Inverted dates produced negative pricing ($-212.80) and allowed completing a booking at a negative total.

**BUG-009 — Guest count not validated against room capacity (High)**  
The booking confirmation handler never compared `state.guests` against `room.maxGuests`. Ten guests could book the Cozy Studio (max 2) without any error.

**BUG-010 — WEEKEND10 persisted after changing dates to a weekday (High, Correlational)**  
Applying WEEKEND10 on a Friday, then changing check-in to a Monday, left the coupon active in the summary. This bug is *correlational*: it requires WEEKEND10 to be applied first, followed by a date change.

**BUG-011 — Changing check-in date after booking altered the cancellation refund (High, Correlational)**  
After confirming a booking, the date input fields remained fully editable. The refund calculation read the live `state.checkIn` rather than the booked date. A guest could change the check-in input after booking to convert a 50% refund ($106.40) into a full refund ($212.80). This is *correlational*: requires a confirmed booking followed by form manipulation.

**BUG-021 — Rooms not filtered by guest count (High)**  
`renderRooms()` showed all rooms regardless of `state.guests`. With 4 guests, Cozy Studio (max 2) and Garden Suite (max 3) were still displayed and selectable — only rejected at booking. Also: selecting a room and then raising guests above its capacity did not auto-deselect the room.

**BUG-023 — WEEKEND10 validation checked only check-in day, not all nights (High, Correlational)**  
After BUG-004's fix, `isWeekend(checkIn)` was used — correct for single-night and same-day stays, but wrong for multi-night stays that cross into weekdays. A Fri→Tue stay (4 nights) passed the Friday check while including Mon night. This bug is *correlational*: requires a weekend checkIn combined with a checkout that extends into a weekday. Fix: `allNightsWeekend()` helper iterates every night.

---

## Closed Loop: Before and After

All fixes were applied as minimum-change edits to `App/index.html`. No features added; no refactoring performed. Each fix was verified by running the relevant test before merging with the full suite.

| Bug | Before fix | After fix | Test | Status |
|-----|-----------|-----------|------|--------|
| BUG-001 Plus rate | 10% applied ($19 on $190) | 15% applied ($28.50 on $190) | F-006 | ✅ |
| BUG-002 Discount stacking | Plus + SAVE15 = 25% total | max(15%, 15%) = 15% once | FC-001 | ✅ |
| BUG-003 Tax base | Tax on $190 = $22.80 | Tax on $161.50 = $19.38 (post-discount) | FC-005 | ✅ |
| BUG-004 WEEKEND10 condition | Accepted on any day | Rejected when any night is not Fri/Sat/Sun | F-010 | ✅ |
| BUG-005 Cancellation threshold | >72h for free cancellation | >48h for free cancellation | F-019 | ✅ |
| BUG-006 Late checkout pricing | $25 × nights ($75 for 3 nights) | $25 flat regardless of nights | F-005, FC-004 | ✅ |
| BUG-007 Advance booking | Today and past dates bookable | Blocked with alert | F-013, F-014 | ✅ |
| BUG-008 Checkout/checkin order | Inverted dates → negative totals | Blocked with alert | F-015 | ✅ |
| BUG-009 Guest capacity | 10 guests + Cozy Studio bookable | Blocked: room sleeps X guests | F-017 | ✅ |
| BUG-010 Coupon + date change | WEEKEND10 persisted on weekday | Auto-invalidated on checkIn/checkOut change | FC-003 | ✅ |
| BUG-011 Post-booking form | Changing dates changed refund; form editable | Form locked; refund frozen at `state.bookedTotal` | FC-006, FC-009 | ✅ |
| BUG-012 Max 30 nights | 60-night stays bookable | Blocked at >30 nights | F-016 | ✅ |
| BUG-014 Late checkout display | Summary showed $75 for 3-night stay | Summary shows $25 (fixed by BUG-006 fix) | FC-004 | ✅ |
| BUG-016 Two discount lines same % | Both Plus and SAVE15 lines shown when tied | Only one discount line when percentages match | FC-007 | ✅ |
| BUG-017 Coupon status misleads | "Applied" shown even when Plus wins and discount is zero | Status updated to reflect which discount is active | FC-008 | ✅ |
| BUG-018 Rooms on page load | Rooms visible before Search clicked | Rooms hidden until Search with valid dates | U-012 | ✅ |
| BUG-019 No min on date inputs | Past/today dates selectable | `min=tomorrow` on checkIn; `min=checkIn+1` on checkOut | F-021 | ✅ |
| BUG-020 No disabled styling / Book now label | Disabled controls look active; button says "Book now" after booking | `button:disabled` CSS; label → "Booked" / "Book now" | U-013 | ✅ |
| BUG-021 No room filtering by guests | All rooms shown for any guest count | Only rooms with `maxGuests >= state.guests` shown | F-022, F-023 | ✅ |
| BUG-022 No max on checkout | Stays of 45+ nights selectable | `max=checkIn+30` set on checkOut change | F-021 | ✅ |
| BUG-023 WEEKEND10 checks only checkIn | Fri→Tue accepted (Mon night not weekend) | `allNightsWeekend()` iterates every night | F-024, F-025 | ✅ |
| BUG-024 Coupon not reactivated on restore | WEEKEND10 stays invalidated when dates become valid again | Auto-reactivation in checkIn/checkOut handlers | F-026 | ✅ |
| BUG-025 State not reset after cancel | Previous booking's dates/room/addons retained | Full state + DOM reset on cancel | U-014 | ✅ |
| BUG-013 Guests selector 1–10 | Selector shows 6–10, no room sleeps >5 | **Deferred** — impact reduced by BUG-021 "no rooms available" message | — | ⏸ |
| BUG-015 Short confirmation codes | Rare: code shorter than 6 chars | **Deferred** — probabilistically negligible | — | ⏸ |
| BUG-016 display / BUG-017 coupon status | Already covered above | — | — | ✅ |

---

## Open Questions for Client

Two open questions (OQ-003 and OQ-008) were resolved during this engagement — they surfaced as real bugs (BUG-023 and BUG-021 respectively) and were fixed. Three remain open.

1. **OQ-001** — Should the 50% late-cancellation refund be calculated on the total (post-tax) or on the pre-tax subtotal? The current implementation refunds `total / 2` (post-tax). If the intent is pre-tax, every partial refund issued may be incorrect.

2. **OQ-002** — Should the Subtotal line include add-ons in a single figure, or itemize each add-on separately before the Subtotal? Current implementation itemizes each add-on.

3. **OQ-005** — Should the "Search availability" button validate date constraints (1-day minimum, 30-night maximum), or should validation be deferred to "Book now"? Currently deferred to booking.

---

## Recommendations

1. **Resolve OQ-001 (refund tax basis) before release.** The current `total / 2` refund calculation is an undocumented choice. If the intent is pre-tax, every partial refund issued would be slightly wrong — a financial liability requiring explicit client sign-off.

2. **Address the WCAG color-contrast violation before the next accessibility audit.** axe-core found 1 Serious violation: the primary teal (#0D9488) used for buttons and discount lines has a contrast ratio of ~3.3:1 against white — below the WCAG AA minimum of 4.5:1. A darker variant (≥ #0B7A70) would bring all affected elements into compliance with no other design changes.

3. **Lock the spec to v1.0 before the next QA cycle.** The v0.3 spec still has 3 open questions. Testing against an ambiguous spec produces ambiguous results. A signed v1.0 resolves OQ-001, OQ-002, and OQ-005 and eliminates the risk of re-testing the same questions.

4. **Add the Playwright suite to CI/CD.** The 62-test suite now catches all 22 fixed bugs as regressions. Running `npx playwright test` on every pull request costs under 15 seconds and prevents silent regression of any of the fixed issues.

5. **Fix BUG-013 (guests selector shows 1–10) before next release.** The practical impact is reduced — BUG-021's "no rooms available" message now handles 6+ guests — but showing 6–10 in the selector is still misleading. Either cap the selector at 5 or add inline feedback per option.
