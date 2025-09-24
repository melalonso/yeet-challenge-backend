module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: 'tsconfig.json',
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint/eslint-plugin'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended',
  ],
  root: true,
  env: {
    node: true,
    jest: true,
  },
  ignorePatterns: ['.eslintrc.js', 'test/**/*', 'dist/**/*', 'coverage/**/*'],
  rules: {
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/naming-convention': [
      'error',
      // Allow snake_case for database fields (anything with underscores)
      {
        selector: 'property',
        format: ['snake_case'],
        filter: {
          regex: '^[a-z]+(_[a-z]+)+$', // Matches snake_case pattern
          match: true,
        },
      },
      // Enforce camelCase for all other properties
      {
        selector: 'property',
        format: ['camelCase'],
        filter: {
          regex: '^[a-z]+(_[a-z]+)+$', // Exclude snake_case from camelCase rule
          match: false,
        },
      },
    ],
  },
};
