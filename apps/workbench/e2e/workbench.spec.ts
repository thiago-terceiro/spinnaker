import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function waitForSettledTransitions(page: Page) {
  await page.evaluate(async () => {
    const nextFrame = () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });

    // Flush two animation frames so any CSS transition triggered by the preceding action starts.
    await nextFrame();
    await nextFrame();

    const finiteAnimations = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return typeof timing?.endTime === 'number' && Number.isFinite(timing.endTime);
    });

    if (finiteAnimations.length > 0) {
      await Promise.allSettled(finiteAnimations.map((animation) => animation.finished));
      // Wait one additional frame so computed styles reflect the settled end state.
      await nextFrame();
    }
  });
}

async function assertWcagAaaClean(page: Page, contextLabel: string) {
  await waitForSettledTransitions(page);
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

    const copyStatus = page.getByTestId('color-explorer-copy-status');
    await expect(copyStatus).toHaveText('');
    const emptyCopyBox = await copyStatus.boundingBox();
    expect(emptyCopyBox?.height).toBe(0);

    const themeExpectations = [
      {
        theme: 'modern-ledger',
        accentHex: '#1e3a8a',
        accentRgb: 'rgb(30, 58, 138)',
        canvasHex: '#f8fafc',
        canvasRgb: 'rgb(248, 250, 252)',
        sharedGroupCount: 4,
      },
      {
        theme: 'classic-compat',
        accentHex: '#1e3a5f',
        accentRgb: 'rgb(30, 58, 95)',
        canvasHex: '#f5f3ee',
        canvasRgb: 'rgb(245, 243, 238)',
        sharedGroupCount: 3,
      },
      {
        theme: 'merchant-checkout',
        accentHex: '#064e3b',
        accentRgb: 'rgb(6, 78, 59)',
        canvasHex: '#f4f7f6',
        canvasRgb: 'rgb(244, 247, 246)',
        sharedGroupCount: 5,
      },
    ] as const;

    const accentSwatch = page.locator('.wb-color-swatch[data-css-var="--sp-accent-primary"]');
    const canvasSwatch = page.locator('.wb-color-swatch[data-css-var="--sp-surface-canvas"]');
    const explorerCanvas = page.getByTestId('color-explorer-canvas');
    const previewSparkline = page.locator('[data-testid="color-explorer-preview"] svg polyline');

    for (const expected of themeExpectations) {
      if (expected.theme !== 'modern-ledger') {
        await page.getByRole('button', { name: expected.theme }).click();
      }

      await expect(explorerScope).toHaveAttribute('data-spinnaker-theme', expected.theme);
      await expect(page.locator('td[data-value-source="computed"]')).toHaveCount(24);
      await expect(page.locator('td[data-value-source="unavailable"]')).toHaveCount(0);
      await expect(page.locator('[data-testid^="shared-group-"]')).toHaveCount(
        expected.sharedGroupCount,
      );

      await expect(page.getByTestId('token-value-accent.primary')).toHaveText(expected.accentHex);
      await expect(page.getByTestId('token-value-surface.canvas')).toHaveText(expected.canvasHex);

      const computedProps = await page.evaluate(() => {
        const root = document.querySelector('[data-testid="workbench-root-theme"]');
        const scope = document.querySelector('[data-testid="color-explorer-scope"]');
        if (!root || !scope) {
          throw new Error('Missing Color Explorer root or scope element');
        }
        const rootCs = window.getComputedStyle(root);
        const scopeCs = window.getComputedStyle(scope);
        return {
          rootAccent: rootCs.getPropertyValue('--sp-accent-primary').trim(),
          scopeAccent: scopeCs.getPropertyValue('--sp-accent-primary').trim(),
          scopeCanvas: scopeCs.getPropertyValue('--sp-surface-canvas').trim(),
        };
      });

      expect(computedProps.scopeAccent).toBe(expected.accentHex);
      expect(computedProps.scopeCanvas).toBe(expected.canvasHex);

      await expect(accentSwatch).toHaveCSS('background-color', expected.accentRgb);
      await expect(canvasSwatch).toHaveCSS('background-color', expected.canvasRgb);
      await expect(explorerCanvas).toHaveCSS('background-color', expected.canvasRgb);
      await expect(previewSparkline).toHaveCSS('stroke', expected.accentRgb);

      await expect(page.locator('html')).toHaveAttribute('data-spinnaker-theme', 'modern-ledger');
      await expect(page.getByTestId('workbench-root-theme')).toHaveAttribute(
        'data-spinnaker-theme',
        'modern-ledger',
      );
      expect(computedProps.rootAccent).toBe('#1e3a8a');

      await assertWcagAaaClean(page, `Tab 1 Color Explorer ${expected.theme} (Desktop)`);
      if (expected.theme === 'modern-ledger') {
        await assertMinTouchTargets(page);
      }
    }

    // Token relationship inspection across theme switches
    await page.getByRole('button', { name: 'modern-ledger' }).click();
    await page.getByRole('button', { name: 'surface.primary', exact: true }).click();
    const relationPanel = page.getByTestId('color-explorer-relationship');
    await expect(relationPanel).toBeVisible();
    await expect(relationPanel).toContainText('text.inverse');
    await expect(page.getByTestId('token-row-text.inverse')).toHaveAttribute('data-active', 'true');

    await page.getByRole('button', { name: 'classic-compat' }).click();
    await expect(relationPanel).toContainText(
      'No other tokens share this computed color in classic-compat',
    );
    await expect(page.getByTestId('token-row-text.inverse')).not.toHaveAttribute(
      'data-active',
      'true',
    );

    const textAccentBtn = page.getByRole('button', { name: 'text.accent', exact: true });
    await page.getByRole('button', { name: 'merchant-checkout' }).click();
    await textAccentBtn.click();
    await expect(textAccentBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('relationship-peer')).toHaveCount(4);
    await expect(relationPanel).toContainText('text.success');
    await assertWcagAaaClean(page, 'Tab 1 Color Explorer relationship selected (Desktop)');

    await page.getByRole('button', { name: 'Clear selection' }).click();
    await expect(relationPanel).toBeHidden();
    await expect(textAccentBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(textAccentBtn).toBeFocused();

    // Toggle-deselect still works cleanly
    await textAccentBtn.click();
    await expect(relationPanel).toBeVisible();
    await textAccentBtn.click();
    await expect(relationPanel).toBeHidden();
    await expect(textAccentBtn).toHaveAttribute('aria-pressed', 'false');

    await page.getByRole('button', { name: 'modern-ledger' }).click();

    expect(await page.evaluate(() => document.querySelectorAll('style').length)).toBe(
      initialStyleTagCount,
    );

    const copyAccentBtn = page.getByRole('button', {
      name: 'Copy --sp-accent-primary',
      exact: true,
    });
    await copyAccentBtn.click();
    await expect(copyStatus).toHaveText('Copied --sp-accent-primary to clipboard.');
    const populatedCopyBox = await copyStatus.boundingBox();
    expect(populatedCopyBox?.height).toBeGreaterThan(0);

    await copyAccentBtn.click();
    await expect(copyStatus).toHaveText('Copied --sp-accent-primary to clipboard (2×).');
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

    // Tab 6: Component Analyzer (AST analysis + safe autofixes)
    const tab6 = page.getByRole('tab', { name: /6\. Component Analyzer/i });
    await tab6.click();
    await expect(page.getByRole('heading', { name: 'Component Analyzer' })).toBeVisible();
    await expect(tab6).toHaveCSS('background-color', 'rgb(30, 58, 138)');

    const rawSampleBtn = page.getByRole('button', {
      name: /Raw HTML Primitives CheckoutSummaryCard\.tsx/,
    });
    const stylesSampleBtn = page.getByRole('button', {
      name: /Hardcoded Styles SettlementBanner\.tsx/,
    });

    await expect(rawSampleBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Not analyzed', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apply Safe Fixes' })).toBeDisabled();

    // Analyze default CheckoutSummaryCard
    await page.getByRole('button', { name: 'Run Analysis' }).click();
    await expect(page.getByText('5 Safe autofix', { exact: true })).toBeVisible();
    await expect(page.getByText('0 Review required', { exact: true })).toBeVisible();

    // Switch to SettlementBanner without auto-running analysis
    await stylesSampleBtn.click();
    await expect(page.getByText('Not analyzed', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Run Analysis' }).click();
    await expect(page.getByText('5 Diagnostic(s)', { exact: true })).toBeVisible();
    await expect(page.getByText('3 Safe autofix', { exact: true })).toBeVisible();
    await expect(page.getByText('2 Review required', { exact: true })).toBeVisible();
    await expect(page.getByText(/color #635bff has no exact semantic token match/)).toBeVisible();
    await expect(page.getByText(/fontWeight: 700 has no supported Text prop/)).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Before and after safe autofix line diff' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Apply Safe Fixes' }).click();
    await expect(page.getByText('2 Diagnostic(s)', { exact: true })).toBeVisible();
    await expect(page.getByText('2 Review required', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Reset Component' }).click();
    await expect(page.getByText('Not analyzed', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apply Safe Fixes' })).toBeDisabled();

    // Switching back to CheckoutSummaryCard restores its saved analysis result
    await rawSampleBtn.click();
    await expect(page.getByText('5 Safe autofix', { exact: true })).toBeVisible();
    await expect(page.getByText('0 Review required', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /Financial Formatting InvoiceRow\.tsx/ }).click();
    await expect(page.getByText('Not analyzed', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Run Analysis' }).click();
    await expect(page.getByText('3 Diagnostic(s)', { exact: true })).toBeVisible();
    await expect(page.getByText('0 Safe autofix', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Apply Safe Fixes' })).toBeDisabled();

    const compliantBtn = page.getByRole('button', {
      name: /Compliant Component VerifiedPayoutCard\.tsx/,
    });
    await compliantBtn.click();
    await expect(compliantBtn).toHaveCSS('background-color', 'rgb(30, 58, 138)');
    await expect(page.getByText('Not analyzed', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Run Analysis' }).click();
    await expect(page.getByText('0 Violations · Verified', { exact: true })).toBeVisible();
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

  test('keeps horizontal layout alignment stable when vertical scrollbar toggles', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1050 });
    await page.goto('/');

    // Tab 6 idle fits inside 1050px viewport height without vertical overflow.
    await page.getByRole('tab', { name: /6\. Component Analyzer/i }).click();
    await expect(page.getByRole('heading', { name: 'Component Analyzer' })).toBeVisible();

    const shortMetrics = await page.evaluate(() => {
      const container = document.querySelector('.wb-container');
      const rect = container?.getBoundingClientRect();
      return {
        scrollbarGutter: getComputedStyle(document.documentElement).scrollbarGutter,
        clientWidth: document.documentElement.clientWidth,
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
        left: rect?.left ?? -1,
        width: rect?.width ?? -1,
      };
    });

    expect(shortMetrics.scrollbarGutter).toBe('stable');
    expect(shortMetrics.scrollHeight).toBeLessThanOrEqual(shortMetrics.innerHeight);

    // Trigger vertical overflow by analyzing SettlementBanner or switching to Color Explorer.
    await page.getByRole('tab', { name: /1\. Color Explorer/i }).click();
    await expect(page.getByRole('heading', { name: 'Color Explorer' })).toBeVisible();

    const tallMetrics = await page.evaluate(() => {
      const container = document.querySelector('.wb-container');
      const rect = container?.getBoundingClientRect();
      return {
        clientWidth: document.documentElement.clientWidth,
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
        left: rect?.left ?? -1,
        width: rect?.width ?? -1,
      };
    });

    expect(tallMetrics.scrollHeight).toBeGreaterThan(tallMetrics.innerHeight);
    expect(tallMetrics.clientWidth).toBe(shortMetrics.clientWidth);
    expect(tallMetrics.left).toBe(shortMetrics.left);
    expect(tallMetrics.width).toBe(shortMetrics.width);
  });
});
