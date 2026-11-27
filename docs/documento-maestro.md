# Documento Maestro de Especificación y Planificación

> **Proyecto**: Mi Asistente Autónomo  
> **Fecha de Finalización del Análisis**: 24 de noviembre de 2026  
> **Metodología**: Harness Engineering & Ciclo Disciplinado de Desarrollo  
> **Estado**: Aprobado para Revisión Final y Pase a Fase de Desarrollo  

---

## 1. Resumen Ejecutivo

**Mi Asistente Autónomo** es una aplicación web interactiva desarrollada para ejecutarse localmente en un contexto educativo y profesional de vanguardia, con publicación posterior de su código fuente en GitHub.

El propósito central de la plataforma es permitir al usuario definir un objetivo de investigación y desplegar un **agente de inteligencia artificial autónomo gobernado**, capaz de:
1. Formular un plan metódico de indagación con opción de aprobación humana previa (*Human-in-the-loop*).
2. Consultar fuentes públicas en tiempo real a través de herramientas estandarizadas bajo el **Model Context Protocol (MCP)**, utilizando **Brave Search MCP** (o **DuckDuckGo**) y **Fetch / Web Reader MCP**.
3. Analizar la información bajo contratos estrictos y poda de contenido (*context pruning*), mitigando riesgos de inyección indirecta de prompt y ataques SSRF.
4. Operar bajo límites rigurosos de presupuesto aplicados directamente desde el backend (pasos, llamadas MCP, reintentos, tokens y timeouts).
5. Generar informes exhaustivos en Markdown estructurados en **cinco secciones obligatorias** (Objetivo, Resumen Ejecutivo, Hallazgos Principales, Conclusiones y Fuentes Consultadas), evaluación automatizada de *groundedness* ($\ge 90\%$) y enlaces auditables, permitiendo además su descarga directa.
6. Proporcionar resiliencia y resultados reproducibles mediante un arnés de simulación determinista para pruebas automáticas con **Playwright** sobre una base de datos SQLite aislada.

---

## 2. Índice de Documentación Detallada

La especificación completa del sistema se organiza de forma modular en cinco documentos inmutables que constituyen la fuente de verdad de requerimientos:

- **[01 - Núcleo de la Aplicación y Definición del MVP](./01-nucleo-y-mvp.md)**: Problema, público objetivo, propuesta de valor, métricas de éxito y delimitación estricta del alcance del MVP y versiones futuras.
- **[02 - Experiencia de Usuario (UX)](./02-experiencia-usuario-ux.md)**: Roles, arquitectura de pantallas (Dashboard, Creación, Monitor en Vivo, Configuración), flujos de interacción y especificación de selectores `data-testid`.
- **[03 - Requisitos de Calidad y Harness Engineering](./03-requisitos-de-calidad.md)**: Rendimiento, presupuestos en backend, seguridad (SSRF, indirect prompt injection, gestión de claves), y la formalización de las seis capacidades de Harness Engineering.
- **[04 - Datos, Arquitectura Tecnológica y Estrategia MCP](./04-datos-y-tecnologia.md)**: Modelo conceptual ER ampliado en SQLite con Prisma, stack Next.js/TypeScript/Tailwind/Gemini, verificación de condiciones de Brave Search y DuckDuckGo, y el arnés de mocks deterministas.
- **[05 - Historias de Usuario con Criterios de Aceptación](./05-historias-de-usuario.md)**: Catálogo de 7 historias de usuario (HU-01 a HU-07) con criterios BDD en formato *Dado / Cuando / Entonces* preparados para automatización con Playwright.

---

## 3. Matriz Síntesis de Harness Engineering y Arquitectura

