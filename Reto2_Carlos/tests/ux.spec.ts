import { test, expect, Page } from '@playwright/test';

function dateStr(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

// ─────────────────────────────────────────────────────────────────────────────
// Real-time summary updates
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Real-time summary updates', () => {

  test('U-001: Summary shows room name and night count when room is selected', async ({ page }) => {
    // Fails if: renderSummary() is not triggered after selectRoom click
    await page.goto('/');
    await page.getByTestId('check-in').fill(dateStr(1));
    await page.getByTestId('check-out').fill(dateStr(3));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();

    await expect(page.getByText('Cozy Studio × 2 nights')).toBeVisible();
    // Subtotal line should reflect the room price
    await expect(page.locator('.summary-line.bold')).toContainText('$190.00');
  });

  test('U-002: Summary updates when dates are changed after room is selected', async ({ page }) => {
    // Fails if: date change listener does not call renderSummary()
    await page.goto('/');
    await page.getByTestId('check-in').fill(dateStr(1));
    await page.getByTestId('check-out').fill(dateStr(3)); // 2 nights
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await expect(page.getByText('Cozy Studio × 2 nights')).toBeVisible();

    // Extend to 3 nights
    await page.getByTestId('check-out').fill(dateStr(4));
    await page.getByTestId('search-btn').click();
    await expect(page.getByText('Cozy Studio × 3 nights')).toBeVisible();
  });

  test('U-003: Summary updates when an add-on is toggled on and off', async ({ page }) => {
    // Fails if: add-on checkbox change listener does not call renderSummary()
    await page.goto('/');
    await page.getByTestId('check-in').fill(dateStr(1));
    await page.getByTestId('check-out').fill(dateStr(3));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();

    // Toggle breakfast on → line appears
    await page.getByTestId('addon-breakfast').check();
    await expect(page.locator('#summaryLines').getByText('Breakfast')).toBeVisible();

    // Toggle off → line disappears
    await page.getByTestId('addon-breakfast').uncheck();
    await expect(page.locator('#summaryLines').getByText('Breakfast')).not.toBeVisible();
  });

  test('U-004: Empty summary state shown before dates and room are selected', async ({ page }) => {
    // Fails if: empty-state message is never rendered on load
    await page.goto('/');
    await expect(page.getByText('Pick dates and a room to see your total')).toBeVisible();
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// Coupon feedback
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Coupon feedback', () => {

  test('U-005: Valid coupon SAVE15 shows success status with description', async ({ page }) => {
    // Fails if: valid code shows error or status element stays hidden
    await page.goto('/');
    await page.getByTestId('coupon-input').fill('SAVE15');
    await page.getByTestId('apply-coupon').click();
    const status = page.getByTestId('coupon-status');
    await expect(status).toBeVisible();
    await expect(status).toHaveClass(/ok/);
    await expect(status).toContainText('Applied');
    await expect(status).toContainText('15% off');
  });

  test('U-006: Invalid coupon shows error status with "Invalid promo code" message', async ({ page }) => {
    // Fails if: invalid code is accepted or error message text changes
    await page.goto('/');
    await page.getByTestId('coupon-input').fill('FAKEPROMO');
    await page.getByTestId('apply-coupon').click();
    const status = page.getByTestId('coupon-status');
    await expect(status).toBeVisible();
    await expect(status).toHaveClass(/err/);
    await expect(status).toContainText('Invalid promo code');
  });

  test('U-007: Clearing coupon input and clicking Apply resets the status', async ({ page }) => {
    // Fails if: applying an empty code leaves a stale status message
    await page.goto('/');
    await page.getByTestId('coupon-input').fill('SAVE15');
    await page.getByTestId('apply-coupon').click();
    await expect(page.getByTestId('coupon-status')).toHaveClass(/ok/);

    // Clear the input and reapply
    await page.getByTestId('coupon-input').fill('');
    await page.getByTestId('apply-coupon').click();
    await expect(page.getByTestId('coupon-status')).not.toHaveClass(/ok/);
    await expect(page.getByTestId('coupon-status')).not.toHaveClass(/err/);
  });

  test('U-008: Coupon input is case-insensitive (save15 = SAVE15)', async ({ page }) => {
    // Fails if: the .toUpperCase() normalization is removed from the coupon handler
    await page.goto('/');
    await page.getByTestId('coupon-input').fill('save15');
    await page.getByTestId('apply-coupon').click();
    await expect(page.getByTestId('coupon-status')).toHaveClass(/ok/);
    await expect(page.getByTestId('coupon-status')).toContainText('Applied');
  });

});

// ─────────────────────────────────────────────────────────────────────────────
// Booking flow
// ─────────────────────────────────────────────────────────────────────────────

test.describe('Booking flow', () => {

  test('U-009: Book without room — error shown, confirmation not visible', async ({ page }) => {
    // Fails if: bookBtn does not guard against missing room selection
    await page.goto('/');
    page.on('dialog', d => d.accept());
    await page.getByTestId('check-in').fill(dateStr(1));
    await page.getByTestId('check-out').fill(dateStr(3));
    await page.getByTestId('book-btn').click();
    await expect(page.getByTestId('confirmation')).not.toBeVisible();
  });

  test('U-010: Book with all fields filled — confirmation shows BN-XXXXXX code', async ({ page }) => {
    // Fails if: confirmation element does not become visible or code is malformed
    await page.goto('/');
    await page.getByTestId('check-in').fill(dateStr(2));
    await page.getByTestId('check-out').fill(dateStr(4));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('book-btn').click();
    await expect(page.getByTestId('confirmation')).toBeVisible();
    const text = await page.getByTestId('confirmation').textContent();
    expect(text).toMatch(/BN-[A-Z0-9]+/);
  });

  test('U-011: After cancellation — confirmation hidden, widget usable for new booking', async ({ page }) => {
    // Fails if: cancelBtn does not hide the confirmation and cancel sections
    await page.goto('/');
    await page.getByTestId('check-in').fill(dateStr(3));
    await page.getByTestId('check-out').fill(dateStr(5));
    await page.getByTestId('search-btn').click();
    await page.getByTestId('select-cozy').click();
    await page.getByTestId('book-btn').click();
    await expect(page.getByTestId('confirmation')).toBeVisible();

    page.once('dialog', d => d.accept());
    await page.getByTestId('cancel-btn').click();

    await expect(page.getByTestId('confirmation')).not.toBeVisible();
    await expect(page.getByTestId('cancel-btn')).not.toBeVisible();
    await expect(page.getByTestId('book-btn')).toBeVisible();
  });

});
