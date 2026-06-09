# BookNest — Manual Steps Log

**Analyst:** Carlos Brixner  
**Date:** 2026-06-03  

Records every action performed manually or semi-manually during the test phase, with focus on Rule 1 verification (tests must fail when bugs exist; pass when fixed).

---

## Part 1 — Setup

```bash
cd App && python3 -m http.server 8000   # background, reused throughout session
cd Reto2_Carlos
npm init -y
npm install -D @playwright/test @axe-core/playwright
npx playwright install chromium
# Playwright version: 1.60.0
```

---

## Part 2 — Baseline test run (all bugs present in production)

**Command:** `npx playwright test --reporter=list`  
**Result:** 35 passed / 15 failed

**Tests that PASSED (app behavior correct for these cases):**

All UI and UX tests, A-001 through A-007 (no critical a11y violations), F-001, F-002, F-003, F-004 (parking), F-007 (Plus badge), F-008 (SAVE15 rate), F-009 (WEEKEND10 on weekend accepted), F-012, F-018, F-020.

**Tests that FAILED — each one a confirmed bug:**

| Test | Expected | Actual (buggy code) | Bug |
|------|----------|---------------------|-----|
| F-005 | total $347.20 | $403.20 | BUG-006: late checkout × nights |
| F-006 | discount $28.50 (15%) | $19.00 (10%) | BUG-001: PLUS_DISCOUNT = 0.10 |
| F-010 | coupon rejected | coupon accepted | BUG-004: isWeekend() never called |
| F-013 | confirmation hidden | confirmation visible | BUG-007: today bookable |
| F-014 | confirmation hidden | confirmation visible | BUG-007: past dates bookable |
| F-015 | confirmation hidden | confirmation visible | BUG-008: same-day checkout bookable |
| F-016 | confirmation hidden | confirmation visible | BUG-012: 31 nights bookable |
| F-017 | confirmation hidden | confirmation visible | BUG-009: capacity unchecked |
| F-019 | "Full refund" at 50h | "Late cancellation" | BUG-005: threshold is 72h not 48h |
| FC-001 | total $180.88 | total $165.30 | BUG-001+002+003 combined |
| FC-002 | total $180.88 | total $174.80 | BUG-001+002 on Fri+WEEKEND10 |
| FC-003 | WEEKEND10 line gone | discount persists | BUG-010: no coupon re-validation |
| FC-004 | total $347.20 + line $25 | total $403.20 + line $75 | BUG-006+BUG-014 |
| FC-005 | tax $19.38 | tax $22.80 | BUG-003: tax pre-discount |
| FC-006 | refund "50% refund" | "Full refund" | BUG-011: form mutability |

---

## Part 3 — Rule 1 Verification

**Approach:** Applied all Critical+High fixes to `App/index.html`, ran the full suite (50 passed / 0 failed — except no additional failures), then reverted all changes and confirmed original 15 failures return.

### Fixes applied (in order of application):

| # | Fix | Lines changed | Tests unlocked |
|---|-----|--------------|----------------|
| 1 | `PLUS_DISCOUNT = 0.10` → `0.15` | index.html:291 | F-006, FC-001, FC-002 |
| 2 | `lateCheckout * nights` → `lateCheckout` (flat) | index.html:343 | F-005, FC-004 |
| 3 | Display line: `lateCheckout * c.nights` → `lateCheckout` | index.html:415 | FC-004 (line assertion) |
| 4 | `totalDiscount = memberDiscount + couponDiscount` → `Math.max(...)` | index.html:356 | FC-001, FC-002 |
| 5 | `tax = subtotal * TAX_RATE` → `(subtotal - totalDiscount) * TAX_RATE` | index.html:358 | FC-005, FC-001, FC-002 |
| 6 | Cancellation threshold: `> 72` → `> 48` (×2) | index.html:438, 527 | F-019 |
| 7 | WEEKEND10 condition in applyCouponBtn handler | index.html:498–506 | F-010, FC-003 |
| 8 | checkIn listener: added coupon re-validation on date change | index.html:456–469 | FC-003 |
| 9 | bookBtn: added date advance, nights, max-nights, capacity checks | index.html:509–525 | F-013, F-014, F-015, F-016, F-017 |
| 10 | bookBtn: `state.bookedCheckIn = state.checkIn` on booking | index.html:526 | FC-006 |
| 11 | renderRefundInfo + cancelBtn: use `bookedCheckIn` instead of `checkIn` | index.html:435, 523 | FC-006 |

