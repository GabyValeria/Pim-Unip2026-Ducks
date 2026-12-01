// Lint do Ducks.Mobile: regras do Expo + proibição de "any" e de console.log em produção.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', '.expo/*', 'coverage/*', 'testes/e2e-web/relatorio/*', 'testes/e2e-web/dist/*'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', 'jest.setup.ts', 'testes/**/*.js'],
    rules: { 'no-console': 'off' },
  },
  {
    // Scripts de teste ponta a ponta rodam no Node (fora do app).
    files: ['testes/**/*.js'],
    languageOptions: { globals: { __dirname: 'readonly', Buffer: 'readonly', process: 'readonly', require: 'readonly', module: 'readonly', console: 'readonly' } },
    rules: { 'expo/no-env-var-destructuring': 'off' },
  },
]);
