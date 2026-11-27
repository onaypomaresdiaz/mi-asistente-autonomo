# Arquitectura Técnica del Software

> **Proyecto**: Mi Asistente Autónomo  
> **Framework**: Next.js 14+ (App Router) con TypeScript y Tailwind CSS  
> **Metodología**: Harness Engineering & Ciclo Disciplinado Guiado por Historias  
> **Última actualización**: 24 de noviembre de 2026  

---

## 1. Visión General y Stack Tecnológico

La arquitectura de **Mi Asistente Autónomo** implementa un agente de investigación autónomo gobernado mediante un arnés técnico de backend (*Harness Engineering*).

| Capa / Componente | Tecnología | Propósito |
| :--- | :--- | :--- |
| **Frontend** | Next.js (App Router), React, Tailwind CSS, Lucide React | Interfaz interactiva responsiva con selectores `data-testid` estables. |
| **Backend & API** | Next.js Route Handlers / Server Actions (Node.js runtime) | Gobernanza de presupuestos, límites, timeouts, validaciones Zod y llamadas MCP. |
| **Persistencia** | SQLite con Prisma ORM | Almacenamiento local ligero: `prisma/dev.db` (desarrollo) y `prisma/test.db` (pruebas E2E aisladas). |
| **Motor de IA** | Google Gemini API (`@google/genai`) | Modelo `gemini-2.5-flash` o `gemini-1.5-flash` para razonamiento y planificación. |
| **Protocolo de Herramientas** | Model Context Protocol SDK (`@modelcontextprotocol/sdk`) | Desacoplamiento de herramientas de consulta externa (Brave Search / DuckDuckGo y Fetch Reader). |
| **Contratos y Validación** | Zod | Validación bidireccional estricta de entradas/salidas y tipado de errores. |
| **Pruebas Automatizadas** | Playwright | Verificación E2E en navegador real contra base de datos aislada y modo simulado determinista. |

---

## 2. Estructura de Directorios

```text
├── .agents/
│   └── skills/
│       └── integrador-mcp/          # Skill local para contratos y herramientas MCP
├── docs/                            # Documentación técnica y oficial (Inmutables 01-05 y Maestro)
│   ├── 01-nucleo-y-mvp.md
│   ├── 02-experiencia-usuario-ux.md
│   ├── 03-requisitos-de-calidad.md
│   ├── 04-datos-y-tecnologia.md
│   ├── 05-historias-de-usuario.md
│   ├── documento-maestro.md
│   ├── arquitectura.md             # Este documento
│   ├── relaciones-historias-pruebas.md
│   └── tablero-historias.md
├── e2e/                             # Pruebas funcionales E2E con Playwright
│   ├── hu-01-definicion-objetivo.spec.ts
│   └── fixtures/
├── prisma/
│   ├── schema.prisma               # Definición del modelo de datos
│   ├── dev.db                      # Base de datos SQLite de desarrollo
│   └── test.db                     # Base de datos SQLite de pruebas E2E aisladas
├── src/
│   ├── app/                        # App Router de Next.js
│   │   ├── api/
│   │   │   └── investigations/     # Endpoints de gestión de investigaciones
│   │   ├── investigaciones/
│   │   │   └── [id]/page.tsx       # Monitor en vivo de investigación
│   │   ├── layout.tsx
│   │   └── page.tsx                # Panel principal y formulario de nueva investigación
│   ├── components/                 # Componentes de UI reutilizables
│   ├── lib/
│   │   ├── db.ts                   # Instancia singleton de PrismaClient
│   │   ├── harness/                # Motor de Harness Engineering
│   │   │   ├── contracts.ts        # Esquemas Zod y validaciones
│   │   │   ├── limits.ts           # Gobernanza de límites en backend
│   │   │   └── runtime.ts          # Abstracción IAgentRuntime (Live vs Mock)
│   │   └── mcp/                    # Clientes de herramientas MCP
│   └── types/                      # Tipos de TypeScript compartidos
├── playwright.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## 3. Modelo de Datos (Prisma Schema)

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Investigation {
  id                  String   @id @default(cuid())
  objective           String
  status              String   @default("PLANNING") // PLANNING, WAITING_APPROVAL, EXECUTING, COMPLETED, CANCELLED, FAILED
  maxSteps            Int      @default(3)
  maxToolCalls        Int      @default(10)
  maxTokens           Int      @default(25000)
  timeoutSeconds      Int      @default(120)
  requirePlanApproval Boolean  @default(false)
  totalTokensUsed     Int      @default(0)
  isMock              Boolean  @default(false)
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  planTasks           PlanTask[]
  toolExecutions      ToolExecution[]
  sourceReferences    SourceReference[]
  report              Report?
}

model PlanTask {
  id              String        @id @default(cuid())
  investigationId String
  stepOrder       Int
  title           String
  description     String
  status          String        @default("PENDING") // PENDING, IN_PROGRESS, COMPLETED, FAILED

  investigation   Investigation @relation(fields: [investigationId], references: [id], onDelete: Cascade)
}

model ToolExecution {
  id              String        @id @default(cuid())
  investigationId String
  stepOrder       Int
  toolName        String
  inputPayload    String
  outputPayload   String
  status          String        // SUCCESS, RETRY, FAILED
  attemptNumber   Int           @default(1)
  durationMs      Int           @default(0)
  errorMessage    String?
  createdAt       DateTime      @default(now())

  investigation   Investigation @relation(fields: [investigationId], references: [id], onDelete: Cascade)
}

model SourceReference {
  id              String        @id @default(cuid())
  investigationId String
  title           String
  url             String
  snippet         String
  consultedAt     DateTime      @default(now())

  investigation   Investigation @relation(fields: [investigationId], references: [id], onDelete: Cascade)
}

model Report {
  id                  String        @id @default(cuid())
  investigationId     String        @unique
  contentMarkdown     String
  executiveSummary    String
  isPartial           Boolean       @default(false)
  generatedAt         DateTime      @default(now())

  investigation       Investigation @relation(fields: [investigationId], references: [id], onDelete: Cascade)
  evalResult          EvalResult?
}

model EvalResult {
  id                  String        @id @default(cuid())
  reportId            String        @unique
  structuralScore     Float         @default(0.0)
  semanticScore       Float         @default(0.0)
  groundednessScore   Float         @default(0.0)
  evalDetails         String        @default("{}")
  evaluatedAt         DateTime      @default(now())

  report              Report        @relation(fields: [reportId], references: [id], onDelete: Cascade)
}
```

