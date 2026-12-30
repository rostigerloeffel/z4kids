import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist/', '.push-check/', '.claude/skills/']),
  {
    linterOptions: {
      // Kommentare wie eslint-disable bleiben wirkungslos. Ausnahmen stehen sichtbar in dieser Datei.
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
    // Der Kern muss bei gleichen Eingaben immer dasselbe Ergebnis liefern.
    // Browser-Globals fängt zusätzlich tsconfig.core.json ab.
    files: ['src/core/**/*.ts', 'src/content/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: 'Zeit kommt als stepSeconds in den Kern.' },
        ...['window', 'document', 'globalThis', 'localStorage', 'sessionStorage', 'navigator',
          'performance', 'fetch', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'crypto',
        ].map((name) => ({ name, message: 'Browser-Dienste gehören nach src/platform oder src/game.' })),
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Zufall kommt aus einem Generator mit Startwert, der im Spielzustand liegt.',
        },
      ],
    },
  },
  {
    // Speicherzugriffe laufen über platform, damit Spielstände versioniert bleiben.
    files: ['src/game/**/*.ts', 'src/main.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['localStorage', 'sessionStorage', 'indexedDB'].map((name) => ({
          name,
          message: 'Speichern läuft über src/platform.',
        })),
      ],
      'no-restricted-properties': [
        'error',
        ...['localStorage', 'sessionStorage', 'indexedDB'].flatMap((property) =>
          ['window', 'globalThis'].map((object) => ({
            object,
            property,
            message: 'Speichern läuft über src/platform.',
          })),
        ),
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
