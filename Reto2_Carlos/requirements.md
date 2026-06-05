# BookNest — Requirements Analysis

**App:** BookNest short-stay booking widget  
**Spec version:** `App/Client_Spec.md` v0.3 (2026-05-15)  
**Implementation:** `App/index.html` (~549 lines, vanilla HTML+JS)  
**Analysis date:** 2026-06-03  
**Analyst:** Carlos Brixner

---

## Section 1 — Explicit Requirements

Requirements directly stated in `Client_Spec.md`. Each distinct rule is its own row.

| ID | Requirement | Source |
|----|-------------|--------|
| REQ-001 | Three room types: Cozy Studio (sleeps 2, $95/night), Garden Suite (sleeps 3, $140/night), Family Loft (sleeps 5, $210/night) | §2 Inventory |
| REQ-002 | A guest cannot book a room for more guests than that room's maximum capacity | §2 Inventory |
| REQ-003 | The guest count selector must reflect available room capacity | §2 Inventory |
| REQ-004 | Minimum advance booking: check-in must be at least 1 day in the future (today is not a valid check-in) | §3 Booking dates |
| REQ-005 | Maximum stay: 30 nights | §3 Booking dates |
| REQ-006 | Check-out date must be strictly after check-in date | §3 Booking dates |
| REQ-007 | Same-day check-in/check-out is not supported | §3 Booking dates |
| REQ-008 | Breakfast for two add-on: $15 per night per room | §4 Add-ons |
| REQ-009 | Parking add-on: $10 per night | §4 Add-ons |
| REQ-010 | Late checkout (until 4 PM) add-on: **$25 one-time flat fee per booking** (not per night) | §4 Add-ons |
| REQ-011 | Plus membership discount: **15% off** the subtotal | §5.1 Plus Membership |
| REQ-012 | Plus status is a toggle in the header; the discount applies automatically when the toggle is active | §5.1 Plus Membership |
| REQ-013 | Promo code WEEKEND10: 10% off; valid only when check-in falls on a Friday, Saturday, or Sunday | §5.2 Promo codes |
| REQ-014 | Promo code SAVE15: 15% off; valid on any stay | §5.2 Promo codes |
| REQ-015 | Plus membership and promo codes do not stack; apply whichever yields the larger discount — never both | §5.3 Discount stacking |
| REQ-016 | Flat 12% tax applied to every booking | §6 Taxes |
| REQ-017 | Tax is calculated on the **post-discount** subtotal, not the pre-discount subtotal | §6 Taxes |
| REQ-018 | After booking, guest receives a confirmation code in format `BN-XXXXXX` | §7 Confirmation |
| REQ-019 | Free cancellation up to 48 hours before check-in — full refund | §7 Cancellation |
| REQ-020 | Cancellation after 48-hour window: 50% refund of total paid | §7 Cancellation |
| REQ-021 | One room per booking only; multi-room bookings are out of scope | §8 Out of scope |
| REQ-022 | No real payment processing | §8 Out of scope |
| REQ-023 | Desktop only; no mobile-specific layout required | §8 Out of scope |
| REQ-024 | USD currency and English language only | §8 Out of scope |

---

## Section 2 — Implicit Requirements

Behaviors a reasonable user would expect that the spec never explicitly states. Derived from QA judgment, not from the document.

| ID | Implicit Requirement | Rationale |
|----|----------------------|-----------|
| IMP-001 | The "Book now" button must be inactive until both a room and valid date range are selected | Submitting a booking with missing data is a dead-end action; should be prevented, not alerted post-click |
| IMP-002 | The check-in date input must prevent selecting today or past dates at the input level | REQ-004 states the rule; a browser `min` attribute enforces it before any validation logic runs |
| IMP-003 | The check-out date input must prevent selecting a date on or before check-in | REQ-006 and REQ-007 state the rule; input-level enforcement avoids nonsensical zero- or negative-night states |
| IMP-004 | Rooms whose maximum capacity is below the selected guest count must be visually disabled or filtered | The spec (REQ-002) blocks the booking but the user needs to understand why certain rooms are unavailable |
| IMP-005 | Invalid or unrecognized promo codes must produce a clear, visible error message | The spec defines valid codes but not the failure path; error feedback is standard e-commerce UX |
| IMP-006 | Exceeding the 30-night maximum (REQ-005) must produce a visible error and block the booking | Silent acceptance of a 60-night stay violates the business rule with no user feedback |
| IMP-007 | Confirmation codes must be unique per booking within a session | The spec defines format `BN-XXXXXX` but not uniqueness; uniqueness is implied by the purpose of a confirmation code |
| IMP-008 | After cancellation the widget must return to a usable state without requiring a page reload | Cancellation terminates a booking but should not terminate the user session |
| IMP-009 | Promo code input must be case-insensitive (`save15` should work the same as `SAVE15`) | Users commonly type codes in lowercase; requiring exact casing is an unnecessary barrier |
| IMP-010 | If WEEKEND10 is applied and the user then changes dates to non-weekend days, the coupon must be re-validated or invalidated | WEEKEND10 eligibility is date-dependent; changing dates after applying the coupon must trigger re-evaluation |
| IMP-011 | Cancelling a booking must prompt the user for confirmation before processing | Cancellation is irreversible; executing it in a single click without confirmation is a UX anti-pattern |
| IMP-012 | The guests selector should not offer values that no room can accommodate (max room capacity is 5) | Showing options 6–10 implies those guest counts can be served; they cannot |

