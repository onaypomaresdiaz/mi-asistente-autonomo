# 01 - Núcleo de la Aplicación y Definición del MVP

> **Proyecto**: Mi Asistente Autónomo  
> **Metodología**: Harness Engineering & Ciclo Guiado por Historias  
> **Estado**: Planificación Aprobada Formalmente  

---

## 1. Resumen de la Idea

**Mi Asistente Autónomo** es una aplicación web interactiva de ejecución local y orientada a un contexto educativo, diseñada para que el usuario defina un objetivo de investigación y despliegue un **agente de inteligencia artificial autónomo y rigurosamente gobernado**.

A diferencia de los asistentes conversacionales estándar, el agente se construye bajo la disciplina de **Harness Engineering (Ingeniería de Arneses de Control)**: formula un plan de tareas, consulta fuentes de información externas en tiempo real mediante el estándar **Model Context Protocol (MCP)**, analiza los datos recolectados bajo estrictos límites de presupuesto de ejecución y genera un informe final exhaustivo en Markdown con conclusiones estructuradas y referencias verificables.

El código fuente del proyecto se desarrollará localmente y se publicará posteriormente en GitHub como referencia de buenas prácticas en arquitectura de agentes autónomos.

---

## 2. Problema a Resolver

### Problema Actual
1. **Alucinaciones y falta de verificación**: Los modelos de lenguaje masivos tienden a producir afirmaciones plausibles pero carentes de sustento o con enlaces rotos e inexistentes.
2. **Cajas negras sin gobernanza de autonomía**: Al otorgar herramientas a un modelo, habitualmente no se tiene visibilidad ni control de cuántas llamadas realiza, con qué parámetros, qué costos ocasiona o si entra en bucles infinitos.
3. **Ausencia de arneses de ingeniería (Harness Engineering)**: La mayoría de las aplicaciones de agentes omiten contratos de validación de entradas/salidas, carecen de límites presupuestarios en backend, no implementan reintentos estructurados y omiten evaluaciones sistemáticas (*Evals*) sobre la fidelidad de sus citas.

### Impacto
Este proyecto convierte a la inteligencia artificial en un **asistente de investigación auditable, seguro y determinista**, dotando al usuario de un sistema donde cada afirmación está vinculada a una fuente real y donde el arnés de control garantiza la estabilidad técnica, la observabilidad y el respeto a los límites de consumo.

---

## 3. Público Objetivo

- **Usuarios Primarios**:
  - Estudiantes, investigadores y profesionales que necesitan investigar temas especializados, contrastar información y verificar las fuentes sin navegar manualmente durante horas.
  - Desarrolladores e ingenieros de software que buscan aprender a construir agentes autónomos gobernados mediante patrones de *Harness Engineering*.
- **Beneficiarios Secundarios**:
  - Lectores y evaluadores de los informes generados, quienes reciben síntesis estructuradas con trazabilidad completa de las fuentes consultadas.

---

## 4. Propuesta de Valor

1. **Investigación Confiable y Referenciada**: Cada informe generado integra una sección formal de referencias comprobables (URL, fragmento citado y fecha de consulta) estructurado en **cinco secciones obligatorias**: 1. Objetivo, 2. Resumen Ejecutivo, 3. Hallazgos Principales, 4. Conclusiones y 5. Fuentes Consultadas.
2. **Arnés de Control Transparente (Harness Engineering)**: Observabilidad en tiempo real de cada fase: formulación del plan, llamadas MCP con sus entradas/salidas validadas, latencias y consumo de tokens.
3. **Gobierno y Límites en Backend**: Control estricto de autonomía ejecutado a nivel de servidor:
   - Pasos de investigación predeterminados: 3 (máximo configurable: 5).
   - Llamadas a herramientas MCP: máximo 2 por paso (tope de 10 por investigación).
   - Reintentos ante fallos transitorios: máximo 2 reintentos por llamada, **estrictamente subordinados a los presupuestos globales** (si el tiempo global o el presupuesto de tokens se agota, los reintentos se abortan de inmediato).
   - Tiempo límite (*timeout*): 20 segundos por herramienta, con un tope global de 120 segundos por investigación.
   - Presupuesto de tokens: corte automático al alcanzar el umbral máximo configurado (ej. 25,000 tokens).
4. **Resiliencia y Pruebas Deterministas**: Capacidad de alternar entre ejecución en vivo (Google Gemini + MCP) y modo simulado determinista (*mocks* locales y base de datos SQLite aislada), garantizando pruebas automatizadas con Playwright sin costo de API y con tiempo de respuesta predecible.
5. **Conservación de Resultados Parciales**: Si una investigación es cancelada por el usuario o sufre un fallo irrecuperable en una herramienta, el arnés sintetiza y almacena los hallazgos recopilados hasta ese momento, impidiendo la pérdida de información.

