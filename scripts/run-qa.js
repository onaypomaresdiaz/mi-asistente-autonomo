const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const http = require("http");

const target = (process.argv[2] || "hu-01").toLowerCase();

const storyConfigs = {
  "hu-01": {
    code: "HU-01",
    title: "Objetivo y límites de autonomía",
    files: ["e2e/hu-01-definicion-objetivo.spec.ts"],
  },
  "hu-02": {
    code: "HU-02",
    title: "Planificación estructurada y aprobación de plan",
    files: ["e2e/hu-02-planificacion-aprobacion.spec.ts"],
  },
  "hu-03": {
    code: "HU-03",
    title: "Herramientas MCP, contratos Zod y defensa SSRF",
    files: ["e2e/hu-03-mcp-contratos-ssrf.spec.ts"],
  },
  "hu-04": {
    code: "HU-04",
    title: "Observabilidad y trazabilidad en tiempo real",
    files: ["e2e/hu-04-observabilidad-trazabilidad.spec.ts"],
  },
  "hu-05": {
    code: "HU-05",
    title: "Generación del informe final y evaluaciones de calidad de IA (Evals)",
    files: ["e2e/hu-05-informe-evals-descarga.spec.ts"],
  },
  "hu-06": {
    code: "HU-06",
    title: "Control humano de cancelación, presupuestos y resultados parciales",
    files: ["e2e/hu-06-cancelacion-recuperacion.spec.ts"],
  },
  "hu-07": {
    code: "HU-07",
    title: "Panel de configuración, diagnóstico y simulación del arnés",
    files: ["e2e/hu-07-configuracion-diagnostico.spec.ts"],
  },
  "regresion": {
    code: "REGRESIÓN",
    title: "Todas las historias implementadas (HU-01 a HU-07)",
    files: [
      "e2e/hu-01-definicion-objetivo.spec.ts",
      "e2e/hu-02-planificacion-aprobacion.spec.ts",
      "e2e/hu-03-mcp-contratos-ssrf.spec.ts",
      "e2e/hu-04-observabilidad-trazabilidad.spec.ts",
      "e2e/hu-05-informe-evals-descarga.spec.ts",
      "e2e/hu-06-cancelacion-recuperacion.spec.ts",
      "e2e/hu-07-configuracion-diagnostico.spec.ts",
    ],
  },
};

let config = storyConfigs[target];
if (!config) {
  if (target.endsWith(".spec.ts")) {
    config = { code: "PRUEBA_CONTROLADA", title: "Verificación de Fallo Controlado", files: [target] };
  } else {
    config = storyConfigs["hu-01"];
  }
}
const resultsJsonPath = path.join(__dirname, "..", "test-results", "results.json");

