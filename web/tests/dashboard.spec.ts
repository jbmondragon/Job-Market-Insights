import { expect, test } from '@playwright/test';

test('role filter updates the URL', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Role').selectOption('data analyst');
  await expect(page).toHaveURL(/role=data\+analyst|role=data%20analyst/);
});

test('job links identify their source', async ({ page }) => {
  await page.goto('/jobs');
  const link = page.getByRole('link', { name: /^View on / }).first();
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', /^https?:\/\//);
});

test('search updates the URL and keeps focus', async ({ page }) => {
  await page.goto('/jobs');
  const search = page.getByLabel('Search jobs');
  await search.fill('analyst');
  await expect(page).toHaveURL(/q=analyst/);
  await expect(search).toBeFocused();
});

test('unknown page shows the last page', async ({ page }) => {
  await page.goto('/jobs?page=999');
  await expect(page.getByText(/^Page (\d+) of \1$/)).toBeVisible();
  await expect(page.getByText(/Showing/)).toBeVisible();
});

test('all pages render one heading without phone overflow', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone');
  for (const path of ['/', '/skills', '/salaries', '/jobs', '/fit', '/quality', '/methodology']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    // On a phone every button and link must be big enough to tap.
    const small = await page.locator('button:visible, a:visible, select:visible').evaluateAll((items) =>
      items.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.textContent),
    );
    expect(small, path).toEqual([]);
    const fits = await page.evaluate(() =>
      document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(fits).toBe(true);
  }
});
