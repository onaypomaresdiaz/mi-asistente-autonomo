# 05 - Historias de Usuario con Criterios de Aceptación y Harness Engineering

> **Proyecto**: Mi Asistente Autónomo  
> **Metodología**: Harness Engineering & Ciclo Guiado por Historias  
> **Estado**: Planificación Aprobada y Ajustada  

---

## 1. Matriz de Priorización de Historias de Usuario

| ID | Título de la Historia | Prioridad | Capacidad de Harness Engineering Asociada |
| :--- | :--- | :--- | :--- |
| **HU-01** | Definición de Objetivo, Límites de Autonomía y Aprobación de Plan | **Must have** | Límites de Autonomía y Presupuesto (Capacidad 4) |
| **HU-02** | Planificación Estructurada y Aprobación Humana del Plan | **Must have** | Gestión de Contexto (Capacidad 5) y Evals de Calidad (Capacidad 2) |
| **HU-03** | Invocación de Herramientas MCP con Contratos Zod y Defensa SSRF | **Must have** | Contratos de Herramientas (Capacidad 1) y Poda de Contexto (Capacidad 5) |
| **HU-04** | Panel de Observabilidad y Trazabilidad en Tiempo Real | **Must have** | Observabilidad y Registro Estructurado (Capacidad 3) |
| **HU-05** | Síntesis del Informe con Referencias, Evals y Descarga Markdown | **Must have** | Evaluaciones de Groundedness (Capacidad 2) |
| **HU-06** | Control Humano de Cancelación, Presupuestos y Resultados Parciales | **Must have** | Límites / Permisos (Capacidad 4) y Recuperación ante Fallos (Capacidad 6) |
| **HU-07** | Panel de Configuración, Diagnóstico y Simulación del Arnés | **Should have** | Observabilidad (Capacidad 3) y Simulación Determinista |

---

## 2. Especificación Detallada de Historias de Usuario

> **Nota Metodológica**: Todos los criterios de aceptación permanecen desmarcados `[ ]`, dado que serán implementados de manera secuencial por la Skill `desarrollador-de-historias` y verificados por `qa-automatico` con Playwright.

---

### HU-01: Definición de Objetivo, Límites de Autonomía y Aprobación de Plan

- **Historia**: Como usuario investigador, quiero ingresar un objetivo de investigación, fijar los límites de pasos y decidir si requiero visto bueno del plan para iniciar un proceso seguro y controlado.
- **Prioridad**: Must have
- **Capacidad Harness**: Límites de Autonomía y Presupuesto (Capacidad 4).
- **Criterios de Aceptación BDD**:
  - [x] **Escenario 1 (Creación exitosa y redirección)**:
    - **Dado** que el usuario se encuentra en `/` y hace clic en `data-testid="btn-nueva-investigacion"`,
    - **Cuando** ingresa *"Impacto de la inteligencia artificial en la detección temprana del cáncer"* en `data-testid="input-objetivo"`, selecciona 3 en `data-testid="input-max-pasos"` y pulsa `data-testid="btn-iniciar-investigacion"`,
    - **Entonces** el sistema valida los datos en backend, crea la investigación en SQLite con estado `PLANNING` y redirige inmediatamente al monitor `/investigaciones/[id]`.
  - [x] **Escenario 2 (Validación de objetivo insuficiente)**:
    - **Dado** que el usuario está en el formulario de creación,
    - **Cuando** intenta enviar el formulario dejando el objetivo vacío o con menos de 10 caracteres,
    - **Entonces** el sistema no envía la petición y muestra un mensaje de advertencia visible en `data-testid="error-validacion-objetivo"`.
  - [x] **Escenario 3 (Restricción del rango de pasos en backend)**:
    - **Dado** que se envía una petición con un número de pasos fuera del rango 1 a 5 (ej. 0 o 8),
    - **Cuando** el backend procesa la solicitud,
    - **Entonces** rechaza la petición con código 400 y ajusta el valor al rango válido (1 a 5).
  - [x] **Escenario 4 (Activación de aprobación previa de plan)**:
    - **Dado** que el usuario activa el switch `data-testid="switch-aprobar-plan"`,
    - **Cuando** inicia la investigación,
    - **Entonces** el registro en la base de datos fija `requirePlanApproval = true` para pausar la ejecución tras formular el plan.

---

### HU-02: Planificación Estructurada y Aprobación Humana del Plan

