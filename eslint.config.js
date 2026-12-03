const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

/** Clean Architecture boundaries. See docs/02-architecture.md. */
const restrict = (patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

const FRAMEWORK = {
  group: ['react', 'react/**', 'react-native', 'react-native*', 'expo', 'expo-*', '@expo/**'],
  message: 'Domain and core code is plain TypeScript: no React, React Native or Expo.',
};
const VENDOR = {
  group: ['@supabase/**', '@tanstack/**', 'zustand', 'zustand/**'],
  message: 'Domain and core code cannot depend on data or state libraries.',
};
const OUTER = {
  group: ['**/data', '**/data/**', '**/presentation', '**/presentation/**', '@/di', '@/di/**'],
  message: 'Dependencies point inward: this layer cannot import an outer layer.',
};
const DEEP_FEATURE = {
  group: ['@/features/*/**'],
  message: "Import another feature only through its public API: '@/features/<name>'.",
};
const NO_FEATURES = {
  group: ['@/features', '@/features/**', '@/di', '@/di/**'],
  message: 'core and shared must not depend on features or the composition root.',
};

module.exports = defineConfig([
  expoConfig,
  prettier,
  { ignores: ['coverage/**', 'dist/**', '.expo/**', 'server/**'] },
  { files: ['src/**/*.{ts,tsx}'], rules: restrict([DEEP_FEATURE]) },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: restrict([
      FRAMEWORK,
      VENDOR,
      NO_FEATURES,
      { group: ['@/shared/**'], message: 'core depends on nothing.' },
    ]),
  },
  { files: ['src/shared/**/*.{ts,tsx}'], rules: restrict([NO_FEATURES]) },
  {
    files: ['src/features/*/domain/**/*.{ts,tsx}'],
    rules: restrict([
      FRAMEWORK,
      VENDOR,
      OUTER,
      DEEP_FEATURE,
      { group: ['@/shared/**'], message: 'Domain depends only on @/core.' },
    ]),
  },
  {
    files: ['src/features/*/data/**/*.{ts,tsx}'],
    rules: restrict([
      DEEP_FEATURE,
      {
        group: ['**/presentation', '**/presentation/**', '@/di', '@/di/**'],
        message: 'Data cannot import presentation or DI.',
      },
    ]),
  },
  {
    files: ['src/features/*/presentation/**/*.{ts,tsx}'],
    rules: restrict([
      DEEP_FEATURE,
      {
        group: ['**/data', '**/data/**', '@supabase/**', '@/di', '@/di/**'],
        message: 'UI talks to use cases, never to data sources.',
      },
    ]),
  },
]);
