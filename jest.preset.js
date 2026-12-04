// Shared Jest settings for the backend packages.
// SWC keeps the Nest decorators and their metadata, so dependency injection works in tests.
const path = require('path');

module.exports = function preset(dir, extra = {}) {
  return {
    rootDir: dir,
    testEnvironment: 'node',
    testMatch: ['<rootDir>/src/**/*.spec.ts', '<rootDir>/test/**/*.e2e-spec.ts'],
    transform: {
      '^.+\\.(t|j)s$': [
        '@swc/jest',
        {
          jsc: {
            parser: { syntax: 'typescript', decorators: true },
            transform: { legacyDecorator: true, decoratorMetadata: true },
            target: 'es2022',
          },
          module: { type: 'commonjs' },
        },
      ],
    },
    moduleNameMapper: {
      '^@lightsync/contracts$': path.join(__dirname, 'packages/contracts/src/index.ts'),
      '^@lightsync/(outage|schedule|planner|research)-service$': path.join(
        __dirname,
        'services/$1-service/src/index.ts',
      ),
    },
    collectCoverageFrom: ['src/**/*.ts', '!src/main.ts', '!src/index.ts'],
    coverageReporters: ['text-summary', 'lcov'],
    ...extra,
  };
};