---

## 4. Gobernanza de Límites y Presupuestos en Backend (Harness Engineering)

Para la HU-01 y el ciclo de vida del agente:
1. **Validación de Entrada**:
   - `objective`: Obligatorio, mínimo 10 caracteres, máximo 500 caracteres.
   - `maxSteps`: Validado estrictamente en servidor en el rango de 1 a 5 (predeterminado 3). Peticiones fuera de rango son rechazadas con error HTTP 400.
   - `requirePlanApproval`: Booleano para activar el visto bueno humano antes de consultar herramientas.
2. **Aislamiento de Pruebas**:
   - Las pruebas E2E definen `DATABASE_URL="file:./test.db"` y `MOCK_AGENT="true"`.
   - Cero llamadas a servicios externos en modo de pruebas.

---

## 5. Estado de Implementación de Historias y Avance de Harness Engineering

### 5.1 Estado de Historias de Usuario
- **HU-01 — Definición de objetivo y límites de autonomía**: **VALIDADA** (Aprobada formalmente por el usuario tras validación funcional manual en puerto 3004 y 4/4 pruebas Playwright PASS en puerto 3104).
- **HU-02 — Planificación estructurada y aprobación de plan**: **VALIDADA** (Aprobada formalmente por el usuario tras validación funcional manual en puerto 3004 y 3/3 pruebas Playwright PASS en puerto 3104; Regresión acumulada 7/7 PASS).
- **HU-03 — Invocación de herramientas MCP con contratos y SSRF**: **VALIDADA** (Aprobada formalmente por el usuario tras validación funcional manual en puerto 3004, 4/4 pruebas Playwright PASS en puerto 3104 y regresión acumulada 11/11 PASS).
- **HU-04 — Panel de observabilidad y trazabilidad en tiempo real**: **VALIDADA** (Aprobada formalmente por el usuario tras validación funcional manual en puerto 3004, 3/3 pruebas Playwright PASS en puerto 3104 y regresión acumulada 14/14 PASS).
- **HU-05 — Síntesis del informe con referencias, Evals y descarga Markdown**: **VALIDADA** (Aprobada formalmente por el usuario tras validación funcional manual en puerto 3004, 4/4 pruebas Playwright PASS en puerto 3104 y regresión acumulada 18/18 PASS; se deja constancia de que la validación en modo real con Gemini y servidores MCP se llevará a cabo al completar las siete historias de usuario).
- **HU-06 — Cancelación y recuperación ante fallos**: **VALIDADA** (Aprobada formalmente por el usuario tras validación funcional y visual en modo simulado en puerto 3004, 4/4 pruebas Playwright PASS en puerto 3104 y regresión acumulada 22/22 PASS; se confirma la cobertura completa de las seis capacidades de Harness Engineering en modo simulado, quedando su validación en modo real con Gemini y servidores MCP para la culminación de las siete historias).
- **HU-07 — Configuración y diagnóstico del asistente autónomo**: **VALIDADA** (Aprobada formalmente por el usuario tras validación funcional y visual en modo simulado en puerto 3004, 5/5 pruebas Playwright PASS en puerto 3104 y regresión completa 27/27 PASS; cierre del 100% de las siete historias de usuario, motor de orquestación autónoma plenamente integrado y cobertura completa de las seis capacidades de Harness Engineering en modo simulado, quedando registrada como pendiente la configuración de credenciales externas y la autorización para la primera investigación en modo real).

