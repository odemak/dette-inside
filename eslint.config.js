// @ts-check
import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import svelte from 'eslint-plugin-svelte'
import globals from 'globals'
import ts from 'typescript-eslint'
import svelteConfig from './svelte.config.js'

/**
 * Architecture boundaries enforced mechanically. Each rule names the
 * convention it protects so a failing check explains itself.
 */
const engineFiles = ['src/features/game/engine/**/*.ts']

const animationLibraryImport = {
  group: ['animejs', 'animejs/*'],
  message: 'Only src/features/game/anim/ may import anime.js.',
}

const appImport = {
  regex: '(^|/)app/',
  message: 'Features, platform and shared code never import app/; orchestrate from app/ instead.',
}

const deepEngineImport = {
  regex: '/engine/(?!index(\\.ts)?$)',
  message: 'Import the engine through its entry point (engine/index.ts).',
}

export default ts.config(
  { ignores: ['dist/', '.wrangler/', 'node_modules/', 'src/generated/'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs.recommended,
  prettier,
  ...svelte.configs.prettier,
  {
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      // Local, non-reactive Maps in helpers are intentional.
      'svelte/prefer-svelte-reactivity': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      'no-restricted-imports': ['error', { patterns: [animationLibraryImport, deepEngineImport] }],
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: {
        projectService: false,
        extraFileExtensions: ['.svelte'],
        parser: ts.parser,
        svelteConfig,
      },
    },
  },
  {
    files: ['src/{features,platform,shared}/**/*.{ts,svelte}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [animationLibraryImport, deepEngineImport, appImport] },
      ],
    },
  },
  {
    files: ['src/features/game/anim/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [deepEngineImport, appImport] }] },
  },
  {
    // The engine is portable and deterministic: no import outside its folder,
    // no browser, clock, or ambient randomness.
    files: engineFiles,
    languageOptions: { globals: {} },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./)',
              message: 'engine/ imports only files inside engine/ (./*).',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        'window',
        'document',
        'localStorage',
        'sessionStorage',
        'fetch',
        'performance',
        'crypto',
        'setTimeout',
        'setInterval',
        'requestAnimationFrame',
        { name: 'Date', message: 'Engine code must not read the clock.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded engine random source.' },
      ],
    },
  },
  {
    // Tests may use the test runner and Node globals.
    files: ['src/**/*.test.ts'],
    rules: { 'no-restricted-imports': 'off', 'no-restricted-globals': 'off' },
  },
  {
    files: ['scripts/**/*.{ts,mjs}', 'e2e/**/*.ts', '*.config.{js,ts}'],
    languageOptions: { globals: { ...globals.node } },
  },
)
