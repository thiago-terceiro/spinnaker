import type { SpinnakerThemeName } from '@spinnaker/tokens';
import { SpinnakerThemeProvider } from '@spinnaker/tokens/react';
import '@spinnaker/tokens/styles.css';
import type { Preview } from '@storybook/react';
import '../src/styles/spinnaker-ui.css';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Spinnaker Subtree Theme',
      defaultValue: 'modern-ledger',
      toolbar: {
        title: 'Theme',
        items: ['modern-ledger', 'classic-compat', 'merchant-checkout'],
      },
    },
  },
  decorators: [
    (Story, context) => {
      const theme = (context.globals.theme as SpinnakerThemeName | undefined) ?? 'modern-ledger';
      return (
        <SpinnakerThemeProvider mode="subtree" theme={theme}>
          <Story />
        </SpinnakerThemeProvider>
      );
    },
  ],
};

export default preview;
