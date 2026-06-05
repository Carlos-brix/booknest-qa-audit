import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

function dateStr(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

/** Logs violations in a readable format for debugging axe failures. */
function logViolations(violations: import('@axe-core/playwright').AxeResults['violations']) {
  if (violations.length === 0) return;
  console.log('\n=== Accessibility violations ===');
  violations.forEach(v => {
    console.log(`[${(v.impact ?? 'unknown').toUpperCase()}] ${v.id}: ${v.description}`);
    v.nodes.slice(0, 2).forEach(n => console.log(`  → ${n.html.slice(0, 100)}`));
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// A-001 — No critical violations on page load
// ─────────────────────────────────────────────────────────────────────────────

test('A-001: No critical a11y violations on page load', async ({ page }) => {
  // Fails if: any axe 'critical' violation is introduced (e.g. missing form role,
  // duplicate IDs, or missing landmark regions at WCAG 2A/2AA level)
  await page.goto('/');

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();

  const critical = results.violations.filter(v => v.impact === 'critical');
  logViolations(critical);
  expect(critical).toHaveLength(0);
});

// ─────────────────────────────────────────────────────────────────────────────
// A-002 — No critical violations in post-search state
// ─────────────────────────────────────────────────────────────────────────────

test('A-002: No critical a11y violations after room search', async ({ page }) => {
  // Fails if: renderRooms() introduces dynamically-generated elements with critical
  // a11y violations (e.g. interactive elements without accessible names)
  await page.goto('/');
  await page.getByTestId('check-in').fill(dateStr(2));
  await page.getByTestId('check-out').fill(dateStr(4));
  await page.getByTestId('search-btn').click();
  await page.getByTestId('select-cozy').click();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();

  const critical = results.violations.filter(v => v.impact === 'critical');
  logViolations(critical);
  expect(critical).toHaveLength(0);
});

// ─────────────────────────────────────────────────────────────────────────────
// A-003 — No critical violations in post-booking state
// ─────────────────────────────────────────────────────────────────────────────

test('A-003: No critical a11y violations after booking confirmation', async ({ page }) => {
  // Fails if: confirmation code element or cancel section introduces critical violations
  await page.goto('/');
  await page.getByTestId('check-in').fill(dateStr(2));
  await page.getByTestId('check-out').fill(dateStr(4));
  await page.getByTestId('search-btn').click();
  await page.getByTestId('select-cozy').click();
  await page.getByTestId('book-btn').click();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();

  const critical = results.violations.filter(v => v.impact === 'critical');
  logViolations(critical);
  expect(critical).toHaveLength(0);
});

// ─────────────────────────────────────────────────────────────────────────────
// A-004 — All primary inputs have accessible labels
// ─────────────────────────────────────────────────────────────────────────────

test('A-004: Check-in, Check-out, and Guests inputs have associated accessible labels', async ({ page }) => {
  // Fails if: the for/id association between labels and inputs is broken
  await page.goto('/');
  await expect(page.getByLabel('Check-in')).toBeVisible();
  await expect(page.getByLabel('Check-out')).toBeVisible();
  await expect(page.getByLabel('Guests')).toBeVisible();

  // Labels are functional — filling via label resolves to the correct input
  await page.getByLabel('Check-in').fill(dateStr(2));
  await expect(page.getByLabel('Check-in')).toHaveValue(dateStr(2));
});

// ─────────────────────────────────────────────────────────────────────────────
// A-005 — Coupon status is visible and readable by screen readers
// ─────────────────────────────────────────────────────────────────────────────

test('A-005: Coupon status element is visible with text after applying a coupon', async ({ page }) => {
  // Fails if: the status element remains empty/hidden after a coupon is applied
  // Note (manual): the element lacks aria-live; screen reader announcement
  // requires a human test with VoiceOver/NVDA (documented in accessibility audit)
  await page.goto('/');
  await page.getByTestId('coupon-input').fill('SAVE15');
  await page.getByTestId('apply-coupon').click();

  const status = page.getByTestId('coupon-status');
  await expect(status).toBeVisible();
  await expect(status).toContainText('Applied');
  await expect(status).toContainText('15% off');
});

// ─────────────────────────────────────────────────────────────────────────────
// A-006 — Primary buttons are keyboard-activatable
// ─────────────────────────────────────────────────────────────────────────────

test('A-006: Search and Apply buttons respond to keyboard Enter activation', async ({ page }) => {
  // Fails if: buttons lose their <button> role or tabIndex becomes -1
  await page.goto('/');
  await page.getByTestId('check-in').fill(dateStr(2));
  await page.getByTestId('check-out').fill(dateStr(4));

  // Keyboard-activate Search
  await page.getByTestId('search-btn').focus();
  await page.keyboard.press('Enter');

  // Room list should be rendered (keyboard-activated search)
  await page.getByTestId('select-cozy').click();

  // Keyboard-activate Apply coupon
  await page.getByTestId('coupon-input').fill('SAVE15');
  await page.getByTestId('apply-coupon').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('coupon-status')).toHaveClass(/ok/);
});

// ─────────────────────────────────────────────────────────────────────────────
// A-007 — Full violations report (diagnostic, always passes)
// ─────────────────────────────────────────────────────────────────────────────

test('A-007: Full a11y audit report for all violation levels', async ({ page }) => {
  // This test always passes — it is a diagnostic tool.
  // Run with `--reporter=list` and read the console output for the full breakdown.
  await page.goto('/');
  await page.getByTestId('check-in').fill(dateStr(2));
  await page.getByTestId('check-out').fill(dateStr(4));
  await page.getByTestId('search-btn').click();
  await page.getByTestId('select-cozy').click();
  await page.getByTestId('coupon-input').fill('SAVE15');
  await page.getByTestId('apply-coupon').click();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();

  if (results.violations.length > 0) {
    console.log('\n=== Full Axe Violations Report ===');
    results.violations.forEach(v => {
      console.log(`[${(v.impact ?? 'unknown').toUpperCase()}] ${v.id}: ${v.description}`);
      v.nodes.forEach(n => console.log(`  → ${n.html.slice(0, 100)}`));
    });
  }

  const bySeverity = (impact: string) =>
    results.violations.filter(v => v.impact === impact).length;

  console.log('\n=== Violation summary ===');
  console.log(`  Critical: ${bySeverity('critical')}`);
  console.log(`  Serious:  ${bySeverity('serious')}`);
  console.log(`  Moderate: ${bySeverity('moderate')}`);
  console.log(`  Minor:    ${bySeverity('minor')}`);
  console.log(`  Total:    ${results.violations.length}`);

  // Always passes — violations are surfaced above for manual review
  expect(true).toBe(true);
});
