import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

/**
 * Fronteras de Clean Architecture:
 *   domain          -> no depende de nada (ni React, ni librerías de UI/HTTP)
 *   application     -> domain
 *   infrastructure  -> domain
 *   presentation    -> application + domain (nunca infrastructure ni fetch)
 *   main.tsx        -> composition root: puede ensamblar todo
 */
const layer = (name) => [`@/${name}`, `@/${name}/*`, `**/${name}/*`];

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: [...layer('application'), ...layer('infrastructure'), ...layer('presentation')], message: 'domain no puede depender de capas externas.' },
          { group: ['react', 'react-*', '@tanstack/*', 'zod', '@radix-ui/*'], message: 'domain debe ser TypeScript puro.' },
        ],
      }],
      'no-restricted-globals': ['error', { name: 'fetch', message: 'domain no hace I/O.' }],
    },
  },
  {
    files: ['src/application/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: [...layer('infrastructure'), ...layer('presentation')], message: 'application solo depende de domain (los repositorios se inyectan).' }],
      }],
      'no-restricted-globals': ['error', { name: 'fetch', message: 'Usa un repositorio inyectado.' }],
    },
  },
  {
    files: ['src/infrastructure/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: [...layer('application'), ...layer('presentation'), 'react'], message: 'infrastructure solo implementa puertos de domain.' }],
      }],
    },
  },
  {
    files: ['src/presentation/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: layer('infrastructure'), message: 'presentation consume casos de uso de application, nunca infrastructure.' }],
      }],
      'no-restricted-globals': ['error', { name: 'fetch', message: 'Los componentes no llaman a fetch; usa hooks de application.' }],
      'no-restricted-properties': ['error', { object: 'window', property: 'fetch', message: 'Usa hooks de application.' }],
    },
  },
);