---

## 5. Métricas de Éxito del Proyecto

| Dimensión | Métrica de Éxito | Criterio de Aceptación Cuantitativo |
| :--- | :--- | :--- |
| **Groundedness (Fidelidad)** | Proporción de conclusiones respaldadas por citas | $\ge 90\%$ de las afirmaciones clave del informe cuentan con una referencia explícita a una fuente consultada en el proceso. |
| **Control Presupuestario en Backend** | Respeto a límites de pasos, llamadas, tokens, reintentos y tiempo | $100\%$ de las ejecuciones respetan los topes definidos en servidor (máx. 5 pasos, máx. 10 llamadas MCP, máx. 2 reintentos acotados al presupuesto, máx. 120 s, máx. 25,000 tokens). |
| **Contratos de Herramientas** | Tasa de validación de esquemas Zod en MCP | $100\%$ de las entradas y salidas de herramientas son validadas por esquemas antes de su procesamiento. |
| **Observabilidad y UX** | Notificación visual de transiciones | Actualización en la interfaz en $< 300\text{ ms}$ tras cada cambio de estado del agente o evento de herramienta. |
| **Calidad de Software** | Cobertura funcional con Playwright | $100\%$ de las Historias de Usuario verificadas con pruebas E2E automatizadas en verde (`PASS`) sobre entorno aislado. |

---

## 6. Alcance del MVP (Producto Mínimo Viable)

El MVP incluye las siguientes capacidades esenciales:

1. **Configuración de Investigación y Límites**:
   - Formulario para definir objetivo, límite de pasos (3 predeterminado, máx. 5) y opción para activar aprobación previa del plan (*Human-in-the-loop*).
2. **Planificación y Aprobación de Tareas**:
   - Generación de un plan de 2 a 4 tareas estructuradas.
   - Si la opción de aprobación previa está activa, el usuario puede aprobar o rechazar/ajustar el plan antes de iniciar las consultas.
3. **Ejecución de Consultas Externas con MCP y Variabilidad de Cuotas**:
   - Integración con **Brave Search MCP** como proveedor principal (con crédito mensual de $5 USD $\approx$ 1,000 consultas gratuitas según condiciones actuales, requiriendo registro con tarjeta en Stripe para verificación de identidad) y opción de respaldo con **DuckDuckGo MCP** (sin API key ni tarjeta).
   - *Nota de variabilidad*: Se documenta explícitamente que las condiciones comerciales, cuotas gratuitas y precios de las APIs externas (Brave Search, Gemini, etc.) son dinámicas y están sujetas a modificaciones por parte de sus proveedores.
   - Extracción de contenido textual limpio mediante **Fetch / Web Reader MCP**, aplicando poda de contenido (*context pruning*) para descartar HTML y publicidad.
4. **Observabilidad y Trazabilidad en Tiempo Real**:
   - Consola visual de logs que detalla herramientas llamadas, parámetros validados, respuestas, tiempos en milisegundos y tokens consumidos.
5. **Síntesis del Informe en Cinco Secciones Obligatorias y Descarga Markdown**:
   - Despliegue de informe estructurado en **cinco secciones obligatorias**: 1. Objetivo, 2. Resumen Ejecutivo, 3. Hallazgos Principales, 4. Conclusiones y 5. Fuentes Consultadas con enlaces auditables.
   - Botones para copiar el informe y descargar el archivo Markdown (`.md`).
6. **Arnés de Control, Cancelación y Recuperación**:
   - Botón de detención manual inmediata que conserva resultados parciales.
   - Reintentos automáticos (hasta 2) con backoff exponencial, subordinados al tiempo y presupuesto global, y degradación elegante ante fallos persistentes.
7. **Modo Simulado Determinista**:
   - Ejecución con `MockAgentRuntime` para desarrollo y pruebas E2E con Playwright, garantizando cero llamadas externas y base de datos SQLite aislada (`test.db`).

---

## 7. Funcionalidades Fuera del MVP (Versiones Futuras)

- Enjambres concurrentes de múltiples agentes colaborando en paralelo (*Swarms*).
- Bases de datos vectoriales persistentes a gran escala (RAG masivo de documentos corporativos).
- Integración con Google NotebookLM (descartado explícitamente).
- Exportación en formatos binarios propietarios (PDF enriquecido, Word DOCX o presentaciones).
- Autenticación multitenant con roles empresariales complejos (el proyecto opera como aplicación educativa local monousuario).
