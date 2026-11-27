const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const testDbPath = path.join(__dirname, "..", "prisma", "test.db");
const testDbJournal = path.join(__dirname, "..", "prisma", "test.db-journal");

console.log("[Setup Test DB] Limpiando base de datos aislada de pruebas...");

if (fs.existsSync(testDbPath)) {
  try {
    fs.unlinkSync(testDbPath);
  } catch (e) {
    console.warn("No se pudo eliminar test.db directamente:", e.message);
  }
}

if (fs.existsSync(testDbJournal)) {
  try {
    fs.unlinkSync(testDbJournal);
  } catch (e) {}
}

console.log("[Setup Test DB] Sincronizando esquema Prisma en test.db...");

try {
  execSync("npx prisma db push --skip-generate --schema=prisma/schema.prisma", {
    env: {
      ...process.env,
      DATABASE_URL: "file:./test.db",
    },
    stdio: "inherit",
  });
  console.log("[Setup Test DB] Base de datos aislada test.db lista para pruebas.");
} catch (error) {
  console.error("[Setup Test DB] Error al inicializar test.db:", error.message);
  process.exit(1);
}
