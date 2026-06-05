# Reto 2 — BookNest Testing Challenge

**Programa:** QA AI Integration · BlueTrail Software
**Lanzamiento:** Semana 7 (2026-05-28)
**Cierre:** Semana 9 (2026-06-11) — 2 semanas
**Tutor:** Carlos Correa

---

## El escenario

Un cliente nos contrató para hacer QA de **BookNest**, un widget de booking de habitaciones. El producto está en pre-release. El equipo de producto les manda:

- El código de la app (`app/index.html`, single-file HTML+JS, sin backend)
- Una **especificación parcial** (`app/Client_Spec.md`) — *no está completa, el cliente lo dice de entrada*
- Una pregunta directa: *"¿esto está listo para producción?"*

El cliente espera un **reporte de QA completo** con bugs encontrados, plan de tests, automatización y veredicto.

---

## Lo que se les pide

Aplicar TODO lo aprendido hasta ahora:

| Semana | Skill | Cómo aparece en este reto |
|---|---|---|
| 2 | Prompt engineering | Tu carpeta `prompts.md` |
| 3 | Contexto compartido + 4 pilares | Aplicar el Shared QA Context v1 al app |
| 4 | Detección sin pistas | Este reto no tiene comentarios `// BUG` en el código |
| 5 | Gap analysis / extracción de requirements | Sección obligatoria del entregable |
| 6 | Test strategy (Risk / Coverage / Delegation maps) | Sección obligatoria del plan |
| 7 | Automation con AI (las 3 reglas) | Tests Playwright generados con Claude Code |

---

## Entregable esperado

**Formato:** carpeta única con todos los archivos, subida a su repo personal o un zip al canal del programa. Naming sugerido: `Reto2_<Nombre>/`.

### Estructura mínima

```
Reto2_<Nombre>/
├── requirements.md           ← lo que extrajiste del Client_Spec + lo que está implícito/faltante
├── test-plan.md              ← qué vas a testear y por qué (los 3 mapas de Semana 6 acá)
├── bug-report.md             ← UN reporte por bug, formato standard
├── tests/                    ← tu suite Playwright
│   ├── functionality.spec.ts
│   ├── ux.spec.ts
│   ├── ui.spec.ts
│   └── accessibility.spec.ts
├── qa-summary.md             ← reporte ejecutivo final (¿está listo o no?)
├── prompts.md                ← bitácora de prompts usados con AI (qué, a quién, con qué resultado)
└── manual-steps.md           ← qué hiciste a mano vs qué hizo AI (sin maquillaje)
```

### Estructura recomendada (lo que Meli entregó en Reto 1)

Si vas por la nota A+:

- **`requirements.md`** extraído como PRIMER paso — antes de escribir un test. Comparen el Spec del cliente con lo que el código realmente hace. Listar requirements explícitos del documento + requirements implícitos que ustedes infieren.
- **Tabla de MISMATCHES** dentro de `requirements.md` o aparte — discrepancias entre `Client_Spec.md` y la implementación que no son bugs en sí mismos pero requieren decisión del cliente.
- **Tests organizados por los 4 pilares** del Shared QA Context (Functionality, UX, UI, Accessibility) — un archivo por pilar.
- **Ciclo cerrado:** detectar → reportar → proponer fix → aplicar fix → re-correr tests → comparar antes/después en `qa-summary.md`. (Para aplicar fix, pueden modificar `index.html` con Claude Code y comitear con `[FIX]` en el mensaje.)
- **`prompts.md`** separado por herramienta (Claude web vs Claude Code vs otros) con el output de cada prompt y qué decidieron hacer con él.

### Formato de bug-report

Un bug por entrada. Mínimo:

```markdown
## BUG-XXX — Título corto y descriptivo

- **Severidad:** Critical / High / Medium / Low
- **Pilar:** Functionality / UX / UI / Accessibility
- **Reproducción:**
  1. Paso 1
  2. Paso 2
  3. ...
- **Resultado esperado:**
- **Resultado actual:**
- **Cómo verificar el fix:**
- **Test que lo cubre:** `tests/functionality.spec.ts:42` (link a la línea del test que lo atrapa)
```

**El campo "Cómo verificar el fix"** es obligatorio — vinimos cerrando esto en Semana 6.

---

## Cómo correr la app

```bash
# Cualquier servidor estático local sirve:
cd app && python3 -m http.server 8000
# Después abrí http://localhost:8000

# O simplemente:
open app/index.html        # Mac
xdg-open app/index.html    # Linux
```

Probada en Chromium / Firefox / WebKit.

---

## Herramientas permitidas

- **Claude Code** — recomendado para generar la suite Playwright (Semana 7)
- **Claude.ai / Chat** — para análisis, gap analysis, generación de plan
- **Cualquier otro AI assistant** — declaralo en `prompts.md`
- **Playwright** — framework de tests
- **MCP de Playwright, sub-agents, slash commands** — bienvenidos pero opcionales

**Regla única:** todo lo que use AI tiene que aparecer en `prompts.md`. Sin maquillaje.

---

## Reglas del juego

1. **El código NO tiene comentarios `// BUG`, ni `TODO`, ni `FIXME`.** Si lo encuentran, avisen — es un error nuestro y se borra.
2. **El Spec del cliente está incompleto.** No es bug — es parte del reto. Su trabajo incluye levantar qué falta especificar.
3. **No hay un número mágico de bugs.** Pueden ser más o menos de los que el cliente "espera". Reporten lo que encuentren.
4. **Los bugs son de complejidad variada.** Algunos se ven con dos clicks. Otros sólo aparecen cuando combinás features en cierto orden. Los más interesantes son los segundos.
5. **Las 3 reglas de la Semana 7 son obligatorias para los tests:**
   - Que falle cuando debe fallar (probalo rompiendo el código a propósito)
   - Selectores que sobreviven a un refactor (data-testid o getByRole — no xpath posicional)
   - Assert valida comportamiento, no implementación

---

## Timeline sugerido (2 semanas)

| Día | Foco |
|---|---|
| 1–2 | Leer Spec + correr la app + extraer requirements |
| 3–4 | Test plan + 3 mapas (Risk / Coverage / Delegation) |
| 5–8 | Bug hunting + bug reports + suite Playwright |
| 9–11 | Ciclo cerrado: fix + re-test + comparison |
| 12–13 | `qa-summary.md` ejecutivo + cleanup de prompts |
| 14 | Entrega |

**Semana 8 (clase intermedia):** sesión opcional de Q&A. Si están trabados, traigan preguntas concretas — no la solución masticada.

---

## Qué NO se evalúa

- Hacer la suite "linda" (CSS, README bonitos)
- Cantidad bruta de tests (87 mediocres < 30 bien diseñados)
- Velocidad de entrega (no hay bonus por entregar antes)
- Que la app quede 100% sin bugs después de los fixes (algunos fixes pueden quedar fuera de scope)

---

## Qué SÍ se evalúa

Ver `Reto2_Rubric.md` para el detalle.

Resumen: detección de bugs (con peso especial a los **correlacionales** — los que sólo aparecen combinando features), calidad del plan + gap analysis, calidad de la automatización aplicando las 3 reglas, proceso de QA cerrado (detect → fix → verify), y honestidad de la documentación.

---

## Preguntas

- Slack del programa: para cualquier duda de scope
- Clase Semana 8: Q&A formal, traigan preguntas
- 1:1 con tutor: agendar si están atascados más de un día con la misma cosa

---

Buena caza.

— Carlos
