import { test, expect } from '@playwright/test';

test.describe('Test group', () => {
  // Punto de arranque mínimo utilizado por los agentes Planner y Generator.
  test('seed', async ({ page }) => {
    await page.goto('http://127.0.0.1:3100/');
    await expect(page).toHaveTitle('Nóminas QA');
  });
});