### 5.2 Avance Detallado de las Capacidades de Harness Engineering

- **Capacidad 1: Contratos Zod y Tipado Exhaustivo de Errores**:
  - **Implementado y Validado en HU-03**:
    - *Validado en Modo Simulado / Determinista*:
      - Esquemas de validación Zod de entrada y salida (`SearchInputSchema`, `SearchOutputSchema`, `FetchInputSchema`, `FetchOutputSchema`) definidos en `src/lib/harness/contracts.ts`.
      - Validación bidireccional en tiempo de ejecución: todas las respuestas de las herramientas MCP se validan exhaustivamente antes de ser admitidas en el contexto del agente o inyectadas a Gemini.
      - Captura y aislamiento de esquemas malformados o corruptos: ante respuestas que violan el contrato Zod, el arnés no quiebra la ejecución, sino que genera un error tipado `SCHEMA_INVALID` que es encapsulado y registrado con estado `FAILED` en la tabla `ToolExecution`.
      - Tipado exhaustivo de fallos (`MCPErrorType`): `SCHEMA_INVALID`, `SSRF_BLOCKED`, `TIMEOUT`, `RATE_LIMITED`, `AUTHENTICATION_ERROR`, `NETWORK_ERROR`, `INTERNAL_ERROR`.
    - *Integraciones Reales Pendientes de Verificar con Proveedores Externos*:
      - Validación de la API real de Brave Search en producción (`BRAVE_SEARCH_API_KEY`) y comportamiento ante variaciones de latencia de red, cuotas y códigos HTTP reales (401, 429, 503).
      - Integración viva con servidores MCP remotos vía stdio / SSE en despliegues distribuidos.

- **Capacidad 2: Evaluaciones de Calidad de IA (Evals)**:
  - **Implementado en HU-02**: Módulo `src/lib/harness/evals.ts` con doble evaluación de planes:
    - *Evaluación Estructural*: Valida mediante esquemas Zod el formato estricto, cantidad de tareas (entre 2 y 4 tareas, respetando el límite `maxSteps`) y orden secuencial (`stepOrder` 1..N).
    - *Evaluación Semántica*: Evaluación de concordancia temática y léxica entre el objetivo planteado por el usuario y las tareas desglosadas en el plan.
  - **Implementado y Validado en HU-05**:
    - *Validado en Modo Simulado / Determinista*:
      - **Evaluación Estructural Rigurosa**: Verificación determinista de las cinco secciones obligatorias (1. Objetivo de la investigación, 2. Resumen Ejecutivo, 3. Hallazgos Principales, 4. Conclusiones y 5. Fuentes Consultadas). Score 1.00 si todas están presentes; deducción proporcional ante ausencias.
      - **Evaluación de Groundedness (Fidelidad Fáctica >= 90%)**: Verificación algorítmica de que las afirmaciones y conclusiones estén estrictamente sustentadas en los extractos y títulos de las fuentes consultadas y registradas en `SourceReference`. Umbral mínimo requerido del 90% (`groundednessScore >= 0.90`).
      - **Detección Perimetral de Enlaces Alucinados y No Seguros**: Detección de enlaces ficticios no devueltos previamente por herramientas MCP y bloqueo/penalización de enlaces sin protocolo seguro HTTPS.
      - **Demostración Visual de No Conformidad**: Botón interactivo para simular informes defectuosos con fallo controlado de Evals (`EVALS: FAIL`), visibilizando el desglose detallado de motivos de incumplimiento (`lista-motivos-fallo-evals`).
      - **Diferenciación de Entorno**: Identificación explícita de `[EVALUACIÓN SIMULADA DETERMINISTA]` frente a `[EVALUACIÓN REAL GEMINI]`.
      - **Exportación y Descarga**: Copiado fluido al portapapeles con fallback robusto y descarga en un clic del informe como archivo `.md`.
      - **Persistencia**: Tablas relacionales `Report` y `EvalResult` en SQLite vinculadas a la investigación con eliminación en cascada.
    - *Integraciones Reales Pendientes de Verificar con Proveedores Externos*:
      - Comportamiento de la síntesis y evaluación de Groundedness con la API real de Google Gemini (`@google/genai`) frente a literatura viva de múltiples fuentes web obtenidas mediante Brave Search MCP / Fetch Reader MCP al finalizar las siete historias de usuario.
  - **Continuación en historias posteriores**: La **HU-06** integrará estas evaluaciones en informes parciales ante cancelaciones tempranas del usuario o agotamiento de presupuestos.

