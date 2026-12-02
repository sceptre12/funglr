import js from '@eslint/js';
import globals from 'globals';

const shared = {
  'no-console': 'error',
  eqeqeq: 'error',
  'no-undef': 'error',
};

export default [
  { ignores: ['build/**', 'node_modules/**', 'coverage/**'] },
  js.configs.recommended,
  {
    // App code: classic browser scripts concatenated by scripts/build.mjs.
    files: ['app/**/*.js'],
    ignores: ['app/**/*.spec.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, angular: 'readonly' },
    },
    rules: shared,
  },
  {
    // Specs (beside the code or under test/) and the test helper: ES modules run by vitest in jsdom.
    files: ['app/**/*.spec.js', 'test/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node, angular: 'readonly' },
    },
    rules: shared,
  },
  {
    // Tooling scripts and config files: Node ES modules; they report to the console.
    files: ['scripts/**/*.mjs', '*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.node,
    },
    rules: { ...shared, 'no-console': 'off' },
  },
];