- **Historia**: Como usuario investigador, quiero que el asistente formule un plan de tareas desglosadas y me permita aprobarlo o rechazarlo cuando activé la opción para validar su estrategia antes de ejecutar consultas web.
- **Prioridad**: Must have
- **Capacidad Harness**: Gestión de Contexto (Capacidad 5) y Evals de Calidad (Capacidad 2).
- **Criterios de Aceptación BDD**:
  - [x] **Escenario 1 (Despliegue y validación estructural del plan)**:
    - **Dado** que una investigación entra en estado de planificación,
    - **Cuando** el modelo procesa el objetivo,
    - **Entonces** genera de 2 a 4 tareas en `data-testid="lista-tareas-plan"` y el arnés valida mediante Zod que cada tarea cuenta con `stepOrder`, `title` y `description`.
  - [x] **Escenario 2 (Aprobación humana del plan - Human in the loop)**:
    - **Dado** que la investigación se configuró con `requirePlanApproval = true` y el plan está listo,
    - **Cuando** el estado cambia a `WAITING_APPROVAL` y el usuario pulsa `data-testid="btn-aprobar-plan"`,
    - **Entonces** el arnés transiciona el estado a `EXECUTING` y comienza la invocación de herramientas MCP.
  - [x] **Escenario 3 (Rechazo del plan por el usuario)**:
    - **Dado** que la investigación se encuentra en `WAITING_APPROVAL`,
    - **Cuando** el usuario pulsa `data-testid="btn-rechazar-plan"`,
    - **Entonces** el sistema cambia el estado a `CANCELLED`, muestra un mensaje de interrupción y no ejecuta ninguna llamada a herramientas MCP.

---

### HU-03: Invocación de Herramientas MCP con Contratos Zod y Defensa SSRF

