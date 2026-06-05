# BookNest — Bug Report

**App:** BookNest short-stay booking widget  
**Implementation:** `App/index.html` (549 lines, vanilla HTML+JS)  
**Date:** 2026-06-03  
**Analyst:** Carlos Brixner  
**Method:** 5-pass systematic audit (constants → rules → pricing traces → correlational matrix → edge cases)

---

## Summary Table

| ID | Title | Severity | Type | Risk |
|----|-------|----------|------|------|
| BUG-001 | Plus discount rate is 10%, not 15% as specified | Critical | Logic | Financial |
| BUG-002 | Plus + coupon discounts stack instead of competing | Critical | Correlational | Financial |
| BUG-003 | Tax calculated on pre-discount subtotal, not post-discount | Critical | Logic | Financial |
| BUG-004 | WEEKEND10 coupon accepted on any day — weekend condition never enforced | Critical | Logic | Financial |
| BUG-005 | Free-cancellation window is 72 hours in code, 48 hours in spec | High | Logic | Financial |
| BUG-006 | Late checkout charged per night ($25 × nights), not flat $25 | High | Logic | Financial |
| BUG-007 | Same-day check-in allowed — advance booking minimum not enforced | High | Logic | Booking integrity |
| BUG-008 | Check-out before check-in produces negative totals and is bookable | High | Logic | Booking integrity |
| BUG-009 | Guest count vs room capacity not validated before booking | High | Logic | Booking integrity |
| BUG-010 | WEEKEND10 persists after dates changed to non-weekend days | High | Correlational | Financial |
| BUG-011 | Changing check-in after booking alters cancellation refund | High | Correlational | Financial |
| BUG-012 | 30-night maximum stay not enforced | Medium | Logic | Booking integrity |
| BUG-013 | Guest selector lists 1–10 but max room capacity is 5 | Medium | Surface | UX |
| BUG-014 | Late checkout summary line displays $25 × nights despite "one-time fee" label | Low | Surface | Display |
| BUG-015 | Confirmation code can be shorter than 6 characters for rare Math.random() values | Low | Logic | Data integrity |

---

## Critical Bugs

---

## BUG-001 — Plus discount rate is 10%, not 15% as specified

- **Severidad:** Critical
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. Open the app at `http://localhost:8000`
  2. Enable the Plus Member toggle in the header
  3. Enter check-in: any future date (e.g., 2026-06-10), check-out: 2026-06-12 (2 nights)
  4. Select Cozy Studio ($95/night)
  5. Observe the "Plus member (15% off)" discount line in the summary

- **Resultado esperado:**  
  Plus discount = 15% × $190 = **$28.50**  
  Post-discount subtotal = $161.50  
  Tax (12% × $161.50) = $19.38 *(note: tax base is separately wrong per BUG-003)*  
  Total = **$180.88**

- **Resultado actual:**  
  Plus discount = 10% × $190 = **$19.00** (labeled in UI as "15% off")  
  Tax = 12% × $190 = $22.80 *(compounded by BUG-003)*  
  Total = **$193.80**  
  The UI shows "Plus member (15% off)" but the math applies 10% — the label and the calculation contradict each other silently.

- **Root cause:**  
  `App/index.html:291` — `const PLUS_DISCOUNT = 0.10;`  
  `App/index.html:350` — `memberDiscount = subtotal * PLUS_DISCOUNT;`  
  `App/index.html:292` — `const PLUS_DISPLAY = "15% off";` is used only in the UI label, creating a visible/calculated split. The spec (§5.1) states 15%; the code uses 10%.

- **Cómo verificar el fix:**  
  After changing `PLUS_DISCOUNT` to `0.15`: enable Plus, select 2-night Cozy Studio ($190 subtotal), verify the discount line shows **$28.50** (not $19.00), and the label "15% off" matches the calculation.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-006)

---

## BUG-002 — Plus + coupon discounts stack instead of competing (Critical Correlational)

- **Severidad:** Critical
- **Pilar:** Functionality
- **Tipo:** Correlational

