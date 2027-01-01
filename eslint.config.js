import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist/', '.push-check/', '.claude/skills/']),
  {
    linterOptions: {
      // Comments like eslint-disable have no effect. Exceptions are listed visibly in this file.
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
    },
  },
  js.configs.recommended,
  {
    files: ['src/**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      eqeqeq: 'error',
      'no-console': 'error',
      'no-warning-comments': 'off',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-extraneous-class': 'off',
    },
  },
  {
    // The core must always return the same result for the same input.
    // tsconfig.core.json additionally catches browser globals.
    files: ['src/core/**/*.ts', 'src/content/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: 'Time enters the core as stepSeconds.' },
        ...['window', 'document', 'globalThis', 'localStorage', 'sessionStorage', 'navigator',
          'performance', 'fetch', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'crypto',
        ].map((name) => ({ name, message: 'Browser services belong in src/platform or src/game.' })),
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Randomness comes from a seeded generator kept in the game state.',
        },
      ],
    },
  },
  {
    // Storage goes through platform so that saves stay versioned.
    files: ['src/game/**/*.ts', 'src/main.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['localStorage', 'sessionStorage', 'indexedDB'].map((name) => ({
          name,
          message: 'Saving goes through src/platform.',
        })),
      ],
      'no-restricted-properties': [
        'error',
        ...['localStorage', 'sessionStorage', 'indexedDB'].flatMap((property) =>
          ['window', 'globalThis'].map((object) => ({
            object,
            property,
            message: 'Saving goes through src/platform.',
          })),
        ),
      ],
    },
  },
  {
    // One pixel grid for everything: nothing is scaled or rotated. Only cameras zoom, all of them equally.
    files: ['src/game/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression > MemberExpression > Identifier.property[name=/^(setScale|setDisplaySize|setAngle|setRotation)$/]',
          message: 'Scaled or rotated pictures leave the pixel grid. Draw them in the right size, see view/upright.ts.',
        },
      ],
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: {
      globals: { process: 'readonly', console: 'readonly', module: 'writable' },
    },
  },
);
