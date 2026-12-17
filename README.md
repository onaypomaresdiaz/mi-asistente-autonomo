# Mi Asistente Autónomo 🤖🔬

> **Agente de Investigación Científica y Técnica Gobernado por Arnés de Software (Harness Engineering)**  
> Desarrollado con Next.js 14 (App Router), TypeScript, Tailwind CSS, SQLite, Prisma ORM, Google Gemini y Model Context Protocol (MCP).

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Prisma_ORM-003B57?style=for-the-badge&logo=sqlite)](https://www.sqlite.org/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-3.5_Flash_Lite-4285F4?style=for-the-badge&logo=google)](https://aistudio.google.com/)
[![MCP](https://img.shields.io/badge/Protocol-MCP-orange?style=for-the-badge)](https://modelcontextprotocol.io/)
[![Playwright Tests](https://img.shields.io/badge/Tests-30%2F30%20PASS%20(100%25)-emerald?style=for-the-badge&logo=playwright)](https://playwright.dev/)

---

## 📋 Tabla de Contenidos

1. [Descripción General](#-descripción-general)
2. [Funcionalidades Principales](#-funcionalidades-principales)
3. [Stack Tecnológico](#-stack-tecnológico)
4. [Las 6 Capacidades de Harness Engineering](#-las-6-capacidades-de-harness-engineering)
5. [Diferencias entre Modo Simulado y Modo Real](#-diferencias-entre-modo-simulado-y-modo-real)
6. [Requisitos Previos](#-requisitos-previos)
7. [Instalación Paso a Paso](#-instalación-paso-a-paso)
8. [Configuración de Entorno y Claves](#-configuración-de-entorno-y-claves)
9. [Inicialización de la Base de Datos SQLite](#-inicialización-de-la-base-de-datos-sqlite)
10. [Ejecución de la Aplicación](#-ejecución-de-la-aplicación)
11. [Ejecución de Pruebas Automatizadas (QA Disciplinado)](#-ejecución-de-pruebas-automatizadas-qa-disciplinado)
12. [Estructura del Proyecto](#-estructura-del-proyecto)
13. [Limitaciones Conocidas y Costos de Servicios Externos](#-limitaciones-conocidas-y-costos-de-servicios-externos)
14. [Licencia y Autoría](#-licencia-y-autoría)

---

## 📖 Descripción General

**Mi Asistente Autónomo** es una aplicación web full-stack que orquesta un agente de inteligencia artificial autónomo capaz de investigar objetivos científicos, técnicos o académicos en la web, contrastar literatura fidedigna, sintetizar informes ejecutivos estructurados en Markdown y someter sus propios resultados a rigurosas **evaluaciones de calidad de IA (Evals)**.

A diferencia de los asistentes basados únicamente en prompts no supervisados, este proyecto está construido bajo la disciplina de **Harness Engineering**: un arnés de software estricto en el backend que controla los presupuestos del agente, restringe sus llamadas a herramientas, valida esquemas bidireccionales con Zod, neutraliza riesgos de seguridad como SSRF e inyección indirecta, y ofrece supervisión humana (*Human-in-the-Loop*).

---

## ✨ Funcionalidades Principales

- **Definición de Objetivos y Presupuestos**: Configuración flexible del objetivo (hasta 500 caracteres), límite de pasos (1 a 5), presupuesto de llamadas MCP (10), presupuesto de tokens (25,000) y tiempo global (120s).
- **Planificación Estratégica con IA**: Desglose automático del objetivo en tareas secuenciales mediante modelos de razonamiento (Google Gemini o Mocks deterministas).
- **Supervisión Humana (Human-in-the-Loop)**: Pausa obligatoria del agente para que el usuario apruebe o rechace el plan de trabajo antes de realizar consultas externas.
- **Consultas Web MCP Concisas y Enfocadas**: Generación algorítmica de consultas de búsqueda ($\le 180$ caracteres) para evitar fallos de contrato, compatibles con DuckDuckGo (sin API key) y Brave Search.
- **Extracción Segura de Fuentes (Fetch Reader MCP)**: Lectura perimetral protegida contra ataques SSRF (bloqueo de IPs privadas RFC 1918, loopback, multicast y open redirects) con poda de contexto (*Context Pruning*) a un máximo de 1,500 palabras por fuente.
- **Observabilidad y Trazabilidad en Tiempo Real**: Panel de bitácora con registro cronológico de eventos, latencias, intentos, inputs/outputs sanitizados (enmascaramiento automático de credenciales) y métricas de consumo persistidas en SQLite.
- **Síntesis del Informe Final en 5 Secciones**:
  1. *Objetivo de la investigación*
  2. *Resumen Ejecutivo*
  3. *Hallazgos Principales*
  4. *Conclusiones*
  5. *Fuentes Consultadas (con referencias HTTPS validadas)*
- **Evaluaciones de Calidad de IA (Evals)**:
  - *Estructural*: Validación de formato y presencia de las 5 secciones requeridas.
  - *Groundedness (Fidelidad Fáctica)*: Algoritmo de verificación que exige un respaldo mínimo del **90 %** en fuentes externas verificadas.
  - *Detección de Alucinaciones*: Detección y rechazo de enlaces ficticios o no consultados.
- **Resiliencia y Resultados Parciales**: Reintentos exponenciales acotados ante errores transitorios de red, detención en caliente por el usuario y generación de informes parciales preservando fuentes acumuladas.
- **Panel de Configuración y Diagnóstico (`/configuracion`)**: Monitoreo de conectividad activa de Gemini y servidores MCP, auditoría de límites del arnés y prevención de fallbacks silenciosos.
- **Exportación Flexible**: Copia fluida al portapapeles y descarga del informe en formato `.md`.

---

## 🛠 Stack Tecnológico

| Capa | Tecnología | Función |
| :--- | :--- | :--- |
| **Frontend** | [Next.js 14 (App Router)](https://nextjs.org/) + React | Interfaz reactiva en tiempo real con componentes Tailwind CSS y Lucide React. Selectores `data-testid` estables. |
| **Backend / API** | Route Handlers de Next.js (Node.js Runtime) | Orquestador autónomo, validaciones Zod, gobernanza de arnés y endpoints REST. |
| **Persistencia** | [SQLite](https://www.sqlite.org/) con [Prisma ORM](https://www.prisma.io/) | Almacenamiento local ligero y transaccional: `dev.db` (desarrollo) y `test.db` (pruebas aisladas). |
| **Motor de IA** | [Google Gemini API (@google/genai)](https://aistudio.google.com/) | Modelos `gemini-3.5-flash-lite`, `gemini-2.5-flash` o `gemini-1.5-flash` para razonamiento y síntesis. |
| **Protocolo de Herramientas** | [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) | Cliente MCP *in-process* bajo contratos Zod normalizados (`search_web`, `fetch_url`). |
| **Proveedores de Búsqueda** | DuckDuckGo Instant / Brave Search API | Búsqueda web abierta. DuckDuckGo opera sin costo ni API key; Brave Search como proveedor premium. |
| **Defensa Perimetral** | Módulos propios SSRF & Sanitizer | Resolución DNS exhaustiva contra rangos privados y redacción de credenciales en trazas (`[REDACTED]`). |
| **Pruebas Automatizadas** | [Playwright Test](https://playwright.dev/) | 30 pruebas E2E en navegador Chromium real contra base de datos aislada y modo determinista. |

---

## 🛡 Las 6 Capacidades de Harness Engineering

El agente no opera libremente en un bucle ciego; está encapsulado por las seis capacidades de ingeniería de arnés:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                   ARNÉS DE SOFTWARE (HARNESS CORE)                    │
├────────────────────────────────────────────────────────────────────────┤
│  1. CONTRATOS ZOD           │ Esquemas estrictos de entrada/salida     │
│  2. EVALS DE CALIDAD        │ Estructural 1.0 + Groundedness >= 90 %    │
│  3. OBSERVABILIDAD          │ Trazas relacionales y sanitización regex │
│  4. LÍMITES Y SSRF          │ Presupuestos (120s, 10 tools) y anti-SSRF│
│  5. GESTIÓN DE MEMORIA      │ Poda de HTML a <= 1,500 palabras y tags  │
│  6. RESILIENCIA Y RECUP.    │ Reintentos exponenciales e info parcial  │
└────────────────────────────────────────────────────────────────────────┘
```

1. **Capacidad 1: Contratos Zod y Tipado Exhaustivo de Errores**
   Todas las entradas y salidas de las herramientas MCP se validan bidireccionalmente con esquemas Zod (`SearchInputSchema`, `SearchOutputSchema`, `FetchInputSchema`, `FetchOutputSchema`). Respuestas malformadas disparan errores tipados (`SCHEMA_INVALID`) sin tumbar el agente.
2. **Capacidad 2: Evaluaciones de Calidad de IA (Evals)**
   Suite dual de evaluación: validación estructural y semántica del plan en la fase inicial, y evaluación del informe final con métricas de completitud estructural y fidelidad fáctica (*Groundedness* $\ge 90\%$) frente a las fuentes registradas en `SourceReference`.
3. **Capacidad 3: Observabilidad y Trazabilidad en Tiempo Real**
   Registro cronológico exhaustivo en la tabla `ToolExecution` de SQLite (duraciones, intentos, estados `SUCCESS`/`RETRY`/`FAILED`), contadores de presupuesto en tiempo real y sanitización perimetral de credenciales (`sanitizer.ts`).
4. **Capacidad 4: Límites de Autonomía, Permisos y Defensa Perimetral SSRF**
   Límites infranqueables en backend (1 a 5 pasos, 10 llamadas MCP, 120s de timeout, 25k tokens). Verificación estricta de protocolos HTTPS e inspección DNS contra rangos privados (RFC 1918, loopback, IPv6 link-local, multicast).
5. **Capacidad 5: Gestión de Contexto, Memoria y Poda de Fuentes**
   Poda perimetral de código web en `src/lib/mcp/pruning.ts` (depuración de scripts, estilos, navegación y pies de página) acotando el contenido a 1,500 palabras y encapsulándolo con etiquetas delimitadoras `<external_source_content>` para mitigar inyecciones indirectas.
6. **Capacidad 6: Recuperación ante Fallos, Reintentos Subordinados y Preservación de Estado**
   Máximo 2 reintentos con retroceso exponencial ante errores transitorios de red (`TIMEOUT`, `NETWORK_ERROR`), política *fail-fast* (cero reintentos) ante violaciones de seguridad o contratos, y síntesis automática de informes parciales (`isPartial: true`) conservando trazas y fuentes acumuladas.

---

## ⚖ Diferencias entre Modo Simulado y Modo Real

| Aspecto | Modo Simulado (Mocks Deterministas) | Modo Real (Producción en Vivo) |
| :--- | :--- | :--- |
| **Propósito** | Pruebas locales, validación visual y QA Playwright con costo cero. | Indagaciones científicas reales con datos vivos de la web. |
| **Motor de Razonamiento** | `MockAgentRuntime` (respuestas deterministas estructuradas). | `LiveGeminiRuntime` (Google Gemini API: `gemini-3.5-flash-lite`, etc.). |
| **Herramientas MCP** | Generación determinista de fuentes sintéticas confiables. | Llamadas reales a DuckDuckGo Instant o Brave Search API + Fetch Reader. |
| **Consumo de Cuotas / Red** | 0 llamadas externas, 0 consumo de API keys, latencia casi nula. | Consume cuota de Gemini y realiza peticiones HTTP/HTTPS salientes. |
| **Controles de Demostración** | Botonera de inyección manual MCP y botones Evals PASS / Evals FAIL activos. | Botones de demo totalmente ocultos; el ciclo opera 100 % autónomo. |
| **Protección sin Claves** | Funciona sin necesidad de configurar ninguna variable de entorno. | Rechaza la ejecución si falta `GEMINI_API_KEY` (sin fallback silencioso). |

---

## 📦 Requisitos Previos

- **Sistema Operativo**: Windows 10/11, macOS o Linux.
- **Node.js**: Versión 18.17.0 o superior (recomendado Node.js 20 LTS).
  - Comprobar con: `node -v`
- **npm**: Versión 9 o superior (incluido con Node.js).
  - Comprobar con: `npm -v`
- **Navegadores para QA (Opcional)**: Chromium (instalado automáticamente por Playwright).
- **Conexión a Internet**: Requerida para instalar dependencias y para el Modo Real (en Modo Simulado funciona 100 % offline).

---

## 🚀 Instalación Paso a Paso

### 1. Clonar el Repositorio
```bash
git clone https://github.com/onaypomaresdiaz/mi-asistente-autonomo.git
cd mi-asistente-autonomo
```

### 2. Instalar Dependencias
```bash
npm install
```

### 3. Instalar los Navegadores de Playwright (para Pruebas Automatizadas)
```bash
npx playwright install chromium
```

---

## 🔑 Configuración de Entorno y Claves

Copia el archivo de plantilla `.env.example` para crear tu archivo `.env.local`:

```bash
# En Windows (CMD o PowerShell)
copy .env.example .env.local

# En Linux o macOS
cp .env.example .env.local
```

Edita `.env.local` con tus configuraciones:

```env
# 1. Google Gemini API (Obligatoria para Modo Real)
# Obtén tu clave gratuita en: https://aistudio.google.com/
GEMINI_API_KEY="AIzaSy..."

# Modelo de razonamiento (Opciones: gemini-3.5-flash-lite, gemini-2.5-flash, gemini-1.5-flash)
GEMINI_MODEL="gemini-3.5-flash-lite"

# 2. Proveedor de Búsqueda Web MCP ("duckduckgo" o "brave")
# - "duckduckgo": Gratuito, sin clave, funciona de inmediato.
# - "brave": Requiere BRAVE_SEARCH_API_KEY (https://brave.com/search/api/)
MCP_SEARCH_PROVIDER="duckduckgo"
BRAVE_SEARCH_API_KEY=""

# 3. Base de Datos SQLite
DATABASE_URL="file:./dev.db"

# 4. Modo de Ejecución
MOCK_AGENT="false"
PORT=3004
```

> 🔒 **Seguridad Garantizada**: Tus claves API se almacenan **exclusivamente en tu archivo local `.env.local`** y en el backend de Node.js. El archivo `.gitignore` previene que se suban a GitHub y el módulo `sanitizer.ts` enmascara cualquier clave en los logs de la interfaz.

---

## 🗄 Inicialización de la Base de Datos SQLite

La aplicación utiliza Prisma ORM sobre SQLite local. Para crear la base de datos de desarrollo y sincronizar el esquema:

```bash
npx prisma db push
```

Este comando generará el archivo `prisma/dev.db` con las tablas:
- `Investigation`: Metadatos, objetivos, estados y presupuestos.
- `PlanTask`: Tareas desglosadas con orden secuencial y estado.
- `ToolExecution`: Trazas cronológicas de herramientas MCP, duraciones e inputs/outputs.
- `SourceReference`: Fuentes web consultadas, URLs, títulos y extractos podados.
- `Report`: Informe final en Markdown con indicador de reporte parcial.
- `EvalResult`: Calificaciones estructurales, semánticas y de Groundedness.

---

## 💻 Ejecución de la Aplicación

### Opción A: Lanzador Interactivo para Windows (`Iniciar_Aplicacion.bat`)
En Windows, puedes hacer doble clic en `Iniciar_Aplicacion.bat` o ejecutarlo desde la terminal:

```cmd
Iniciar_Aplicacion.bat
```

El panel interactivo te permitirá elegir entre:
1. **[1] Iniciar aplicación en Modo Simulado (Puerto 3004)**: Cero costo, pruebas seguras.
2. **[2] Iniciar aplicación en Modo Real (Puerto 3004)**: Consultas vivas con Gemini y DuckDuckGo/Brave.
3. **[3] Submenú de Pruebas Automatizadas Playwright (Puerto 3104)**: Ejecutar suites por historia o regresión.
4. **[4] Salir**.

### Opción B: Ejecución Manual con npm

#### Modo Real:
```bash
npm run dev
```
Abre tu navegador en [http://localhost:3004](http://localhost:3004).

#### Modo Simulado:
```bash
# En Windows (CMD)
set MOCK_AGENT=true && npm run dev

# En Windows (PowerShell)
$env:MOCK_AGENT="true"; npm run dev

# En Linux/macOS
MOCK_AGENT=true npm run dev
```

---

## 🧪 Ejecución de Pruebas Automatizadas (QA Disciplinado)

El proyecto cuenta con una batería de **30 pruebas E2E automatizadas con Playwright**, diseñadas bajo criterios BDD y selectores estables `data-testid`.

Las pruebas se ejecutan sobre un puerto independiente (`3104`) y una base de datos aislada (`prisma/test.db`), garantizando cero interferencia con los datos de desarrollo.

### Ejecutar Suite Completa de Regresión (HU-01 a HU-07)
```bash
node scripts/setup-test-db.js
node scripts/run-qa.js regresion --headless
```

### Ejecutar una Historia de Usuario Específica
```bash
# Ejemplo: Probar HU-07 (Configuración, Diagnóstico y Motor Autónomo)
node scripts/setup-test-db.js
node scripts/run-qa.js hu-07 --headless

# Ejemplo: Probar HU-03 (Contratos Zod y SSRF)
node scripts/setup-test-db.js
node scripts/run-qa.js hu-03 --headless
```

### Resumen de Pruebas Automatizadas Superadas:
- **HU-01** (4 pruebas): Definición de objetivo, validaciones y límites de pasos (1-5).
- **HU-02** (3 pruebas): Formulación de plan, aprobación y rechazo human-in-the-loop.
- **HU-03** (4 pruebas): Contratos MCP Zod, detección de esquemas inválidos, bloqueo SSRF y poda a 1,500 palabras.
- **HU-04** (3 pruebas): Observabilidad en tiempo real, persistencia tras recarga y sanitización de credenciales.
- **HU-05** (4 pruebas): Síntesis de informe con 5 secciones, Evals PASS (Groundedness $\ge 90\%$), fallo controlado y descarga.
- **HU-06** (4 pruebas): Cancelación manual en caliente, reintentos exponenciales, no-reintento ante SSRF e informe parcial.
- **HU-07** (8 pruebas): Diagnóstico de conectividad, prevención de fallback silencioso, ciclo autónomo desasistido, consultas concisas y temporizadores desacoplados.

**Resultado Total**: **30 / 30 PASS (100 % de éxito)**.

---

## 📁 Estructura del Proyecto

```text
├── .agents/
│   └── skills/
│       └── integrador-mcp/          # Skill local de integración y gobernanza MCP
├── docs/                            # Documentación técnica oficial y metodología
│   ├── 01-nucleo-y-mvp.md           # Análisis de MVP y alcance
│   ├── 02-experiencia-usuario-ux.md # Diseño de UX y flujos
│   ├── 03-requisitos-de-calidad.md  # Métricas de calidad y Evals
│   ├── 04-datos-y-tecnologia.md     # Modelo de datos y arquitectura
│   ├── 05-historias-de-usuario.md   # Especificaciones de HU-01 a HU-07
│   ├── documento-maestro.md         # Documento maestro consolidado
│   ├── arquitectura.md              # Arquitectura técnica detallada
│   ├── tablero-historias.md         # Tablero de control y bitácora de eventos
│   └── relaciones-historias-pruebas.md # Matriz de trazabilidad BDD y QA
├── e2e/                             # Suites de prueba E2E de Playwright (30 tests)
│   ├── hu-01-definicion-objetivo.spec.ts
│   ├── hu-02-planificacion-aprobacion.spec.ts
│   ├── hu-03-mcp-contratos-ssrf.spec.ts
│   ├── hu-04-observabilidad-trazabilidad.spec.ts
│   ├── hu-05-informe-evals-descarga.spec.ts
│   ├── hu-06-cancelacion-recuperacion.spec.ts
│   └── hu-07-configuracion-diagnostico.spec.ts
├── prisma/
│   └── schema.prisma                # Definición del modelo relacional SQLite
├── scripts/
│   ├── run-qa.js                    # Ejecutor de pruebas con reporte formateado
│   └── setup-test-db.js             # Inicializador de base de datos aislada test.db
├── src/
│   ├── app/
│   │   ├── api/                     # Route Handlers de Next.js (Backend)
│   │   │   ├── diagnostics/         # Diagnóstico de conectividad activa
│   │   │   └── investigations/      # CRUD, plan, execute, tools, report, evals
│   │   ├── configuracion/           # Panel de configuración y salud del arnés
│   │   ├── investigaciones/[id]/    # Monitor en tiempo real de investigación
│   │   ├── layout.tsx
│   │   └── page.tsx                 # Dashboard principal y creación de estudios
│   ├── components/                  # Componentes reutilizables de UI
│   └── lib/
│       ├── db.ts                    # Cliente singleton de Prisma ORM
│       ├── harness/                 # Motor de Harness Engineering
│       │   ├── contracts.ts         # Contratos Zod de entrada y salida
│       │   ├── evals.ts             # Algoritmos de evaluación estructural y Groundedness
│       │   ├── limits.ts            # Presupuestos y límites del arnés
│       │   ├── query-builder.ts     # Generador de consultas web concisas (<= 180 chars)
│       │   ├── runtime.ts           # Abstracción LiveGeminiRuntime y MockAgentRuntime
│       │   └── sanitizer.ts         # Sanitizador y enmascarador de datos confidenciales
│       └── mcp/                     # Herramientas del Model Context Protocol
│           ├── brave.ts             # Cliente Brave Search MCP
│           ├── client.ts            # Despachador unificado de herramientas MCP
│           ├── duckduckgo.ts        # Conector DuckDuckGo Instant sin clave
│           ├── fetch-reader.ts      # Lector seguro con timeout de 20s
│           ├── pruning.ts           # Poda de contexto a <= 1,500 palabras
│           └── ssrf.ts              # Defensa perimetral exhaustiva contra SSRF
├── .env.example                     # Plantilla de variables de entorno segura
├── .gitignore                       # Exclusión estricta de credenciales y bases de datos
├── Iniciar_Aplicacion.bat           # Lanzador interactivo por menú para Windows
├── package.json
├── playwright.config.ts
└── tsconfig.json
```

---

## ⚠️ Limitaciones Conocidas y Costos de Servicios Externos

1. **Cuotas y Costos de Google Gemini**:
   - Google AI Studio ofrece un nivel gratuito (*Free Tier*) suficiente para uso personal y experimentación con límites por minuto (RPM) y día (RPD).
   - El modelo `gemini-3.5-flash-lite` y `gemini-2.5-flash` están optimizados para alta velocidad y consumo reducido de tokens. Si se agota la cuota gratuita, la API puede responder con HTTP 429 (*Rate Limit*).
2. **Proveedor de Búsqueda DuckDuckGo vs Brave**:
   - **DuckDuckGo**: Opera sin costo ni API key mediante consultas HTML públicas. En investigaciones de alto volumen consecutivo, DuckDuckGo podría aplicar limitaciones temporales de tasa (*rate-limiting*).
   - **Brave Search API**: El plan gratuito permite hasta 2,000 consultas mensuales. Superado ese umbral, requiere suscripción con Brave Software.
3. **Páginas con Desafíos Bot Complejos (Cloudflare / CAPTCHAs)**:
   - La herramienta `fetch_url` realiza peticiones HTTP seguras y extrae texto plano. Portales protegidos por desafíos JavaScript de interacción humana o captchas devolverán respuestas de bloqueo controladas, las cuales el arnés intercepta sin quebrar la ejecución.
4. **Entorno Local**:
   - La aplicación está diseñada para operar localmente en tu equipo. No requiere bases de datos en la nube ni servicios adicionales.

---

## 📄 Licencia y Autoría

Este proyecto ha sido desarrollado como parte del **Curso de Antigravity — Proyecto 4: Mi Asistente Autónomo**, implementando metodologías avanzadas de **Harness Engineering**, desarrollo guiado por historias de usuario y aseguramiento de calidad con pruebas E2E deterministas.

Distribuido bajo la Licencia **MIT**. Consulta el archivo `LICENSE` para más información.