- **Reproducción:**
  1. Enable Plus Member toggle
  2. Enter check-in: 2026-06-10 (Tuesday), check-out: 2026-06-12 (2 nights)
  3. Select Cozy Studio ($95/night) — subtotal = **$190**
  4. Enter coupon `SAVE15` in the promo field and click Apply
  5. Observe both "Plus member (15% off)" and "Coupon SAVE15" discount lines appear and are summed

- **Resultado esperado:**  
  Spec §5.3: apply whichever yields the larger discount — never both.  
  Plus = 15% of $190 = $28.50; SAVE15 = 15% of $190 = $28.50 (tie → apply once).  
  Total discount = **$28.50** (single discount line)  
  Post-discount = $161.50; tax = $19.38; total = **$180.88**

- **Resultado actual:**  
  Plus = 10% of $190 = $19.00 *(also wrong per BUG-001)*  
  SAVE15 = 15% of $190 = $28.50  
  Both stacked: total discount = **$47.50** (25% combined)  
  Tax on $190 = $22.80 *(BUG-003 compounded)*  
  Total = **$165.30**  
  User receives $15.58 more discount than the spec allows; business loses that revenue on every Plus+coupon booking.

- **Worst-case compound scenario** (BUG-001 + BUG-002 + BUG-003 + BUG-004 together):  
  Plus active + WEEKEND10 on a Tuesday, 2-night Cozy Studio ($190):  
  Spec: WEEKEND10 rejected (Tuesday), Plus = 15% → discount $28.50, tax on $161.50 = $19.38, total **$180.88**  
  Code: WEEKEND10 accepted + Plus stacked = 20% → discount $38.00, tax on $190 = $22.80, total **$174.80**  
  Four bugs fire simultaneously; the user pays $6.08 less than spec but for entirely wrong reasons.

- **Root cause:**  
  `App/index.html:356` — `const totalDiscount = memberDiscount + couponDiscount;`  
  No `Math.max()` or conditional logic exists. The "whichever is larger, never both" rule (§5.3) is completely absent from the code.

- **Cómo verificar el fix:**  
  After replacing with `const totalDiscount = Math.max(memberDiscount, couponDiscount)`: enable Plus + apply SAVE15, confirm only one discount line appears in the summary, and total discount equals `max(0.15, 0.15) × subtotal`. Also verify: Plus alone = 15%, SAVE15 alone = 15%, Plus + SAVE15 = 15% (not 30%).

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (FC-001, FC-002, FC-003, FC-004)

---

## BUG-003 — Tax calculated on pre-discount subtotal, not post-discount

- **Severidad:** Critical
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. Enter check-in: 2026-06-10, check-out: 2026-06-12 (2 nights)
  2. Select Garden Suite ($140/night) — subtotal = **$280**
  3. Enter coupon `SAVE15` and click Apply (15% off = $42 discount)
  4. Observe the "Tax (12%)" line in the summary

- **Resultado esperado:**  
  Spec §6 example: "tax = 12% × (subtotal − discount)"  
  Post-discount subtotal = $280 − $42.00 = **$238.00**  
  Tax = 12% × $238.00 = **$28.56**  
  Total = $238.00 + $28.56 = **$266.56**

- **Resultado actual:**  
  Tax = 12% × **$280** = **$33.60** (full pre-discount amount taxed)  
  Total = $280 − $42.00 + $33.60 = **$271.60**  
  Overcharge vs spec: **$5.04** on this booking. On a Family Loft 5-night stay with SAVE15 ($1,050 subtotal, $157.50 discount), the overcharge is **$18.90**.

- **Root cause:**  
  `App/index.html:358` — `const tax = subtotal * TAX_RATE;`  
  `subtotal` at this point is the pre-discount value (roomSubtotal + addonTotal). The discount is subtracted only when computing `total` at line 360: `const total = subtotal - totalDiscount + tax`. The tax should be computed as `(subtotal - totalDiscount) * TAX_RATE`.

