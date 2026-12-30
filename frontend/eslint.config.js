import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Warstwy (zależności tylko "w dół"): app -> pages -> features -> shared.
 * Reguła no-restricted-paths egzekwuje to automatycznie.
 */
const layers = ['app', 'pages', 'features', 'shared'];
const allowedImports = {
  shared: [],
  features: ['shared'],
  pages: ['features', 'shared'],
  app: ['pages', 'features', 'shared'],
};

export default tseslint.config(
  { ignores: ['public', 'dist', 'dist-e2e', 'node_modules', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  importX.flatConfigs.recommended,
  importX.flatConfigs.typescript,
  jsxA11y.flatConfigs.recommended,
  reactHooks.configs.flat['recommended-latest'],
  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        projectService: { allowDefaultProject: ['*.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      'import-x/resolver-next': [
        createTypeScriptImportResolver({ project: './tsconfig.app.json' }),
      ],
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'import-x/no-cycle': 'error',
      'import-x/no-default-export': 'error',
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import-x/no-restricted-paths': [
        'error',
        {
          zones: layers.flatMap((layer) =>
            layers
              .filter((other) => other !== layer && !(allowedImports[layer] ?? []).includes(other))
              .map((other) => ({
                target: `./src/${layer}`,
                from: `./src/${other}`,
                message: `Warstwa "${layer}" nie może importować z "${other}".`,
              })),
          ),
        },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Reguła "features nie importują od siebie" – import tylko przez publiczne API (index.ts).
    files: ['src/features/*/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/features/[^/]+/.+',
              message:
                'Importuj funkcjonalności tylko przez ich publiczne API (@/features/<nazwa>).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['*.config.{js,ts}', 'e2e/**'],
    rules: { 'import-x/no-default-export': 'off', 'import-x/no-named-as-default-member': 'off' },
  },
  {
    // Plik konfiguracyjny ESLint: pluginy bez typów — sprawdzanie typów nie ma tu wartości.
    files: ['eslint.config.js'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ['**/*.test.{ts,tsx}', 'src/test/**'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },
  prettier,
);
