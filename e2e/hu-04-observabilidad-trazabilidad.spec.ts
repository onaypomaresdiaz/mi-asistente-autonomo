import { test, expect } from "@playwright/test";

test.describe("HU-04: Panel de Observabilidad y Trazabilidad en Tiempo Real", () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(45000);
    await page.goto("/");
  });

  test("TC-HU04-01: Visualización cronológica de eventos, inputs validados, outputs, latencia y métricas de presupuesto", async ({
    page,
    request,
  }) => {
    // DADO una investigación creada en estado EXECUTING
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Auditoría de observabilidad y trazabilidad de agentes autónomos");
    await page.getByTestId("input-max-pasos").fill("3");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    const urlParts = page.url().split("/");
    const investigationId = urlParts[urlParts.length - 1];

    // CUANDO se ejecutan llamadas MCP (una exitosa y una con fallo controlado por SSRF)
    const resSuccess = await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "search_web",
        stepOrder: 1,
        args: {
          query: "Observabilidad en sistemas multiagente",
          count: 2,
        },
      },
    });
    expect(resSuccess.status()).toBe(200);

    const resError = await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "fetch_url",
        stepOrder: 2,
        args: {
          url: "https://127.0.0.1:9090/metrics",
        },
      },
    });
    expect(resError.status()).toBe(200);

    // Y el usuario accede a la pestaña de Trazabilidad
    await page.reload();
    await page.getByTestId("tab-trazabilidad").click();

    // ENTONCES se visualizan los contadores de presupuesto en cabecera
    await expect(page.getByTestId("contador-pasos")).toBeVisible();
    await expect(page.getByTestId("contador-llamadas-mcp")).toContainText("2 / 10");
    await expect(page.getByTestId("temporizador-global")).toBeVisible();
    await expect(page.getByTestId("badge-modo-ejecucion")).toContainText("SIMULACIÓN DETERMINISTA");

    // Y en la consola de trazabilidad se visualiza el resumen de presupuestos
    const consolaLogs = page.getByTestId("consola-logs-arnes");
    await expect(consolaLogs).toBeVisible();
    await expect(page.getByTestId("resumen-presupuesto-trazabilidad")).toBeVisible();
    await expect(page.getByTestId("resumen-presupuesto-trazabilidad")).toContainText("Llamadas MCP");
    await expect(page.getByTestId("resumen-presupuesto-trazabilidad")).toContainText("2 / 10");

    // Y se muestran las operaciones diferenciando éxito de error controlado
    await expect(consolaLogs).toContainText("search_web");
    await expect(consolaLogs).toContainText("[ÉXITO]");
    await expect(consolaLogs).toContainText("fetch_url");
    await expect(consolaLogs).toContainText("[ERROR CONTROLADO]");
    await expect(consolaLogs).toContainText("SSRF_BLOCKED");

    // Y se visualizan los bloques preformateados de input y output con latencia en ms
    const inputPayloads = page.getByTestId("log-input-payload");
    const outputPayloads = page.getByTestId("log-output-payload");
    await expect(inputPayloads.first()).toBeVisible();
    await expect(outputPayloads.first()).toBeVisible();
    await expect(consolaLogs).toContainText("ms");
    await expect(consolaLogs).toContainText("Intento 1");
  });

  test("TC-HU04-02: Persistencia íntegra de la bitácora tras recarga de página (SQLite)", async ({
    page,
    request,
  }) => {
    // DADO una investigación con registros de ejecución en SQLite
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Prueba de persistencia relacional en base de datos SQLite");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    const urlParts = page.url().split("/");
    const investigationId = urlParts[urlParts.length - 1];

    await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "search_web",
        stepOrder: 1,
        args: {
          query: "Persistencia de eventos SQLite",
        },
      },
    });

    // CUANDO el usuario recarga la página por completo
    await page.reload();
    await page.getByTestId("tab-trazabilidad").click();

    // ENTONCES todas las entradas persisten íntegras en pantalla directamente desde SQLite
    const consolaLogs = page.getByTestId("consola-logs-arnes");
    await expect(consolaLogs).toBeVisible();
    await expect(consolaLogs).toContainText("search_web");
    await expect(consolaLogs).toContainText("SUCCESS");
    await expect(page.getByTestId("log-input-payload")).toContainText("Persistencia de eventos SQLite");
    await expect(page.getByTestId("log-output-payload")).toContainText("results");
  });

  test("TC-HU04-03: Protección y enmascaramiento estricto de credenciales y datos sensibles en la traza", async ({
    page,
    request,
  }) => {
    // DADO una investigación en ejecución
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Verificación de protección perimetral y sanitización de secretos");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    const urlParts = page.url().split("/");
    const investigationId = urlParts[urlParts.length - 1];

    // CUANDO se envía una petición con claves API simuladas y tokens en los argumentos
    await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "search_web",
        stepOrder: 1,
        args: {
          query: "consulta con token confidencial",
          apiKey: "AIzaSyD-FakeGeminiKey1234567890abcdefghi",
          token: "secret-token-value-to-redact",
        },
      },
    });

    // ENTONCES la consola de trazabilidad protege las credenciales y no las muestra en texto plano
    await page.reload();
    await page.getByTestId("tab-trazabilidad").click();

    const consolaLogs = page.getByTestId("consola-logs-arnes");
    await expect(consolaLogs).toBeVisible();

    // La clave real en texto plano no debe aparecer
    await expect(consolaLogs).not.toContainText("AIzaSyD-FakeGeminiKey1234567890abcdefghi");
    await expect(consolaLogs).not.toContainText("secret-token-value-to-redact");

    // En su lugar, debe estar enmascarada / redactada
    const inputPayload = page.getByTestId("log-input-payload");
    await expect(inputPayload).toContainText("[REDACTED]");
  });
});
