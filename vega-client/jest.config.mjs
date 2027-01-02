// Same setup as the backend: `@swc/jest` compiles the TypeScript to CommonJS for Jest's
// runtime, and `moduleNameMapper` strips the `.js` extensions of the NodeNext-style imports.
/** @type {import('jest').Config} */
const config = {
  rootDir: '.',
  // `src` stays in `roots` so that files no test imports are still reported by coverage.
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testEnvironment: 'node',
  moduleFileExtensions: ['js', 'json', 'ts'],
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.ts$': [
      '@swc/jest',
      {
        jsc: { parser: { syntax: 'typescript' }, target: 'es2022' },
        module: { type: 'commonjs' },
      },
    ],
  },
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  // `main.ts` is the process wiring: it uses `import.meta` and is exercised by the end to end
  // spec, which runs the built executable.
  collectCoverageFrom: ['src/**/*.ts', '!src/main.ts'],
  coverageDirectory: 'coverage',
  coverageReporters: ['clover', 'json', 'lcov', 'text', 'json-summary'],
};

export default config;
