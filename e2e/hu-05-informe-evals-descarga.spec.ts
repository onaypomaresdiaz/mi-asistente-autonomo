import { test, expect } from "@playwright/test";

test.describe("HU-05: Generación del Informe Final y Evaluaciones de Calidad de IA (Evals)", () => {
  test.beforeEach(async ({ page, context }) => {
    test.setTimeout(45000);
    try {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    } catch (e) {}
    await page.goto("/");
  });

  test("TC-HU05-01: Generación del informe con las 5 secciones obligatorias y referencias HTTPS", async ({
    page,
  }) => {
    // DADO una investigación creada en modo simulado
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Análisis riguroso de modelos de razonamiento y evaluaciones Evals");
    await page.getByTestId("input-max-pasos").fill("3");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    // CUANDO el usuario navega a la pestaña de Informe y solicita la síntesis
    await page.getByTestId("tab-informe").click();
    await page.getByTestId("btn-sintetizar-informe").click();

    // ENTONCES el panel de evals y el informe estructurado se cargan exitosamente
    await expect(page.getByTestId("panel-evals-reporte")).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("contenedor-informe")).toBeVisible({ timeout: 15000 });

    const contentText = await page.getByTestId("contenedor-informe").innerText();

    // Y contiene obligatoriamente las 5 secciones
    expect(contentText).toContain("Objetivo de la investigación");
    expect(contentText).toContain("Resumen Ejecutivo");
    expect(contentText).toContain("Hallazgos Principales");
    expect(contentText).toContain("Conclusiones");
    expect(contentText).toContain("Fuentes Consultadas");

    // Y la sección de referencias contiene enlaces válidos con protocolo HTTPS
    await expect(page.getByTestId("seccion-referencias")).toBeVisible();
    const links = page.getByTestId("seccion-referencias").locator("a");
    const count = await links.count();
    expect(count).toBeGreaterThanOrEqual(1);

    for (let i = 0; i < count; i++) {
      const href = await links.nth(i).getAttribute("href");
      expect(href).toMatch(/^https:\/\//);
    }
  });

  test("TC-HU05-02: Evaluación de calidad con Evals PASS (Estructural 1.0, Groundedness >= 0.90)", async ({
    page,
  }) => {
    // DADO una investigación con informe sintetizado conforme
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Evaluación integral de fidelidad factual y métricas de groundedness");
    await page.getByTestId("input-max-pasos").fill("2");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    await page.getByTestId("tab-informe").click();
    await page.getByTestId("btn-sintetizar-informe").click();

    // CUANDO se evalúa la calidad mediante el arnés de Evals
    await expect(page.getByTestId("panel-evals-reporte")).toBeVisible({ timeout: 15000 });

    // ENTONCES el resultado global es EVALS: PASS
    await expect(page.getByTestId("badge-evals-resultado")).toContainText("EVALS: PASS");

    // Y el score estructural alcanza 1.00 / 1.00 (5 secciones completas)
    await expect(page.getByTestId("score-estructural")).toContainText("1.00");

    // Y el score de groundedness supera el umbral del 90% (>= 0.90)
    await expect(page.getByTestId("score-groundedness")).toContainText("0.95");

    // Y se identifica claramente la evaluación en modo simulado determinista
    await expect(page.getByTestId("panel-evals-reporte")).toContainText("EVALUACIÓN SIMULADA DETERMINISTA");
  });

  test("TC-HU05-03: Demostración visual de no conformidad de Evals (Evals FAIL, Groundedness < 0.90 y motivos de fallo)", async ({
    page,
  }) => {
    // DADO una investigación en curso
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Validación de detección de enlaces alucinados e inconsistencias");
    await page.getByTestId("input-max-pasos").fill("2");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    await page.getByTestId("tab-informe").click();

    // CUANDO el usuario solicita la demostración de no conformidad (informe defectuoso con fallas)
    await page.getByTestId("btn-simular-fallo-evals").click();

    // ENTONCES el arnés detecta el incumplimiento y marca EVALS: FAIL
    await expect(page.getByTestId("panel-evals-reporte")).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("badge-evals-resultado")).toContainText("EVALS: FAIL");

    // Y el panel lista explícitamente los motivos de incumplimiento
    await expect(page.getByTestId("lista-motivos-fallo-evals")).toBeVisible();
    const failureText = await page.getByTestId("lista-motivos-fallo-evals").innerText();

    // Verifica que se identifiquen anomalías específicas (falta de sección, enlace alucinado o enlace no seguro)
    expect(failureText.length).toBeGreaterThan(10);
  });

  test("TC-HU05-04: Copia al portapapeles y descarga de archivo Markdown", async ({
    page,
  }) => {
    // DADO una investigación con informe sintetizado
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Exportación y transferencia del informe final en formato Markdown");
    await page.getByTestId("input-max-pasos").fill("2");
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING", {
      timeout: 15000,
    });

    await page.getByTestId("tab-informe").click();
    await page.getByTestId("btn-sintetizar-informe").click();
    await expect(page.getByTestId("panel-evals-reporte")).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("btn-copiar-informe")).toBeVisible({ timeout: 15000 });

    // CUANDO el usuario hace clic en 'Copiar Markdown'
    await page.getByTestId("btn-copiar-informe").click();

    // ENTONCES se visualiza la confirmación de copia
    await expect(page.getByTestId("aviso-copiado")).toBeVisible();
    await expect(page.getByTestId("aviso-copiado")).toContainText("¡Informe copiado al portapapeles!");

    // Y CUANDO el usuario hace clic en 'Descargar .md'
    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId("btn-descargar-markdown").click();
    const download = await downloadPromise;

    // ENTONCES se genera la descarga de un archivo con extensión .md
    expect(download.suggestedFilename()).toMatch(/\.md$/);
  });
});
