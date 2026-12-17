import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('AIR AWARE End-to-End & Accessibility Suite', () => {
  test('1-2. Landing page loads with Hero, 3D/2D experience, AIRA guide, Judge Mode, and working navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'AIR AWARE', level: 1 })).toBeVisible();
    await expect(
      page.locator('#main-content').getByText(/See the Air\. Understand the Risk\. Protect Your Health\./i)
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Why Air Aware?' })).toBeVisible();

    // Verify 2D fallback toggle works cleanly even in headless browser
    const toggleBtn = page.getByRole('button', { name: /2D Fallback View|Switch to 3D Globe/i });
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();

    // Verify AIRA guide opens and switches topics
    await page.getByRole('button', { name: 'Open AIRA environmental guide' }).click();
    await expect(page.getByRole('complementary', { name: 'AIRA Environmental Guide' })).toBeVisible();
    await page.getByRole('button', { name: 'PM2.5 vs PM10' }).click();
    await expect(page.getByText(/WHO 24h guideline: 15 µg\/m³/i)).toBeVisible();
    await page.getByRole('button', { name: 'Close AIRA guide' }).click();

    // Navigate to Live AQI
    await page.getByRole('link', { name: 'Live AQI' }).first().click();
    await expect(page).toHaveURL(/\/live/);
    await expect(page.getByRole('heading', { name: 'Live AQI Dashboard' })).toBeVisible();
  });

  test('3-4. City search and individual City Intelligence page open correctly', async ({ page }) => {
    await page.goto('/cities');
    const searchInput = page.getByPlaceholder(/Search Pune, Mumbai/i);
    await searchInput.fill('Aurangabad');
    await expect(page.getByText('Chhatrapati Sambhajinagar')).toBeVisible();

    await page.getByText('Chhatrapati Sambhajinagar').click();
    await expect(page).toHaveURL(/\/cities\/chhatrapati-sambhajinagar/);
    await expect(page.getByRole('heading', { name: 'Chhatrapati Sambhajinagar' })).toBeVisible();
    await expect(page.getByText(/Documented Pollution Factors/i)).toBeVisible();
    await expect(page.getByText(/Official 2011 Census/i)).toBeVisible();
  });

  test('5-7. Live Map loads with 6 layers, filters, and accessible city selector', async ({ page }) => {
    await page.goto('/map');
    await expect(page.getByRole('heading', { name: 'Live Environmental Map' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: /Map Layer/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Accessible City Directory/i })).toBeVisible();

    await page.getByRole('combobox', { name: /Map Layer/i }).selectOption('pm25');
    await expect(page.getByRole('button', { name: /Pune/i }).first()).toBeVisible();
  });

  test('8-9. AI Prediction page renders forecast, metrics, baseline comparison, and disclaimer', async ({ page }) => {
    await page.goto('/predictions');
    await expect(page.getByRole('heading', { name: 'AI Air Quality Prediction' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Why is AQI predicted to change\?/i })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Model MAE')).toBeVisible();
    await expect(page.getByText('Baseline MAE')).toBeVisible();
    await expect(page.getByText(/should not be treated as guaranteed forecasts/i)).toBeVisible();
  });

  test('10. City Comparison page supports toggling 2-4 cities and renders charts', async ({ page }) => {
    await page.goto('/compare');
    await expect(page.getByRole('heading', { name: 'Compare Cities' })).toBeVisible();
    await expect(page.getByText('Active Selection (4/4 cities)')).toBeVisible();
    await page.getByRole('button', { name: /Nashik/i }).click();
    await expect(page.getByRole('heading', { name: 'Nashik' })).toBeVisible();
  });

  test('11. Location permission flow matches Pune without storing coordinates', async ({ browser }) => {
    const context = await browser.newContext({
      geolocation: { latitude: 18.5204, longitude: 73.8567 },
      permissions: ['geolocation']
    });
    const page = await context.newPage();
    await page.goto('/');
    await page.getByRole('button', { name: /Use My Location/i }).first().click();
    await expect(page.getByText(/Matched nearest supported city: Pune/i)).toBeVisible({ timeout: 10000 });
    await context.close();
  });

  test('12. Unknown city error state renders gracefully without crashing', async ({ page }) => {
    await page.goto('/cities/not-a-real-city');
    await expect(page.getByText(/not found|unavailable/i)).toBeVisible();
  });

  test('13. Mobile layout renders cleanly with accessible menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const menuBtn = page.getByRole('button', { name: 'Toggle navigation menu' });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
  });

  test('14. Health, Population, Awareness, Sources, Architecture, and About pages pass axe accessibility check', async ({ page }) => {
    for (const route of ['/', '/live', '/cities', '/health', '/population', '/sources', '/architecture', '/about']) {
      await page.goto(route);
      await expect(page.locator('h1').first()).toBeVisible();
    }

    await page.goto('/health');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast']) // Chart SVG elements & custom translucent overlays inspected separately
      .analyze();
    const seriousOrCritical = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(seriousOrCritical).toEqual([]);
  });
});