- **Cómo verificar el fix:**  
  After changing to `const tax = (subtotal - totalDiscount) * TAX_RATE`: apply SAVE15 on 2-night Garden Suite ($280 subtotal), verify tax line shows **$28.56** (not $33.60), and total = **$266.56**.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-005, F-009, FC-002, FC-007)

---

## BUG-004 — WEEKEND10 coupon accepted on any day — weekend condition never enforced

- **Severidad:** Critical
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. Enter check-in: 2026-06-09 (Monday), check-out: 2026-06-11 (2 nights)
  2. Select Cozy Studio ($95/night) — subtotal = **$190**
  3. Enter coupon `WEEKEND10` and click Apply
  4. The status shows "Applied: 10% off weekend stays (Fri–Sun)"
  5. Observe the discount line in the summary

- **Resultado esperado:**  
  Spec §5.2: WEEKEND10 valid only when check-in is on Friday, Saturday, or Sunday.  
  June 9 is a Monday → coupon must be **rejected** with an error message.  
  Total = $190 × 1.12 = **$212.80** (no discount)

- **Resultado actual:**  
  Coupon accepted, status shows "Applied: 10% off weekend stays (Fri–Sun)"  
  Discount = 10% × $190 = **$19.00**  
  Tax = $190 × 0.12 = $22.80 *(BUG-003 also present)*  
  Total = **$193.80**  
  Business loses $19.00 on every weekday booking with WEEKEND10.

- **Root cause:**  
  `App/index.html:317–321` — `isWeekend()` function is defined and correctly checks `day === 5 || day === 6 || day === 0`, but is **never called anywhere** in the codebase.  
  `App/index.html:498–502` — the `applyCouponBtn` handler only checks `if (COUPONS[code])` — it reads the coupon's `weekendOnly: true` property only to serve as data, but never uses it in any conditional. The property exists in the data model but has no enforcement path.

- **Cómo verificar el fix:**  
  In the applyCouponBtn handler, before accepting WEEKEND10: if `c.weekendOnly && state.checkIn && !isWeekend(state.checkIn)`, set status to error ("Valid only for Friday–Sunday check-ins") and return without setting `state.coupon`. Verify: Monday check-in + WEEKEND10 → rejected; Friday check-in + WEEKEND10 → accepted.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-008, F-009, F-010, F-011, FC-004)

---

## High Bugs

---

## BUG-005 — Free-cancellation window is 72 hours in code, 48 hours in spec

- **Severidad:** High
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. Enter check-in: 2026-06-05 (approximately 50 hours from now on June 3)
  2. Enter check-out: 2026-06-07 (2 nights)
  3. Select any room — select Cozy Studio ($95/night, subtotal $190)
  4. Click "Book now" — booking confirmed
  5. Observe the refund info message below the Cancel button

- **Resultado esperado:**  
  Spec §7: free cancellation up to 48 hours before check-in.  
  50 hours > 48 hours → **"Full refund available ($212.80)"**

- **Resultado actual:**  
  50 hours < 72 hours → **"Late cancellation — 50% refund ($106.40)"**  
  Guest cancelling during the 48–72 hour window is charged a penalty that the spec says should not apply. On a Family Loft 3-night stay ($705.60 total), this is a $352.80 incorrect charge.

- **Root cause:**  
  `App/index.html:438` — `const isFreeCancellation = hoursToCheckIn > 72;`  
  `App/index.html:527` — `if (hoursToCheckIn > 72)` in the cancelBtn handler.  
  Both occurrences use 72 instead of 48. The spec (§7) is unambiguous: "Free cancellation up to 48 hours before check-in."

- **Cómo verificar el fix:**  
  Change both occurrences from `> 72` to `> 48`. Verify: booking with check-in 50 hours away shows "Full refund"; booking with check-in 46 hours away shows "50% refund."

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-020, F-021) — requires `page.clock.setFixedTime()`

---

## BUG-006 — Late checkout charged per night ($25 × nights), not flat $25 as specified

