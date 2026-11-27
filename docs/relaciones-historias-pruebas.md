# Relaciones entre Historias de Usuario y Pruebas Automatizadas

> **Proyecto**: Mi Asistente Autónomo  
> **Metodología**: Harness Engineering & Ciclo Disciplinado de QA  
> **Última actualización**: 24 de noviembre de 2026  

---

## 1. Mapeo General de Historias y Suites de Prueba

| ID Historia | Título | Suite de Prueba Playwright | Casos de Prueba | Estado Técnico |
| :--- | :--- | :--- | :--- | :--- |
| **HU-01** | Definición de Objetivo, Límites y Aprobación de Plan | `e2e/hu-01-definicion-objetivo.spec.ts` | `TC-HU01-01`, `TC-HU01-02`, `TC-HU01-03`, `TC-HU01-04` | **Validada (PASS 4/4 - Aprobada por Humano)** |
| **HU-02** | Planificación Estructurada y Aprobación Humana del Plan | `e2e/hu-02-planificacion-aprobacion.spec.ts` | `TC-HU02-01`, `TC-HU02-02`, `TC-HU02-03` | **Validada (PASS 3/3 - Aprobada por Humano)** |
| **HU-03** | Invocación de Herramientas MCP con Contratos y SSRF | `e2e/hu-03-mcp-contratos-ssrf.spec.ts` | `TC-HU03-01`, `TC-HU03-02`, `TC-HU03-03`, `TC-HU03-04` | **Validada (PASS 4/4 - Aprobada por Humano)** |
| **HU-04** | Panel de Observabilidad y Trazabilidad en Tiempo Real | `e2e/hu-04-observabilidad-trazabilidad.spec.ts` | `TC-HU04-01`, `TC-HU04-02`, `TC-HU04-03` | **Validada (PASS 3/3 - Aprobada por Humano)** |
| **HU-05** | Síntesis del Informe con Referencias, Evals y Descarga | `e2e/hu-05-informe-evals-descarga.spec.ts` | `TC-HU05-01`, `TC-HU05-02`, `TC-HU05-03`, `TC-HU05-04` | **Validada (PASS 4/4 - Aprobada por Humano)** |
| **HU-06** | Control de Cancelación, Presupuestos y Resultados Parciales | `e2e/hu-06-cancelacion-recuperacion.spec.ts` | `TC-HU06-01`, `TC-HU06-02`, `TC-HU06-03`, `TC-HU06-04` | **Validada (PASS 4/4 - Aprobada por Humano)** |
| **HU-07** | Panel de Configuración, Diagnóstico y Simulación | `e2e/hu-07-configuracion-diagnostico.spec.ts` | `TC-HU07-01` a `TC-HU07-08` | **Validada (PASS 8/8 - Aprobada por Humano)** |

---

## 2. Detalle de Casos de Prueba por Historia

### HU-01: Definición de Objetivo, Límites de Autonomía y Aprobación de Plan

- **Estado de la Historia**: **VALIDADA**
- **Aprobación Humana**: **Otorgada formalmente por el usuario** (Validación funcional y visual completada con éxito).
- **Resultado de Pruebas Automatizadas**: **PASS (4/4 superados)** en entorno aislado `prisma/test.db` y modo simulado.

#### TC-HU01-01: Creación exitosa de investigación y navegación al monitor
- **Criterio BDD**:
  - **Dado** que el usuario se encuentra en la pantalla principal `/` y pulsa `data-testid="btn-nueva-investigacion"`,
  - **Cuando** ingresa *"Impacto de la inteligencia artificial en la detección temprana del cáncer"* en `data-testid="input-objetivo"`, selecciona 3 en `data-testid="input-max-pasos"` y pulsa `data-testid="btn-iniciar-investigacion"`,
  - **Entonces** el sistema valida los datos en backend, crea la investigación en SQLite con estado `PLANNING` y redirige inmediatamente a la vista de monitor `/investigaciones/[id]`, mostrando el objetivo en `data-testid="header-investigacion"` y el estado en `data-testid="indicador-estado-agente"`.
- **Selectores `data-testid`**:
  - `btn-nueva-investigacion`
  - `input-objetivo`
  - `input-max-pasos`
  - `btn-iniciar-investigacion`
  - `header-investigacion`
  - `indicador-estado-agente`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 18:38:50 (ISO: 2026-11-24T23:38:50Z)
  - **Duración**: 1.5s
  - **Log Playwright**: `ok 1 [chromium] › e2e\hu-01-definicion-objetivo.spec.ts:8:3 › TC-HU01-01 (1.5s)`
  - **Aserciones Verificadas**: Navegación a `/investigaciones/[id]` confirmada, objetivo renderizado, badge de estado `PLANNING`, contador de pasos `0 / 3` y contador de llamadas MCP `0 / 10`.

#### TC-HU01-02: Validación de objetivo insuficiente o vacío en frontend y backend
- **Criterio BDD**:
  - **Dado** que el usuario se encuentra en el formulario de creación,
  - **Cuando** intenta enviar el formulario dejando el objetivo vacío o con menos de 10 caracteres,
  - **Entonces** el sistema no envía la petición y muestra un mensaje de advertencia visible en `data-testid="error-validacion-objetivo"`.
- **Selectores `data-testid`**:
  - `input-objetivo`
  - `btn-iniciar-investigacion`
  - `error-validacion-objetivo`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 18:38:52 (ISO: 2026-11-24T23:38:52Z)
  - **Duración**: 603ms
  - **Log Playwright**: `ok 2 [chromium] › e2e\hu-01-definicion-objetivo.spec.ts:26:3 › TC-HU01-02 (603ms)`
  - **Aserciones Verificadas**: Error visible en `data-testid="error-validacion-objetivo"`, contiene texto *"al menos 10 caracteres"*, la URL se mantiene en `/`.

#### TC-HU01-03: Restricción estricta del rango de pasos en backend (1 a 5)
- **Criterio BDD**:
  - **Dado** que se envía una petición con un número de pasos fuera del rango permitido (ej. 0 o 8),
  - **Cuando** el backend procesa la solicitud mediante su validador Zod,
  - **Entonces** rechaza la petición con código HTTP 400 y mensaje de error tipado, impidiendo registros fuera de presupuesto en SQLite.
- **Endpoint evaluado**: `POST /api/investigations`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 18:38:53 (ISO: 2026-11-24T23:38:53Z)
  - **Duración**: 362ms
  - **Log Playwright**: `ok 3 [chromium] › e2e\hu-01-definicion-objetivo.spec.ts:40:3 › TC-HU01-03 (362ms)`
  - **Aserciones Verificadas**: `POST` con `maxSteps: 8` retorna HTTP 400 con mensaje *"El límite máximo de pasos permitido en el arnés es de 5"*; `POST` con `maxSteps: 0` retorna HTTP 400.

