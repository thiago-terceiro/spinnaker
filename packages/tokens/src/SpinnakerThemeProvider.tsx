import { createContext, type ReactNode, useContext, useEffect } from 'react';
import type { SpinnakerThemeName } from './tokens.js';

export type ThemeScopeMode = 'root' | 'subtree';

export interface SpinnakerThemeContextValue {
  theme: SpinnakerThemeName;
  mode: ThemeScopeMode;
}

const SpinnakerThemeContext = createContext<SpinnakerThemeContextValue>({
  theme: 'modern-ledger',
  mode: 'root',
});

export interface SpinnakerThemeProviderProps {
  theme?: SpinnakerThemeName;
  mode?: ThemeScopeMode;
  children: ReactNode;
  'data-testid'?: string;
}

/**
 * CSP-safe local subtree theme provider.
 * Applies static `data-spinnaker-theme` attribute so CSS custom properties
 * resolve strictly within the subtree without runtime `<style>` injection.
 */
export function SpinnakerThemeProvider({
  theme = 'modern-ledger',
  mode = 'subtree',
  children,
  'data-testid': testId,
}: SpinnakerThemeProviderProps) {
  useEffect(() => {
    if (mode === 'root' && typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-spinnaker-theme', theme);
    }
  }, [mode, theme]);

  return (
    <SpinnakerThemeContext.Provider value={{ theme, mode }}>
      <div
        data-spinnaker-theme={theme}
        data-spinnaker-theme-mode={mode}
        data-testid={testId}
        className="sp-theme-scope"
      >
        {children}
      </div>
    </SpinnakerThemeContext.Provider>
  );
}

export function useSpinnakerTheme(): SpinnakerThemeContextValue {
  return useContext(SpinnakerThemeContext);
}