- **Severidad:** High
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. Enter check-in: 2026-06-10, check-out: 2026-06-14 (4 nights)
  2. Select Cozy Studio ($95/night)
  3. Check the "Late checkout (until 4 PM)" checkbox
  4. Observe the "Late checkout" line and the total in the summary

- **Resultado esperado:**  
  Spec §4: Late checkout = **$25 one-time fee per booking**  
  Room: $380.00 | Late checkout: **$25.00** | Subtotal: $405.00  
  Tax: $48.60 | Total: **$453.60**

- **Resultado actual:**  
  Late checkout: **$25 × 4 nights = $100.00**  
  Room: $380.00 | Late checkout: $100.00 | Subtotal: $480.00  
  Tax: $57.60 | Total: **$537.60**  
  Overcharge: **$84.00** on a 4-night stay. On a Family Loft 5-night stay, overcharge is $100.00.

- **Root cause:**  
  `App/index.html:343` — `if (state.addons.lateCheckout) addonTotal += ADDON_PRICES.lateCheckout * nights;`  
  Should be `+= ADDON_PRICES.lateCheckout` (no `* nights`). The HTML label correctly reads "$25 (one-time fee)" but the calculation multiplies by nights, creating a silent contradiction between display and math.

- **Cómo verificar el fix:**  
  Remove `* nights`. Verify: late checkout on a 5-night stay shows $25.00 in the summary and adds exactly $25 (+ tax) to the total, not $125.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-004, FC-006)

---

## BUG-007 — Same-day check-in allowed — advance booking minimum not enforced

- **Severidad:** High
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. Enter check-in: 2026-06-03 (today's date)
  2. Enter check-out: 2026-06-05 (2 nights)
  3. Select Cozy Studio
  4. Click "Book now"

- **Resultado esperado:**  
  Spec §3: "Bookings must be at least 1 day in advance. A guest cannot book a stay that starts today."  
  Booking must be **blocked** with an error message.

- **Resultado actual:**  
  Booking proceeds successfully. Confirmation code issued. No error shown.  
  A guest can also enter 2026-06-01 (2 days in the past) as check-in and the booking completes — the spec constraint is entirely absent.

- **Root cause:**  
  `App/index.html:509–521` — the `bookBtn` click handler:
  ```
  if (!state.selectedRoomId || !state.checkIn || !state.checkOut) { alert(...); return; }
  ```
  The only guard checks for non-null values. No comparison against today's date exists anywhere in the codebase. Neither the Search button handler nor the bookBtn handler implements this constraint.

- **Cómo verificar el fix:**  
  In bookBtn handler, before the booking: compute today's ISO date string, compare with `state.checkIn`. If `state.checkIn <= today`, show error "Check-in must be at least 1 day in the future." Verify: today's date → blocked; tomorrow's date → allowed.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-014, F-015)

---

## BUG-008 — Check-out before check-in produces negative totals and is bookable

- **Severidad:** High
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. Enter check-in: 2026-06-15
  2. Enter check-out: 2026-06-12 (3 days BEFORE check-in)
  3. Select Family Loft ($210/night)
  4. Observe the summary panel, then click "Book now"

- **Resultado esperado:**  
  Spec §3: "Check-out must be after check-in. Same-day check-in/out is not supported."  
  Entry must be **blocked** — either at input time (date picker enforcement) or with a clear error on booking.

- **Resultado actual:**  
  `nightsBetween("2026-06-15", "2026-06-12")` = `Math.floor(-3 days in ms)` = **-3**  
  Room line: $210 × -3 = **-$630.00**  
  Tax: $210 × -3 × 0.12 = **-$75.60**  
  Total: **-$705.60** (negative)  
  The summary shows negative dollar amounts, and clicking "Book now" issues a booking confirmation at a negative total price.

- **Root cause:**  
  `App/index.html:311–315` — `nightsBetween()` returns `Math.floor(ms / 86400000)` with no floor at 0 or 1. No negative-nights guard exists.  
  `App/index.html:509–521` — the `bookBtn` handler does not validate that `checkOut > checkIn`.

- **Cómo verificar el fix:**  
  In bookBtn handler, verify `nightsBetween(state.checkIn, state.checkOut) > 0`. If ≤ 0, show error "Check-out must be after check-in." Verify: check-out before check-in → blocked; same-day → blocked; correct dates → allowed.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-016)