#### TC-HU01-04: Activación de aprobación previa de plan (Human-in-the-loop)
- **Criterio BDD**:
  - **Dado** que el usuario activa el switch `data-testid="switch-aprobar-plan"`,
  - **Cuando** envía un objetivo válido y pulsa `data-testid="btn-iniciar-investigacion"`,
  - **Entonces** el registro en la base de datos se crea con `requirePlanApproval = true` y el monitor refleja la configuración de visto bueno requerida.
- **Selectores `data-testid`**:
  - `switch-aprobar-plan`
  - `input-objetivo`
  - `btn-iniciar-investigacion`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 18:38:54 (ISO: 2026-11-24T23:38:54Z)
  - **Duración**: 1.1s
  - **Log Playwright**: `ok 4 [chromium] › e2e\hu-01-definicion-objetivo.spec.ts:66:3 › TC-HU01-04 (1.1s)`
  - **Aserciones Verificadas**: Switch verificado, envío correcto, navegación a `/investigaciones/[id]` y presencia del indicador *"Aprobación de Plan Requerida"*.

---

### HU-02: Planificación Estructurada y Aprobación Humana del Plan

- **Estado de la Historia**: **VALIDADA**
- **Aprobación Humana**: **Otorgada formalmente por el usuario** (Validación funcional y visual completada con éxito).
- **Resultado de Pruebas Automatizadas**: **PASS (3/3 superados)** y Regresión 7/7 superada en entorno aislado `prisma/test.db` y modo simulado.

#### TC-HU02-01: Despliegue y validación estructural del plan
- **Criterio BDD**:
  - **Dado** que una investigación entra en estado de planificación,
  - **Cuando** el modelo procesa el objetivo,
  - **Entonces** genera de 2 a 4 tareas en `data-testid="lista-tareas-plan"` y el arnés valida mediante Zod que cada tarea cuenta con `stepOrder`, `title` y `description`.
- **Selectores `data-testid`**:
  - `btn-nueva-investigacion`
  - `input-objetivo`
  - `input-max-pasos`
  - `btn-iniciar-investigacion`
  - `lista-tareas-plan`
  - `indicador-estado-agente`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 20:08:00 (ISO: 2026-11-25T01:08:00Z)
  - **Duración**: 4.5s
  - **Log Playwright**: `ok 5 [chromium] › e2e\hu-02-planificacion-aprobacion.spec.ts:8:3 › TC-HU02-01 (4.5s)`
  - **Aserciones Verificadas**: Despliegue de tareas en `lista-tareas-plan`, conteo de tareas $\ge 2$ y $\le 4$, prefijos "Paso 1:" y "Paso 2:" visibles, transición a `EXECUTING`.

#### TC-HU02-02: Aprobación humana del plan (Human in the loop)
- **Criterio BDD**:
  - **Dado** que la investigación se configuró con `requirePlanApproval = true` y el plan está listo,
  - **Cuando** el estado cambia a `WAITING_APPROVAL` y el usuario pulsa `data-testid="btn-aprobar-plan"`,
  - **Entonces** el arnés transiciona el estado a `EXECUTING` y comienza la invocación de herramientas MCP.
- **Selectores `data-testid`**:
  - `switch-aprobar-plan`
  - `indicador-estado-agente`
  - `seccion-aprobacion-plan`
  - `btn-aprobar-plan`
  - `contador-llamadas-mcp`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 20:08:05 (ISO: 2026-11-25T01:08:05Z)
  - **Duración**: 7.8s
  - **Log Playwright**: `ok 6 [chromium] › e2e\hu-02-planificacion-aprobacion.spec.ts:41:3 › TC-HU02-02 (7.8s)`
  - **Aserciones Verificadas**: Pausa en `WAITING_APPROVAL`, llamada a herramientas en `0 / 10`, clic en `btn-aprobar-plan`, transición a `EXECUTING` y remoción del banner de aprobación.

#### TC-HU02-03: Rechazo del plan por el usuario
- **Criterio BDD**:
  - **Dado** que la investigación se encuentra en `WAITING_APPROVAL`,
  - **Cuando** el usuario pulsa `data-testid="btn-rechazar-plan"`,
  - **Entonces** el sistema cambia el estado a `CANCELLED`, muestra un mensaje de interrupción y no ejecuta ninguna llamada a herramientas MCP.
- **Selectores `data-testid`**:
  - `btn-rechazar-plan`
  - `indicador-estado-agente`
  - `alerta-plan-rechazado`
  - `contador-llamadas-mcp`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 20:08:08 (ISO: 2026-11-25T01:08:08Z)
  - **Duración**: 4.9s
  - **Log Playwright**: `ok 7 [chromium] › e2e\hu-02-planificacion-aprobacion.spec.ts:70:3 › TC-HU02-03 (4.9s)`
  - **Aserciones Verificadas**: Clic en `btn-rechazar-plan`, transición inmediata a `CANCELLED`, despliegue de alerta informativa y preservación de herramientas MCP en `0 / 10`.

---

### HU-03: Invocación de Herramientas MCP con Contratos Zod y Defensa SSRF

- **Estado de la Historia**: **VALIDADA**
- **Aprobación Humana**: **Otorgada formalmente por el usuario** (Validación funcional y visual completada con éxito tras solventar incidencias y verificar la suite de regresión 11/11 PASS).
- **Cobertura y Modo de Ejecución**: Validado exhaustivamente en modo simulado determinista (`MOCK_AGENT=true` sobre `dev.db` y `test.db`). Las integraciones con servicios externos en vivo (`BRAVE_SEARCH_API_KEY` en producción e indexación web irrestricta) quedan delimitadas para verificación en despliegue real con API keys reales.
- **Resultado de Pruebas Automatizadas**: **PASS (4/4 superados)** y Regresión acumulada 11/11 PASS en entorno aislado `prisma/test.db` y modo simulado en puerto 3104.

#### TC-HU03-01: Validación estricta de contrato Zod en búsqueda (search_web)
- **Criterio BDD**:
  - **Dado** que el agente invoca la herramienta `search_web`,
  - **Cuando** el arnés valida los parámetros contra `SearchInputSchema`,
  - **Entonces** despacha la consulta al proveedor configurado y valida la respuesta contra `SearchOutputSchema` antes de inyectarla al contexto, almacenando las referencias en SQLite con HTTPS validado y mostrándolas en la pestaña de fuentes.
