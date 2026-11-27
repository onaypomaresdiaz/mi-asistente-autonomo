import { test, expect } from "@playwright/test";

test.describe("HU-03: Invocación de Herramientas MCP con Contratos Zod y Defensa SSRF", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("TC-HU03-01: Validación estricta de contrato Zod en búsqueda (search_web)", async ({ page, request }) => {
    // DADO una investigación creada en estado EXECUTING
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Avances en genómica computacional y medicina de precisión con IA");
    await page.getByTestId("input-max-pasos").fill("3");
    // requirePlanApproval desmarcado para pasar directo a EXECUTING
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    const urlParts = page.url().split("/");
    const investigationId = urlParts[urlParts.length - 1];

    // CUANDO se invoca search_web mediante el endpoint de herramientas
    const res = await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "search_web",
        stepOrder: 1,
        args: {
          query: "Genómica computacional y medicina de precisión con IA",
          count: 3,
        },
      },
    });

    // ENTONCES el arnés valida los contratos de entrada y salida Zod
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toBeDefined();
    expect(body.data.results.length).toBeGreaterThanOrEqual(1);

    // Cada resultado debe contener title, snippet y url HTTPS válida
    for (const item of body.data.results) {
      expect(item.url).toMatch(/^https:\/\//);
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.snippet.length).toBeGreaterThan(0);
    }

    // Y en la UI, al recargar o pulsar la pestaña de fuentes, aparecen registradas
    await page.reload();
    await page.getByTestId("tab-fuentes").click();
    await expect(page.getByTestId("lista-fuentes-consultadas")).toContainText("HTTPS Validado");
  });

  test("TC-HU03-02: Detección y manejo de contrato MCP inválido (SCHEMA_INVALID)", async ({ page, request }) => {
    // DADO una investigación en ejecución
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Investigación para verificación de resiliencia y contratos corruptos");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    const urlParts = page.url().split("/");
    const investigationId = urlParts[urlParts.length - 1];

    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    // CUANDO una herramienta retorna un esquema corrupto o tipos inválidos
    const res = await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "search_web",
        stepOrder: 1,
        args: {
          query: "test corrupt schema",
          __corruptSchema: true,
        },
      },
    });

    // ENTONCES el arnés no quiebra la aplicación y retorna un error tipado SCHEMA_INVALID
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error).toBeDefined();
    expect(body.error.errorType).toBe("SCHEMA_INVALID");
    expect(body.error.message).toContain("SearchOutputSchema");

    // Y se registra en la trazabilidad de SQLite
    await page.reload();
    await page.getByTestId("tab-trazabilidad").click();
    await expect(page.getByTestId("consola-logs-arnes")).toContainText("search_web");
    await expect(page.getByTestId("consola-logs-arnes")).toContainText("FAILED");
  });

  test("TC-HU03-03: Bloqueo integral de SSRF y tratamiento de datos no confiables (SSRF_BLOCKED)", async ({ page, request }) => {
    // DADO una investigación en ejecución
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Auditoría de ciberseguridad y defensas perimetrales contra SSRF");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    const urlParts = page.url().split("/");
    const investigationId = urlParts[urlParts.length - 1];

    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    // CUANDO el agente intenta leer una URL apuntando a IP privada IPv4 (loopback 127.0.0.1)
    const resLoopback = await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "fetch_url",
        stepOrder: 1,
        args: {
          url: "https://127.0.0.1:8080/internal/admin",
        },
      },
    });

    // ENTONCES el arnés bloquea inmediatamente la petición con error tipado SSRF_BLOCKED
    expect(resLoopback.status()).toBe(200);
    const bodyLoopback = await resLoopback.json();
    expect(bodyLoopback.success).toBe(false);
    expect(bodyLoopback.error.errorType).toBe("SSRF_BLOCKED");
    expect(bodyLoopback.error.message).toContain("SSRF");

    // CUANDO se intenta con rango privado 192.168.1.1
    const resPrivate = await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "fetch_url",
        stepOrder: 1,
        args: {
          url: "https://192.168.1.1/router/config",
        },
      },
    });

    // ENTONCES también se bloquea con SSRF_BLOCKED
    expect(resPrivate.status()).toBe(200);
    const bodyPrivate = await resPrivate.json();
    expect(bodyPrivate.success).toBe(false);
    expect(bodyPrivate.error.errorType).toBe("SSRF_BLOCKED");

    // Y el evento queda registrado en la bitácora de trazabilidad
    await page.reload();
    await page.getByTestId("tab-trazabilidad").click();
    await expect(page.getByTestId("consola-logs-arnes")).toContainText("fetch_url");
    await expect(page.getByTestId("consola-logs-arnes")).toContainText("FAILED");
  });

  test("TC-HU03-04: Poda de contexto en lectura web (Context Pruning <= 1,500 palabras)", async ({ page, request }) => {
    // DADO una investigación en ejecución
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Extracción de literatura científica con gestión de memoria y contexto");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    const urlParts = page.url().split("/");
    const investigationId = urlParts[urlParts.length - 1];

    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    // CUANDO se invoca fetch_url para una fuente pública extensa
    const res = await request.post(`/api/investigations/${investigationId}/tools/execute`, {
      data: {
        toolName: "fetch_url",
        stepOrder: 1,
        args: {
          url: "https://pubmed.ncbi.nlm.nih.gov/38291012/",
        },
      },
    });

    // ENTONCES el arnés poda el contenido a <= 1,500 palabras y encapsula con etiquetas seguras
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toBeDefined();
    expect(body.data.wordCount).toBeLessThanOrEqual(1500);
    expect(body.data.truncated).toBe(true);

    // Debe contener las etiquetas protectoras de contenido no confiable
    expect(body.data.content).toContain("<external_source_content");
    expect(body.data.content).toContain("</external_source_content>");

    // Y no debe contener scripts ni estilos HTML
    expect(body.data.content).not.toContain("<script>");
    expect(body.data.content).not.toContain("<style>");

    // Y se refleja en la pestaña de fuentes consultadas
    await page.reload();
    await page.getByTestId("tab-fuentes").click();
    await expect(page.getByTestId("lista-fuentes-consultadas")).toContainText("pubmed.ncbi.nlm.nih.gov");
  });
});
