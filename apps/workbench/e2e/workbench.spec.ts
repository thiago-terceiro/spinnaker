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
  test('verifies all 6 tabs, Color Explorer theme switching, interactive flows, i18n, and WCAG AAA compliance at desktop 1440px', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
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

    // Default Landing Tab 1: Color Explorer
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Spinnaker Workbench');
    await expect(page.getByRole('tab', { name: /1\. Color Explorer/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const explorerScope = page.getByTestId('color-explorer-scope');
    await expect(explorerScope).toBeVisible();
    await expect(page.locator('[data-testid^="token-row-"]')).toHaveCount(24);
    await expect(page.locator('td[data-value-source="computed"]')).toHaveCount(24);

    const initialStyleTagCount = await page.evaluate(
      () => document.querySelectorAll('style').length,
    );
    expect(await explorerScope.evaluate((el) => el.querySelectorAll('[style]').length)).toBe(0);

    const readThemeSnapshot = async () =>
      page.evaluate(() => {
        const root = document.querySelector('[data-testid="workbench-root-theme"]');
        const scope = document.querySelector('[data-testid="color-explorer-scope"]');
        const canvas = document.querySelector('[data-testid="color-explorer-canvas"]');
        const sparkline = document.querySelector(
          '[data-testid="color-explorer-preview"] svg polyline',
        );
        if (!root || !scope || !canvas || !sparkline) {
          throw new Error('Missing Color Explorer DOM elements');
        }
        const rootCs = window.getComputedStyle(root);
        const scopeCs = window.getComputedStyle(scope);
        const canvasCs = window.getComputedStyle(canvas);
        const sparklineCs = window.getComputedStyle(sparkline);
        return {
          rootTheme: root.getAttribute('data-spinnaker-theme'),
          rootAccent: rootCs.getPropertyValue('--sp-accent-primary').trim(),
          scopeTheme: scope.getAttribute('data-spinnaker-theme'),
          scopeAccent: scopeCs.getPropertyValue('--sp-accent-primary').trim(),
          scopeCanvas: scopeCs.getPropertyValue('--sp-surface-canvas').trim(),
          canvasBg: canvasCs.backgroundColor,
          sparklineStroke: sparklineCs.stroke,
        };
      });

    const modernSnap = await readThemeSnapshot();
    expect(modernSnap.rootTheme).toBe('modern-ledger');
    expect(modernSnap.rootAccent).toBe('#1e3a8a');
    expect(modernSnap.scopeTheme).toBe('modern-ledger');
    expect(modernSnap.scopeAccent).toBe('#1e3a8a');
    expect(modernSnap.scopeCanvas).toBe('#f8fafc');
    await expect(page.getByTestId('token-value-accent.primary')).toHaveText('#1e3a8a');
    await expect(page.getByTestId('token-value-surface.canvas')).toHaveText('#f8fafc');
    await assertWcagAaaClean(page, 'Tab 1 Color Explorer modern-ledger (Desktop)');
    await assertMinTouchTargets(page);

    await page.getByRole('button', { name: 'classic-compat' }).click();
    const classicSnap = await readThemeSnapshot();
    expect(classicSnap.rootTheme).toBe('modern-ledger');
    expect(classicSnap.rootAccent).toBe('#1e3a8a');
    expect(classicSnap.scopeTheme).toBe('classic-compat');
    expect(classicSnap.scopeAccent).toBe('#1e3a5f');
    expect(classicSnap.scopeCanvas).toBe('#f5f3ee');
    expect(classicSnap.canvasBg).not.toBe(modernSnap.canvasBg);
    expect(classicSnap.sparklineStroke).not.toBe(modernSnap.sparklineStroke);
    await expect(page.getByTestId('token-value-accent.primary')).toHaveText('#1e3a5f');
    await expect(page.getByTestId('token-value-surface.canvas')).toHaveText('#f5f3ee');
    await assertWcagAaaClean(page, 'Tab 1 Color Explorer classic-compat (Desktop)');

    await page.getByRole('button', { name: 'merchant-checkout' }).click();
    const checkoutSnap = await readThemeSnapshot();
    expect(checkoutSnap.rootTheme).toBe('modern-ledger');
    expect(checkoutSnap.rootAccent).toBe('#1e3a8a');
    expect(checkoutSnap.scopeTheme).toBe('merchant-checkout');
    expect(checkoutSnap.scopeAccent).toBe('#064e3b');
    expect(checkoutSnap.scopeCanvas).toBe('#f4f7f6');
    expect(checkoutSnap.canvasBg).not.toBe(classicSnap.canvasBg);
    expect(checkoutSnap.sparklineStroke).not.toBe(modernSnap.sparklineStroke);
    await expect(page.getByTestId('token-value-accent.primary')).toHaveText('#064e3b');
    await expect(page.getByTestId('token-value-surface.canvas')).toHaveText('#f4f7f6');
    await assertWcagAaaClean(page, 'Tab 1 Color Explorer merchant-checkout (Desktop)');

    expect(await page.evaluate(() => document.querySelectorAll('style').length)).toBe(
      initialStyleTagCount,
    );

    await page.getByRole('button', { name: 'Copy --sp-accent-primary', exact: true }).click();
    await expect(page.getByTestId('color-explorer-copy-status')).toContainText(
      '--sp-accent-primary',
    );
    const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboardText).toBe('--sp-accent-primary');

    // Tab 2: Steering Sandbox + ActionModal
    const colorExplorerTab = page.getByRole('tab', { name: /1\. Color Explorer/i });
    const steeringTab = page.getByRole('tab', { name: /2\. Agent Steering/i });
    await steeringTab.click();
    await expect(page.getByRole('heading', { level: 2 })).toContainText('Agent Steering Sandbox');
    await expect(steeringTab).toHaveCSS('background-color', 'rgb(30, 58, 138)');
    await expect(colorExplorerTab).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await assertWcagAaaClean(page, 'Tab 2 Steering Sandbox (Desktop)');
    await assertMinTouchTargets(page);

    await page.getByRole('button', { name: 'Inspect Risk Breakdown' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await assertWcagAaaClean(page, 'Tab 2 ActionModal Open');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // i18n locale switching
    await page.getByRole('button', { name: 'PT-BR Português' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await page.getByRole('button', { name: 'ES Español' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await page.getByRole('button', { name: 'EN English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Tab 3: Subtree Theming & Blueprint Migrator
    await page.getByRole('tab', { name: /3\. Subtree/i }).click();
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
    await assertWcagAaaClean(page, 'Tab 3 (Desktop)');

    // Tab 4: Multi-Signal Comment Anchoring
    await page.getByRole('tab', { name: /4\. Multi-Signal/i }).click();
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
    await assertWcagAaaClean(page, 'Tab 4 (Desktop)');

    // Tab 5: Live MCP & Progressive Skill Explorer
    await page.getByRole('tab', { name: /5\. MCP/i }).click();
    await page.getByRole('button', { name: 'Execute MCP Call' }).click();
    await expect(page.getByRole('region', { name: 'MCP JSON-RPC response' })).toContainText(
      'MetricCard',
    );
    await assertWcagAaaClean(page, 'Tab 5 (Desktop)');

    // Tab 6: Benchmarks & AST Linter Sandbox
    await page.getByRole('tab', { name: /6\. Benchmarks/i }).click();
    await expect(page.getByText('3 Blocking Violation(s)')).toBeVisible();
    await page.getByRole('button', { name: 'Apply Deterministic Autofix' }).click();
    await expect(page.getByText('0 Violations · Passed')).toBeVisible();
    await assertWcagAaaClean(page, 'Tab 6 (Desktop)');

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
    expect(count).toBe(6);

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
