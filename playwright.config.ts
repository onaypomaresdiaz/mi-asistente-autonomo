import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 30000,
  expect: {
    timeout: 8000,
  },
  reporter: [
    ["list"],
    ["json", { outputFile: "test-results/results.json" }],
  ],
  use: {
    baseURL: "http://127.0.0.1:3104",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: {
          args: ["--no-sandbox", "--disable-setuid-sandbox"],
        },
      },
    },
  ],
  webServer: {
    command: "node ./node_modules/next/dist/bin/next dev -p 3104 -H 127.0.0.1",
    url: "http://127.0.0.1:3104",
    reuseExistingServer: true,
    timeout: 60000,
    stdout: "ignore",
    stderr: "ignore",
    env: {
      DATABASE_URL: "file:./test.db",
      MOCK_AGENT: "true",
      PORT: "3104",
    },
  },
});