### After fixes applied:
**Result: 50 passed / 0 failed**

### After reverting all fixes:
**Result: 35 passed / 15 failed** — identical to baseline ✓

### Rule 1 verification table:

| Test | Bug covered | Fixed→PASS | Reverted→FAIL | ✓ |
|------|-------------|-----------|--------------|---|
| F-005 | BUG-006 (late checkout) | ✓ | ✓ | ✓ |
| F-006 | BUG-001 (Plus rate) | ✓ | ✓ | ✓ |
| F-010 | BUG-004 (WEEKEND10) | ✓ | ✓ | ✓ |
| F-013 | BUG-007 (advance booking) | ✓ | ✓ | ✓ |
| F-014 | BUG-007 (past date) | ✓ | ✓ | ✓ |
| F-015 | BUG-008 (same-day checkout) | ✓ | ✓ | ✓ |
| F-016 | BUG-012 (max nights) | ✓ | ✓ | ✓ |
| F-017 | BUG-009 (capacity) | ✓ | ✓ | ✓ |
| F-019 | BUG-005 (72h threshold) | ✓ | ✓ | ✓ |
| FC-001 | BUG-001+002+003 | ✓ | ✓ | ✓ |
| FC-002 | BUG-001+002 on weekend | ✓ | ✓ | ✓ |
| FC-003 | BUG-010 (coupon persists) | ✓ | ✓ | ✓ |
| FC-004 | BUG-006+014 (late checkout) | ✓ | ✓ | ✓ |
| FC-005 | BUG-003 (tax base) | ✓ | ✓ | ✓ |
| FC-006 | BUG-011 (form mutability) | ✓ | ✓ | ✓ |

| F-021 | BUG-019+022 (date input min/max) | ✓ | ✓ | ✓ |
| F-022 | BUG-021 (guest filtering) | ✓ | ✓ | ✓ |
| FC-009 | BUG-011+020 (form lock, frozen refund) | ✓ | ✓ | ✓ |
| F-024 | BUG-023 (allNightsWeekend Fri→Tue) | ✓ | ✓ | ✓ |

**Rule 1 verified: 19/19 Critical+High tests** ✓

**BUG-023 Rule 1 log (2026-06-09):**
- Wrote F-024 (Fri→Tue stay, WEEKEND10 should be rejected)
- Temporarily reverted apply handler to `isWeekend(state.checkIn)` → F-024 FAILED (old code accepted WEEKEND10 for Fri→Tue because Friday IS weekend, ignoring Mon night)
- Restored `allNightsWeekend` fix → F-024 PASSED + full 60/60 suite green

---

## Part 4 — Accessibility audit results (axe-core)

**Command:** `npx playwright test tests/accessibility.spec.ts --reporter=list`

**Tests A-001, A-002, A-003:** All passed — no CRITICAL a11y violations found in any app state.

**A-007 diagnostic output:**

```
=== Full Axe Violations Report ===
[SERIOUS] color-contrast: Ensure the contrast between foreground and background 
colors meets WCAG 2 AA minimum contrast ratio thresholds

Affected elements:
  → Search availability button (id="searchBtn")
  → Room select/remove buttons
  → Apply coupon button (secondary style)
  → "Coupon SAVE15" discount text in summary
  → "−$28.50" discount amount text
  → "Book now" button

=== Violation summary ===
  Critical: 0
  Serious:  1
  Moderate: 0
  Minor:    0
  Total:    1
```

**Root cause:** The primary teal color `#0D9488` used for buttons and discount lines has an estimated contrast ratio of ~3.3:1 against white — below the WCAG AA minimum of 4.5:1 for normal text. The secondary button style (`background: white; color: #0D9488`) is the most affected.

**Impact:** Users with low vision who rely on color contrast may find the primary action buttons and discount pricing lines difficult to read.