- **Selectores `data-testid`**:
  - `btn-nueva-investigacion`
  - `input-objetivo`
  - `input-max-pasos`
  - `btn-iniciar-investigacion`
  - `indicador-estado-agente`
  - `tab-fuentes`
  - `lista-fuentes-consultadas`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 22:50:20 (ISO: 2026-11-25T03:50:20Z)
  - **Duración**: 17.4s (en suite individual) / 8.5s (en regresión)
  - **Log Playwright**: `ok 1 [chromium] › e2e\hu-03-mcp-contratos-ssrf.spec.ts:8:3 › TC-HU03-01: Validación estricta de contrato Zod en búsqueda (search_web)`
  - **Aserciones Verificadas**: Estado HTTP 200, validación Zod de `SearchOutputSchema` exitosa (`body.success = true`), presencia de campos `title`, `snippet` y `url` con protocolo `https://`, persistencia relacional en tabla `SourceReference` y confirmación visual de badge `HTTPS Validado` en `lista-fuentes-consultadas`.

#### TC-HU03-02: Detección y manejo de contrato MCP inválido (SCHEMA_INVALID)
- **Criterio BDD**:
  - **Dado** que una herramienta MCP retorna una respuesta con esquema corrupto o tipos inválidos,
  - **Cuando** el validador Zod detecta la discrepancia en tiempo de ejecución,
  - **Entonces** el arnés no quiebra la aplicación, captura el fallo en `{ success: false, errorType: 'SCHEMA_INVALID' }`, preserva el estado del agente y registra el evento con estado FAILED en la bitácora de trazabilidad de SQLite.
- **Selectores `data-testid`**:
  - `btn-nueva-investigacion`
  - `input-objetivo`
  - `btn-iniciar-investigacion`
  - `indicador-estado-agente`
  - `tab-trazabilidad`
  - `consola-logs-arnes`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 22:50:26 (ISO: 2026-11-25T03:50:26Z)
  - **Duración**: 6.0s (en suite individual) / 5.3s (en regresión)
  - **Log Playwright**: `ok 2 [chromium] › e2e\hu-03-mcp-contratos-ssrf.spec.ts:56:3 › TC-HU03-02: Detección y manejo de contrato MCP inválido (SCHEMA_INVALID)`
  - **Aserciones Verificadas**: Captura inmediata del error tipado `SCHEMA_INVALID`, mensaje descriptivo sobre la falta de campos en `SearchOutputSchema`, registro en la tabla `ToolExecution` con estado `FAILED` y visualización del fallo en `consola-logs-arnes`.

#### TC-HU03-03: Bloqueo integral de SSRF y tratamiento de datos no confiables (SSRF_BLOCKED)
- **Criterio BDD**:
  - **Dado** que el agente intenta leer una URL mediante `fetch_url` con una dirección perteneciente a rangos privados o protegidos,
  - **Cuando** el backend ejecuta la validación de protocolo HTTPS y la inspección de direcciones IP (loopback `127.0.0.1`, subredes privadas RFC 1918 `192.168.x.x`, etc.) tanto en DNS como en saltos de redirección,
  - **Entonces** bloquea la petición inmediatamente retornando error tipado `SSRF_BLOCKED`, impidiendo la apertura de sockets a redes internas y registrando la incidencia en `ToolExecution`.
- **Selectores `data-testid`**:
  - `btn-nueva-investigacion`
  - `input-objetivo`
  - `btn-iniciar-investigacion`
  - `indicador-estado-agente`
  - `tab-trazabilidad`
  - `consola-logs-arnes`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 22:50:32 (ISO: 2026-11-25T03:50:32Z)
  - **Duración**: 6.1s (en suite individual) / 5.3s (en regresión)
  - **Log Playwright**: `ok 3 [chromium] › e2e\hu-03-mcp-contratos-ssrf.spec.ts:97:3 › TC-HU03-03: Bloqueo integral de SSRF y tratamiento de datos no confiables (SSRF_BLOCKED)`
  - **Aserciones Verificadas**: Bloqueo comprobado para `https://127.0.0.1:8080/internal/admin` (`errorType: SSRF_BLOCKED`), bloqueo para `https://192.168.1.1/router/config` (`errorType: SSRF_BLOCKED`) y trazabilidad persistida con evento `fetch_url • FAILED`.

#### TC-HU03-04: Poda de contexto en lectura web (Context Pruning <= 1,500 palabras)
- **Criterio BDD**:
  - **Dado** que se lee una página web externa pública extensa,
  - **Cuando** el arnés procesa el cuerpo HTML,
  - **Entonces** elimina scripts, estilos, navegación y pies de página, recorta el texto a un máximo de 1.500 palabras, lo encapsula dentro de etiquetas `<external_source_content url="{url}">...</external_source_content>` y almacena la referencia en SQLite.
- **Selectores `data-testid`**:
  - `btn-nueva-investigacion`
  - `input-objetivo`
  - `btn-iniciar-investigacion`
  - `indicador-estado-agente`
  - `tab-fuentes`
  - `lista-fuentes-consultadas`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-24 22:50:38 (ISO: 2026-11-25T03:50:38Z)
  - **Duración**: 6.7s (en suite individual) / 5.2s (en regresión)
  - **Log Playwright**: `ok 4 [chromium] › e2e\hu-03-mcp-contratos-ssrf.spec.ts:153:3 › TC-HU03-04: Poda de contexto en lectura web (Context Pruning <= 1,500 palabras)`
  - **Aserciones Verificadas**: `wordCount <= 1500`, flag `truncated = true`, presencia de etiquetas `<external_source_content>` y `</external_source_content>`, ausencia de scripts (`<script>`) o estilos (`<style>`), y visualización de la fuente en `lista-fuentes-consultadas`.

---

### HU-04: Panel de Observabilidad y Trazabilidad en Tiempo Real

- **Estado de la Historia**: **VALIDADA**
- **Aprobación Humana**: **Otorgada formalmente por el usuario** (Validación funcional y visual completada con éxito tras solventar incidencias y verificar la suite de regresión 14/14 PASS).
- **Avance de Harness Engineering**: **Capacidad 3 (Observabilidad y trazabilidad)** consolidada en backend y frontend (persistencia relacional en SQLite, bitácora cronológica, diferenciación de errores controlados, contadores de consumo/presupuesto y sanitización perimetral de credenciales).
- **Resultado de Pruebas Automatizadas**: **PASS (3/3 superados)** y Regresión acumulada 14/14 PASS en entorno aislado `prisma/test.db` y modo simulado en puerto 3104.

