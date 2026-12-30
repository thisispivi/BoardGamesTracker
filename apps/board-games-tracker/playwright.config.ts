import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:12577";

/** Browser tests against the production build and the seeded demo database. */
export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  globalSetup: "./e2e/globalSetup.ts",
  outputDir: "./e2e/.results",
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  reporter: "list",
  testDir: "./e2e",
  use: { baseURL, locale: "en-US", reducedMotion: "reduce" },
  webServer: {
    command: "pnpm exec next start --port 12577",
    url: `${baseURL}/login`,
  },
  workers: 2,
});