function ensurePortFree(port) {
  try {
    const netstat = spawnSync("netstat", ["-ano"], { encoding: "utf-8" });
    if (!netstat.stdout) return;
    const lines = netstat.stdout.split("\n");
    for (const line of lines) {
      if (line.includes(`:${port}`)) {
        const parts = line.trim().split(/\s+/);
        const pid = parts[parts.length - 1];
        if (pid && !isNaN(Number(pid)) && Number(pid) > 0) {
          try {
            spawnSync("taskkill", ["/F", "/PID", pid, "/T"]);
          } catch (e) {}
        }
      }
    }
  } catch (e) {}
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const ok = await new Promise((resolve) => {
        const req = http.get(url, (res) => resolve(res.statusCode === 200));
        req.on("error", () => resolve(false));
        req.setTimeout(1000, () => {
          req.destroy();
          resolve(false);
        });
      });
      if (ok) return true;
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

function parseSpecs(obj, testDetails, counters) {
  if (!obj) return;
  if (Array.isArray(obj.specs)) {
    for (const spec of obj.specs) {
      counters.totalTests++;
      const title = spec.title || "Caso de prueba";
      let isOk = spec.ok === true;
      if (Array.isArray(spec.tests) && spec.tests.length > 0) {
        const lastRun = spec.tests[spec.tests.length - 1];
        if (lastRun && lastRun.status === "expected") {
          isOk = true;
        } else if (lastRun && (lastRun.status === "unexpected" || lastRun.status === "timedOut")) {
          isOk = false;
        }
      }

      if (isOk) counters.passedTests++;
      else counters.failedTests++;

      let cleanTitle = title;
      const match = title.match(/(TC-[A-Z0-9]+-\d+)[:\s·]*(.*)/i);
      if (match) {
        cleanTitle = `${match[1]} · ${match[2]}`.trim();
      }

      testDetails.push({
        title: cleanTitle,
        status: isOk ? "PASS" : "FAIL",
      });
    }
  }

  if (Array.isArray(obj.suites)) {
    for (const sub of obj.suites) {
      parseSpecs(sub, testDetails, counters);
    }
  }
}

async function main() {
  // 1. Limpiar resultados previos
  if (fs.existsSync(resultsJsonPath)) {
    try {
      fs.unlinkSync(resultsJsonPath);
    } catch (e) {}
  }

  // 2. Liberar puerto 3104
  ensurePortFree(3104);

  // 3. Iniciar servidor Next.js controlado en puerto 3104
  let serverProc = null;
  try {
    serverProc = spawn(
      process.execPath,
      ["./node_modules/next/dist/bin/next", "dev", "-p", "3104", "-H", "127.0.0.1"],
      {
        stdio: "ignore",
        env: {
          ...process.env,
          DATABASE_URL: "file:./test.db",
          MOCK_AGENT: "true",
          PORT: "3104",
        },
      }
    );

    const ready = await waitForServer("http://127.0.0.1:3104", 30000);
    if (!ready) {
      console.error("[run-qa] Error: El servidor Next.js en puerto 3104 no respondió a tiempo.");
      ensurePortFree(3104);
      process.exit(1);
    }

    // 4. Preparar argumentos de Playwright
    const cliPath = require.resolve("@playwright/test/cli");
    const pwArgs = [cliPath, "test", ...config.files];
    if (process.env.CI !== "true" && process.argv.includes("--headed")) {
      pwArgs.push("--headed");
    } else if (!process.argv.includes("--headless")) {
      pwArgs.push("--headed");
    }

    // Tiempo máximo global de ejecución: 180s para HU-07 (o individuales) y 360s para regresión
    const timeoutMs = target === "regresion" ? 360000 : 180000;

    const pwResult = spawnSync(process.execPath, pwArgs, {
      stdio: "inherit",
      timeout: timeoutMs,
      env: {
        ...process.env,
        PORT: "3104",
        DATABASE_URL: "file:./test.db",
        MOCK_AGENT: "true",
      },
    });

    // 5. Detener inmediatamente el servidor Next.js y procesos secundarios
    if (serverProc && serverProc.pid) {
      try {
        spawnSync("taskkill", ["/F", "/PID", serverProc.pid.toString(), "/T"]);
      } catch (e) {}
    }
    ensurePortFree(3104);

    // 6. Procesar resultados reales de Playwright
    const counters = { totalTests: 0, passedTests: 0, failedTests: 0 };
    const testDetails = [];

    if (fs.existsSync(resultsJsonPath)) {
      try {
        const raw = fs.readFileSync(resultsJsonPath, "utf-8");
        const json = JSON.parse(raw);
        parseSpecs(json, testDetails, counters);
      } catch (err) {
        console.error("Error al procesar results.json:", err.message);
      }
    }

    const { totalTests, passedTests, failedTests } = counters;
    const isAllPassed = pwResult.status === 0 && failedTests === 0 && totalTests > 0;
    const successRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;

    // 7. Renderizar pantalla oficial de resumen de QA
    console.log("");
    console.log("======================================================================");
    console.log(" MI ASISTENTE AUTÓNOMO — QA AUTOMÁTICO");
    console.log("----------------------------------------------------------------------");
    console.log("");
    console.log(` ${config.code} — ${config.title}`);
    console.log("");

    for (const t of testDetails) {
      const padLength = 62;
      const dotsAndTitle = t.title.padEnd(padLength, " ");
      const statusFormatted = t.status === "PASS" ? "PASS" : "FAIL";
      console.log(` ${dotsAndTitle} ${statusFormatted}`);
    }

    console.log("");
    console.log(" Superadas       Fallidas        Éxito");
    console.log(` ${passedTests}/${totalTests}             ${failedTests}               ${successRate} %`);
    console.log("");

    if (isAllPassed) {
      console.log("               (✔) RESULTADO FINAL: PASS");
      console.log("               Pendiente de aprobación humana.");
    } else {
      console.log("               (✖) RESULTADO FINAL: FAIL");
      console.log("               Se detectaron fallos en una o más aserciones.");
    }

    console.log("");
    console.log("======================================================================");

    process.exit(isAllPassed ? 0 : 1);
  } catch (err) {
    console.error("[run-qa] Excepción no controlada:", err);
    if (serverProc && serverProc.pid) {
      try {
        spawnSync("taskkill", ["/F", "/PID", serverProc.pid.toString(), "/T"]);
      } catch (e) {}
    }
    ensurePortFree(3104);
    process.exit(1);
  }
}

main();