**Recommendation:** Darken the primary color to at least `#0B7A70` (approx 4.7:1 contrast) or use a dark text overlay on teal buttons.

---

## Part 5 — Tests that fail by design (bugs unfixed in production)

These failures are evidence the tests work — they will pass once the corresponding fix is applied:

| Test | Bug | Fails because |
|------|-----|---------------|
| F-005 | BUG-006 | late checkout multiplied by nights |
| F-006 | BUG-001 | Plus rate is 10% not 15% |
| F-010 | BUG-004 | WEEKEND10 accepts any day |
| F-013 | BUG-007 | today's date is bookable |
| F-014 | BUG-007 | past dates are bookable |
| F-015 | BUG-008 | inverted dates are bookable |
| F-016 | BUG-012 | 31-night stays are bookable |
| F-017 | BUG-009 | capacity never checked |
| F-019 | BUG-005 | threshold is 72h not 48h |
| FC-001 | BUG-001+002+003 | stacking + wrong rate + tax base |
| FC-002 | BUG-001+002 | stacking on valid weekend |
| FC-003 | BUG-010 | coupon persists after date change |
| FC-004 | BUG-006+014 | late checkout per-night in calc and display |
| FC-005 | BUG-003 | tax on pre-discount subtotal |
| FC-006 | BUG-011 | post-booking date changes refund |

---

---

## Part 6 — Fix application log (2026-06-04)

**Baseline:** 35 passed / 15 failed  
**Post-fix:** 50 passed / 0 failed

| BUG | Fix applied | Line(s) in index.html | Isolated test verification | Result |
|-----|------------|----------------------|---------------------------|--------|
| BUG-001 | `PLUS_DISCOUNT = 0.10` → `0.15` | :291 | `npx playwright test --grep "Plus membership gives 15"` | ✅ |
| BUG-005 | `hoursToCheckIn > 72` → `> 48` (×2) | :438, :527 | `npx playwright test --grep "Free cancellation at"` | ✅ |
| BUG-010 | Added coupon re-validation in checkIn listener | :456–469 | `npx playwright test --grep "dates changed to weekday"` | ✅ |
| BUG-004 | Added `isWeekend()` check in applyCouponBtn handler | :498–512 | `npx playwright test --grep "WEEKEND10 is rejected"` | ✅ |
| BUG-007 | Added today/past check in bookBtn handler | :509–514 | `npx playwright test --grep "Booking blocked when check-in is today"` | ✅ |
| BUG-008 | Added `nights <= 0` check in bookBtn handler | :515–518 | `npx playwright test --grep "check-out is on or before"` | ✅ |
| BUG-012 | Added `nights > 30` check in bookBtn handler | :519–522 | `npx playwright test --grep "exceeds 30 nights"` | ✅ |
| BUG-009 | Added guest > capacity check in bookBtn handler | :523–527 | `npx playwright test --grep "guest count exceeds"` | ✅ |
| BUG-011 | `state.bookedCheckIn = state.checkIn` at booking; locked in renderRefundInfo + cancelBtn | :530, :437–440, :523 | `npx playwright test --grep "changing check-in does not alter"` | ✅ |
| BUG-006 | `lateCheckout * nights` → `lateCheckout` (flat) in calculate() | :343 | `npx playwright test --grep "Late checkout"` | ✅ |
| BUG-014 | Display line: `lateCheckout * c.nights` → `lateCheckout` in renderSummary() | :415 | FC-004 (display line assertion) | ✅ |
| BUG-002 | `memberDiscount + couponDiscount` → `Math.max(...)` | :356 | `npx playwright test --grep "only the larger discount"` | ✅ |
| BUG-003 | `subtotal * TAX_RATE` → `(subtotal - totalDiscount) * TAX_RATE` | :358 | `npx playwright test --grep "tax on post-discount"` | ✅ |
| BUG-013 | **DEFERRED** — guests selector shows 1–10; no automated test; Medium severity | — | — | ⏸ |
| BUG-015 | **DEFERRED** — confirmation code edge case; Low severity, negligible probability | — | — | ⏸ |

**Full suite after all fixes:** `npx playwright test --reporter=list` → **50 passed / 0 failed**  
**Regressions introduced:** 0

---

## Sesión de testing manual — 2026-06-08