| Capacidad de Harness Engineering | Implementación en Backend / Arquitectura | Reflejo en UX / Frontend | Verificación y Validación |
| :--- | :--- | :--- | :--- |
| **1. Contratos entre Agentes y Herramientas** | Esquemas Zod bidireccionales (`SearchInputSchema`, `SearchOutputSchema`, `FetchInputSchema`, `FetchOutputSchema`) con tipado de errores y defensa SSRF integral (resolución DNS, filtrado IPv4/IPv6 y validación de redirecciones). | Mensajes de error claros sin quiebre de la interfaz ni excepciones no controladas. | Validación sintáctica previa al despacho de peticiones y test de esquemas inválidos. |
| **2. Evaluaciones de Calidad de IA (Evals)** | Módulo dual: validaciones estructurales (Markdown, 5 secciones obligatorias, enlaces https) y semánticas (groundedness $\ge 0.90$, coherencia de plan). | Badge de calidad del informe y detalle de fuentes respaldadas. | Suite de Evals automatizada en `evaluateReport()`. |
| **3. Observabilidad y Trazabilidad** | Tabla `ToolExecution` en SQLite con registro de herramientas, inputs, outputs, duración en ms, reintentos y tokens. | Pestaña de trazabilidad con consola cronológica de logs y contadores en vivo en la cabecera. | Comprobación de persistencia y consistencia de trazas tras recarga de página. |
| **4. Límites de Autonomía y Gobernanza** | Presupuesto en servidor: 3 a 5 pasos, máx. 10 llamadas MCP, máx. 2 reintentos subordinados al presupuesto, 120s de tiempo global y máx. 25,000 tokens. AbortSignal en vuelo. | Contadores visuales de consumo, switch de aprobación previa de plan y botón para detener investigación. | Corte automático al superar presupuesto y paso forzado a síntesis parcial. |
| **5. Gestión del Contexto y Memoria** | Poda de contenido web (*context pruning*, $\le 1,500$ palabras), eliminación de HTML/scripts y delimitación de datos no confiables. | Respuestas ágiles del agente y prevención de desbordamiento de la ventana de contexto. | Pruebas de inyección de contenido extenso con verificación de poda. |
| **6. Recuperación ante Fallos y Resiliencia** | Reintentos exponenciales automáticos (hasta 2) acotados al presupuesto global, degradación elegante y conservación de informes parciales ante cancelaciones o fallos. | Alerta de informe parcial (`isPartial = true`), mantención de hallazgos previos y posibilidad de descarga. | Simulación de fallos de red con verificación de informe parcial generado. |

---

## 4. Matriz de Historias de Usuario del MVP

| ID | Título de la Historia | Prioridad | Capacidad Principal de Harness | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **HU-01** | Definición de Objetivo, Límites de Autonomía y Aprobación de Plan | **Must have** | Límites y Presupuesto (Capacidad 4) | Pendiente |
| **HU-02** | Planificación Estructurada y Aprobación Humana del Plan | **Must have** | Gestión de Contexto (Capacidad 5) y Evals (Capacidad 2) | Pendiente |
| **HU-03** | Invocación de Herramientas MCP con Contratos Zod y Defensa SSRF | **Must have** | Contratos de Herramientas (Capacidad 1) y Poda de Contexto (Capacidad 5) | Pendiente |
| **HU-04** | Panel de Observabilidad y Trazabilidad en Tiempo Real | **Must have** | Observabilidad y Trazabilidad (Capacidad 3) | Pendiente |
| **HU-05** | Síntesis del Informe con Referencias, Evals y Descarga Markdown | **Must have** | Evaluaciones de Calidad (Capacidad 2) | Pendiente |
| **HU-06** | Control Humano de Cancelación, Presupuestos y Resultados Parciales | **Must have** | Límites / Permisos (Capacidad 4) y Recuperación (Capacidad 6) | Pendiente |
| **HU-07** | Panel de Configuración, Diagnóstico y Simulación del Arnés | **Should have** | Observabilidad (Capacidad 3) y Simulación Determinista | Pendiente |

---

## 5. Hoja de Ruta de Implementación (Roadmap Secuencial)

El desarrollo del software se ejecutará de forma disciplinada, iterativa y guiada por historias, respetando el principio de **una sola historia a la vez** y la sinergia entre las tres Skills globales:

