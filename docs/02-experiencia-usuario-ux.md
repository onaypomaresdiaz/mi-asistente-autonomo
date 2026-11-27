# 02 - Experiencia de Usuario (UX)

> **Proyecto**: Mi Asistente Autónomo  
> **Metodología**: Harness Engineering & Ciclo Guiado por Historias  
> **Estado**: Planificación Aprobada y Ajustada  

---

## 1. Roles de Usuario y Permisos

| Rol | Descripción | Permisos Principales |
| :--- | :--- | :--- |
| **Investigador (Usuario Estándar)** | Usuario que define objetivos de investigación, monitorea la ejecución y consume los informes. | • Crear nuevas investigaciones.<br>• Configurar límites de pasos (3 predeterminado, máx. 5).<br>• Activar la aprobación previa del plan.<br>• Aprobar o rechazar el plan propuesto por el agente.<br>• Visualizar observabilidad y trazabilidad en vivo.<br>• Descargar el informe en formato Markdown (`.md`) y copiarlo al portapapeles.<br>• Cancelar una investigación activa conservando resultados parciales. |
| **Operador del Sistema / Evaluador** | Rol técnico o evaluador que audita el arnés y ejecuta pruebas de calidad y Evals. | • Todos los permisos del rol Investigador.<br>• Alternar entre **Modo Real** (Gemini Live + MCP) y **Modo Simulado** (Mocks deterministas).<br>• Inspeccionar telemetría profunda (latencias, contratos Zod, consumo detallado de tokens).<br>• Auditar la salud de los servidores MCP (Brave Search / DuckDuckGo / Fetch Reader). |

---

## 2. Mapa de Navegación y Estructura de Pantallas

```mermaid
flowchart TD
    Dashboard["Panel Principal (/)\n- Listado de investigaciones con estados\n- Métricas globales de uso y tokens\n- Botón 'Nueva Investigación'"]
    
    Nueva["Nueva Investigación (/nueva o Modal)\n- Input de Objetivo de investigación\n- Límite de pasos (Default 3, máx 5)\n- Switch: 'Requerir aprobación previa del plan'\n- Switch opcional: 'Modo simulado'\n- Botón 'Comenzar Investigación'"]
    
    Detalle["Monitor de Investigación (/investigaciones/[id])\n- Barra de Estado: PENDING | PLANNING | WAITING_APPROVAL | EXECUTING | COMPLETED | CANCELLED | FAILED\n- Métricas Backend: Pasos (X/Y), Llamadas MCP (N/10), Reintentos (R/2), Tokens, Tiempo (T/120s)\n- Modal/Alerta de Aprobación de Plan (si aplica)\n- Pestaña 1: Informe Final / Parcial y Referencias\n- Pestaña 2: Plan de Tareas del Agente\n- Pestaña 3: Trazabilidad y Trazas MCP (Harness)"]
    
    Config["Configuración y Salud del Arnés (/configuracion)\n- Estado de conexión con Gemini API\n- Estado de servidores MCP (Brave Search / Fetch Reader / DuckDuckGo)\n- Switch de Modo Simulado Global\n- Auditoría de cuotas y presupuestos en backend"]

    Dashboard -->|Crear| Nueva
    Nueva -->|Al enviar formulario| Detalle
    Dashboard -->|Seleccionar elemento| Detalle
    Dashboard -->|Ajustes| Config
    Detalle -->|Volver al listado| Dashboard
```

---

## 3. Flujos de Interacción Principales

### Flujo 1: Definición, Aprobación de Plan y Ejecución Exitosa
1. El usuario accede al **Panel Principal (`/`)** y pulsa `data-testid="btn-nueva-investigacion"`.
2. Ingresa un objetivo válido (ej. *"Impacto de los reactores modulares pequeños (SMR) en la transición energética europea"*).
3. Selecciona el número de pasos (ej. 3) y activa el switch `data-testid="switch-aprobar-plan"`.
4. Pulsa `data-testid="btn-iniciar-investigacion"`. El sistema valida los datos en backend y redirige a `/investigaciones/[id]`.
5. El agente formula el plan y el sistema pasa al estado `WAITING_APPROVAL`:
   - Se despliega el panel `data-testid="panel-aprobacion-plan"` con las 3 tareas desglosadas.
   - Si el usuario pulsa `data-testid="btn-aprobar-plan"`, el agente inicia inmediatamente las consultas externas pasando a `EXECUTING`.
   - Si el usuario pulsa `data-testid="btn-rechazar-plan"`, la investigación se cancela de forma controlada o permite reingresar un nuevo enfoque.
6. Durante `EXECUTING`, el usuario observa en tiempo real los contadores de control de backend: pasos ejecutados, llamadas MCP efectuadas, reintentos aplicados, tiempo transcurrido y tokens consumidos.
7. Al concluir las tareas, el agente sintetiza el informe final y pasa a `COMPLETED`.
8. El usuario visualiza el informe formateado en Markdown, revisa la tabla de fuentes auditables y pulsa `data-testid="btn-descargar-markdown"` para obtener el archivo `.md` o `data-testid="btn-copiar-informe"` para copiarlo.

### Flujo 2: Intervención Humana, Cancelación y Conservación de Resultados Parciales
1. Mientras la investigación se encuentra en ejecución (`EXECUTING`), el usuario decide interrumpirla pulsando `data-testid="btn-detener-investigacion"`.
2. El backend aborta las llamadas pendientes mediante señales de cancelación y pasa el estado a `CANCELLED`.
3. El arnés procesa los hallazgos y fuentes recolectadas hasta el momento de la interrupción y genera un **Informe Parcial de Investigación**, accesible en `data-testid="contenedor-informe"` con una advertencia visible que indica: *"Investigación detenida por el usuario. Se conservan los hallazgos parciales obtenidos hasta el momento"*.
4. El usuario puede igualmente descargar o copiar el informe parcial con sus fuentes correspondientes.