---

## BUG-009 — Guest count vs room capacity not validated before booking

- **Severidad:** High
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. In the Guests selector, choose **4 guests**
  2. Enter any valid future dates (e.g., 2026-06-10 to 2026-06-12)
  3. Click "Search availability" — all three rooms are shown (no filtering)
  4. Select **Cozy Studio** (max capacity: 2 guests)
  5. Click "Book now"

- **Resultado esperado:**  
  Spec §2: "A guest cannot book a room for more guests than the room sleeps."  
  Booking with 4 guests in Cozy Studio (max 2) must be **blocked** with an error.

- **Resultado actual:**  
  Booking proceeds. Confirmation code issued for 4 guests in a 2-guest room. No error or warning at any point in the flow.

- **Root cause:**  
  `App/index.html:509–521` — the `bookBtn` handler only checks:
  ```
  if (!state.selectedRoomId || !state.checkIn || !state.checkOut)
  ```
  `state.guests` is stored but never compared against `room.maxGuests`. The `renderRooms()` function also renders all rooms unconditionally, regardless of guest count.

- **Cómo verificar el fix:**  
  In bookBtn handler: find the selected room in ROOMS, compare `state.guests` to `room.maxGuests`. If `state.guests > room.maxGuests`, show error "The selected room accommodates up to X guests." Verify: 4 guests + Cozy Studio → blocked; 2 guests + Cozy Studio → allowed; 5 guests + Family Loft → allowed.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-018)

---

## BUG-010 — WEEKEND10 persists after dates changed to non-weekend days (High Correlational)

- **Severidad:** High
- **Pilar:** Functionality
- **Tipo:** Correlational

- **Reproducción:**
  1. Enter check-in: 2026-06-06 (Saturday), check-out: 2026-06-08 (2 nights)
  2. Select Cozy Studio ($95/night) — subtotal = **$190**
  3. Enter coupon `WEEKEND10` and click Apply → status shows "Applied: 10% off weekend stays (Fri–Sun)"
  4. **Change check-in to 2026-06-09 (Monday)**, check-out to 2026-06-11 (still 2 nights, still $190)
  5. Observe the summary — the WEEKEND10 discount line remains active

- **Resultado esperado:**  
  WEEKEND10 is date-conditional. Changing check-in to a weekday should invalidate the coupon.  
  After the date change: no discount line, total = $190 × 1.12 = **$212.80**

- **Resultado actual:**  
  WEEKEND10 discount persists: −$19.00 still shown.  
  Total = **$193.80**  
  The coupon status element still shows "Applied: 10% off weekend stays (Fri–Sun)" even though the check-in is now a Monday. The UI actively misleads the user about their discount eligibility.

- **Root cause:**  
  `App/index.html:456–459` — the `checkIn` change listener:
  ```
  state.checkIn = e.target.value;
  renderAll();
  ```
  `renderAll()` re-renders but never re-validates the active coupon. `state.coupon` remains "WEEKEND10". The coupon would need to be re-validated against the new check-in date: call `isWeekend(state.checkIn)` and clear `state.coupon` if the condition is no longer met.

- **Cómo verificar el fix:**  
  In the checkIn and checkOut change handlers: after updating `state.checkIn`, check if `state.coupon` is a weekend-only coupon and the new check-in is not a weekend day. If so, clear `state.coupon` and update the coupon status display. Verify: apply WEEKEND10 on Saturday, change to Monday → status changes to "not valid for weekday check-in," discount removed.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (FC-005)

---

## BUG-011 — Changing check-in date after booking alters the cancellation refund (High Correlational)