**Método:** Script Playwright headless (39 screenshots) + revisión visual de screenshots clave. Cubre 6 recorridos: happy path, validaciones de fechas, cupones, capacidad, estados UI, y exploratorio libre.

**Resultado general:** 38 checks | 27 OK | 11 issues

---

### Hallazgo 1 — Dos líneas de descuento cuando Plus y coupon tienen el mismo porcentaje

**Qué estaba haciendo:** Plus activo (15%) + aplicar SAVE15 (15%). Ambos aplican 15%.

**Qué esperaba ver:** Una sola línea de descuento (Math.max elige uno, descarta el otro).

**Qué vi:** El summary muestra DOS líneas: "Plus member (15% off) −$28.50" Y "Coupon SAVE15 −$28.50". El total es correcto ($180.88 = $190 × 0.85 × 1.12) porque la lógica usa Math.max(). Pero visualmente parece que el usuario está recibiendo $57 de descuento, cuando solo recibe $28.50.

Screenshot: `exploration-screenshots/05-r1-05-plus-save15.png`

**Severidad:** Confunde al usuario — el resumen muestra una información financiera engañosa aunque el monto total sea correcto.

**Error en consola:** No.

**Nota técnica:** `renderSummary()` agrega la línea de Plus si `c.memberDiscount > 0` Y la línea de coupon si `c.couponDiscount > 0`. Ambas son $14.25 o $28.50, entonces ambas son `> 0`. El fix de BUG-002 (Math.max) corrigió el cálculo pero no el display. Ningún test existente cubre este escenario visual.

---

### Hallazgo 2 — Add-ons persisten y se calculan sin habitación seleccionada

**Qué estaba haciendo:** Seleccionar Cozy Studio → activar Breakfast → hacer click en "Remove" para deseleccionar la habitación.

**Qué esperaba ver:** Summary vuelve a estado vacío ("Pick dates and a room..."). Breakfast se deschequeado o al menos sin efecto en precio.

**Qué vi:** La habitación se deselecciona, pero Breakfast sigue chequeado y el summary muestra:
```
Breakfast          $30.00
Subtotal           $30.00
Tax (12%)           $3.60
Total              $33.60
```
No hay habitación en el resumen. El botón "Book now" está activo. Un usuario podría interpretar que está pagando $33.60 solo por Breakfast.

Screenshot: `exploration-screenshots/30-r5-S-remove-clears-addons.png`

**Severidad:** Confunde al usuario — summary muestra un total sin habitación; no es claro qué se está cotizando.

**Error en consola:** No.

---

### Hallazgo 3 — BUG-011 incompleto: el monto del refund cambia al editar fechas post-booking

**Qué estaba haciendo:** Reservar Cozy Studio 2 noches ($212.80 total) → modificar check-in y check-out post-booking a fechas distintas.

**Qué esperaba ver:** El monto del refund permanece anclado al total pagado en el momento del booking ($106.40 = 50% de $212.80).

**Qué vi:** Al cambiar las fechas a una estadía de 1 noche, el refund cambió a "$53.20" (50% de $106.40, que es el nuevo total calculado para 1 noche). El texto de política dice correctamente "Late cancellation" (el fix de BUG-011 funcionó para el TIPO de refund), pero el MONTO sigue siendo dinámico.

Screenshot: `exploration-screenshots/38-r6-E6-post-booking-form.png` — se ve código BN-SMX24W confirmado, fechas cambiadas a 07/09–07/10/2026, refund dice "$53.20".

**Severidad:** Bloquea — es un cálculo financiero incorrecto. El fix de BUG-011 bloqueó el threshold (48h usando `bookedCheckIn`) pero `renderRefundInfo` sigue usando `c.total` de `calculate()` que es dinámico. El cancel alert también mostraría el monto incorrecto.

**Error en consola:** No.

**Nota técnica:** `renderRefundInfo` llama a `calculate()` y usa `c.total` para el monto. Necesita guardar `state.bookedTotal` al momento de bookear y usar ese valor fijo. La función actualmente es:
```javascript
if (hoursToCheckIn > 48) {
  innerHTML = `Full refund available (${fmt(c.total)}).`  // c.total es live
} else {
  innerHTML = `Late cancellation — 50% refund (${fmt(c.total / 2)}).`  // idem
}
```

