import { defineConfig, devices } from "@playwright/test";

const usePreview = process.env.PLAYWRIGHT_USE_PREVIEW === "1";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["line"], ["junit", { outputFile: "test-results/browser.xml" }]] : "list",
  use: {
    baseURL: usePreview ? "http://127.0.0.1:3000" : "http://127.0.0.1:3100",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    permissions: ["clipboard-read", "clipboard-write"],
  },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "mobile-chromium", use: devices["Pixel 5"] },
  ],
  webServer: usePreview ? undefined : {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100/",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