#### TC-HU04-01: Visualización cronológica de eventos, inputs validados, outputs, latencia y métricas de presupuesto
- **Criterio BDD**:
  - **Dado** que una investigación ejecuta herramientas MCP en modo simulado o real,
  - **Cuando** el usuario accede a la pestaña `data-testid="tab-trazabilidad"`,
  - **Entonces** `data-testid="consola-logs-arnes"` muestra cada evento cronológicamente con nombre de herramienta, argumentos validados, respuesta, tiempo en milisegundos, número de intento, estado diferenciado (`SUCCESS` vs `FAILED`), distintivo claro del modo (`SIMULACIÓN DETERMINISTA` vs `PRODUCCIÓN EN VIVO`), y el panel de consumo de recursos y presupuestos actualizados en tiempo real.
- **Selectores `data-testid`**:
  - `tab-trazabilidad`
  - `consola-logs-arnes`
  - `resumen-presupuesto-trazabilidad`
  - `log-input-payload`
  - `log-output-payload`
  - `contador-pasos`
  - `contador-llamadas-mcp`
  - `contador-reintentos`
  - `contador-tokens`
  - `temporizador-global`
  - `badge-modo-ejecucion`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 20:31:00 (ISO: 2026-11-26T01:31:00Z)
  - **Duración**: 16.9s (en suite individual) / 7.0s (en regresión)
  - **Log Playwright**: `ok 1 [chromium] › e2e\hu-04-observabilidad-trazabilidad.spec.ts:9:3 › TC-HU04-01`
  - **Aserciones Verificadas**: Consola de logs visible, tarjeta de resumen de presupuestos con contadores verificados (Llamadas MCP: 2/10), contadores de cabecera sincronizados, badge de modo simulado verificado, operaciones diferenciadas con `[ÉXITO]` y `[ERROR CONTROLADO]`, captura de error `SSRF_BLOCKED`, y bloques preformateados de input/output legibles.

#### TC-HU04-02: Persistencia íntegra de la bitácora tras recarga de página (SQLite)
- **Criterio BDD**:
  - **Dado** que se registraron llamadas en la tabla `ToolExecution` de SQLite,
  - **Cuando** el usuario recarga la página mediante el navegador (`page.reload()`),
  - **Entonces** todas las entradas de la bitácora persisten en pantalla reflejando fielmente los datos guardados en SQLite, conservando los detalles de ejecución, estados, tiempos y payloads.
- **Selectores `data-testid`**:
  - `tab-trazabilidad`
  - `consola-logs-arnes`
  - `log-input-payload`
  - `log-output-payload`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 20:31:06 (ISO: 2026-11-26T01:31:06Z)
  - **Duración**: 6.0s (en suite individual) / 6.3s (en regresión)
  - **Log Playwright**: `ok 2 [chromium] › e2e\hu-04-observabilidad-trazabilidad.spec.ts:84:3 › TC-HU04-02`
  - **Aserciones Verificadas**: Persistencia íntegra confirmada tras recarga de página desde SQLite (`test.db`), visualización de evento `search_web`, estado `SUCCESS` y payloads de consulta y resultados conservados intactos.

#### TC-HU04-03: Protección y enmascaramiento estricto de credenciales y datos sensibles en la traza
- **Criterio BDD**:
  - **Dado** que se procesa una petición que incluye claves de API (ej. `AIza...`, `sk-...`, `Bearer...`) o credenciales,
  - **Cuando** la traza de auditoría persiste y renderiza los payloads de entrada y salida,
  - **Entonces** la consola de observabilidad muestra las credenciales redactadas (`[REDACTED]` o máscara segura), impidiendo la exposición de secretos en la interfaz o en el almacenamiento visible.
- **Selectores `data-testid`**:
  - `tab-trazabilidad`
  - `consola-logs-arnes`
  - `log-input-payload`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 20:31:12 (ISO: 2026-11-26T01:31:12Z)
  - **Duración**: 6.5s (en suite individual) / 6.3s (en regresión)
  - **Log Playwright**: `ok 3 [chromium] › e2e\hu-04-observabilidad-trazabilidad.spec.ts:124:3 › TC-HU04-03`
  - **Aserciones Verificadas**: Invocación con clave `AIzaSyD-FakeGeminiKey...` y token confidencial; verificación de que el texto plano confidencial no aparece en la bitácora (`consolaLogs not.toContainText`), confirmando enmascaramiento activo `[REDACTED]`.

---

### HU-05: Síntesis del Informe con Referencias, Evals y Descarga Markdown

- **Estado de la Historia**: **VALIDADA**
- **Aprobación Humana**: **Otorgada formalmente por el usuario** (Validación funcional y visual completada con éxito en modo simulado; pruebas automatizadas Playwright 4/4 PASS y suite de regresión 18/18 PASS. Se deja constancia de que la validación en modo real con Gemini y servidores MCP en vivo se llevará a cabo al completar las siete historias de usuario).
- **Avance de Harness Engineering**: **Capacidad 2 (Evaluaciones de calidad de IA - Evals)** plenamente consolidada y validada en modo simulado: verificación estructural estricta (5 secciones obligatorias), evaluación de Groundedness ($\ge 90\%$), detección algorítmica de enlaces alucinados o inseguros, demostración de no conformidad (`EVALS: FAIL`), persistencia relacional en SQLite y diferenciación explícita entre modo simulado y real.
- **Resultado de Pruebas Automatizadas**: **PASS (4/4 superados)** y Regresión acumulada 18/18 PASS en entorno aislado `prisma/test.db` y modo simulado en puerto 3104.

#### TC-HU05-01: Estructura formal del informe en cinco secciones obligatorias y referencias HTTPS
- **Criterio BDD**:
  - **Dado** que el agente sintetiza el informe de investigación,
  - **Cuando** el usuario visualiza la pestaña `data-testid="tab-informe"`,
  - **Entonces** `data-testid="contenedor-informe"` presenta rigurosamente las **cinco secciones obligatorias**: 1. Objetivo de la investigación, 2. Resumen Ejecutivo, 3. Hallazgos Principales, 4. Conclusiones y 5. Fuentes Consultadas en `data-testid="seccion-referencias"` con URLs `https://` válidas y auditables.
- **Selectores `data-testid`**:
  - `tab-informe`
  - `btn-sintetizar-informe`
  - `panel-evals-reporte`
  - `contenedor-informe`
  - `seccion-referencias`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 21:32:00 (ISO: 2026-11-26T02:32:00Z)
  - **Duración**: 17.4s (en suite individual) / 7.4s (en regresión)
  - **Log Playwright**: `ok 1 [chromium] › e2e\hu-05-informe-evals-descarga.spec.ts:12:3 › TC-HU05-01: Generación del informe con las 5 secciones obligatorias y referencias HTTPS`
  - **Aserciones Verificadas**: Presencia verificada de las cinco secciones obligatorias en Markdown ("Objetivo de la investigación", "Resumen Ejecutivo", "Hallazgos Principales", "Conclusiones", "Fuentes Consultadas") y presencia de al menos 1 enlace de referencia verificado con protocolo estricto HTTPS (`/^https:\/\//`).

