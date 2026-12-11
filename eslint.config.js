const angularConfig = require('@kovalenko/eslint/angular');

// The shared config ignores `projects/**/*`, but the library lives in `projects/has-unsaved-data`.
// Replace that global ignore list with the project's build artifacts.
const sharedConfig = angularConfig.filter(
  config => !(config.ignores && Object.keys(config).length === 1),
);

module.exports = [
  {
    ignores: [
      'dist/**',
      '.angular/**',
      'coverage/**',
      'node_modules/**',
      'projects/**/node_modules/**',
    ],
  },

  ...sharedConfig,

  // The library project uses the `lib` selector prefix (see angular.json).
  {
    files: ['projects/**/*.ts'],
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        {prefix: 'lib', style: 'kebab-case', type: 'element'},
      ],
      '@angular-eslint/directive-selector': [
        'error',
        {prefix: 'lib', style: 'camelCase', type: 'attribute'},
      ],
    },
  },

  // Test components use arbitrary selectors and intentionally break member ordering.
  {
    files: ['**/*.spec.ts'],
    rules: {
      '@angular-eslint/component-selector': 'off',
    },
  },
];