- **Historia**: Como usuario investigador, quiero que el agente consulte fuentes web mediante herramientas MCP validadas por contrato y protegidas contra SSRF e inyección de prompt para obtener datos confiables.
- **Prioridad**: Must have
- **Capacidad Harness**: Contratos entre Agentes y Herramientas (Capacidad 1) y Poda de Contexto (Capacidad 5).
- **Criterios de Aceptación BDD**:
  - [ ] **Escenario 1 (Validación estricta de contrato Zod en búsqueda)**:
    - **Dado** que el agente invoca la herramienta `search_web`,
    - **Cuando** el arnés valida los parámetros contra `SearchInputSchema`,
    - **Entonces** despacha la consulta al proveedor configurado (Brave Search / DuckDuckGo) y valida la respuesta contra `SearchOutputSchema` antes de inyectarla al contexto.
  - [ ] **Escenario 2 (Detección y manejo de contrato MCP inválido)**:
    - **Dado** que una herramienta MCP retorna una respuesta con esquema corrupto o tipos inválidos,
    - **Cuando** el validador Zod detecta la discrepancia,
    - **Entonces** el arnés no quiebra la aplicación, encapsula el error en `{ success: false, errorType: 'SCHEMA_INVALID' }` y lo registra en la trazabilidad.
  - [ ] **Escenario 3 (Bloqueo integral de SSRF y tratamiento de datos no confiables)**:
    - **Dado** que el agente intenta leer una URL mediante `fetch_url`,
    - **Cuando** el backend ejecuta la resolución DNS previa o evalúa saltos de redirección HTTP y detecta que la IP resultante pertenece a rangos privados IPv4 (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`) o IPv6 (`::1`, `fc00::/7`, `fe80::/10`, `::ffff:0:0/96`),
    - **Entonces** bloquea la petición inmediatamente con error tipado `SSRF_BLOCKED`, impidiendo cualquier conexión a la red interna y registrando el evento en la bitácora.
  - [ ] **Escenario 4 (Poda de contexto en lectura web)**:
    - **Dado** que se lee una página web externa pública,
    - **Cuando** se extrae el contenido,
    - **Entonces** el arnés elimina scripts, estilos y menús, limitando el contenido a $\le 1,500$ palabras delimitadas bajo etiquetas de datos no confiables.

---

### HU-04: Panel de Observabilidad y Trazabilidad en Tiempo Real

- **Historia**: Como usuario o evaluador, quiero visualizar una consola cronológica de las acciones, herramientas, latencias y tokens para auditar con total transparencia cómo operó el asistente.
- **Prioridad**: Must have
- **Capacidad Harness**: Observabilidad y Trazabilidad (Capacidad 3).
- **Criterios de Aceptación BDD**:
  - [ ] **Escenario 1 (Visualización de eventos y métricas de backend)**:
    - **Dado** que una investigación está en curso o finalizada,
    - **Cuando** el usuario accede a la pestaña `data-testid="tab-trazabilidad"`,
    - **Entonces** `data-testid="consola-logs-arnes"` muestra cada evento con: nombre de herramienta, argumentos validados, respuesta resumida, tiempo en ms y número de intento.
  - [ ] **Escenario 2 (Persistencia íntegra de la bitácora)**:
    - **Dado** que se registraron llamadas en `ToolExecution`,
    - **Cuando** el usuario recarga la página,
    - **Entonces** todas las entradas persisten en pantalla reflejando fielmente los datos guardados en SQLite.

---

### HU-05: Síntesis del Informe con Referencias, Evals y Descarga Markdown

- **Historia**: Como usuario investigador, quiero recibir un informe estructurado en Markdown con conclusiones sustentadas, evaluación de groundedness y la capacidad de descargarlo como archivo `.md`.
- **Prioridad**: Must have
- **Capacidad Harness**: Evaluaciones de Calidad de IA (Capacidad 2).
- **Criterios de Aceptación BDD**:
  - [ ] **Escenario 1 (Estructura formal del informe en cinco secciones obligatorias)**:
    - **Dado** que el agente concluye la indagación y pasa a `COMPLETED`,
    - **Cuando** se visualiza `data-testid="tab-informe"`,
    - **Entonces** `data-testid="contenedor-informe"` presenta rigurosamente las **cinco secciones obligatorias**: 1. Objetivo de la investigación, 2. Resumen Ejecutivo, 3. Hallazgos Principales, 4. Conclusiones y 5. Fuentes Consultadas en `data-testid="seccion-referencias"` con URLs `https://` válidas.
  - [ ] **Escenario 2 (Evaluaciones Evals estructurales y semánticas)**:
    - **Dado** el informe generado,
    - **Cuando** el arnés ejecuta la suite de Evals,
    - **Entonces** valida la estructura (score sintáctico = 1.0) y ejecuta la evaluación de *Groundedness*, requiriendo una correspondencia semántica $\ge 0.90$ entre las afirmaciones y los fragmentos recopilados.
  - [ ] **Escenario 3 (Descarga del archivo Markdown)**:
    - **Dado** un informe disponible en el monitor,
    - **Cuando** el usuario pulsa `data-testid="btn-descargar-markdown"`,
    - **Entonces** el navegador descarga de forma automática un archivo con extensión `.md` conteniendo el informe completo y sus referencias.
  - [ ] **Escenario 4 (Copiado al portapapeles)**:
    - **Dado** un informe en pantalla,
    - **Cuando** el usuario pulsa `data-testid="btn-copiar-informe"`,
    - **Entonces** el contenido se copia al portapapeles y se muestra una confirmación visual.

---

### HU-06: Control Humano de Cancelación, Presupuestos y Resultados Parciales

- **Historia**: Como usuario investigador, quiero tener la facultad de cancelar la investigación en cualquier instante y que el sistema aplique los presupuestos en backend conservando siempre los resultados parciales obtenidos.
- **Prioridad**: Must have
- **Capacidad Harness**: Límites / Permisos (Capacidad 4) y Recuperación ante Fallos (Capacidad 6).
- **Criterios de Aceptación BDD**:
  - [ ] **Escenario 1 (Cancelación manual con conservación parcial)**:
    - **Dado** que una investigación se encuentra en ejecución (`EXECUTING`),
    - **Cuando** el usuario hace clic en `data-testid="btn-detener-investigacion"`,
    - **Entonces** el backend emite una señal de aborto, actualiza el estado a `CANCELLED` y compila un informe parcial con las fuentes recopiladas hasta ese momento visible en `data-testid="contenedor-informe"` con la alerta `data-testid="aviso-informe-parcial"`.
  - [ ] **Escenario 2 (Corte automático por límite de tiempo o presupuesto)**:
    - **Dado** que una ejecución alcanza el límite de 120 segundos o supera el presupuesto de 25,000 tokens en backend,
    - **Cuando** el arnés detecta el tope,
    - **Entonces** detiene nuevas consultas MCP y sintetiza inmediatamente el informe con los datos acumulados, marcando `isPartial = true`.
  - [ ] **Escenario 3 (Recuperación subordinada al presupuesto y degradación elegante)**:
    - **Dado** que una llamada a una herramienta MCP falla o excede el timeout de 20s,
    - **Cuando** el arnés ejecuta reintentos con espera exponencial (hasta 2), verificando antes de cada intento que el tiempo transcurrido no supere los 120s y el saldo de tokens no exceda los 25,000,
    - **Entonces** si el presupuesto expira o el fallo persiste tras los 2 reintentos, el agente continúa la investigación con las fuentes disponibles y pasa a síntesis sin abortar con pantalla de error.

---

### HU-07: Panel de Configuración, Diagnóstico y Simulación del Arnés

- **Historia**: Como operador o evaluador, quiero auditar el estado de la API de Gemini, las herramientas MCP y alternar al modo simulado determinista para diagnosticar la salud del arnés.
- **Prioridad**: Should have
- **Capacidad Harness**: Observabilidad (Capacidad 3) y Simulación Determinista.
- **Criterios de Aceptación BDD**:
  - [ ] **Escenario 1 (Diagnóstico de salud de credenciales y MCP)**:
    - **Dado** que el usuario navega a `/configuracion`,
    - **Cuando** la pantalla se renderiza,
    - **Entonces** `data-testid="estado-gemini-api"` confirma si la clave está configurada en servidor y `data-testid="lista-servidores-mcp"` muestra el estado online/offline de los conectores.
  - [ ] **Escenario 2 (Activación de modo simulado determinista)**:
    - **Dado** que se activa `data-testid="toggle-mock-global"`,
    - **Cuando** se ejecuta una nueva investigación,
    - **Entonces** las peticiones se resuelven mediante `MockAgentRuntime` en memoria sin realizar llamadas a redes externas ni consumir cuotas de API.