- **Severidad:** High
- **Pilar:** Functionality
- **Tipo:** Correlational

- **Reproducción:**
  1. Enter check-in: 2026-06-04 (tomorrow, ~22 hours away), check-out: 2026-06-06 (2 nights)
  2. Select Cozy Studio ($95/night) — total ≈ **$212.80**
  3. Click "Book now" — booking confirmed. The refund info reads "Late cancellation — 50% refund ($106.40)" (correct: 22h < 72h threshold)
  4. **Without cancelling: change check-in to 2026-09-01 and check-out to 2026-09-03** (same 2 nights, but 90 days away)
  5. Observe the refund info panel

- **Resultado esperado:**  
  The booking was confirmed for June 4–6. The refund window must be evaluated against the **original** check-in date (June 4), not any subsequent date change.  
  Refund info should continue to read: **"Late cancellation — 50% refund ($106.40)"**

- **Resultado actual:**  
  After the date change, the refund info reads: **"Full refund available ($212.80)"**  
  Clicking "Cancel booking" → alert: "Cancellation processed. Full refund of $212.80 issued."  
  A guest who should receive only $106.40 receives the full $212.80 by simply modifying the date inputs after booking. The form is never locked after a confirmed booking.

- **Root cause:**  
  `App/index.html:430–445` — `renderRefundInfo()` reads `state.checkIn` directly, which is the live mutable state value, not a locked value from booking time. The `state.bookedAt` timestamp records when the booking was made, but `state.checkIn` has no equivalent "locked at booking time" copy.  
  Same issue in `App/index.html:522–535` — the `cancelBtn` handler re-reads `state.checkIn` at cancellation time. If the form has been mutated, the threshold calculation uses the manipulated date.

- **Cómo verificar el fix:**  
  At booking time, save a locked copy: `state.bookedCheckIn = state.checkIn`. Use `state.bookedCheckIn` (not `state.checkIn`) in both `renderRefundInfo()` and the `cancelBtn` handler. Optionally disable the date/room inputs after booking. Verify: book a stay for tomorrow, change check-in to August → refund info still shows 50% refund; cancel → 50% refund issued.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (FC-008)

---

## Medium Bugs

---

## BUG-012 — 30-night maximum stay not enforced

- **Severidad:** Medium
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. Enter check-in: 2026-06-10, check-out: 2026-07-20 (40 nights)
  2. Select any room
  3. Click "Book now"

- **Resultado esperado:**  
  Spec §3: "Maximum stay: 30 nights." A 40-night booking must be **blocked** with an error.

- **Resultado actual:**  
  Booking completes successfully. A 365-night stay can also be booked without any error.

- **Root cause:**  
  No validation of `nightsBetween(state.checkIn, state.checkOut) > 30` exists anywhere. The `bookBtn` handler at `App/index.html:509` only checks for non-null date values.

- **Cómo verificar el fix:**  
  In bookBtn handler, if `nights > 30`, show error "Maximum stay is 30 nights." Verify: 30-night stay → allowed; 31-night stay → blocked.

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-017)

---

## BUG-013 — Guest selector shows options 6–10 but no room accommodates more than 5 guests

- **Severidad:** Medium
- **Pilar:** UX
- **Tipo:** Surface

- **Reproducción:**
  1. Open the app
  2. Open the Guests dropdown
  3. Select "8 guests"
  4. Click "Search availability"
  5. Observe the Available Rooms panel — all 3 rooms are shown

- **Resultado esperado:**  
  Spec §2: "The guest count selector should reflect available room capacity." The maximum bookable capacity is 5 (Family Loft). Options 6–10 cannot be served and should not appear, or a message should explain that no rooms are available for the selected count.

- **Resultado actual:**  
  Options 1–10 are always shown. Selecting 8 guests shows all 3 rooms with no visual indication that none can accommodate 8 guests. Combined with BUG-009 (no capacity check at booking), a user can proceed to book a 2-person room for 8 guests.

