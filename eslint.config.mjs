import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

export default defineConfig([
  globalIgnores(['.next/**', 'out/**', 'public/**', '.ai_builder_flow/**', '_suppressed/**', 'next-env.d.ts']),
  ...nextVitals,
  {
    // New in eslint-config-next 16. Existing pages break them, so they warn until those pages are changed.
    rules: {
      'react-hooks/static-components': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/use-memo': 'warn',
      'react-hooks/purity': 'warn',
    },
  },
]);
