import { defineConfig, devices } from '@playwright/test'

/**
 * Configuration des tests de bout en bout.
 *
 * Références : docs/architecture-technique.md §18 (stratégie de tests),
 * docs/specification-fonctionnelle.md SP-FMT-01/02 (bilinguisme et sens de lecture),
 * SP-FMT-07 (référence horaire de Tunis).
 *
 * La pile applicative n'est pas démarrée par Playwright : elle est fournie par
 * Docker Compose (phase 0). Renseigner E2E_BASE_URL pour cibler l'instance à tester.
 */
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
const parsedBaseURL = new URL(baseURL)

/** Cookie de langue exigé par l'architecture (UI-I1) pour le projet arabe. */
const arabicLocaleCookie = {
  name: 'pm_locale',
  value: 'ar',
  domain: parsedBaseURL.hostname,
  path: '/',
  expires: -1,
  httpOnly: false,
  secure: parsedBaseURL.protocol === 'https:',
  sameSite: 'Lax' as const,
}

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [
        ['list'],
        ['html', { open: 'never' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
      ]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    locale: 'fr-TN',
    timezoneId: 'Africa/Tunis',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // Parcours en arabe : sens de lecture inversé (SP-FMT-02).
      name: 'chromium-ar',
      use: {
        ...devices['Desktop Chrome'],
        locale: 'ar-TN',
        storageState: {
          cookies: [arabicLocaleCookie],
          origins: [],
        },
      },
    },
  ],
})
