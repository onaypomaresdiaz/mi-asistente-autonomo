# Tablero de Control de Historias de Usuario

> **Proyecto**: Mi Asistente Autónomo  
> **Metodología**: Harness Engineering & Ciclo Disciplinado de QA  
> **Última actualización**: 24 de noviembre de 2026  

---

## 1. Tablero de Estado de Historias

| ID | Historia de Usuario | Prioridad | Estado de Desarrollo | Pruebas Funcionales | Resultado PASS/FAIL | Aprobación Humana |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **HU-01** | Definición de Objetivo, Límites y Aprobación de Plan | **Must have** | Validada | 4/4 superados | PASS | Aprobada por Humano |
| **HU-02** | Planificación Estructurada y Aprobación Humana del Plan | **Must have** | Validada | 3/3 superados | PASS | Aprobada por Humano |
| **HU-03** | Invocación de Herramientas MCP con Contratos y SSRF | **Must have** | Validada | 4/4 superados | PASS | Aprobada por Humano |
| **HU-04** | Panel de Observabilidad y Trazabilidad en Tiempo Real | **Must have** | Validada | 3/3 superados | PASS | Aprobada por Humano |
| **HU-05** | Síntesis del Informe con Referencias, Evals y Descarga | **Must have** | Validada | 4/4 superados | PASS | Aprobada por Humano |
| **HU-06** | Control de Cancelación, Presupuestos y Resultados Parciales | **Must have** | Validada | 4/4 superados | PASS | Aprobada por Humano |
| **HU-07** | Panel de Configuración, Diagnóstico y Simulación | **Should have** | Validada | 8/8 superados | PASS | Aprobada por Humano |

---

## 2. Métricas de Progreso

- **Total de Historias**: 7
- **Historias Validadas (Aprobadas por Humano)**: 7 / 7 (100.0%)
- **Historias Implementadas / en Pruebas**: 0 / 7 (0.0%)
- **Historias en Desarrollo**: 0 / 7 (0.0%)
- **Historias Pendientes**: 0 / 7 (0.0%)

---

## 3. Bitácora de Eventos