### Flujo 3: Recuperación ante Fallos y Límites de Presupuesto
1. Si una herramienta externa MCP falla o excede el timeout de 20 segundos:
   - El arnés efectúa hasta 2 reintentos automáticos con espera exponencial, visibles en la consola de trazabilidad.
   - Si el fallo persiste al segundo reintento, el arnés instruye al agente a continuar con las fuentes ya obtenidas (degradación elegante).
2. Si la investigación alcanza el límite global de tiempo (120 s) o el presupuesto máximo de tokens (ej. 25,000 tokens):
   - El backend interrumpe las consultas adicionales y fuerza al agente a emitir la síntesis final con los datos acumulados, evitando el bloqueo o bucles infinitos.

---

## 4. Pantallas Clave, Componentes y Selectores `data-testid`

### Pantalla 1: Panel Principal (`/`)
- `data-testid="titulo-dashboard"`: Título principal del asistente.
- `data-testid="btn-nueva-investigacion"`: Botón para abrir el formulario de creación.
- `data-testid="tabla-investigaciones"`: Tabla con el listado de investigaciones previas.
- `data-testid="item-investigacion-[id]"`: Fila de la investigación.
- `data-testid="badge-estado-[id]"`: Etiqueta de estado con colores semánticos (`PLANNING`, `WAITING_APPROVAL`, `EXECUTING`, `COMPLETED`, `CANCELLED`, `FAILED`).
- `data-testid="metrica-tokens-[id]"`: Muestra el total de tokens consumidos.

### Pantalla 2: Formulario de Nueva Investigación (`/nueva` o Modal)
- `data-testid="input-objetivo"`: Área de texto del objetivo de investigación.
- `data-testid="input-max-pasos"`: Control numérico para limitar los pasos (1 a 5, default 3).
- `data-testid="switch-aprobar-plan"`: Interruptor para requerir visto bueno del plan antes de consultar fuentes.
- `data-testid="switch-modo-simulado"`: Selector para activar simulación determinista (cero consumo de API externa).
- `data-testid="btn-iniciar-investigacion"`: Botón de envío que valida campos en backend.
- `data-testid="error-validacion-objetivo"`: Mensaje de error si la validación falla.

### Pantalla 3: Monitor de Investigación en Vivo (`/investigaciones/[id]`)
- `data-testid="header-investigacion"`: Encabezado con objetivo, fecha y contadores de backend:
  - `data-testid="contador-pasos"`: Pasos ejecutados / Máximo permitido (ej. 2/3).
  - `data-testid="contador-llamadas-mcp"`: Llamadas a herramientas realizadas / Máximo (ej. 3/10).
  - `data-testid="contador-reintentos"`: Reintentos aplicados (ej. 0/2).
  - `data-testid="contador-tokens"`: Total de tokens acumulados.
  - `data-testid="temporizador-global"`: Tiempo transcurrido / Límite 120s.
  - `data-testid="indicador-estado-agente"`: Badge de estado en tiempo real.
  - `data-testid="btn-detener-investigacion"`: Botón de aborto seguro disponible durante la ejecución.
- **Panel de Aprobación de Plan (Visible si `WAITING_APPROVAL`)**:
  - `data-testid="panel-aprobacion-plan"`: Contenedor de revisión del plan.
  - `data-testid="btn-aprobar-plan"`: Botón para dar el visto bueno y continuar.
  - `data-testid="btn-rechazar-plan"`: Botón para rechazar el plan propuesto.
- **Pestaña 1 - Informe de Resultados**:
  - `data-testid="tab-informe"`: Selector de pestaña.
  - `data-testid="contenedor-informe"`: Visualizador del texto en Markdown.
  - `data-testid="aviso-informe-parcial"`: Alerta visible si el informe es resultado de cancelación o corte de presupuesto.
  - `data-testid="seccion-referencias"`: Tabla estructurada de fuentes con enlaces externos.
  - `data-testid="btn-copiar-informe"`: Copia el texto Markdown al portapapeles.
  - `data-testid="btn-descargar-markdown"`: Dispara la descarga del archivo `.md`.
- **Pestaña 2 - Plan de Tareas**:
  - `data-testid="tab-plan"`: Selector de pestaña.
  - `data-testid="lista-tareas-plan"`: Contenedor con las subtareas, orden de ejecución y estado individual.
- **Pestaña 3 - Trazabilidad / Arnés (Harness)**:
  - `data-testid="tab-trazabilidad"`: Selector de pestaña.
  - `data-testid="consola-logs-arnes"`: Bitácora cronológica con tarjetas de cada invocación:
    - Nombre de herramienta MCP.
    - Argumentos validados (JSON).
    - Respuesta estructurada (JSON).
    - Duración en milisegundos y estado (`SUCCESS`, `RETRY`, `FAILED`).

### Pantalla 4: Configuración y Salud del Arnés (`/configuracion`)
- `data-testid="estado-gemini-api"`: Indicador de conectividad con Gemini.
- `data-testid="lista-servidores-mcp"`: Tabla de estado de proveedores (Brave Search / Fetch Reader / DuckDuckGo).
- `data-testid="toggle-mock-global"`: Interruptor de simulación determinista para pruebas.