#### TC-HU05-02: Suite de Evals de IA: score estructural (1.0) y groundedness (>= 0.90)
- **Criterio BDD**:
  - **Dado** un informe conforme respaldado por fuentes consultadas,
  - **Cuando** el arnés ejecuta la evaluación automatizada `evaluateReport()`,
  - **Entonces** `data-testid="panel-evals-reporte"` muestra `EVALS: PASS`, score estructural 1.0, groundedness $\ge 0.90$, cero referencias alucinadas y distintivo de modo simulado/real.
- **Selectores `data-testid`**:
  - `tab-informe`
  - `btn-sintetizar-informe`
  - `panel-evals-reporte`
  - `badge-evals-resultado`
  - `score-estructural`
  - `score-groundedness`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 21:32:05 (ISO: 2026-11-26T02:32:05Z)
  - **Duración**: 4.5s (en suite individual) / 4.2s (en regresión)
  - **Log Playwright**: `ok 2 [chromium] › e2e\hu-05-informe-evals-descarga.spec.ts:55:3 › TC-HU05-02: Evaluación de calidad con Evals PASS (Estructural 1.0, Groundedness >= 0.90)`
  - **Aserciones Verificadas**: Insignia `badge-evals-resultado` muestra `EVALS: PASS`, `score-estructural` registra `1.00 / 1.00`, `score-groundedness` registra `0.95 / 0.90` superando el umbral mínimo del 90%, y etiqueta de modo indica `[EVALUACIÓN SIMULADA DETERMINISTA]`.

#### TC-HU05-03: Demostración visual de informe no conforme con fallo de Evals y motivos de incumplimiento
- **Criterio BDD**:
  - **Dado** un informe que carece de secciones obligatorias o introduce afirmaciones/enlaces no sustentados (alucinados),
  - **Cuando** el arnés evalúa el contenido,
  - **Entonces** `data-testid="panel-evals-reporte"` marca `EVALS: FAIL`, muestra score de groundedness $< 0.90$ y lista visualmente los motivos de incumplimiento y referencias sospechosas en `data-testid="lista-motivos-fallo-evals"`.
- **Selectores `data-testid`**:
  - `tab-informe`
  - `btn-simular-fallo-evals`
  - `panel-evals-reporte`
  - `badge-evals-resultado`
  - `lista-motivos-fallo-evals`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 21:32:11 (ISO: 2026-11-26T02:32:11Z)
  - **Duración**: 5.1s (en suite individual) / 5.0s (en regresión)
  - **Log Playwright**: `ok 3 [chromium] › e2e\hu-05-informe-evals-descarga.spec.ts:88:3 › TC-HU05-03: Demostración visual de no conformidad de Evals (Evals FAIL, Groundedness < 0.90 y motivos de fallo)`
  - **Aserciones Verificadas**: Insignia `badge-evals-resultado` cambia a `EVALS: FAIL`, contenedor `lista-motivos-fallo-evals` visible listando anomalías concretas (falta de sección obligatoria, enlace no seguro y enlace alucinado no devuelto por MCP).

#### TC-HU05-04: Descarga del archivo Markdown (.md) y copiado al portapapeles
- **Criterio BDD**:
  - **Dado** un informe desplegado en pantalla,
  - **Cuando** el usuario pulsa `data-testid="btn-descargar-markdown"`,
  - **Entonces** se dispara la descarga de un archivo `.md` conteniendo el informe completo; y al pulsar `data-testid="btn-copiar-informe"`, el contenido se copia al portapapeles con confirmación visual `data-testid="aviso-copiado"`.
- **Selectores `data-testid`**:
  - `tab-informe`
  - `btn-sintetizar-informe`
  - `btn-copiar-informe`
  - `aviso-copiado`
  - `btn-descargar-markdown`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 21:32:16 (ISO: 2026-11-26T02:32:16Z)
  - **Duración**: 5.5s (en suite individual) / 5.7s (en regresión)
  - **Log Playwright**: `ok 4 [chromium] › e2e\hu-05-informe-evals-descarga.spec.ts:119:3 › TC-HU05-04: Copia al portapapeles y descarga de archivo Markdown`
  - **Aserciones Verificadas**: Clic en `btn-copiar-informe` despliega aviso `¡Informe copiado al portapapeles!` en `aviso-copiado`; captura del evento de descarga (`waitForEvent('download')`) al pulsar `btn-descargar-markdown` confirmando extensión de archivo sugerido `.md`.

---

### HU-06: Control Humano de Cancelación, Presupuestos y Resultados Parciales

- **Estado de la Historia**: **VALIDADA**
- **Aprobación Humana**: **Otorgada formalmente por el usuario** (Validación funcional y visual completada con éxito en modo simulado).
- **Resultado de Pruebas Automatizadas**: **PASS (4/4 superados)** y Regresión acumulada 22/22 superada en entorno aislado `prisma/test.db` y modo simulado.
- **Avance de Harness Engineering**: **Capacidad 6 (Recuperación ante fallos, reintentos subordinados y preservación de estado)** y **Capacidad 4 (Límites y permisos)** validadas en modo simulado; validación en modo real con proveedores externos pendiente de ejecución al concluir las 7 historias de usuario.

#### TC-HU06-01: Cancelación manual con preservación de fuentes y generación de informe parcial (isPartial = true)
- **Criterio BDD**:
  - **Dado** que una investigación se encuentra en ejecución (`EXECUTING`),
  - **Cuando** el usuario hace clic en `data-testid="btn-detener-investigacion"`,
  - **Entonces** el backend emite la señal de aborto, actualiza el estado de la investigación a `CANCELLED`, detiene llamadas pendientes, conserva íntegramente las fuentes y trazas en SQLite, sintetiza un informe parcial (`isPartial = true`) y muestra la alerta visual `data-testid="aviso-informe-parcial"`.
