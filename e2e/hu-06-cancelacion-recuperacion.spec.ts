import { test, expect } from "@playwright/test";

test.describe("HU-06: Control Humano de Cancelación, Presupuestos y Resultados Parciales", () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(45000);
    await page.goto("/");
  });

  test("TC-HU06-01: Cancelación manual con preservación de fuentes y generación de informe parcial (isPartial = true)", async ({
    page,
    request,
  }) => {
    // DADO una investigación creada en modo simulado
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Análisis de resiliencia y detención en caliente de agentes autónomos");
    await page.getByTestId("input-max-pasos").fill("3");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    const urlParts = page.url().split("/");
    const investigationId = urlParts[urlParts.length - 1];

    // Y se ejecuta una búsqueda MCP previa para acumular fuentes en la base de datos
    const resTool = await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "search_web",
        stepOrder: 1,
        args: {
          query: "Resiliencia y detención de agentes",
          count: 2,
        },
      },
    });
    expect(resTool.status()).toBe(200);

    // CUANDO el usuario hace clic en 'Detener Investigación'
    await page.reload();
    await expect(page.getByTestId("btn-detener-investigacion")).toBeVisible();
    await page.getByTestId("btn-detener-investigacion").click();

    // ENTONCES el estado transiciona a CANCELLED
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("CANCELLED", {
      timeout: 10000,
    });

    // Y el botón de detención queda deshabilitado
    await expect(page.getByTestId("btn-detener-investigacion")).toBeDisabled();

    // Y se visualiza la alerta de investigación cancelada
    await expect(page.getByTestId("alerta-plan-rechazado")).toBeVisible();

    // Y en la pestaña de informe se genera un informe parcial
    await page.getByTestId("tab-informe").click();
    await expect(page.getByTestId("aviso-informe-parcial")).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId("badge-informe-parcial")).toBeVisible();
    await expect(page.getByTestId("badge-informe-parcial")).toContainText("INFORME PARCIAL");

    const content = await page.getByTestId("contenedor-informe").innerText();
    expect(content).toContain("INFORME PARCIAL — INVESTIGACIÓN INTERRUMPIDA");
    expect(content).toContain("Fuentes Consultadas");
  });

  test("TC-HU06-02: Recuperación ante fallo temporal con reintento subordinado exitoso (intento 1 RETRY, intento 2 SUCCESS)", async ({
    page,
  }) => {
    // DADO una investigación en ejecución
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Prueba de reintento con retroceso exponencial ante fallo transitorio");
    await page.getByTestId("input-max-pasos").fill("2");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    // CUANDO el usuario acciona el control de demostración de fallo temporal
    await expect(page.getByTestId("btn-demo-retry-exito")).toBeVisible({ timeout: 10000 });
    await page.getByTestId("btn-demo-retry-exito").click();

    // ENTONCES el feedback de herramienta confirma éxito final
    await expect(page.getByTestId("resultado-herramienta-mcp")).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("resultado-herramienta-mcp")).toContainText("RESPUESTA VALIDADA POR CONTRATO");

    // Y en la consola de trazabilidad se visualiza tanto el intento fallido (RETRY) como el reintento exitoso (SUCCESS)
    await page.getByTestId("tab-trazabilidad").click();
    await expect(page.getByTestId("consola-logs-arnes")).toBeVisible();

    const logsText = await page.getByTestId("consola-logs-arnes").innerText();
    expect(logsText).toContain("[REINTENTO]");
    expect(logsText).toContain("RATE_LIMITED");
    expect(logsText).toContain("[ÉXITO]");
    expect(logsText).toContain("Intento 2");
  });

  test("TC-HU06-03: Fallo persistente con agotamiento de 2 reintentos y degradación elegante", async ({
    page,
  }) => {
    // DADO una investigación en ejecución
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Prueba de agotamiento de los 2 reintentos máximos subordinados");
    await page.getByTestId("input-max-pasos").fill("2");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    // CUANDO se simula un fallo persistente con 3 intentos continuos
    await expect(page.getByTestId("btn-demo-retry-agotado")).toBeVisible({ timeout: 10000 });
    await page.getByTestId("btn-demo-retry-agotado").click();

    // ENTONCES el feedback captura el error controlado sin quebrar el frontend
    await expect(page.getByTestId("resultado-herramienta-mcp")).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("resultado-herramienta-mcp")).toContainText("ERROR CONTROLADO EN ARNÉS");

    // Y en la bitácora de trazabilidad se visualizan los reintentos intermedios y el fallo final
    await page.getByTestId("tab-trazabilidad").click();
    const logsText = await page.getByTestId("consola-logs-arnes").innerText();

    expect(logsText).toContain("[REINTENTO]");
    expect(logsText).toContain("[ERROR CONTROLADO]");
    expect(logsText).toContain("Intento 3");
  });

  test("TC-HU06-04: No-reintento ante errores fatales/seguridad (SSRF_BLOCKED / SCHEMA_INVALID) y corte global por presupuesto", async ({
    page,
    request,
  }) => {
    // DADO una investigación en ejecución
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Verificación de no-reintento ante SSRF y corte de tiempo global");
    await page.getByTestId("input-max-pasos").fill("2");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    const urlParts = page.url().split("/");
    const investigationId = urlParts[urlParts.length - 1];

    // CUANDO se prueba el bloqueo SSRF (error fatal no reintentable)
    await page.getByTestId("btn-test-ssrf").click();
    await expect(page.getByTestId("resultado-herramienta-mcp")).toBeVisible({ timeout: 10000 });

    // ENTONCES en trazabilidad se comprueba que solo se ejecutó el Intento 1 sin gastar reintentos
    await page.getByTestId("tab-trazabilidad").click();
    const logsText = await page.getByTestId("consola-logs-arnes").innerText();

    expect(logsText).toContain("SSRF_BLOCKED");
    expect(logsText).toContain("Intento 1");

    // Y CUANDO se simula una llamada que excede el tiempo global (> 120s)
    const resTimeout = await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "search_web",
        stepOrder: 1,
        args: {
          query: "consulta tardía",
          __simulateGlobalTimeout: true,
        },
      },
    });

    // ENTONCES el backend rechaza la ejecución con código 408 Timeout
    expect(resTimeout.status()).toBe(408);
    const body = await resTimeout.json();
    expect(body.errorType).toBe("TIMEOUT_EXCEEDED");
  });
});