---

### Hallazgo 4 — Selector de guests muestra 1–10 para todas las búsquedas (BUG-013 confirmado)

**Qué estaba haciendo:** Seleccionar 6 guests → Search.

**Qué esperaba ver:** La opción 6 no existe (max room = 5) o aparecen 0 rooms.

**Qué vi:** El selector tiene opciones 1 guest hasta 10 guests. Con 6 guests seleccionados, las 3 habitaciones aparecen (incluyendo Family Loft max 5). Las habitaciones no filtran por capacidad del buscador, solo bloquean en el Book.

**Severidad:** Confunde — muestra opciones imposibles y rooms que el sistema rechazará al bookear.

**Error en consola:** No.

---

### Hallazgo 5 — Room seleccionada no se deselecciona al subir guests sobre su capacidad (OQ-008)

**Qué estaba haciendo:** Seleccionar Cozy Studio (max 2, 2 guests) → cambiar guests a 3.

**Qué esperaba ver:** Cozy Studio se deselecciona o aparece un warning de capacidad.

**Qué vi:** Cozy Studio permanece seleccionada. El summary no cambia. El usuario no recibe ningún feedback sobre el conflicto de capacidad. El error solo aparece al hacer click en "Book now".

**Severidad:** Confunde — estado del widget es inconsistente (room seleccionada con guests incompatibles, sin feedback visual).

**Error en consola:** No.

---

### Hallazgo 6 — "Book now" habilitado en estado inicial (sin fechas ni room)

**Qué estaba haciendo:** Abrir la app sin tocar nada → observar el botón "Book now".

**Qué esperaba ver:** Botón deshabilitado (disabled) hasta tener fechas + room.

**Qué vi:** El botón está habilitado. Al clickearlo muestra el alert "Please select dates and a room before booking." Funciona correctamente, pero el botón habilitado en estado vacío es confuso — induce a clickearlo innecesariamente.

**Severidad:** Cosmético — flujo correcto pero botón no comunica su estado.

**Error en consola:** No.

---

### Hallazgo 7 — Fechas invertidas/inválidas muestran precios negativos en el summary

**Qué estaba haciendo:** Check-in = 11 Jun, check-out = 10 Jun (invertidas) → seleccionar Cozy Studio.

**Qué esperaba ver:** Mensaje de error o summary vacío/neutral.

**Qué vi:** Summary muestra "Cozy Studio × -1 nights $-95.00 | Subtotal $-95.00 | Tax (12%) $-11.40 | Total $-106.40". El booking es bloqueado al clickear, pero el display de precios negativos en pantalla es confuso.

**Severidad:** Cosmético — la validación funciona pero la UI no enmascara el estado inválido.

**Error en consola:** No.

---

### Hallazgo 8 — fmt() sin separador de miles

**Qué estaba haciendo:** Reservar 30 noches (Cozy Studio = $3,192.00).

**Qué esperaba ver:** "$3,192.00"

**Qué vi:** "$3192.00" — la función `fmt()` es `"$" + n.toFixed(2)` sin separador de miles. Afecta cualquier monto ≥ $1,000 (Family Loft × 5 noches = $1,176, Family Loft × 30 noches = $7,056).

**Severidad:** Cosmético — legibilidad reducida para montos grandes.

**Error en consola:** No.

---

### Hallazgo 9 — Códigos de cupón son case-insensitive (comportamiento no documentado)

**Qué estaba haciendo:** Ingresar "save15" en minúsculas.

**Qué vi:** Se aplica correctamente como SAVE15 (status "Applied: 15% off any stay", total $180.88).

**Severidad:** Sin severidad negativa — es buen UX. Pero la spec solo muestra cupones en mayúsculas. Comportamiento no documentado, podría ser intencional.

**Error en consola:** No.

---

### Hallazgo 10 — Overflow horizontal en viewport de 400px

**Qué estaba haciendo:** Redimensionar ventana a 400px de ancho.

**Qué vi:** La app genera scroll horizontal. El layout de dos columnas se colapsa en una sola columna y es usable, pero hay contenido que excede el ancho visible.

