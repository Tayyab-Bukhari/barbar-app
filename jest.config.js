/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // The first render of a screen suite is slow on a cold cache.
  testTimeout: 15000,
  modulePathIgnorePatterns: ['<rootDir>/server/'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  testPathIgnorePatterns: ['/node_modules/', '/.maestro/', '<rootDir>/server/'],
  collectCoverageFrom: [
    'src/core/**/*.{ts,tsx}',
    'src/shared/**/*.{ts,tsx}',
    'src/features/**/*.{ts,tsx}',
    '!**/index.ts',
    '!src/test/**',
  ],
  // Business rules are held to a higher bar than everything else.
  coverageThreshold: {
    global: { lines: 70, branches: 60 },
    './src/core/': { lines: 95, branches: 90 },
  },
};