- **Selectores `data-testid`**:
  - `indicador-estado-agente`
  - `btn-detener-investigacion`
  - `alerta-plan-rechazado`
  - `tab-informe`
  - `badge-informe-parcial`
  - `aviso-informe-parcial`
  - `contenedor-informe`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 22:07:30 (ISO: 2026-11-26T03:07:30Z)
  - **Duración**: 13.8s
  - **Log Playwright**: `ok 1 [chromium] › e2e\hu-06-cancelacion-recuperacion.spec.ts:10:3 › TC-HU06-01: Cancelación manual con preservación de fuentes y generación de informe parcial (isPartial = true) (13.8s)`
  - **Aserciones Verificadas**: Clic en `btn-detener-investigacion` cambia el estado a `CANCELLED`, despliega `alerta-plan-rechazado` informando la detención, navega a `tab-informe` donde se muestra el banner de advertencia `aviso-informe-parcial`, la insignia `badge-informe-parcial` (`INFORME PARCIAL (CANCELADO / ERROR)`), la sección de fuentes preservadas intacta y el badge `badge-evals-informe-parcial`.

#### TC-HU06-02: Recuperación ante fallo temporal con reintento subordinado exitoso (intento 1 RETRY, intento 2 SUCCESS)
- **Criterio BDD**:
  - **Dado** que una llamada a herramienta MCP experimenta un fallo temporal transitorio (`RATE_LIMITED` o `TIMEOUT`),
  - **Cuando** el arnés intercepta el error y evalúa que no se han superado los 120s de tiempo ni las 10 llamadas permitidas,
  - **Entonces** ejecuta un reintento con retroceso exponencial, registra el primer intento en la bitácora con estado `RETRY`, logra respuesta exitosa en el segundo intento (`SUCCESS`), y actualiza el contador de reintentos en cabecera.
- **Selectores `data-testid`**:
  - `btn-demo-retry-exito`
  - `contador-reintentos`
  - `tab-trazabilidad`
  - `consola-logs-arnes`
  - `item-log-herramienta`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 22:07:44 (ISO: 2026-11-26T03:07:44Z)
  - **Duración**: 13.3s
  - **Log Playwright**: `ok 2 [chromium] › e2e\hu-06-cancelacion-recuperacion.spec.ts:60:3 › TC-HU06-02: Fallo temporal con reintento exitoso (1 RETRY, 1 SUCCESS) (13.3s)`
  - **Aserciones Verificadas**: Disparo del botón demo `btn-demo-retry-exito` incrementa `contador-reintentos` a `1 / 2 (por llamada)`, registra en la bitácora un intento inicial con estado `RETRY` por `RATE_LIMITED` y un intento final con estado `SUCCESS`.

#### TC-HU06-03: Fallo persistente con agotamiento de 2 reintentos y degradación elegante
- **Criterio BDD**:
  - **Dado** que una herramienta MCP falla de manera continua en tres intentos consecutivos,
  - **Cuando** el arnés agota los dos reintentos máximos configurados (3 intentos totales),
  - **Entonces** registra los dos primeros intentos como `RETRY` y el último como `FAILED`, no quiebra el flujo del agente, y permite continuar hacia la síntesis con degradación elegante.
- **Selectores `data-testid`**:
  - `btn-demo-retry-agotado`
  - `contador-reintentos`
  - `tab-trazabilidad`
  - `item-log-herramienta`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 22:07:58 (ISO: 2026-11-26T03:07:58Z)
  - **Duración**: 13.5s
  - **Log Playwright**: `ok 3 [chromium] › e2e\hu-06-cancelacion-recuperacion.spec.ts:98:3 › TC-HU06-03: Fallo persistente con agotamiento de 2 reintentos (2 RETRY, 1 FAILED) (13.5s)`
  - **Aserciones Verificadas**: Clic en `btn-demo-retry-agotado` registra exactamente 3 llamadas (1 inicial + 2 reintentos), registrando los intentos 1 y 2 con badge `RETRY` (`TIMEOUT [RETRY]`) y el intento 3 con badge `FAILED` (`TIMEOUT [FAILED]`), sin interrupción fatal de la UI.

#### TC-HU06-04: No-reintento ante errores fatales/seguridad (SSRF_BLOCKED / SCHEMA_INVALID) y corte global por presupuesto
- **Criterio BDD**:
  - **Dado** un error de seguridad (`SSRF_BLOCKED`) o violación de contrato (`SCHEMA_INVALID`),
  - **Cuando** el arnés procesa el fallo,
  - **Entonces** aplica fail-fast estricto sin efectuar reintentos (intento único registrado como `FAILED`); y ante una investigación cancelada o con tiempo global agotado (> 120s), el backend rechaza inmediatamente nuevas peticiones a herramientas MCP.
- **Selectores `data-testid`**:
  - `btn-test-ssrf`
  - `item-log-herramienta`
  - `contador-reintentos`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-25 22:08:12 (ISO: 2026-11-26T03:08:12Z)
  - **Duración**: 13.6s
  - **Log Playwright**: `ok 4 [chromium] › e2e\hu-06-cancelacion-recuperacion.spec.ts:139:3 › TC-HU06-04: No-reintento ante errores de seguridad (SSRF_BLOCKED) y corte global por presupuesto (13.6s)`
  - **Aserciones Verificadas**: La prueba de SSRF registra un único intento fallido `FAILED` (`SSRF_BLOCKED`) sin reintentos (`contador-reintentos` en 0); la invocación sobre investigación cancelada es rechazada con código HTTP 400 y mensaje `INVESTIGATION_CANCELLED`; la invocación simulando timeout global (> 120s) es rechazada con código HTTP 408 y mensaje `TIMEOUT_EXCEEDED`.

---

### HU-07: Panel de Configuración, Diagnóstico y Simulación del Arnés

- **Estado de la Historia**: **VALIDADA**
- **Aprobación Humana**: **Otorgada formalmente por el usuario** (Validación funcional y visual completada con éxito en modo simulado tras superar 4/4 pruebas y regresión acumulada 26/26 PASS; culminación formal de las 7 historias de usuario y cobertura completa de las 6 capacidades de Harness Engineering en modo simulado, quedando registrada como pendiente la configuración de servicios externos y la validación integral en modo real).
- **Resultado de Pruebas Automatizadas**: **PASS (4/4 superados)** en entorno aislado `prisma/test.db` y modo simulado determinista; regresión completa HU-01 a HU-07 con **26/26 superados (100% de éxito)**.

#### TC-HU07-01: Auditoría de estado de Gemini, herramientas MCP y límites del arnés en /configuracion
- **Criterio BDD**:
  - **Dado** que el usuario navega a la vista de configuración y diagnóstico `/configuracion`,
  - **Cuando** la página carga sus diagnósticos desde el backend (`GET /api/diagnostics`),
  - **Entonces** se muestran los títulos y tarjetas de estado para Google Gemini API (`estado-gemini-api`), Brave Search MCP (`card-mcp-brave`), DuckDuckGo MCP (`card-mcp-duckduckgo`) y Fetch / Web Reader MCP (`card-mcp-fetch`), junto con los 6 límites y presupuestos de Harness Engineering (`limite-pasos` [1-5], `limite-llamadas-mcp` [10], `limite-tokens` [25,000], `limite-timeout` [120s], `limite-poda-fuentes` [1,500 palabras] y `limite-groundedness` [90%]).
