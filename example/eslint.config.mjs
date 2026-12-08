// Same shape `cds add lint` generates: CAP's recommended JS rules + CDS model rules.
import cds from '@sap/cds/eslint.config.mjs'
import cdsPlugin from '@sap/eslint-plugin-cds'

export default [
  { ignores: ['.ui5-test-report/**'] },
  ...cds.recommended,
  cdsPlugin.configs.recommended,
  {
    // QUnit test pages provide QUnit as a global.
    files: ['**/webapp/test/**/*.js'],
    languageOptions: { globals: { QUnit: 'readonly' } }
  }
]