| Fecha / Hora | Evento | Responsable | Detalle |
| :--- | :--- | :--- | :--- |
| 2026-11-24 16:10 | Planificación Aprobada | Usuario Humano | Cierre formal de las 5 fases de análisis y Documento Maestro. |
| 2026-11-24 16:11 | Inicio de Desarrollo de HU-01 | Desarrollador de Historias | Creación de los 3 artefactos oficiales (`arquitectura.md`, `relaciones-historias-pruebas.md`, `tablero-historias.md`) y pase a estado `En desarrollo`. |
| 2026-11-24 18:39 | Ejecución Exitosa de QA Playwright | QA Automático | Ejecución de la suite `e2e/hu-01-definicion-objetivo.spec.ts` sobre `prisma/test.db`. Resultado: PASS (4/4 casos superados en 6.8s). Estado pasa a `Implementada`. Pendiente de aprobación humana. |
| 2026-11-24 19:40 | Aprobación Formal de HU-01 | Usuario Humano | Validación funcional y visual satisfactoria. Pruebas Playwright 4/4 PASS. HU-01 pasa formalmente a estado Validada. |
| 2026-11-24 19:55 | Inicio de Desarrollo de HU-02 | Desarrollador de Historias | Inicio formal de HU-02. Transición a estado `En desarrollo`. |
| 2026-11-24 20:08 | Ejecución Exitosa de QA HU-02 y Regresión | QA Automático | Ejecución de suite `e2e/hu-02-planificacion-aprobacion.spec.ts` (3/3 PASS) y regresión completa HU-01 + HU-02 (7/7 PASS) en puerto 3104 sobre `test.db`. Estado pasa a `Implementada` con resultado PASS. Pendiente de aprobación humana. |
| 2026-11-24 20:25 | Aprobación Formal de HU-02 | Usuario Humano | Validación funcional y visual completada satisfactoriamente. Pruebas Playwright 3/3 PASS y regresión 7/7 PASS. HU-02 pasa formalmente a estado Validada. |
| 2026-11-24 22:36 | Inicio de Desarrollo de HU-03 | Desarrollador de Historias | Inicio formal de HU-03 (Integración MCP, contratos Zod, SSRF y poda de contexto). Transición a estado `En desarrollo`. |
| 2026-11-24 22:52 | Ejecución Exitosa de QA HU-03 y Regresión | QA Automático | Ejecución de la suite `e2e/hu-03-mcp-contratos-ssrf.spec.ts` (4/4 PASS en 44.6s) y suite de regresión completa HU-01 + HU-02 + HU-03 (11/11 PASS en 1.1m) en puerto 3104 sobre `test.db`. Estado pasa a `Implementada` con resultado PASS. Pendiente de aprobación humana. |
| 2026-11-24 23:28 | Aprobación Formal de HU-03 | Usuario Humano | Validación funcional y visual completada con éxito tras solventar incidencias. Pruebas Playwright 4/4 PASS y regresión 11/11 PASS. HU-03 pasa formalmente a estado Validada. Registro de avances en Capacidades 1 y 5 de Harness Engineering, diferenciando modo simulado de integraciones reales. |
| 2026-11-25 20:25 | Inicio de Desarrollo de HU-04 | Desarrollador de Historias | Inicio formal de HU-04 (Observabilidad y trazabilidad en tiempo real, consumo de presupuestos, diferenciación de errores y protección de credenciales). Transición a estado `En desarrollo`. |
| 2026-11-25 20:33 | Ejecución Exitosa de QA HU-04 y Regresión | QA Automático | Ejecución de la suite `e2e/hu-04-observabilidad-trazabilidad.spec.ts` (3/3 PASS en 41.5s) y suite de regresión completa HU-01 a HU-04 (14/14 PASS en 1.8m) en puerto 3104 sobre `test.db`. Estado pasa a `Implementada` con resultado PASS. Pendiente de aprobación humana. |
| 2026-11-25 20:53 | Aprobación Formal de HU-04 | Usuario Humano | Validación funcional y visual completada con éxito tras solventar incidencias. Pruebas Playwright 3/3 PASS y regresión completa 14/14 PASS. HU-04 pasa formalmente a estado Validada. Registro de avance formal de la Capacidad 3 de Harness Engineering: Observabilidad y trazabilidad (registro de operaciones, consumo de recursos, errores controlados y persistencia del historial). |
| 2026-11-25 21:20 | Inicio de Desarrollo de HU-05 | Desarrollador de Historias | Inicio formal de HU-05 (Síntesis de informe final en 5 secciones, referencias, suite de Evals estructurales y de Groundedness >= 90%, detección de alucinaciones, copia y descarga Markdown). Transición a estado `En desarrollo`. |
| 2026-11-25 21:34 | Ejecución Exitosa de QA HU-05 y Regresión | QA Automático | Ejecución de la suite `e2e/hu-05-informe-evals-descarga.spec.ts` (4/4 PASS en 45.9s) y suite de regresión completa HU-01 a HU-05 (18/18 PASS en 2.1m) en puerto 3104 sobre `test.db`. Estado pasa a `Implementada` con resultado PASS. Pendiente de aprobación humana. |
| 2026-11-25 21:50 | Aprobación Formal de HU-05 | Usuario Humano | Validación funcional y visual completada con éxito en modo simulado. Pruebas Playwright 4/4 PASS y regresión completa 18/18 PASS. HU-05 pasa formalmente a estado Validada. Registro de avance formal de la Capacidad 2 de Harness Engineering: Evaluaciones de calidad de IA (Evals). Se deja constancia de que la validación en modo real (Gemini + proveedores MCP reales) se realizará al completar las siete historias de usuario. |
| 2026-11-25 21:58 | Inicio de Desarrollo de HU-06 | Desarrollador de Historias | Inicio formal de HU-06 (Cancelación en caliente, recuperación ante fallos con reintentos subordinados exponenciales, conservación de fuentes, generación de informe parcial y controles de demostración visual). Transición a estado `En desarrollo`. |
| 2026-11-25 22:08 | Ejecución Exitosa de QA HU-06 y Regresión | QA Automático | Ejecución de la suite `e2e/hu-06-cancelacion-recuperacion.spec.ts` (4/4 PASS en 58.7s) y suite de regresión completa HU-01 a HU-06 (22/22 PASS en 3.2m) en puerto 3104 sobre `test.db`. Estado pasa a `Implementada` con resultado PASS. Pendiente de aprobación humana. |
| 2026-11-25 22:28 | Aprobación Formal de HU-06 | Usuario Humano | Validación funcional y visual completada con éxito en modo simulado. Pruebas Playwright 4/4 PASS y regresión completa 22/22 PASS. HU-06 pasa formalmente a estado Validada. Registro de validación en modo simulado de la Capacidad 6 de Harness Engineering: Recuperación ante fallos. Se confirma la cobertura completa de las 6 capacidades de Harness Engineering implementadas y validadas en modo simulado, quedando su validación en modo real diferida a la finalización de las siete historias de usuario. |
| 2026-11-26 00:15 | Inicio de Desarrollo de HU-07 | Desarrollador de Historias | Inicio formal de HU-07 (Panel de configuración y diagnóstico `/configuracion`, comprobación de conectividad con latencias y estados diferenciados, auditoría de límites del arnés, prevención de fallback silencioso, variables en `.env.example` y actualización del launcher interactivo `Iniciar_Aplicacion.bat` con 4 opciones principales). Transición a estado `En desarrollo`. |
| 2026-11-26 00:44 | Ejecución Exitosa de QA HU-07 y Regresión Completa | QA Automático | Resolución definitiva del ciclo de vida y cierre de procesos de QA en Windows (Next.js y Playwright cerrados limpiamente con código de salida 0 y tiempo máximo global de 180s). Ejecución de la suite `e2e/hu-07-configuracion-diagnostico.spec.ts` (4/4 PASS en 10.5s) y suite de regresión completa HU-01 a HU-07 (26/26 PASS en 1.3m, 100% de éxito). HU-07 pasa formalmente a estado `Implementada`. Pendiente de aprobación humana. |
| 2026-11-26 09:55 | Aprobación Formal de HU-07 y Cierre de Historias | Usuario Humano | Validación funcional y visual completada con éxito en modo simulado. Pruebas Playwright 4/4 PASS y regresión completa 26/26 PASS. HU-07 pasa formalmente a estado Validada. Cierre del 100% de las 7 historias de usuario y cobertura completa de las 6 capacidades de Harness Engineering en modo simulado. Queda registrada como pendiente la configuración de servicios externos (Gemini API, Brave Search MCP, Fetch Reader MCP) y la validación integral en modo real. |
| 2026-11-26 11:05 | Implementación del Motor Autónomo y QA 27/27 | Desarrollador de Historias / QA Automático | Implementación del orquestador autónomo (`/api/investigations/[id]/execute`), bloqueo de concurrencia en memoria, conexión de `GEMINI_MODEL`, eliminación estricta de fallback silencioso a mock en runtime real, restricción de botones demo al modo simulado y adición de `TC-HU07-05`. Suite HU-07 con 5/5 PASS y suite de regresión completa HU-01 a HU-07 con 27/27 PASS (100% de éxito en 3.0m). Sistema 100% preparado para ejecución en modo real con Gemini y herramientas MCP. |
| 2026-11-26 14:50 | Corrección de Defectos en Ejecución Real y QA 30/30 | Desarrollador de Historias / QA Automático | Corrección de generación de consultas concisas (< 200 chars) mediante `buildConciseSearchQuery` sin alterar contratos Zod; validación previa de consultas antes de invocar herramientas; no marcar como COMPLETED tareas con operaciones fallidas; prevención estricta de declarar exitosa una investigación sin fuentes externas (estado FAILED); corrección de gobernanza del temporizador global (pausa en WAITING_APPROVAL y detención en COMPLETED/FAILED/CANCELLED con aplicación efectiva del presupuesto de 120s); ocultamiento total de botones demo de Evals en modo real. Adición de TC-HU07-06, TC-HU07-07 y TC-HU07-08 en `e2e/hu-07-configuracion-diagnostico.spec.ts`. Suite HU-07 8/8 PASS y suite de regresión completa 30/30 PASS (100% de éxito en 2.8m). |