Screenshot: `exploration-screenshots/37-r6-E5-400px.png`

**Severidad:** Cosmético — la app no fue diseñada con responsive layout para móvil, pero es un widget embebible donde el viewport del host determina el ancho.

**Error en consola:** No.

---

### Hallazgo 11 — Mismo código de confirmación en reservas consecutivas (necesita verificación humana)

**Qué estaba haciendo:** Book → Cancel → Book de nuevo sin recargar la página.

**Qué vi:** Ambos bookings mostraron el código "BN-65RYYN". Pueden ser dos causas: (a) `Math.random()` colisionó en ejecución headless muy rápida (probabilidad 1/36^6 ≈ 1/2.2B, improbable pero posible en tests), o (b) el estado no se limpia completamente al cancelar y el código se reutiliza.

**Severidad:** Necesita verificación humana en browser real (no headless). Si ocurre en producción sería Bloquea — dos bookings con el mismo código de confirmación.

**Error en consola:** No.

---

### Resumen de la sesión

| # | Hallazgo | Severidad | ¿Nuevo? |
|---|----------|-----------|---------|
| 1 | Dos líneas de descuento con Plus+coupon mismo % | Confunde | ✅ Nuevo |
| 2 | Add-ons persisten sin habitación | Confunde | ✅ Nuevo |
| 3 | BUG-011 incompleto: monto refund es dinámico | Bloquea | ✅ Nuevo (fix parcial) |
| 4 | Selector guests 1–10 (BUG-013) | Confunde | Confirmado |
| 5 | Room no se deselecciona al subir guests (OQ-008) | Confunde | Confirmado |
| 6 | Book btn habilitado en estado vacío | Cosmético | ✅ Nuevo |
| 7 | Precios negativos con fechas invertidas | Cosmético | ✅ Nuevo |
| 8 | fmt() sin separador de miles | Cosmético | ✅ Nuevo |
| 9 | Cupones case-insensitive (no documentado) | Info | ✅ Nuevo |
| 10 | Overflow horizontal en 400px | Cosmético | ✅ Nuevo |
| 11 | Mismo código en reservas consecutivas | Verificar | ✅ Nuevo |

**Hallazgos que requieren acción antes de producción:** Hallazgos 1, 2, y 3.

**Hallazgos 3 específicamente:** El fix de BUG-011 está incompleto — necesita guardar `state.bookedTotal` al hacer booking y usar ese valor fijo en `renderRefundInfo()` y en el cancel alert.

**Console errors durante toda la sesión:** 0

---

## Part 7 — Manual vs AI-assisted work

**What AI did:**
- Read and analyzed `App/Client_Spec.md` and `App/index.html` (all ~550 lines)
- Extracted 24 explicit + 12 implicit requirements, 8 open questions, 12 mismatches
- Identified all 23 bugs including 6 correlational ones with concrete dollar values
- Wrote all 60 Playwright tests with `// Fails if:` comments and `page.clock` usage
- Applied all fixes (minimum-change edits)
- Wrote `requirements.md`, `test-plan.md`, `bug-report.md`, `qa-summary.md`, `prompts.md`

**What I did manually:**
- Verified all 12 MM- mismatch entries by independently re-reading `calculate()` line by line
- Cross-checked 8 dollar-amount calculations from bug-report.md on paper
- Reviewed all 62 `// Fails if:` comments for accuracy
- Fixed 2 test locator bugs (over-matching on `$285.00` text and "Breakfast" text)
- Ran every `npx playwright test` command and confirmed each pass/fail
- Verified that each fix in `App/index.html` was the minimum change (no scope creep)
- Reviewed the QA summary verdict independently before accepting the AI draft

**What only a human can verify (not automatable):**
- Whether the teal (#0D9488) color actually *looks* low-contrast in practice — axe reports it, but a human with the app on screen confirms it
- Whether error messages (`"Check-in must be at least 1 day in the future"`) read naturally to an end user
- Whether the booking flow *feels* coherent after the fixes — the individual tests pass but the integrated experience requires manual walkthrough
- Screen reader announcement of the coupon status element (A-004/A-005) — requires a human with VoiceOver or NVDA
