# 04 - Datos, Arquitectura Tecnológica y Estrategia MCP

> **Proyecto**: Mi Asistente Autónomo  
> **Metodología**: Harness Engineering & Ciclo Guiado por Historias  
> **Estado**: Planificación Aprobada Formalmente  

---

## 1. Modelo Conceptual de Datos Ampliado

Para satisfacer los requerimientos de observabilidad, control presupuestario y evaluación de calidad de Harness Engineering **sin almacenar credenciales en la base de datos**, el modelo de datos se estructura como sigue:

```mermaid
erDiagram
    Investigation ||--o{ PlanTask : "contiene (1:N)"
    Investigation ||--o{ ToolExecution : "registra (1:N)"
    Investigation ||--o{ SourceReference : "recopila (1:N)"
    Investigation ||--o| Report : "produce (1:1)"
    Report ||--o| EvalResult : "evalua (1:1)"

    Investigation {
        string id PK
        string objective "Objetivo de investigación"
        string status "PENDING | PLANNING | WAITING_APPROVAL | EXECUTING | COMPLETED | CANCELLED | FAILED"
        int maxSteps "Límite de pasos (1-5, default 3)"
        int maxToolCalls "Tope de llamadas MCP (default 10)"
        int maxTokens "Presupuesto de tokens (default 25000)"
        int timeoutSeconds "Límite global en segundos (default 120)"
        boolean requirePlanApproval "Visto bueno humano requerido"
        int totalTokensUsed "Tokens acumulados consumidos"
        boolean isMock "Modo simulado determinista"
        datetime createdAt
        datetime updatedAt
    }

    PlanTask {
        string id PK
        string investigationId FK
        int stepOrder "Orden secuencial"
        string title "Título de la tarea"
        string description "Detalle operativo"
        string status "PENDING | IN_PROGRESS | COMPLETED | FAILED"
    }

    ToolExecution {
        string id PK
        string investigationId FK
        int stepOrder "Paso de investigación asociado"
        string toolName "search_web | fetch_url"
        string inputPayload "Argumentos validados (JSON)"
        string outputPayload "Respuesta o error estructurado (JSON)"
        string status "SUCCESS | RETRY | FAILED"
        int attemptNumber "Número de intento (1, 2, 3)"
        int durationMs "Latencia en milisegundos"
        string errorMessage "Mensaje de fallo tipado si aplica"
        datetime createdAt
    }

    SourceReference {
        string id PK
        string investigationId FK
        string title "Título de la página o documento"
        string url "Enlace externo auditable (https)"
        string snippet "Fragmento relevante citado"
        datetime consultedAt
    }

    Report {
        string id PK
        string investigationId FK
        string contentMarkdown "Informe completo en Markdown (5 secciones obligatorias)"
        string executiveSummary "Síntesis ejecutiva"
        boolean isPartial "Indica si es informe parcial por cancelación o corte"
        datetime generatedAt
    }

    EvalResult {
        string id PK
        string reportId FK
        float structuralScore "Puntaje sintáctico y de estructura (0.0-1.0)"
        float semanticScore "Puntaje de coherencia semántica (0.0-1.0)"
        float groundednessScore "Puntaje de fidelidad fáctica a fuentes (0.0-1.0)"
        string evalDetails "Desglose JSON de verificaciones y citas evaluadas"
        datetime evaluatedAt
    }
```

---

## 2. Pila Tecnológica Recomendada (Tech Stack)

| Capa | Tecnología | Justificación Técnica y de Harness Engineering |
| :--- | :--- | :--- |
| **Framework Fullstack** | **Next.js (App Router)** + **TypeScript** | Unifica la interfaz reactiva con el backend (Route Handlers / Server Actions). Permite aplicar la gobernanza de límites, timeouts y cancelaciones directamente en el servidor Node.js. |
| **Estilos y Componentes** | **Tailwind CSS** + **Lucide React** | Construcción ágil de UI accesible y responsiva, con selectores `data-testid` estables e íconos semánticos. |
| **ORM y Persistencia** | **Prisma ORM** con **SQLite** | Base de datos local cero-configuración (`dev.db`). Compatible con el requerimiento de base de datos aislada para pruebas funcionales (`test.db`) de la Skill `qa-automatico`. |
| **Motor de Inteligencia Artificial** | **Google Gemini API** (`@google/genai`) | Modelo `gemini-2.5-flash` o `gemini-1.5-flash`: gran velocidad de inferencia, soporte nativo para *Function Calling* estructurado y ventana de contexto amplia con costos muy accesibles. |
| **Contratos y Validación** | **Zod** | Implementación estricta de la Capacidad 1 de Harness Engineering: validación bidireccional en tiempo de compilación y de ejecución de las herramientas MCP y esquemas de entrada. |
| **Protocolo de Herramientas** | **Model Context Protocol (MCP)** SDK (`@modelcontextprotocol/sdk`) | Estándar abierto para desacoplar las herramientas externas del agente, facilitando la conmutación entre proveedores. |
| **Pruebas Automatizadas** | **Playwright** | Automatización E2E en navegadores reales, validando flujos de usuario sobre selectores `data-testid` y base de datos de test limpia. |