- **Capacidad 3: Observabilidad y Trazabilidad en Tiempo Real**:
  - **Implementado y Validado en HU-04**:
    - *Validado en Modo Simulado / Determinista*:
      - **Registro Exhaustivo de Operaciones**: Persistencia relacional integral de todas las invocaciones MCP en la tabla `ToolExecution` de SQLite (`dev.db` y `test.db`), almacenando ID de investigación, orden de paso, herramienta, inputs validados, outputs estructurados, duración en ms, intento y errores.
      - **Consumo de Recursos y Presupuestos**: Panel de observabilidad en tiempo real (`resumen-presupuesto-trazabilidad`) y contadores en cabecera sincronizados en vivo que reflejan pasos ejecutados/máximos, llamadas MCP acumuladas y restantes (presupuesto de 10), tokens acumulados y tiempo global transcurrido.
      - **Diferenciación de Errores Controlados vs Éxitos**: Tratamiento y renderizado visual diferenciado de operaciones exitosas (`[ÉXITO] SUCCESS`) frente a fallos interceptados (`[ERROR CONTROLADO] FAILED`), tipando los errores sin provocar quiebres del agente (`SSRF_BLOCKED`, `SCHEMA_INVALID`, `TIMEOUT`, etc.).
      - **Persistencia del Historial**: La bitácora completa se conserva fielmente ante recargas del navegador (`page.reload()`), leyendo directamente desde SQLite sin pérdida de estado ni degradación visual.
      - **Protección de Credenciales**: Módulo perimetral `src/lib/harness/sanitizer.ts` que enmascara y redacta automáticamente cualquier clave API (`AIza...`, `sk-...`, `brave-...`), token Bearer o secreto en inputs y outputs (`[REDACTED]`), previniendo fugas en la UI o en los registros persistidos.
      - **Distinción de Entorno**: Indicadores explícitos de modo de ejecución (`SIMULACIÓN DETERMINISTA (MOCK)` vs `PRODUCCIÓN EN VIVO (REAL)`) tanto en el encabezado general como en cada registro individual de la bitácora.
    - *Integraciones Reales Pendientes de Verificar con Proveedores Externos*:
      - Exportación de telemetría y trazas distribuidas hacia plataformas de observabilidad externas o colectores OpenTelemetry / OTLP en la nube.

