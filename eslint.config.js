const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', 'android/*', 'ios/*', '.expo/*', 'coverage/*'],
  },
  {
    rules: {
      // eslint-plugin-import's TypeScript resolver fails to load under this
      // dependency layout, and these rules are the only ones that need it.
      // Import correctness is already enforced by `npm run typecheck`, which
      // resolves every specifier through the real TypeScript compiler.
      'import/namespace': 'off',
      'import/no-unresolved': 'off',
      'import/default': 'off',
      'import/export': 'off',
      'import/no-named-as-default': 'off',
      'import/no-named-as-default-member': 'off',
      'import/no-deprecated': 'off',
      'import/no-duplicates': 'off',
    },
  },
]);
