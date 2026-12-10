import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const puerto = 3100;
const rutaDatosPrueba = path.resolve(__dirname, '.test-data', 'nominas.db.json');

export default defineConfig({
  testDir: './tests',
  globalSetup: './tests/global.setup.ts',
  globalTeardown: './tests/global.teardown.ts',
  fullyParallel: false,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['./scripts/reportero-playwright.js']
  ],
  use: {
    baseURL: `http://127.0.0.1:${puerto}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome']
  },
  webServer: {
    command: 'node scripts/servidor-pruebas.js',
    url: `http://127.0.0.1:${puerto}/api/selecciones`,
    reuseExistingServer: true,
    timeout: 30_000,
    env: {
      PORT: String(puerto),
      NOMINAS_DATA_PATH: rutaDatosPrueba
    }
  }
});
