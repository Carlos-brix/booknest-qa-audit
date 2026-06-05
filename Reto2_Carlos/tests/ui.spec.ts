import { test, expect } from '@playwright/test';

function dateStr(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

// UI tests assert structural visual state (CSS class presence, element visibility).
// Rule: `toHaveClass(/selected/)` is acceptable here because we're asserting
// that the CSS state class is present — the mechanism of the visual state.

test('UI-001: Plus badge hidden by default; visible when Plus toggle is active', async ({ page }) => {
  // Fails if: badge element CSS is not toggled by the "active" class on #tierToggle
  await page.goto('/');
  await expect(page.locator('.badge')).not.toBeVisible();
  await page.getByTestId('member-plus-toggle').check();
  await expect(page.locator('.badge')).toBeVisible();
  await expect(page.locator('.badge')).toHaveText('PLUS');
  await page.getByTestId('member-plus-toggle').uncheck();
  await expect(page.locator('.badge')).not.toBeVisible();
});

test('UI-002: Selected room card has the "selected" CSS class', async ({ page }) => {
  // Fails if: renderRooms() stops applying the "selected" class on selected state
  await page.goto('/');
  await page.getByTestId('check-in').fill(dateStr(2));
  await page.getByTestId('check-out').fill(dateStr(4));
  await page.getByTestId('search-btn').click();

  await expect(page.getByTestId('room-garden')).not.toHaveClass(/selected/);
  await page.getByTestId('select-garden').click();
  await expect(page.getByTestId('room-garden')).toHaveClass(/selected/);
});

test('UI-003: Discount line is present in summary with a leading minus sign', async ({ page }) => {
  // Fails if: discount lines lose the "discount" class or the minus prefix
  await page.goto('/');
  await page.getByTestId('check-in').fill(dateStr(1));
  await page.getByTestId('check-out').fill(dateStr(3));
  await page.getByTestId('search-btn').click();
  await page.getByTestId('select-cozy').click();
  await page.getByTestId('coupon-input').fill('SAVE15');
  await page.getByTestId('apply-coupon').click();

  const discountLine = page.locator('.summary-line.discount');
  await expect(discountLine).toBeVisible();
  await expect(discountLine).toHaveClass(/discount/);
  const text = await discountLine.locator('span:last-child').textContent();
  expect(text).toMatch(/^−\$/); // leading minus sign
});

test('UI-004: Confirmation panel hidden before booking; visible after', async ({ page }) => {
  // Fails if: confirmation element is visible on load or fails to appear after booking
  await page.goto('/');
  await expect(page.getByTestId('confirmation')).not.toBeVisible();

  await page.getByTestId('check-in').fill(dateStr(2));
  await page.getByTestId('check-out').fill(dateStr(4));
  await page.getByTestId('search-btn').click();
  await page.getByTestId('select-cozy').click();
  await page.getByTestId('book-btn').click();
  await expect(page.getByTestId('confirmation')).toBeVisible();
});

test('UI-005: Cancel section hidden before booking; visible after', async ({ page }) => {
  // Fails if: cancel-btn is visible on load or never appears after booking
  await page.goto('/');
  await expect(page.getByTestId('cancel-btn')).not.toBeVisible();

  await page.getByTestId('check-in').fill(dateStr(2));
  await page.getByTestId('check-out').fill(dateStr(4));
  await page.getByTestId('search-btn').click();
  await page.getByTestId('select-cozy').click();
  await page.getByTestId('book-btn').click();
  await expect(page.getByTestId('cancel-btn')).toBeVisible();
});

test('UI-006: Coupon status has green background on success, red background on error', async ({ page }) => {
  // Fails if: CSS classes "ok"/"err" are removed from the coupon status element
  await page.goto('/');

  // Valid coupon → "ok" class (renders green)
  await page.getByTestId('coupon-input').fill('SAVE15');
  await page.getByTestId('apply-coupon').click();
  await expect(page.getByTestId('coupon-status')).toHaveClass(/ok/);
  await expect(page.getByTestId('coupon-status')).not.toHaveClass(/err/);

  // Invalid coupon → "err" class (renders red)
  await page.getByTestId('coupon-input').fill('WRONG');
  await page.getByTestId('apply-coupon').click();
  await expect(page.getByTestId('coupon-status')).toHaveClass(/err/);
  await expect(page.getByTestId('coupon-status')).not.toHaveClass(/ok/);
});
