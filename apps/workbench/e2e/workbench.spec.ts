import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function assertWcagAaaClean(page: Page, contextLabel: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21a', 'wcag21aa', 'wcag21aaa', 'wcag22aa'])
    .analyze();

  expect(
    results.violations,
    `Axe-Core violations in ${contextLabel}: ${JSON.stringify(results.violations, null, 2)}`,
  ).toEqual([]);
}

async function assertMinTouchTargets(page: Page) {
  const smallControls = await page.evaluate(() => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(
        'button, [role="tab"], input, select, [role="region"][tabindex="0"]',
      ),
    );
    const failures: Array<{ tag: string; text: string; width: number; height: number }> = [];
    for (const el of elements) {
      if (el.getAttribute('role') === 'region') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (rect.width < 44 || rect.height < 44) {
        failures.push({
          tag: el.tagName.toLowerCase(),
          text: (el.innerText || el.getAttribute('aria-label') || '').slice(0, 40),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    }
    return failures;
  });

  expect(smallControls).toEqual([]);
}

test.describe('Spinnaker Workbench E2E & WCAG AAA Gate', () => {
  test('verifies all 5 tabs, interactive flows, i18n, and WCAG AAA compliance at desktop 1440px', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Tab 1: Steering Sandbox + ActionModal
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Spinnaker Workbench');
    await assertWcagAaaClean(page, 'Tab 1 (Desktop)');
    await assertMinTouchTargets(page);

    await page.getByRole('button', { name: 'Inspect Risk Breakdown' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await assertWcagAaaClean(page, 'Tab 1 ActionModal Open');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // i18n locale switching
    await page.getByRole('button', { name: 'PT-BR Português' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await page.getByRole('button', { name: 'ES Español' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await page.getByRole('button', { name: 'EN English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Tab 2: Subtree Theming & Blueprint Migrator
    await page.getByRole('tab', { name: /2\. Subtree/i }).click();
    await expect(page.getByTestId('theme-shell-modern')).toHaveAttribute(
      'data-spinnaker-theme',
      'modern-ledger',
    );
    await expect(page.getByTestId('theme-subtree-classic')).toHaveAttribute(
      'data-spinnaker-theme',
      'classic-compat',
    );
    await expect(page.getByTestId('theme-subtree-checkout')).toHaveAttribute(
      'data-spinnaker-theme',
      'merchant-checkout',
    );
    await page.getByRole('button', { name: 'Run Migration Blueprint' }).click();
    await expect(page.getByText('Migrated & Verified')).toBeVisible({ timeout: 5000 });
    await assertWcagAaaClean(page, 'Tab 2 (Desktop)');

    // Tab 3: Multi-Signal Comment Anchoring
    await page.getByRole('tab', { name: /3\. Multi-Signal/i }).click();
    await page.getByRole('button', { name: 'Pin Comment Net Volume (Q4)' }).click();
    await page.getByRole('button', { name: 'Pin Comment Disputed Exposure' }).click();
    await expect(
      page.getByRole('region', { name: '7 captured Harbor anchor signals' }),
    ).toContainText('isUniqueAtCreation');

    await page.getByRole('button', { name: /Rewrite 1:/i }).click();
    await expect(page.getByText('Attached').first()).toBeVisible();

    await page.getByRole('button', { name: /Rewrite 2:/i }).click();
    await expect(page.getByText('Needs Review').first()).toBeVisible();

    await page.getByRole('button', { name: /Rewrite 3:/i }).click();
    await expect(page.getByText('Orphaned', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: /Orphaned Triage Drawer \(1\)/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await assertWcagAaaClean(page, 'Tab 3 (Desktop)');

    // Tab 4: Live MCP & Progressive Skill Explorer
    await page.getByRole('tab', { name: /4\. MCP/i }).click();
    await page.getByRole('button', { name: 'Execute MCP Call' }).click();
    await expect(page.getByRole('region', { name: 'MCP JSON-RPC response' })).toContainText(
      'MetricCard',
    );
    await assertWcagAaaClean(page, 'Tab 4 (Desktop)');

    // Tab 5: Benchmarks & AST Linter Sandbox
    await page.getByRole('tab', { name: /5\. Benchmarks/i }).click();
    await expect(page.getByText('3 Blocking Violation(s)')).toBeVisible();
    await page.getByRole('button', { name: 'Apply Deterministic Autofix' }).click();
    await expect(page.getByText('0 Violations · Passed')).toBeVisible();
    await assertWcagAaaClean(page, 'Tab 5 (Desktop)');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('maintains zero horizontal overflow and responsive layout at 390px mobile viewport', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const tabs = page.getByRole('tab');
    const count = await tabs.count();
    expect(count).toBe(5);

    for (let i = 0; i < count; i++) {
      await tabs.nth(i).click();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Horizontal overflow detected on tab ${i + 1} at 390px`).toBe(false);
    }

    await assertWcagAaaClean(page, 'Mobile 390px');
  });
});