- **Capacidad 4: Límites de Autonomía, Permisos y Defensa Perimetral SSRF**:
  - **Implementado en HU-01**: Restricción estricta en servidor del rango de pasos (1 a 5, predeterminado 3) mediante esquemas Zod en `src/lib/harness/contracts.ts` y límites en `src/lib/harness/limits.ts`, junto a la inicialización de presupuestos de tokens (25k), llamadas MCP (10) y tiempo global (120s).
  - **Implementado en HU-02**: Pausa obligatoria de ejecución (*Human-in-the-loop*) en estado `WAITING_APPROVAL` cuando `requirePlanApproval = true`. Bloqueo estricto de herramientas externas antes de recibir visto bueno humano. Mecanismo de cancelación formal vía `POST /api/investigations/[id]/approve-plan` (`approved: false`) transicionando a `CANCELLED` con preservación total de presupuestos.
  - **Implementado en HU-03**:
    - Bloqueo en backend de invocaciones de herramientas si la investigación no se encuentra en estado `EXECUTING` o si se superan las 10 llamadas permitidas (`MAX_TOOL_CALLS_PER_INVESTIGATION = 10`).
    - Defensa perimetral exhaustiva contra falsificación de peticiones del lado del servidor (SSRF) en `src/lib/mcp/ssrf.ts`:
      - Obligatoriedad estricta de protocolo HTTPS (`https://`).
      - Resolución de DNS previa inspeccionando exhaustivamente todas las IPs devueltas contra rangos privados (RFC 1918: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), loopback (`127.0.0.0/8`, `::1`), enlace local (`169.254.0.0/16`, `fe80::/10`), rangos de documentación, benchmarking y multicast.
      - Validación iterativa de cada salto de redirección HTTP/HTTPS para frustrar evasiones mediante *open redirects*.
      - Peticiones prohibidas son bloqueadas preventivamente retornando error tipado `SSRF_BLOCKED` sin abrir conexión TCP.
  - **Implementado en HU-06**: Interrupción en caliente del agente mediante cancelación manual (`btn-detener-investigacion`), detención de llamadas MCP pendientes, y bloqueo de nuevas consultas ante superación del presupuesto de tiempo global (120s) o llamadas (10).
  - **Continuación en historias posteriores**: La **HU-07** centralizará el diagnóstico y parametrización de presupuestos en la interfaz de configuración.

- **Capacidad 5: Gestión de Contexto, Memoria y Poda de Fuentes**:
  - **Implementado en HU-02**: Persistencia relacional atómica e idempotente de las tareas del plan (`PlanTask`) en SQLite (`dev.db` y `test.db`). El objetivo y las tareas planificadas actúan como anclaje contextual estructurado e inmutable para las fases subsiguientes.
  - **Implementado y Validado en HU-03**:
    - *Validado en Modo Simulado / Determinista*:
      - Poda de contexto (*Context Pruning*) en `src/lib/mcp/pruning.ts`: Extracción de texto plano depurando scripts (`<script>`), hojas de estilo (`<style>`), etiquetas de navegación (`<nav>`), pies de página (`<footer>`), cabeceras e `<iframe>`, reduciendo el volumen a un máximo estricto de 1.500 palabras por fuente.
      - Encapsulamiento de datos no confiables: El contenido depurado se envuelve con etiquetas delimitadoras `<external_source_content url="{url}">...</external_source_content>` para proteger los prompts del modelo contra inyecciones indirectas.
      - Persistencia relacional de fuentes consultadas en la tabla `SourceReference` con título, URL, extracto y marca temporal de consulta.
    - *Integraciones Reales Pendientes de Verificar con Proveedores Externos*:
      - Comportamiento de la poda y extracción de texto ante portales web reales con contenido renderizado dinámicamente mediante frameworks SPA complejos del lado del cliente, desafíos bot (Cloudflare/recaptcha) o páginas estructuradas no convencionales.
  - **Implementado en HU-05**: Integración de las fuentes podadas y validadas en la síntesis del informe final con evaluación de Groundedness $\ge 90\%$.