- **Root cause:**  
  `App/index.html:191–201` — the `<select id="guests">` hardcodes options 1–10. The maximum value is not derived from `Math.max(...ROOMS.map(r => r.maxGuests))` which equals 5.

- **Cómo verificar el fix:**  
  Either cap the selector at 5, or dynamically generate options up to `Math.max(...ROOMS.map(r => r.maxGuests))`. Verify: selector shows 1–5 maximum; selecting 5 guests → Family Loft available; selecting 6 guests → no available rooms message (if capping is not chosen).

- **Test que lo cubre:** `tests/ux.spec.ts:TBD`

---

## Low Bugs

---

## BUG-014 — Late checkout summary line displays $25 × nights despite "one-time fee" add-on label

- **Severidad:** Low
- **Pilar:** UI
- **Tipo:** Surface

- **Reproducción:**
  1. Enter check-in: 2026-06-10, check-out: 2026-06-13 (3 nights)
  2. Select any room
  3. Check the "Late checkout (until 4 PM)" checkbox
  4. Observe both the add-on label (in the panel below) and the "Late checkout" line in the summary

- **Resultado esperado:**  
  The add-on panel label reads "$25 (one-time fee)". The summary should show **$25.00**.

- **Resultado actual:**  
  The summary shows **$75.00** for a 3-night stay — $25 × 3 nights. The display is internally contradictory: the add-on description says "one-time fee" but the summary amount reflects a per-night calculation.  
  *(This is the display-side manifestation of BUG-006; fixing BUG-006 will fix this display as well.)*

- **Root cause:**  
  `App/index.html:415` — `addLine("Late checkout", fmt(ADDON_PRICES.lateCheckout * c.nights));`  
  The rendering mirrors the incorrect calculation. After BUG-006 is fixed (removing `* nights` from `calculate()`), this line should also be updated to `fmt(ADDON_PRICES.lateCheckout)`.

- **Cómo verificar el fix:**  
  After BUG-006 fix: 3-night stay with late checkout → summary line reads **"Late checkout  $25.00"**, consistent with the add-on label.

- **Test que lo cubre:** `tests/ui.spec.ts:TBD`

---

## BUG-015 — Confirmation code can be shorter than 6 characters for certain Math.random() values

- **Severidad:** Low
- **Pilar:** Functionality
- **Tipo:** Logic

- **Reproducción:**
  1. This bug cannot be reliably triggered interactively due to random number generation
  2. To reproduce deterministically: in browser console after loading the app, run:
     ```javascript
     const orig = Math.random;
     Math.random = () => 0.5;  // 0.5 → base36: "0.i" → slice(2,8) → "i" (1 char)
     // Then click Book now → confirmation code would be "BN-I"
     Math.random = orig;
     ```

- **Resultado esperado:**  
  Spec §7: confirmation code in format `BN-XXXXXX` (6 alphanumeric characters after the prefix).

- **Resultado actual:**  
  For `Math.random() = 0.5`: `(0.5).toString(36)` = `"0.i"`, `.slice(2, 8)` = `"i"` → code = **"BN-I"** (1 character, not 6).  
  Other exact dyadic values (0.25 → "BN-9", 0.75 → "BN-R") also produce 1-character codes.  
  Probability is astronomically low but non-zero, and the behavior is a spec violation.

- **Root cause:**  
  `App/index.html:516` — `"BN-" + Math.random().toString(36).slice(2, 8).toUpperCase()`  
  Some floating-point values have short base-36 representations. Fix: use `.slice(2, 8).padEnd(6, '0')` or a `while (segment.length < 6)` loop to guarantee 6 characters.

- **Cómo verificar el fix:**  
  After the fix: inject `Math.random = () => 0.5` in console, book → confirmation code is `"BN-I00000"` or equivalent 6-char padded code. Alternatively, generate 10,000 codes in a loop and verify all have length 9 (`BN-` + 6 chars).

- **Test que lo cubre:** `tests/functionality.spec.ts:TBD` (F-019)
