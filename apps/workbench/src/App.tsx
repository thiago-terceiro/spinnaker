import { SpinnakerThemeProvider } from '@spinnaker/tokens/react';
import { Badge, Box, Inline, Stack, Text } from '@spinnaker/ui';
import { type KeyboardEvent, useRef, useState } from 'react';
import { I18nProvider, type SupportedLocale, useI18n } from './i18n/I18nContext.js';
import { BenchmarksLinterTab } from './tabs/BenchmarksLinterTab.js';
import { ColorExplorerTab } from './tabs/ColorExplorerTab.js';
import { CommentAnchoringTab } from './tabs/CommentAnchoringTab.js';
import { McpSkillExplorerTab } from './tabs/McpSkillExplorerTab.js';
import { SteeringSandboxTab } from './tabs/SteeringSandboxTab.js';
import { SubtreeMigratorTab } from './tabs/SubtreeMigratorTab.js';

type TabId = 'colors' | 'steering' | 'subtree' | 'anchoring' | 'mcp' | 'benchmarks';

const LOCALES: readonly { code: SupportedLocale; label: string; ariaLabel: string }[] = [
  { code: 'en', label: 'EN', ariaLabel: 'EN English' },
  { code: 'pt-BR', label: 'PT-BR', ariaLabel: 'PT-BR Português' },
  { code: 'es', label: 'ES', ariaLabel: 'ES Español' },
];

function WorkbenchShell() {
  const { locale, setLocale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabId>('colors');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tabs: ReadonlyArray<{ id: TabId; title: string }> = [
    { id: 'colors', title: t('tabColorsTitle') },
    { id: 'steering', title: t('tab1Title') },
    { id: 'subtree', title: t('tab2Title') },
    { id: 'anchoring', title: t('tab3Title') },
    { id: 'mcp', title: t('tab4Title') },
    { id: 'benchmarks', title: t('tab5Title') },
  ];

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const targetTab = tabs[nextIndex];
    if (targetTab) {
      setActiveTab(targetTab.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <SpinnakerThemeProvider mode="root" theme="modern-ledger" data-testid="workbench-root-theme">
      <div className="wb-shell">
        <header className="wb-header">
          <Inline alignX="between" alignY="center" gap="space.300">
            <Stack gap="space.050">
              <Inline gap="space.200" alignY="center">
                <Text as="h1" variant="heading" color="text.primary">
                  {t('appTitle')}
                </Text>
                <Badge status="succeeded">WCAG AAA</Badge>
                <Badge status="refunded">MCP v2025</Badge>
              </Inline>
              <Text variant="caption" color="text.muted">
                {t('appSubtitle')}
              </Text>
            </Stack>

            <Inline role="group" aria-label={t('localeLabel')} gap="space.150">
              {LOCALES.map((loc) => (
                <button
                  key={loc.code}
                  type="button"
                  className="wb-locale-btn"
                  aria-pressed={locale === loc.code}
                  aria-label={loc.ariaLabel}
                  onClick={() => setLocale(loc.code)}
                >
                  {loc.label}
                </button>
              ))}
            </Inline>
          </Inline>
        </header>

        <nav aria-label={t('tabsLabel')}>
          <div className="wb-tablist" role="tablist" aria-label={t('tabsLabel')}>
            {tabs.map((tab, index) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  className="wb-tab"
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                >
                  {tab.title}
                </button>
              );
            })}
          </div>
        </nav>

        <main className="wb-container">
          <Box
            as="section"
            id={`panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
          >
            {activeTab === 'colors' ? <ColorExplorerTab /> : null}
            {activeTab === 'steering' ? <SteeringSandboxTab /> : null}
            {activeTab === 'subtree' ? <SubtreeMigratorTab /> : null}
            {activeTab === 'anchoring' ? <CommentAnchoringTab /> : null}
            {activeTab === 'mcp' ? <McpSkillExplorerTab /> : null}
            {activeTab === 'benchmarks' ? <BenchmarksLinterTab /> : null}
          </Box>
        </main>
      </div>
    </SpinnakerThemeProvider>
  );
}

export function App() {
  return (
    <I18nProvider>
      <WorkbenchShell />
    </I18nProvider>
  );
}