- **Selectores `data-testid`**:
  - `titulo-configuracion`
  - `estado-gemini-api`
  - `lista-servidores-mcp`
  - `card-mcp-brave`
  - `card-mcp-duckduckgo`
  - `card-mcp-fetch`
  - `panel-limites-presupuestos`
  - `limite-pasos`
  - `limite-llamadas-mcp`
  - `limite-tokens`
  - `limite-timeout`
  - `limite-poda-fuentes`
  - `limite-groundedness`
- **Estado**: [PASS]
- **Resultado**: [Aprobado técnicamente / Pendiente de aprobación humana]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-26 00:42:25 (ISO: 2026-11-26T05:42:25Z)
  - **Duración**: 2.5s
  - **Log Playwright**: `ok 1 [chromium] › e2e\hu-07-configuracion-diagnostico.spec.ts:4:3 › TC-HU07-01: Auditoría de estado de Gemini, herramientas MCP y límites del arnés en /configuracion (2.5s)`
  - **Aserciones Verificadas**: Panel `/configuracion` renderizado con cabeceras `Harness Engineering Core`, tarjetas de los 4 servicios visibles, y panel de límites visualizando 1-5 pasos, 10 llamadas MCP, 25,000 tokens, 120s timeout, 1,500 palabras de poda y 90% mínimo de groundedness.

#### TC-HU07-02: Comprobación de conectividad activa y renderizado de resultados en panel de diagnóstico
- **Criterio BDD**:
  - **Dado** que el usuario se encuentra en `/configuracion`,
  - **Cuando** hace clic en el botón `data-testid="btn-probar-conectividad"`,
  - **Entonces** el sistema despacha una solicitud `POST /api/diagnostics/test`, muestra el indicador de carga y renderiza en `data-testid="panel-diagnostico"` los resultados individuales de conectividad con latencias en milisegundos (`ms`), códigos de estado y distintivo de simulación determinista o real.
- **Selectores `data-testid`**:
  - `btn-probar-conectividad`
  - `panel-diagnostico`
- **Estado**: [PASS]
- **Resultado**: [Aprobado técnicamente / Pendiente de aprobación humana]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-26 00:42:27 (ISO: 2026-11-26T05:42:27Z)
  - **Duración**: 2.0s
  - **Log Playwright**: `ok 2 [chromium] › e2e\hu-07-configuracion-diagnostico.spec.ts:58:3 › TC-HU07-02: Comprobación de conectividad activa y renderizado de resultados en panel de diagnóstico (2.0s)`
  - **Aserciones Verificadas**: Disparo de prueba de conectividad renderiza el panel de diagnóstico, confirma reporte para Gemini, Brave y Fetch, incluye latencias en `ms` y preserva modo seguro determinista.

#### TC-HU07-03: Auditoría del control de simulación determinista (toggle-mock-global) y estados diferenciados
- **Criterio BDD**:
  - **Dado** que la suite se ejecuta en entorno de pruebas automatizadas con `MOCK_AGENT="true"`,
  - **Cuando** se inspecciona el selector global `data-testid="toggle-mock-global"` en `/configuracion`,
  - **Entonces** la casilla permanece activada (checked) y los distintivos de estado de los servicios reflejan inequívocamente `MODO SIMULADO`, diferenciándolos visualmente de los estados `CONECTADO`, `DEGRADADO`, `DESCONECTADO` o `NO CONFIGURADO`.
- **Selectores `data-testid`**:
  - `toggle-mock-global`
  - `estado-gemini-api`
  - `card-mcp-brave`
  - `card-mcp-fetch`
- **Estado**: [PASS]
- **Resultado**: [Aprobado técnicamente / Pendiente de aprobación humana]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-26 00:42:28 (ISO: 2026-11-26T05:42:28Z)
  - **Duración**: 1.5s
  - **Log Playwright**: `ok 3 [chromium] › e2e\hu-07-configuracion-diagnostico.spec.ts:82:3 › TC-HU07-03: Auditoría del control de simulación determinista (toggle-mock-global) y estados diferenciados (1.5s)`
  - **Aserciones Verificadas**: Casilla `toggle-mock-global` visible y checked; badges de Gemini, Brave y Fetch muestran texto `MODO SIMULADO` garantizando cero llamadas y cero costos externos no autorizados.

#### TC-HU07-04: Prevención de fallback silencioso: rechazo en backend ante solicitud real sin credenciales
- **Criterio BDD**:
  - **Dado** un entorno o solicitud donde se intente ejecutar una investigación en modo real (`isMock: false`) sin disponer de `GEMINI_API_KEY` configurada,
  - **Cuando** el cliente envía la petición `POST /api/investigations`,
  - **Entonces** el backend rechaza de forma inmediata y explícita la creación con código HTTP 400 y mensaje de error tipado (`MISSING_CREDENTIALS`), sin caer de manera silenciosa o desapercibida en modo simulado; y en frontend se muestra la advertencia `data-testid="alerta-credenciales-faltantes"` o `data-testid="alerta-sin-credenciales-real"`.
- **Selectores / Endpoints evaluados**:
  - `POST /api/investigations` (con `isMock: false`)
  - `data-testid="alerta-sin-credenciales-real"`
  - `data-testid="link-volver-dashboard"`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-26 00:42:29 (ISO: 2026-11-26T05:42:29Z)
  - **Duración**: 1.1s
  - **Log Playwright**: `ok 4 [chromium] › e2e\hu-07-configuracion-diagnostico.spec.ts:105:3 › TC-HU07-04: Prevención de fallback silencioso: rechazo en backend ante solicitud real sin credenciales (1.1s)`
  - **Aserciones Verificadas**: El backend responde HTTP 400 con error tipado cuando no hay API Key; el frontend notifica la falta de credenciales; el botón de retorno `link-volver-dashboard` redirige fluidamente a `/`.