---

## 3. Estrategia y Verificación Exhaustiva de Herramientas MCP

### Diferenciación de Ámbitos MCP
1. **MCP en Antigravity (Entorno de Desarrollo)**: Servidores configurados en el IDE Antigravity para asistir al desarrollador durante el análisis y codificación.
2. **MCP en Mi Asistente Autónomo (Tiempo de Ejecución)**: Herramientas descubiertas y consumidas por el backend de nuestra aplicación web para otorgar autonomía investigativa al agente.

### Verificación de Condiciones de Acceso, Precios y Cuotas de Proveedores MCP

> **Aviso Importante sobre Condiciones Comerciales**: Las cuotas de acceso gratuito, precios por petición, límites de tasa y políticas de registro de todas las APIs externas (Brave Search, Google Gemini API, etc.) son dinámicas y están sujetas a modificaciones o actualizaciones por parte de sus respectivos proveedores comerciales en cualquier momento. El diseño arquitectónico de Mi Asistente Autónomo minimiza este impacto al permitir alternancia ágil entre proveedores mediante variables de entorno y soporte nativo para un modo simulado determinista.

Tras una verificación técnica de las condiciones vigentes de los servicios, se confirma la siguiente estrategia:

| Proveedor MCP | Rol en la Aplicación | Condiciones Actuales de Acceso y Costo (Verificadas) | Configuración de Seguridad y Cuota |
| :--- | :--- | :--- | :--- |
| **Brave Search MCP** | **Proveedor Principal de Búsqueda** | • **Crédito Gratuito**: Ofrece **$5.00 USD mensuales de crédito gratuito recurrente**.<br>• **Cuota**: Con el endpoint Search ($5.00 por cada 1,000 peticiones), el crédito cubre aproximadamente **1,000 consultas gratuitas al mes**.<br>• **Requisito de Acceso**: Requiere registro de cuenta e ingreso de tarjeta de crédito (vía Stripe) para verificación de identidad y prevención de abusos.<br>• **Tasa**: Hasta 50 peticiones por segundo. | • **Recomendación Educativa**: Desactivar la opción de "Auto-reload" en el panel de Brave y configurar el límite en "Free credits only" para garantizar $0 de cobro.<br>• La API Key se resguarda exclusivamente en `BRAVE_SEARCH_API_KEY` en `.env.local`. |
| **Fetch / Web Reader MCP** | **Lectura y Extracción de Fuentes** | • Totalmente gratuito y de código abierto (`@modelcontextprotocol/server-fetch`).<br>• Ejecución local en el servidor Node.js sin costo por petición. | • **Mitigación SSRF Integral**: Inspección DNS previa, filtrado estricto de IPv4 (redes privadas/bucle) e IPv6 (loopback, ULA, link-local, mapeadas IPv4) y re-validación de IP en cada salto de redirección HTTP.<br>• Aplicación de *context pruning* ($\le 1,500$ palabras). |
| **DuckDuckGo MCP** | **Alternativa Opcional de Respaldo** | • Conector de búsqueda pública sin necesidad de API Key ni tarjeta de crédito.<br>• Gratuito y de cero fricción para estudiantes que no deseen registrar tarjeta en Brave. | • Se mantiene como proveedor alternativo configurable en `MCP_SEARCH_PROVIDER=duckduckgo` en `.env.local`. |
| **Google NotebookLM** | — | **Descartado formalmente** por requerimiento expreso del usuario. | No contemplado. |

---

## 4. Contemplación de la Skill Local `integrador-mcp`

Para la futura fase de implementación, se planifica la creación de la Skill local `integrador-mcp` (sin crearla en esta fase de análisis), la cual asumirá:
1. La implementación de los contratos Zod de entrada y salida para `search_web` y `fetch_url`.
2. La configuración del cliente `@modelcontextprotocol/sdk` con manejo robusto de errores tipados.
3. El suministro de las respuestas simuladas (*fixtures deterministas*) para `MockAgentRuntime`.

---

## 5. Arquitectura del Arnés de Pruebas y Mocks Deterministas

Para que Playwright y la Skill `qa-automatico` puedan ejecutar pruebas funcionales continuas sin costos de API y con total determinismo, la aplicación implementa el patrón de **Inversión de Dependencias**:

```typescript
export interface IAgentRuntime {
  planResearch(objective: string, maxSteps: number): Promise<PlanTaskDTO[]>;
  executeTool(toolName: string, args: unknown): Promise<ToolResultDTO>;
  synthesizeReport(context: ResearchContextDTO): Promise<ReportDTO>;
  evaluateReport(report: ReportDTO, sources: SourceReferenceDTO[]): Promise<EvalResultDTO>;
}
```

- **`LiveGeminiRuntime`**: Conecta en tiempo real con Google Gemini API y servidores MCP en vivo. Utilizado en producción y demostraciones.
- **`MockAgentRuntime`**: Utiliza generadores deterministas en memoria y respuestas emuladas en menos de 100 ms. **Garantiza cero llamadas HTTP externas y cero consumo de tokens durante las suites E2E de Playwright**.