- **Capacidad 6: Recuperación ante Fallos, Reintentos Subordinados y Preservación de Estado**:
  - **Implementado y Validado en HU-06**:
    - *Validado en Modo Simulado / Determinista*:
      - **Reintentos Exponenciales Acotados**: Máximo 2 reintentos por llamada a herramienta (hasta 3 intentos totales) con retroceso exponencial, aplicados exclusivamente ante errores transitorios (`NETWORK_ERROR`, `TIMEOUT`, `RATE_LIMITED`).
      - **No-Reintento Estricto (Fail-Fast)**: Bloqueo categórico de reintentos ante fallos de seguridad (`SSRF_BLOCKED`) o esquemas corruptos (`SCHEMA_INVALID`), evitando gasto infructuoso de recursos y tiempo.
      - **Subordinación al Presupuesto Restante**: Verificación rigurosa previa a cada reintento de que el tiempo global transcurrido no supere los 120s y el contador de llamadas MCP no exceda las 10 permitidas.
      - **Preservación de Estado y Degradación Elegante**: Si se agotan los reintentos o el usuario cancela la investigación en caliente, no se produce colapso de la aplicación; se preservan íntegramente las fuentes obtenidas (`SourceReference`) y la bitácora de ejecución (`ToolExecution`) en SQLite.
      - **Generación de Informe Parcial**: Síntesis automática de un informe preliminar identificado con `isPartial: true`, banner de advertencia `aviso-informe-parcial` e insignias visuales `badge-informe-parcial`.
      - **Controles de Demostración Visual**: Botones dedicados para simular fallo temporal con recuperación exitosa (`btn-demo-retry-exito`), fallo persistente con agotamiento de reintentos (`btn-demo-retry-agotado`) y cancelación con informe parcial (`btn-detener-investigacion`).
    - *Integraciones Reales Pendientes de Verificar con Proveedores Externos*:
      - Comportamiento de los reintentos ante latencias reales de red, microcortes transitorios con los proveedores remotos de Brave Search / DuckDuckGo y límites de cuota (HTTP 429) de Google Gemini API al finalizar las siete historias de usuario.

- **Confirmación de Cobertura de las Seis Capacidades de Harness Engineering**:
  - Se confirma la cobertura completa de las seis capacidades de Harness Engineering implementadas y validadas funcionalmente en modo simulado determinista (100% de las 7 historias de usuario validadas):
    1. *Capacidad 1: Contratos Zod y Tipado Exhaustivo de Errores* (Validada en HU-03).
    2. *Capacidad 2: Evaluaciones de Calidad de IA - Evals* (Validada en HU-02 y HU-05).
    3. *Capacidad 3: Observabilidad y Trazabilidad en Tiempo Real* (Validada en HU-04).
    4. *Capacidad 4: Límites de Autonomía, Permisos y Defensa Perimetral SSRF* (Validada en HU-01, HU-02, HU-03 y HU-06).
    5. *Capacidad 5: Gestión de Contexto, Memoria y Poda de Fuentes* (Validada en HU-02, HU-03 y HU-05).
    6. *Capacidad 6: Recuperación ante Fallos, Reintentos Subordinados y Preservación de Estado* (Validada en HU-06).
  - La **HU-07** consolida la gobernanza integral de estas seis capacidades mediante el panel `/configuracion`, la auditoría visual de los límites del arnés, la verificación activa de conectividad (`/api/diagnostics`), la protección rigurosa ante fallbacks silenciosos sin credenciales y el lanzador interactivo con perfiles independientes de ejecución.
  - **Fase Siguiente**: La configuración de los servicios externos (clave de Google Gemini API, proveedor de búsqueda Brave Search MCP / DuckDuckGo y lector seguro Fetch MCP) y la validación integral en modo real mediante la ejecución de una investigación científica real quedan registradas como pendientes, a la espera de las instrucciones del usuario humano.

