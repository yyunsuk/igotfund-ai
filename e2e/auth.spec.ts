import { test, expect } from '@playwright/test';

test.describe('Auth.js v5 Credentials flow', () => {
  test('sign-in 페이지는 200 OK + demo 안내 표시', async ({ page }) => {
    await page.goto('/auth/sign-in');
    await expect(page.getByText('로그인')).toBeVisible();
    await expect(page.getByText('demo1357')).toBeVisible();
  });

  test('protected route는 sign-in으로 redirect', async ({ page }) => {
    const response = await page.goto('/admin');
    await page.waitForURL(/auth\/sign-in/);
    expect(page.url()).toContain('/auth/sign-in');
    expect(page.url()).toContain('callbackUrl');
  });

  test('GP 시드 계정으로 로그인 → /admin 진입 가능', async ({ page }) => {
    await page.goto('/auth/sign-in?callbackUrl=/admin');
    await page.fill('input[name="email"]', 'gp.jung@igotfund.io');
    await page.fill('input[name="password"]', 'demo1357');
    await page.click('button[type="submit"]');
    await page.waitForURL('/admin', { timeout: 10_000 });
    expect(page.url()).toContain('/admin');
  });
});
