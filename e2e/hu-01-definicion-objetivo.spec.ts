import { test, expect } from "@playwright/test";

test.describe("HU-01: Definición de Objetivo, Límites de Autonomía y Aprobación de Plan", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("TC-HU01-01: Creación exitosa de investigación y navegación al monitor", async ({ page }) => {
    // DADO que el usuario se encuentra en la pantalla principal
    await expect(page.getByTestId("titulo-dashboard")).toBeVisible();

    // CUANDO hace clic en nueva investigación e ingresa un objetivo válido con 3 pasos
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Impacto de la inteligencia artificial en la detección temprana del cáncer");
    await page.getByTestId("input-max-pasos").fill("3");
    await page.getByTestId("btn-iniciar-investigacion").click();

    // ENTONCES el sistema valida los datos y redirige inmediatamente al monitor de investigación
    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("header-investigacion")).toContainText("Impacto de la inteligencia artificial en la detección temprana del cáncer");
    await expect(page.getByTestId("indicador-estado-agente")).toContainText("PLANNING");
    await expect(page.getByTestId("contador-pasos")).toContainText("0 / 3");
    await expect(page.getByTestId("contador-llamadas-mcp")).toContainText("0 / 10");
  });

  test("TC-HU01-02: Validación de objetivo insuficiente o vacío en frontend y backend", async ({ page }) => {
    // DADO que el usuario está en el formulario
    await page.getByTestId("btn-nueva-investigacion").click();

    // CUANDO intenta enviar un objetivo demasiado corto (< 10 caracteres)
    await page.getByTestId("input-objetivo").fill("Corto");
    await page.getByTestId("btn-iniciar-investigacion").click();

    // ENTONCES el sistema bloquea el envío y muestra un mensaje de advertencia visible
    await expect(page.getByTestId("error-validacion-objetivo")).toBeVisible();
    await expect(page.getByTestId("error-validacion-objetivo")).toContainText("al menos 10 caracteres");
    await expect(page).toHaveURL("/");
  });

  test("TC-HU01-03: Restricción estricta del rango de pasos en backend (1 a 5)", async ({ request }) => {
    // DADO un envío con pasos fuera de rango al backend (maxSteps = 8)
    const resOver = await request.post("/api/investigations", {
      data: {
        objective: "Investigación con límites excesivos de prueba",
        maxSteps: 8,
      },
    });

    // ENTONCES el backend rechaza la petición con código HTTP 400
    expect(resOver.status()).toBe(400);
    const bodyOver = await resOver.json();
    expect(JSON.stringify(bodyOver)).toContain("límite máximo de pasos");

    // DADO un envío con pasos menores al mínimo (maxSteps = 0)
    const resUnder = await request.post("/api/investigations", {
      data: {
        objective: "Investigación con límite insuficiente de pasos",
        maxSteps: 0,
      },
    });

    // ENTONCES el backend también rechaza con código HTTP 400
    expect(resUnder.status()).toBe(400);
  });

  test("TC-HU01-04: Activación de aprobación previa de plan (Human-in-the-loop)", async ({ page }) => {
    // DADO que el usuario activa el switch de aprobación previa de plan
    await page.getByTestId("btn-nueva-investigacion").click();
    await page.getByTestId("input-objetivo").fill("Avances en computación cuántica tolerante a fallos y corrección de errores");
    await page.getByTestId("switch-aprobar-plan").check();

    // CUANDO inicia la investigación
    await page.getByTestId("btn-iniciar-investigacion").click();

    // ENTONCES el monitor se abre confirmando la bandera de aprobación previa requerida
    await expect(page).toHaveURL(/\/investigaciones\/[a-z0-9]+/);
    await expect(page.getByTestId("header-investigacion")).toContainText("Aprobación de Plan Requerida");
  });
});