---

## Section 3 — Missing Requirements (Open Questions)

Items the spec left unspecified that the engineering team had to decide independently.

| ID | Open Question | Risk if unresolved |
|----|---------------|-------------------|
| OQ-001 | Should the 50% cancellation refund be calculated on the total (post-tax amount paid) or the pre-tax subtotal? (Flagged in spec §Open questions #2) | Client and customer may have different expectations; current build refunds `total / 2` (post-tax) |
| OQ-002 | Should the Subtotal line include add-ons rolled up, or should add-ons be itemized separately below the room line? (Flagged in spec §Open questions #1) | Current build itemizes each add-on then shows a combined Subtotal |
| OQ-003 | Does WEEKEND10 require only that check-in is on Fri/Sat/Sun (spec §5.2), or that ALL nights of the stay fall on weekend days? These differ for a Fri–Mon stay | If the stricter all-nights interpretation is intended, the spec text must be updated |
| OQ-004 | If a user applies WEEKEND10 and then changes check-in to a weekday, should the coupon be automatically invalidated? | Without auto-invalidation, the discount persists silently on an ineligible stay |
| OQ-005 | Should coupon date-eligibility be validated at apply-time, or at book-time? (Dates may not be selected when the coupon is entered) | If validated at book-time, the user may see their discount disappear at the last step |
| OQ-006 | When both a Plus discount and a coupon are active, should the UI display both lines (one zeroed out) or only the winning discount? | Showing both can confuse users who expect only one to apply |
| OQ-007 | If check-out is set before check-in, should the system block input, display an inline error, or wait for the user to click Search/Book? | The current code produces negative pricing silently; the desired UX is unspecified |
| OQ-008 | If a user changes the guest count after selecting a room, and the new count exceeds that room's capacity, should the room be automatically deselected? | Without auto-deselection, the state holds an invalid room+guest pair that validation may or may not catch |

---

## Section 4 — Mismatch Table (Spec vs Implementation)

Every point where the spec and the code disagree. These are discrepancies requiring client decision — either document could be the source of truth.

Items marked **[Correlational]** manifest only when two or more features interact simultaneously.

| ID | Spec says | Code does | Severity | Location in code | Notes |
|----|-----------|-----------|----------|-----------------|-------|
| MM-001 | Plus membership gives **15% off** the subtotal (§5.1) | `PLUS_DISCOUNT = 0.10` — applies **10%** in all calculations | **Critical** | `index.html:291`, `calculate()` at line 350 | `PLUS_DISPLAY = "15% off"` makes the UI label match the spec, but the math uses 10%. The user sees "15% off" displayed and is charged only 10% off — silently underdiscounted |
| MM-002 | Plus and promo codes **never stack** — apply only the larger discount (§5.3) | `totalDiscount = memberDiscount + couponDiscount` — both are **summed unconditionally** | **Critical** [Correlational] | `index.html:356` | Non-stacking logic is entirely absent. A Plus member with SAVE15 receives 10%+15%=25% off instead of the spec-mandated max(15%,15%)=15%. Combined with MM-003, the tax base is also wrong |
| MM-003 | Tax is calculated on the **post-discount** subtotal (§6, with explicit formula: `12% × (subtotal − discount)`) | `tax = subtotal * TAX_RATE` — tax is applied to the **pre-discount** `subtotal` | **Critical** [Correlational] | `index.html:358` | Using the spec's own example: subtotal=$200, discount=$20 → spec tax=$21.60, code tax=$24.00 (+$2.40 overcharge). The overcharge grows with larger discounts. Because MM-002 also stacks discounts, the effective post-discount base is even further from the spec's intent |
| MM-004 | WEEKEND10 valid **only when check-in is on Fri/Sat/Sun** (§5.2) | Coupon is accepted and applied for **any date** — the weekend condition is never checked | **Critical** [Correlational] | `index.html:488–508` (applyCouponBtn handler) | `isWeekend()` is defined at line 317 but **never called anywhere**. The `weekendOnly: true` property in the COUPONS data is never read. Combined with MM-002, a Plus member can stack Plus + WEEKEND10 on any weekday |
| MM-005 | Free cancellation up to **48 hours** before check-in (§7) | Threshold is `hoursToCheckIn > 72` (72 hours) in both `renderRefundInfo()` and the cancelBtn handler | **High** | `index.html:438`, `index.html:527` | The free-cancellation window is 50% narrower than specified. A guest cancelling 50 hours before check-in receives a 50% refund instead of the full refund they are owed |
| MM-006 | Late checkout is a **one-time flat fee per booking** of $25 (§4) | `addonTotal += ADDON_PRICES.lateCheckout * nights` — charged **$25 × number of nights** | **High** | `index.html:343` | A 3-night stay is charged $75 for late checkout instead of $25. The HTML label (`$25 (one-time fee)`) is correct; the calculation silently contradicts it |
| MM-007 | Minimum 1 day advance booking; cannot book a stay starting today (§3) | **No validation** of this constraint exists — neither in the Search handler nor in the Book handler | **High** | `index.html:509–521` (bookBtn handler) | Today's date or any past date can be entered as check-in and a booking will complete without error |
| MM-008 | Check-out must be after check-in; same-day is not supported (§3) | **No validation** prevents check-out ≤ check-in; `nightsBetween()` returns 0 or a negative integer | **High** | `index.html:311–315` (`nightsBetween()`), `index.html:509–521` (bookBtn handler) | With check-out before check-in, all price lines in the summary become negative (e.g. "$-95.00"). The user can proceed to book a stay at a negative total |
| MM-009 | Guest cannot book a room for more guests than it sleeps (§2) | **No capacity check** is performed before booking; `state.guests` is stored but never compared to `room.maxGuests` | **High** | `index.html:509–521` (bookBtn handler) | The Book handler only checks that a room, check-in, and check-out are set. 10 guests can book the Cozy Studio (sleeps 2) without any error |
| MM-010 | Maximum stay: 30 nights (§3) | **No maximum-night check** exists anywhere in the code | **Medium** | No enforcement exists | A 60- or 365-night stay can be booked. Lower priority than MM-007–MM-009 since it requires unusual input |
| MM-011 | Guest selector "should reflect available room capacity" (§2); maximum room capacity is 5 | The `<select id="guests">` lists **1–10 guests**; values 6–10 have no bookable room | **Medium** | `index.html:191–201` | Selecting 6+ guests makes all rooms appear but unbookable (capacity is not enforced, per MM-009). The selector implies those guest counts are served when they are not |
| MM-012 | Late checkout add-on label reads "$25 (one-time fee)" | Summary line renders `fmt(ADDON_PRICES.lateCheckout * c.nights)` — displays `$25 × nights` in the summary | **Low** | `index.html:415` (`renderSummary()`) | Display-side consequence of MM-006. The add-on row says "one-time fee" but the summary amount is multiplied by night count — an internal contradiction on the same screen |

### Correlational interactions

The Critical mismatches amplify each other:

- **MM-001 + MM-002:** Plus discount is already 10% instead of 15% (MM-001). On top of that it stacks with coupons instead of competing (MM-002). A Plus member with SAVE15 gets 25% off when the spec requires 15%.
- **MM-002 + MM-003:** Because both discounts stack (MM-002), the effective post-discount base the spec expects is much larger than what the code uses. Tax is then charged on the full pre-discount subtotal (MM-003), compounding the overcharge.
- **MM-004 + MM-002:** WEEKEND10 applies on any day (MM-004) and also stacks with Plus (MM-002). A Plus member can receive Plus + WEEKEND10 on a Wednesday — 20% combined with no date check of any kind.

---

## Summary

| Category | Count |
|----------|-------|
| Explicit requirements (REQ) | 24 |
| Implicit requirements (IMP) | 12 |
| Open questions (OQ) | 8 |
| Spec-vs-code mismatches (MM) | 12 |
| — Critical | 4 |
| — High | 5 |
| — Medium | 2 |
| — Low | 1 |

**Production readiness signal:** Four Critical mismatches — including broken discount stacking, wrong tax base, wrong Plus discount rate, and a completely unenforced promo code condition — make this app **not production-ready**. Full assessment in `qa-summary.md`.
