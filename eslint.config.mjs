// ESLint for the TypeScript and the site's hand-written JavaScript: typescript-eslint's
// recommended rules plus the code standards' (docs/development/code-standards.md). Run it
// with `npx eslint .`; CI runs it in lint.yml. No formatting rules: formatting is by hand.
import js from '@eslint/js'
import jsdoc from 'eslint-plugin-jsdoc'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      // Generated: regenerate these, never lint them (CLAUDE.md lists the commands).
      'plugins/*/hooks/stars.ts',
      'plugins/*/hooks/land.ts',
      'site/assets/js/*-engine.js',
      // Copies of shared/, made by tools/sync-shared.sh: shared/ is linted once.
      'plugins/*/hooks/shared/**',
      // Build output and installed tools.
      'node_modules/**',
      'site/_site/**',
      'site/.jekyll-cache/**',
      'site/_docs/**',
      'site/assets/docs/**',
      'site/vendor/**',
      'tools/.build/**',
      'tools/.heroes/**',
      'tools/.social/**',
      'plugins/*/.claude-plugin/types/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
    },
  },
  // Every export says what it does (docs/development/code-standards.md).
  {
    files: ['shared/**/*.{ts,tsx}', 'plugins/*/hooks/**/*.{ts,tsx}', 'spec.tsx'],
    plugins: { jsdoc },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          // Each export once, whatever it is: a function, a constant, a type.
          require: { FunctionDeclaration: false, ArrowFunctionExpression: false, FunctionExpression: false },
          contexts: [
            'ExportNamedDeclaration > VariableDeclaration',
            'ExportNamedDeclaration > FunctionDeclaration',
            'ExportNamedDeclaration > TSTypeAliasDeclaration',
            'ExportNamedDeclaration > TSInterfaceDeclaration',
          ],
        },
      ],
    },
  },
  // The themes run inside Claude Code: the engine has $.ui.log, so no console.
  {
    files: ['shared/**', 'plugins/**', 'spec.tsx'],
    rules: { 'no-console': 'error' },
  },
  // The renderers and build scripts run in Node.
  {
    files: ['tools/**', '*.mjs'],
    languageOptions: { globals: globals.node },
  },
  // The site's scripts run in the browser, as plain scripts.
  {
    files: ['site/assets/js/**/*.js'],
    languageOptions: { globals: globals.browser, sourceType: 'script' },
    // ES5 without arrow functions: `var self = this` is how a callback reaches its object.
    rules: { '@typescript-eslint/no-this-alias': 'off' },
  },
)