- **Abstracción de Runtime, MCP y Resiliencia**:
  - **Implementado en HU-02**: Interfaz desacoplada `IAgentRuntime` con `LiveGeminiRuntime` (integrando `@google/genai` con protección de credenciales mediante variable `GEMINI_API_KEY`) y `MockAgentRuntime` (para determinismo estricto, reproducibilidad y costo cero en pruebas automatizadas Playwright). Control de idempotencia a nivel de base de datos para prevenir duplicación ante llamadas concurrentes.
  - **Implementado en HU-03**:
    - Despachador unificado de herramientas MCP en `src/lib/mcp/client.ts` con registro atómico de ejecuciones en la tabla `ToolExecution` (guardando payloads de entrada, payloads de salida, duración en ms, estado `SUCCESS`/`FAILED` y mensaje de error).
    - Soporte multivariable de búsqueda: Brave Search MCP (`src/lib/mcp/brave.ts`) como proveedor principal, con respaldo automático opcional a DuckDuckGo Instant/HTML (`src/lib/mcp/duckduckgo.ts`) configurable mediante `MCP_SEARCH_PROVIDER=duckduckgo` o activado transparentemente ante ausencia de `BRAVE_SEARCH_API_KEY`.
    - Lector seguro de páginas web (`src/lib/mcp/fetch-reader.ts`) integrando defensa SSRF, timeout mediante AbortSignal de 20s y poda de contexto.
  - **Motor de Orquestación de Ejecución Autónoma (HU-07 & Fase Real)**:
    - **Endpoint Orquestador**: `POST /api/investigations/[id]/execute` gestiona de principio a fin el ciclo autónomo de investigación sin requerir interacción manual de botones de demo.
    - **Ciclo Secuencial Autónomo**:
      1. Recupera la investigación y verifica su estado (`EXECUTING`) y presupuestos vigentes (tiempo $\le 120$s, llamadas MCP $\le 10$).
      2. Itera secuencialmente sobre cada tarea del plan (`PlanTask`).
      3. Formula consultas de búsqueda web concisas mediante `buildConciseSearchQuery` (respetando estrictamente el límite de $\le 180$ caracteres de `SearchInputSchema.max(200)` incluso ante objetivos extensos) y valida previamente el contrato Zod antes de invocar la herramienta (`search_web`).
      4. Si las operaciones de consulta fallan, la tarea se marca como `FAILED` (no como `COMPLETED`), manteniendo la integridad del progreso.
      5. Si la búsqueda tiene éxito, extrae y poda fuentes relevantes con defensa SSRF (`fetch_url`, poda a 1.500 palabras y almacenamiento en `SourceReference`), marcando la tarea como `COMPLETED`.
      6. Invoca la síntesis del informe estructurado (`synthesizeReport`) con el runtime correspondiente (`LiveGeminiRuntime` o `MockAgentRuntime`).
      7. Si la investigación no logró recabar fuentes externas válidas o ninguna tarea culminó con éxito, se transiciona a `FAILED` (evitando presentar falsamente un informe sin fuentes como exitoso) y el informe se marca con `isPartial: true`.
      8. Ejecuta automáticamente la suite de Evals (`evaluateReport`), validando estructura, Groundedness ($\ge 90\%$) y detección de alucinaciones.
      9. Persiste los resultados (`Report` y `EvalResult`) y realiza la transición final a `COMPLETED` (o `FAILED`/`CANCELLED`).
    - **Gobernanza del Temporizador Global y Presupuestos**:
      - Diferenciación explícita del tiempo de espera de visto bueno humano (`WAITING_APPROVAL`) del presupuesto de ejecución autónoma (120s).
      - Pausa del temporizador durante la deliberación humana y detención definitiva al alcanzar estados finales (`COMPLETED`, `CANCELLED` o `FAILED`), sin desbordamiento de contadores.
    - **Ocultamiento de Controles de Demostración en Modo Real**:
      - Los botones de prueba manual de herramientas MCP (`seccion-herramientas-mcp`) y los botones de demostración de Evals (`btn-sintetizar-informe` y `btn-simular-fallo-evals`) se restringen estrictamente a investigaciones en modo simulado (`isMock: true`), presentando una interfaz 100% limpia y orientada a producción en modo real.
    - **Control de Concurrencia**: Set en memoria (`activeExecutions`) que bloquea ejecuciones duplicadas en paralelo sobre la misma investigación, devolviendo HTTP 409 (`ALREADY_EXECUTING`) si ya hay una corrida activa.
    - **Conexión de `GEMINI_MODEL`**: `LiveGeminiRuntime` lee y respeta dinámicamente `process.env.GEMINI_MODEL` (con valor por defecto `gemini-2.5-flash`), permitiendo alternar modelos sin modificar código.
    - **Eliminación de Fallbacks Silenciosos**: Se erradicó cualquier delegación encubierta a `MockAgentRuntime` cuando se trabaja en modo real (`isMock: false`). Si Gemini falla o no tiene credenciales, se lanzan errores tipados explícitos (`[Fallo en Motor Gemini - Modo Real]`).
    - **Aislamiento de Controles de Demostración**: La botonera manual de pruebas y fallos controlados se restringe estrictamente a investigaciones en modo simulado (`investigation.isMock === true`), garantizando que en modo real el asistente opere de forma 100% autónoma.
    - **Arquitectura del Protocolo MCP**: Implementación *in-process client* bajo contratos Zod normalizados (`SearchInputSchema`, `SearchOutputSchema`, `FetchInputSchema`, `FetchOutputSchema`) orquestados por el despachador central `dispatchMCPTool`. DuckDuckGo opera como proveedor alternativo cero fricción (sin necesidad de API key) con notificación transparente en logs ante conmutación de proveedor.
