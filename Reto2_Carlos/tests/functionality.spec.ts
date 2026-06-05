import { test, expect, Page } from '@playwright/test';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** YYYY-MM-DD that is `n` days from today. */
function dateStr(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

/** Next Fri/Sat/Sun starting from tomorrow. */
function nextWeekendCheckin(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  while (![5, 6, 0].includes(d.getDay())) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Next Mon–Thu starting from tomorrow (strictly not a weekend for WEEKEND10). */
function nextWeekdayCheckin(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  while ([5, 6, 0].includes(d.getDay())) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Returns YYYY-MM-DD that is `n` days after `base`. */
function addDays(base: string, n: number): string {
  const d = new Date(base + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Reads the "Total" dollar amount from the booking summary. */
async function getTotal(page: Page): Promise<number> {
  const text = await page.locator('.summary-line.total span:last-child').textContent();
  return parseFloat(text!.replace('$', ''));
}

/** Reads the "Tax (12%)" amount from the booking summary. */
async function getTax(page: Page): Promise<number> {
  const row = page.locator('.summary-line').filter({ hasText: 'Tax (12%)' });
  const text = await row.locator('span:last-child').textContent();
  return parseFloat(text!.replace('$', ''));
}

/** Full booking setup helper: navigate, fill dates, click search, select room. */
async function setup(
  page: Page,
  checkInDays: number,
  checkOutDays: number,
  roomId: 'cozy' | 'garden' | 'family'
) {
  await page.goto('/');
  await page.getByTestId('check-in').fill(dateStr(checkInDays));
  await page.getByTestId('check-out').fill(dateStr(checkOutDays));
  await page.getByTestId('search-btn').click();
  await page.getByTestId(`select-${roomId}`).click();
}

// ─────────────────────────────────────────────────────────────────────────────
// Pricing — room subtotal
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Pricing — room subtotal', () => {

  test('F-001: Cozy Studio × 3 nights = $285 subtotal, $319.20 total', async ({ page }) => {
    // Fails if: room.price deviates from $95, nightsBetween() breaks, or TAX_RATE != 0.12
    await setup(page, 2, 5, 'cozy');
    await expect(page.getByText('Cozy Studio × 3 nights')).toBeVisible();
    const subtotalRow = page.locator('.summary-line.bold');
    await expect(subtotalRow).toContainText('$285.00');
    expect(await getTotal(page)).toBeCloseTo(319.20, 1);
  });

  test('F-002: Garden Suite × 2 nights = $280 subtotal, $313.60 total', async ({ page }) => {
    // Fails if: Garden Suite price deviates from $140/night
    await setup(page, 1, 3, 'garden');
    await expect(page.getByText('Garden Suite × 2 nights')).toBeVisible();
    expect(await getTotal(page)).toBeCloseTo(313.60, 1);
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// Pricing — add-ons
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Pricing — add-ons', () => {

  test('F-003: Breakfast $15 × 3 nights = $45 added to total', async ({ page }) => {
    // Fails if: ADDON_PRICES.breakfast != 15 or breakfast is charged as a flat fee
    await setup(page, 2, 5, 'cozy');
    await page.getByTestId('addon-breakfast').check();
    await expect(page.locator('#summaryLines').getByText('Breakfast')).toBeVisible();
    // $285 + $45 = $330 subtotal, tax $39.60, total $369.60
    expect(await getTotal(page)).toBeCloseTo(369.60, 1);
  });

  test('F-004: Parking $10 × 3 nights = $30 added to total', async ({ page }) => {
    // Fails if: ADDON_PRICES.parking != 10 or parking is a flat fee
    await setup(page, 2, 5, 'cozy');
    await page.getByTestId('addon-parking').check();
    // $285 + $30 = $315, tax $37.80, total $352.80
    expect(await getTotal(page)).toBeCloseTo(352.80, 1);
  });

  test('F-005: Late checkout is a $25 flat fee — not multiplied by night count', async ({ page }) => {
    // Fails if: lateCheckout cost = ADDON_PRICES.lateCheckout * nights (BUG-006)
    // Verified: breaks when `addonTotal += ADDON_PRICES.lateCheckout * nights`
    await setup(page, 2, 5, 'cozy'); // 3 nights
    await page.getByTestId('addon-late-checkout').check();
    // $285 room + $25 flat = $310, tax $37.20, total $347.20
    // BUG: $285 + $75 = $360, tax $43.20, total $403.20
    expect(await getTotal(page)).toBeCloseTo(347.20, 1);
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// Discounts — Plus membership
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Discounts — Plus membership', () => {

  test('F-006: Plus membership gives 15% off (not 10%)', async ({ page }) => {
    // Fails if: PLUS_DISCOUNT != 0.15 (BUG-001: currently 0.10)
    // Verified: breaks when PLUS_DISCOUNT = 0.10
    await setup(page, 1, 3, 'cozy'); // $190 subtotal
    await page.getByTestId('member-plus-toggle').check();
    // 15% of $190 = $28.50
    const discountText = await page.locator('.summary-line.discount span:last-child').textContent();
    expect(discountText).toContain('28.50');
  });

  test('F-007: Plus badge appears in header when toggle is active', async ({ page }) => {
    // Fails if: memberPlus state does not trigger the "active" class on #tierToggle
    await page.goto('/');
    await expect(page.locator('.badge')).not.toBeVisible();
    await page.getByTestId('member-plus-toggle').check();
    await expect(page.locator('.badge')).toBeVisible();
    await expect(page.locator('.badge')).toHaveText('PLUS');
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// Discounts — Promo codes
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Discounts — Promo codes', () => {

  test('F-008: SAVE15 gives 15% off any stay', async ({ page }) => {
    // Fails if: COUPONS.SAVE15.discount != 0.15
    await setup(page, 1, 3, 'cozy'); // $190
    await page.getByTestId('coupon-input').fill('SAVE15');
    await page.getByTestId('apply-coupon').click();
    await expect(page.getByTestId('coupon-status')).toHaveClass(/ok/);
    const discountText = await page.locator('.summary-line.discount span:last-child').textContent();
    expect(discountText).toContain('28.50'); // 15% × $190
  });

  test('F-009: WEEKEND10 is accepted on a weekend check-in (Fri/Sat/Sun)', async ({ page }) => {
    // Fails if: WEEKEND10 is rejected for a valid weekend check-in after bug fix
    await page.goto('/');
    const fri = nextWeekendCheckin();
    await page.getByTestId('check-in').fill(fri);
    await page.getByTestId('check-out').fill(addDays(fri, 2));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('coupon-input').fill('WEEKEND10');
    await page.getByTestId('apply-coupon').click();
    await expect(page.getByTestId('coupon-status')).toHaveClass(/ok/);
  });

  test('F-010: WEEKEND10 is rejected on a weekday check-in', async ({ page }) => {
    // Fails if: WEEKEND10 is accepted on weekdays (BUG-004: isWeekend() never called)
    // Verified: breaks when applyCouponBtn handler lacks the isWeekend() check
    await page.goto('/');
    const mon = nextWeekdayCheckin();
    await page.getByTestId('check-in').fill(mon);
    await page.getByTestId('check-out').fill(addDays(mon, 2));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('coupon-input').fill('WEEKEND10');
    await page.getByTestId('apply-coupon').click();
    await expect(page.getByTestId('coupon-status')).not.toHaveClass(/ok/);
    await expect(page.getByText('Coupon WEEKEND10')).not.toBeVisible();
  });

  test('F-011: Invalid coupon code shows error status', async ({ page }) => {
    // Fails if: invalid codes are silently accepted
    await page.goto('/');
    await page.getByTestId('coupon-input').fill('BADCODE');
    await page.getByTestId('apply-coupon').click();
    await expect(page.getByTestId('coupon-status')).toHaveClass(/err/);
    await expect(page.getByTestId('coupon-status')).toContainText('Invalid promo code');
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// Discounts — Stacking (correlational)
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Discounts — Stacking (correlational)', () => {

  test('FC-001: Plus + SAVE15 — only the larger discount applies, never both', async ({ page }) => {
    // BUG-001 + BUG-002 + BUG-003 all fire here simultaneously
    // Fails if: totalDiscount = memberDiscount + couponDiscount (stacking)
    //   OR PLUS_DISCOUNT != 0.15
    //   OR tax is calculated on the pre-discount subtotal
    // Verified: breaks when stacking code exists in calculate()
    await setup(page, 1, 3, 'cozy'); // 2 nights, $190 subtotal
    await page.getByTestId('member-plus-toggle').check();
    await page.getByTestId('coupon-input').fill('SAVE15');
    await page.getByTestId('apply-coupon').click();

    // Spec: max(Plus 15%, SAVE15 15%) = 15% → $28.50 discount once
    // Post-discount: $161.50; tax: 12% × $161.50 = $19.38; total: $180.88
    // BUG: Plus(10%) + SAVE15(15%) stacked = $47.50, tax on $190 = $22.80, total $165.30
    expect(await getTotal(page)).toBeCloseTo(180.88, 1);
  });

  test('FC-002: Plus + WEEKEND10 on a valid weekend — larger wins, no stacking', async ({ page }) => {
    // Fails if: both discounts are stacked (BUG-002) instead of max() applied
    // Verified: breaks when stacking replaces the max() comparison
    await page.goto('/');
    const fri = nextWeekendCheckin();
    await page.getByTestId('check-in').fill(fri);
    await page.getByTestId('check-out').fill(addDays(fri, 2));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click(); // $190 subtotal
    await page.getByTestId('member-plus-toggle').check();
    await page.getByTestId('coupon-input').fill('WEEKEND10');
    await page.getByTestId('apply-coupon').click();

    // Spec: Plus = 15% ($28.50), WEEKEND10 = 10% ($19) → Plus wins → $28.50 once
    // Total: $161.50 + $19.38 tax = $180.88
    // BUG: stacks 10% + 10% = $38 off, total $174.80
    expect(await getTotal(page)).toBeCloseTo(180.88, 1);
  });

  test('FC-003: WEEKEND10 applied on Fri — dates changed to weekday — coupon invalidated', async ({ page }) => {
    // Fails if: date change listener does not re-validate the active coupon (BUG-010)
    // Verified: breaks when checkIn listener lacks the weekendOnly re-validation
    await page.goto('/');
    const fri = nextWeekendCheckin();
    await page.getByTestId('check-in').fill(fri);
    await page.getByTestId('check-out').fill(addDays(fri, 2));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('coupon-input').fill('WEEKEND10');
    await page.getByTestId('apply-coupon').click();
    await expect(page.getByTestId('coupon-status')).toHaveClass(/ok/);

    // Change check-in to a weekday
    const mon = nextWeekdayCheckin();
    await page.getByTestId('check-in').fill(mon);
    await page.getByTestId('check-out').fill(addDays(mon, 2));
    await page.getByTestId('search-btn').click();

    // Discount line for WEEKEND10 must disappear
    await expect(page.getByText('Coupon WEEKEND10')).not.toBeVisible();
  });

  test('FC-004: Late checkout + 3-night stay — total fee is $25 flat, not $75', async ({ page }) => {
    // Fails if: lateCheckout is multiplied by nights (BUG-006)
    // Verified: breaks when `addonTotal += ADDON_PRICES.lateCheckout * nights`
    await setup(page, 2, 5, 'cozy'); // 3 nights, $285 room
    await page.getByTestId('addon-late-checkout').check();

    // Spec: $285 + $25 flat = $310, tax $37.20, total $347.20
    // BUG: $285 + $75 = $360, tax $43.20, total $403.20
    expect(await getTotal(page)).toBeCloseTo(347.20, 1);
    // Also assert the summary line shows $25.00, not $75.00
    const lateRow = page.locator('.summary-line').filter({ hasText: 'Late checkout' });
    const lateText = await lateRow.locator('span:last-child').textContent();
    expect(parseFloat(lateText!.replace('$', ''))).toBeCloseTo(25.00, 1);
  });

  test('FC-005: SAVE15 applied + Plus active — tax on post-discount base', async ({ page }) => {
    // Isolates BUG-003: tax must be 12% × (subtotal − discount), not 12% × subtotal
    // Fails if: tax = subtotal * TAX_RATE instead of (subtotal - totalDiscount) * TAX_RATE
    // Verified: breaks when tax line in calculate() uses pre-discount subtotal
    await setup(page, 1, 3, 'cozy'); // 2 nights, $190 subtotal
    await page.getByTestId('coupon-input').fill('SAVE15');
    await page.getByTestId('apply-coupon').click();

    // SAVE15 = 15% → $28.50 off; post-discount = $161.50
    // Spec tax: 12% × $161.50 = $19.38
    // BUG tax: 12% × $190 = $22.80
    expect(await getTax(page)).toBeCloseTo(19.38, 1);
    expect(await getTotal(page)).toBeCloseTo(180.88, 1);
  });

  test('FC-006: Booking confirmed — changing check-in does not alter the refund', async ({ page }) => {
    // Fails if: renderRefundInfo reads live state.checkIn instead of bookedCheckIn (BUG-011)
    // Verified: breaks when cancelBtn handler uses state.checkIn (not a locked copy)
    const checkInDate = new Date('2026-08-15T00:00:00');
    const twentyFourBefore = new Date(checkInDate.getTime() - 24 * 60 * 60 * 1000);

    await page.clock.setFixedTime(twentyFourBefore);
    await page.goto('/');
    await page.getByTestId('check-in').fill('2026-08-15');
    await page.getByTestId('check-out').fill('2026-08-17');
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('book-btn').click();

    await expect(page.locator('#refundInfo')).toContainText('50% refund');

    // Manipulate check-in to a far future date
    await page.getByTestId('check-in').fill('2026-09-15');
    await page.getByTestId('check-out').fill('2026-09-17');
    await page.getByTestId('search-btn').click();

    // Refund must still reflect the ORIGINAL booking window (50%)
    await expect(page.locator('#refundInfo')).toContainText('50% refund');
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// Tax calculation
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Tax calculation', () => {

  test('F-012: Tax is 12% of subtotal when no discount applies', async ({ page }) => {
    // Fails if: TAX_RATE != 0.12
    await setup(page, 1, 3, 'cozy'); // $190 subtotal
    expect(await getTax(page)).toBeCloseTo(22.80, 1); // 12% × $190
    expect(await getTotal(page)).toBeCloseTo(212.80, 1);
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// Date validation
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Date validation', () => {

  test('F-013: Booking blocked when check-in is today', async ({ page }) => {
    // Fails if: bookBtn handler lacks minimum-advance-booking validation (BUG-007)
    // Verified: breaks when the today-date check is absent from bookBtn
    await page.goto('/');
    page.on('dialog', d => d.accept());
    await page.getByTestId('check-in').fill(dateStr(0));
    await page.getByTestId('check-out').fill(dateStr(2));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('book-btn').click();
    await expect(page.getByTestId('confirmation')).not.toBeVisible();
  });

  test('F-014: Booking blocked when check-in is in the past', async ({ page }) => {
    // Fails if: past dates are not validated (BUG-007)
    await page.goto('/');
    page.on('dialog', d => d.accept());
    await page.getByTestId('check-in').fill(dateStr(-3));
    await page.getByTestId('check-out').fill(dateStr(1));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('book-btn').click();
    await expect(page.getByTestId('confirmation')).not.toBeVisible();
  });

  test('F-015: Booking blocked when check-out is on or before check-in', async ({ page }) => {
    // Fails if: same-day or inverted dates are not blocked (BUG-008)
    // Verified: breaks when bookBtn lacks the nightsBetween > 0 guard
    await page.goto('/');
    page.on('dialog', d => d.accept());
    const ci = dateStr(3);
    await page.getByTestId('check-in').fill(ci);
    await page.getByTestId('check-out').fill(ci); // same day = 0 nights
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('book-btn').click();
    await expect(page.getByTestId('confirmation')).not.toBeVisible();
  });

  test('F-016: Booking blocked when stay exceeds 30 nights', async ({ page }) => {
    // Fails if: maximum-stay validation is absent (BUG-012)
    await page.goto('/');
    page.on('dialog', d => d.accept());
    await page.getByTestId('check-in').fill(dateStr(1));
    await page.getByTestId('check-out').fill(dateStr(32)); // 31 nights
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('book-btn').click();
    await expect(page.getByTestId('confirmation')).not.toBeVisible();
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// Booking and cancellation
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Booking and cancellation', () => {

  test('F-017: Booking blocked when guest count exceeds room capacity', async ({ page }) => {
    // Fails if: guest vs capacity check is absent from bookBtn handler (BUG-009)
    // Verified: breaks when bookBtn lacks the guests > room.maxGuests check
    await page.goto('/');
    page.on('dialog', d => d.accept());
    await page.getByTestId('guests').selectOption('4'); // 4 guests
    await page.getByTestId('check-in').fill(dateStr(1));
    await page.getByTestId('check-out').fill(dateStr(3));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click(); // max 2 guests
    await page.getByTestId('book-btn').click();
    await expect(page.getByTestId('confirmation')).not.toBeVisible();
  });

  test('F-018: Successful booking shows confirmation code in BN-XXXXXX format', async ({ page }) => {
    // Fails if: code format deviates from BN-[A-Z0-9]{6}
    await setup(page, 2, 4, 'cozy');
    await page.getByTestId('book-btn').click();
    await expect(page.getByTestId('confirmation')).toBeVisible();
    const text = await page.getByTestId('confirmation').textContent();
    expect(text).toMatch(/BN-[A-Z0-9]{6}/);
  });

  test('F-019: Free cancellation at >48h before check-in yields full refund', async ({ page }) => {
    // Fails if: cancellation threshold is >72h instead of >48h (BUG-005)
    // Verified: breaks when hoursToCheckIn > 72 instead of > 48
    const checkIn = new Date('2026-08-15T00:00:00');
    const fiftyHoursBefore = new Date(checkIn.getTime() - 50 * 60 * 60 * 1000);

    await page.clock.setFixedTime(fiftyHoursBefore);
    await page.goto('/');
    await page.getByTestId('check-in').fill('2026-08-15');
    await page.getByTestId('check-out').fill('2026-08-17');
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('book-btn').click();

    // 50h > 48h (spec) → Full refund; but 50h < 72h (code) → Late cancellation
    await expect(page.locator('#refundInfo')).toContainText('Full refund');
  });

  test('F-020: Late cancellation at ≤48h before check-in yields 50% refund', async ({ page }) => {
    // Fails if: refund info shows "Full refund" for a booking within 48h of check-in
    const checkIn = new Date('2026-08-15T00:00:00');
    const twentyFourHoursBefore = new Date(checkIn.getTime() - 24 * 60 * 60 * 1000);

    await page.clock.setFixedTime(twentyFourHoursBefore);
    await page.goto('/');
    await page.getByTestId('check-in').fill('2026-08-15');
    await page.getByTestId('check-out').fill('2026-08-17');
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('book-btn').click();

    await expect(page.locator('#refundInfo')).toContainText('50% refund');
  });

});
