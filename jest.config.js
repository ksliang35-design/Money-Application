/** @type {import('jest').Config} */
const config = {
  preset: 'jest-expo',
  moduleNameMapper: {
    // Stub CSS imports before the @/ alias catches them.
    // jest-expo's preset maps ^@/(.*)$ → src/$1, so a bare .css pattern is
    // enough — but anchoring to the exact file is safest.
    '\\.css$': '<rootDir>/src/__mocks__/fileMock.js',
    // Let the preset's own @/ alias handle everything else.
  },
};

module.exports = config;
