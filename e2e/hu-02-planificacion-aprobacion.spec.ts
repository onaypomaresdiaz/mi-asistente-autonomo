import { test, expect } from "@playwright/test";

test.describe("HU-02: Planificación Estructurada y Aprobación Humana del Plan", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("TC-HU02-01: Despliegue y validación estructural del plan", async ({ page }) => {
    // DADO que una investigación entra en estado de planificación
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Avances recientes en el uso de modelos de lenguaje en la investigación clínica");
    await page.getByTestId("input-max-pasos").fill("3");
    // requirePlanApproval desmarcado
    await page.getByTestId("btn-iniciar-investigacion").click();

    // CUANDO el modelo procesa el objetivo y se llega al monitor
    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);

    // ENTONCES genera de 2 a 4 tareas en data-testid="lista-tareas-plan"
    const listaTareas = page.getByTestId("lista-tareas-plan");
    await expect(listaTareas).toBeVisible({ timeout: 10000 });

    // Esperar a que las tareas aparezcan
    await expect(listaTareas.getByText(/Paso \d:/).first()).toBeVisible({ timeout: 10000 });

    const taskItems = listaTareas.locator("> div");
    const taskCount = await taskItems.count();

    // Validar que se generan de 2 a 4 tareas respetando el límite
    expect(taskCount).toBeGreaterThanOrEqual(2);
    expect(taskCount).toBeLessThanOrEqual(4);

    // Validar que cada tarea cuenta con stepOrder, título y descripción visibles
    await expect(listaTareas).toContainText("Paso 1:");
    await expect(listaTareas).toContainText("Paso 2:");

    // Al no requerir visto bueno, transiciona a EXECUTING
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING");
  });

  test("TC-HU02-02: Aprobación humana del plan (Human in the loop)", async ({ page }) => {
    // DADO que la investigación se configuró con requirePlanApproval = true
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Diagnóstico comparativo de arquitecturas Transformer vs RNN en series temporales");
    await page.getByTestId("input-max-pasos").fill("3");
    await page.getByTestId("switch-aprobar-plan").check();
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);

    // CUANDO el plan está listo y el estado cambia a WAITING_APPROVAL
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("WAITING_APPROVAL", {
      timeout: 10000,
    });
    await expect(page.getByTestId("seccion-aprobacion-plan")).toBeVisible();
    await expect(page.getByTestId("btn-aprobar-plan")).toBeVisible();
    await expect(page.getByTestId("btn-rechazar-plan")).toBeVisible();

    // Las llamadas MCP externas deben mantenerse en 0 mientras espera aprobación
    await expect(page.getByTestId("contador-llamadas-mcp")).toContainText("0 / 10");

    // Y el usuario pulsa data-testid="btn-aprobar-plan"
    await page.getByTestId("btn-aprobar-plan").click();

    // ENTONCES el arnés transiciona el estado a EXECUTING
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("EXECUTING");
    await expect(page.getByTestId("seccion-aprobacion-plan")).not.toBeVisible();
  });

  test("TC-HU02-03: Rechazo del plan por el usuario", async ({ page }) => {
    // DADO que la investigación se encuentra en WAITING_APPROVAL
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Efectos colaterales de la automatización robótica en la industria farmacéutica");
    await page.getByTestId("input-max-pasos").fill("3");
    await page.getByTestId("switch-aprobar-plan").check();
    await page.getByTestId("btn-iniciar-investigacion").click();

    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("WAITING_APPROVAL", {
      timeout: 10000,
    });
    await expect(page.getByTestId("seccion-aprobacion-plan")).toBeVisible();

    // CUANDO el usuario pulsa data-testid="btn-rechazar-plan"
    await page.getByTestId("btn-rechazar-plan").click();

    // ENTONCES el sistema cambia el estado a CANCELLED y muestra mensaje de interrupción
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("CANCELLED");
    await expect(page.getByTestId("alerta-plan-rechazado")).toBeVisible();
    await expect(page.getByTestId("alerta-plan-rechazado")).toContainText("cancelada por el usuario");

    // Y no se ejecuta ninguna llamada a herramientas MCP (permanece en 0 / 10)
    await expect(page.getByTestId("contador-llamadas-mcp")).toContainText("0 / 10");
  });
});
