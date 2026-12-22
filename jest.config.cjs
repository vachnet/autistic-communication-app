module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/__tests__/**/*.test.tsx'],
  clearMocks: true,
  watchman: false,
  testTimeout: 20000, // The first render is slow on a busy or CI machine.
};
