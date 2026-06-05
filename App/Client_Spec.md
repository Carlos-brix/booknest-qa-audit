# BookNest — Client Specification (v0.3)

> **From:** BookNest Product Team
> **To:** QA Vendor
> **Date:** 2026-05-15
> **Status:** Working draft — not all sections finalized. We'd like QA feedback before lock.

---

## 1. Overview

BookNest is a short-stay booking widget. Guests pick dates, choose a room, optionally add services and a promo code, and book. Plus members get a discount automatically.

The app is a single HTML page (no backend). All pricing is computed client-side.

---

## 2. Inventory

We list **three room types**. Pricing is per night.

| Room | Sleeps | Price / night |
|---|---|---|
| Cozy Studio | 2 guests | $95 |
| Garden Suite | 3 guests | $140 |
| Family Loft | 5 guests | $210 |

A guest cannot book a room for more guests than the room sleeps. The number-of-guests selector should reflect available room capacity.

---

## 3. Booking dates

- **Minimum advance:** Bookings must be at least **1 day in advance**. A guest cannot book a stay that starts today.
- **Maximum stay:** 30 nights.
- **Check-out must be after check-in.** Same-day check-in/out is not supported.

---

## 4. Add-ons

| Add-on | Price | Charge frequency |
|---|---|---|
| Breakfast for two | $15 | per night, per room |
| Parking | $10 | per night |
| Late checkout (until 4 PM) | $25 | **one-time fee per booking** |

---

## 5. Discounts

### 5.1 Plus Membership

- Plus members get **15% off** the subtotal.
- Plus status is a toggle in the header. It applies automatically when active.

### 5.2 Promo codes

| Code | Discount | Conditions |
|---|---|---|
| WEEKEND10 | 10% off | Only valid when check-in is on a Friday, Saturday, or Sunday. |
| SAVE15 | 15% off | Any stay. |

### 5.3 Discount stacking

> **Important.** Plus membership and promo codes **do not stack**. When both could apply, the system applies whichever yields the larger discount — never both.

---

## 6. Taxes

A flat **12% tax** is applied. Tax is calculated on the **post-discount subtotal**, not the pre-discount subtotal.

Example: subtotal $200, discount $20, tax = 12% × ($200 − $20) = $21.60.

---

## 7. Confirmation and cancellation

After booking, the guest sees a confirmation code (format: `BN-XXXXXX`).

**Cancellation policy:**
- Free cancellation up to **48 hours before check-in** — full refund.
- After that — 50% refund of total paid.

---

## 8. Out of scope for this release

- Multi-room bookings (one room per booking only).
- Real payment processing.
- Email confirmation.
- Mobile-specific layout (desktop only).
- Internationalization — USD only, English only.

---

## Open questions for QA

1. We haven't decided if the **Subtotal** line should reflect addons separately or rolled into the room line. Please flag your preference.
2. Should the cancellation 50% refund be calculated before or after tax? We did not specify this; please verify what the current build does and call out any concern.
3. Anything else you think we should specify but haven't.

---

*This is a working draft. If you find inconsistencies between this document and the implementation, please document them as part of your QA report so we can decide which one is the source of truth.*