#### TC-HU07-05: Ejecución integral del ciclo autónomo de investigación (búsqueda, lectura, síntesis y evals sin botones manuales)
- **Criterio BDD**:
  - **Dado** que se ha aprobado un plan de investigación y se despacha la ejecución del ciclo autónomo (`POST /api/investigations/[id]/execute` o mediante `data-testid="btn-ejecutar-ciclo-autonomo"`),
  - **Cuando** el motor de orquestación backend toma control del ciclo de vida,
  - **Entonces** ejecuta secuencialmente las tareas del plan sin requerir pulsaciones de botones de demostración manual, consultando herramientas de búsqueda (`search_web`), extrayendo fuentes seguras podadas (`fetch_url`), sintetizando el informe final estructurado y ejecutando la suite de Evals de calidad con persistencia íntegra en SQLite, alcanzando el estado final `COMPLETED`.
- **Selectores / Endpoints evaluados**:
  - `POST /api/investigations/[id]/execute`
  - `data-testid="btn-ejecutar-ciclo-autonomo"`
  - `data-testid="panel-ejecucion-autonoma"`
  - `data-testid="indicador-ejecucion-autonoma-activa"`
  - `data-testid="indicador-estado-agente"`
  - `data-testid="tab-informe"`
  - `data-testid="contenedor-informe"`
  - `data-testid="evals-score-badge"`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-26 11:04:15 (ISO: 2026-11-26T16:04:15Z)
  - **Duración**: 8.7s
  - **Log Playwright**: `ok 5 [chromium] › e2e\hu-07-configuracion-diagnostico.spec.ts:128:3 › TC-HU07-05: Ejecución integral del ciclo autónomo de investigación (búsqueda, lectura, síntesis y evals sin botones manuales) (8.7s)`
  - **Aserciones Verificadas**: Disparo del endpoint orquestador `/execute`, ejecución autónoma de búsqueda y lectura, transición fluida a `COMPLETED`, persistencia del informe en 5 secciones, presencia de fuentes consultadas, score de Evals visible (`EVALS: PASS`) y regresión global de 27/27 casos superados (100%).

#### TC-HU07-06: Generación y validación de consultas concisas (< 200 caracteres) con objetivos extensos sin SCHEMA_INVALID
- **Criterio BDD**:
  - **Dado** un objetivo de investigación extenso (más de 300 caracteres),
  - **Cuando** el orquestador backend despacha el ciclo autónomo de ejecución y formula consultas a la herramienta `search_web`,
  - **Entonces** la función `buildConciseSearchQuery` extrae y sintetiza consultas de búsqueda concisas y de alto valor semántico garantizando una longitud estricta $\le 180$ caracteres, y el backend valida previamente el contrato Zod `SearchInputSchema` antes de invocar la herramienta, eliminando por completo los fallos por `SCHEMA_INVALID` y permitiendo recabar fuentes fidedignas con éxito.
- **Selectores / Endpoints evaluados**:
  - `POST /api/investigations` (con objetivo > 300 caracteres)
  - `POST /api/investigations/[id]/execute`
  - `toolExecutions` en SQLite
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-26 14:46:50 (ISO: 2026-11-26T19:46:50Z)
  - **Duración**: 1.3s
  - **Log Playwright**: `ok 6 [chromium] › e2e\hu-07-configuracion-diagnostico.spec.ts:196:3 › TC-HU07-06: Generación y validación de consultas concisas (< 200 caracteres) con objetivos extensos sin SCHEMA_INVALID (1.3s)`
  - **Aserciones Verificadas**: Longitud de `query` en todas las llamadas `search_web` verificada en rango $[2, 200]$ caracteres; ninguna llamada falló por `SCHEMA_INVALID`; estado de ejecución exitoso.

#### TC-HU07-07: Gobernanza del temporizador global (pausa en WAITING_APPROVAL, detención al finalizar y ocultamiento de botones demo en modo real)
- **Criterio BDD**:
  - **Dado** el ciclo de vida de una investigación supervisada,
  - **Cuando** el agente está en estado `WAITING_APPROVAL`,
  - **Entonces** el temporizador global se pausa reflejando `Pausado`, diferenciando el tiempo de espera del visto bueno humano del presupuesto de ejecución autónoma (120s); y en modo real (`isMock: false`), los botones de demostración manual de Evals (`btn-sintetizar-informe` y `btn-simular-fallo-evals`) permanecen ocultos; y al culminar la investigación (`COMPLETED`), el temporizador se detiene definitivamente mostrando `Detenido`.
- **Selectores `data-testid`**:
  - `temporizador-global`
  - `btn-aprobar-plan`
  - `btn-sintetizar-informe`
  - `btn-simular-fallo-evals`
  - `indicador-estado-agente`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-26 14:46:53 (ISO: 2026-11-26T19:46:53Z)
  - **Duración**: 11.7s
  - **Log Playwright**: `ok 7 [chromium] › e2e\hu-07-configuracion-diagnostico.spec.ts:245:3 › TC-HU07-07: Gobernanza del temporizador global (pausa en WAITING_APPROVAL, detención al finalizar y ocultamiento de botones demo en modo real) (11.7s)`
  - **Aserciones Verificadas**: Temporizador muestra `Pausado` en `WAITING_APPROVAL`; ausencia de botones de simulación de Evals en modo real (`count === 0`); temporizador congelado en `Detenido` al transicionar a `COMPLETED`.

#### TC-HU07-08: Gestión de fallos de investigación y prevención de presentación como exitosa ante ausencia de fuentes
- **Criterio BDD**:
  - **Dado** una investigación donde las operaciones de consulta no recopilen fuentes externas válidas o las herramientas fallen,
  - **Cuando** el backend evalúa el resultado de la investigación,
  - **Entonces** las tareas con operaciones fallidas no se marcan como `COMPLETED` (se registran como `FAILED`), la investigación no se declara falsamente como exitosa (estado final `FAILED`), y el informe se marca inequívocamente como parcial/no concluyente (`isPartial: true`).
- **Selectores / Endpoints evaluados**:
  - `POST /api/investigations/[id]/execute`
  - `PlanTask.status` (`FAILED`)
  - `Investigation.status` (`FAILED` ante ausencia de fuentes)
  - `Report.isPartial`
- **Estado**: [PASS]
- **Resultado**: [Aprobado]
- **Evidencias de QA**:
  - **Fecha/Hora de Ejecución**: 2026-11-26 14:46:55 (ISO: 2026-11-26T19:46:55Z)
  - **Duración**: 1.1s
  - **Log Playwright**: `ok 8 [chromium] › e2e\hu-07-configuracion-diagnostico.spec.ts:302:3 › TC-HU07-08: Gestión de fallos de investigación y prevención de presentación como exitosa ante ausencia de fuentes (1.1s)`
  - **Aserciones Verificadas**: Tareas sin éxito marcadas como `FAILED`; rechazo a declarar `COMPLETED` sin fuentes externas; preservación íntegra de trazas y generación de informe parcial.