```mermaid
flowchart TD
    FaseAnalisis["Fase de Análisis Aprobada\n(docs/01 a 05 + documento-maestro.md)"] --> Setup["Paso 1: Setup Inicial y Artefactos\n- Inicializar Next.js + Tailwind + Prisma SQLite\n- Crear docs/arquitectura.md\n- Crear docs/relaciones-historias-pruebas.md\n- Crear docs/tablero-historias.md"]
    
    Setup --> CicloDev["Paso 2: Ciclo de Desarrollo Incremental (HU-01 a HU-07)"]
    
    subgraph Iteracion["Por cada Historia de Usuario"]
        direction TB
        Dev["Desarrollador de Historias\n- Implementa código + data-testid\n- Pasa a 'Implementada'"] --> QA["QA Automático\n- Ejecuta Playwright en entorno aislado\n- Registra PASS/FAIL en relaciones y tablero"]
        QA --> CheckQA{¿Resultado?}
        CheckQA -- "FAIL" --> Fix["Corrección acotada (hasta 3 intentos)"] --> QA
        CheckQA -- "PASS" --> Humano["Aprobación Humana Obligatoria en Chat"]
        Humano --> Valida["Tablero: 'Validada'"]
    end
    
    CicloDev --> Iteracion
    Iteracion --> Publicacion["Paso 3: Publicación y Cierre\n- Auditoría final de calidad\n- Publicación del repositorio en GitHub"]
```

1. **Paso 1: Inicialización del Proyecto y los Tres Artefactos Oficiales**:
   - Inicializar el proyecto con Next.js (App Router), TypeScript y Tailwind CSS.
   - Configurar Prisma con SQLite (`prisma/schema.prisma`) preparando entornos para desarrollo (`dev.db`) y pruebas (`test.db`).
   - Generar los tres artefactos oficiales de seguimiento técnico y funcional:
     - `docs/arquitectura.md`
     - `docs/relaciones-historias-pruebas.md`
     - `docs/tablero-historias.md`
2. **Paso 2: Creación de la Skill Local `integrador-mcp`**:
   - Crear la Skill local para estandarizar las herramientas MCP (Brave Search / Fetch Reader / DuckDuckGo) y sus contratos Zod.
3. **Paso 3: Ejecución Secuencial de Historias (HU-01 a HU-07)**:
   - Implementar y validar cada historia una a la vez, garantizando selectores `data-testid`, pruebas funcionales con Playwright, registro de evidencias técnicas y visto bueno humano irrenunciable.
4. **Paso 4: Auditoría Final y Publicación en GitHub**:
   - Ejecución de la suite completa de pruebas E2E y Evals.
   - Limpieza de variables de entorno y verificación del archivo `.gitignore`.
   - Inicialización del repositorio Git local y publicación en GitHub.

---

## 6. Criterios de Finalización y Reglas de Desarrollo

- **Inmutabilidad de Requerimientos**: Los documentos `docs/01-nucleo-y-mvp.md` a `docs/05-historias-de-usuario.md` y este `documento-maestro.md` constituyen la especificación oficial aprobada y no deben modificarse durante el desarrollo.
- **Sincronización Exclusiva de Tres Artefactos**: Todo el progreso técnico y de pruebas se registrará únicamente en `docs/arquitectura.md`, `docs/relaciones-historias-pruebas.md` y `docs/tablero-historias.md`.
- **Aprobación Humana Obligatoria**: Ninguna historia transiciona a estado `Validada` sin el visto bueno explícito del usuario en el chat tras verificar el `PASS` de QA Automático.
- **Modo Simulado por Defecto en Pruebas**: Las pruebas con Playwright no deben consumir saldo de la API de Gemini ni depender de disponibilidad externa de red.
- **Variabilidad de Condiciones de APIs Externas**: Se asume que las condiciones comerciales, cuotas y precios de servicios externos (Brave Search, Gemini, etc.) son dinámicas y pueden variar por decisión de sus proveedores; la arquitectura mitiga esto mediante variables de entorno y soporte nativo de modos de respaldo.
