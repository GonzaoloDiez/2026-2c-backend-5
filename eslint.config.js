import js from '@eslint/js'
import globals from 'globals'
import stylistic from '@stylistic/eslint-plugin'

export default [
  {
    files: ['**/*.js'],

    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node
    },

    rules: {
      ...js.configs.recommended.rules,

      'no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_'
        }
      ]
    }
  },

  // Formato del código: mismas reglas que tenía el .prettierrc
  // (sin punto y coma, comillas simples, 2 espacios, sin coma final).
  stylistic.configs.customize({
    indent: 2,
    quotes: 'single',
    semi: false,
    commaDangle: 'never',
    braceStyle: '1tbs',
    arrowParens: true,
    quoteProps: 'as-needed'
  }),

  {
    rules: {
      // Como Prettier: && y || al final de la línea, ? y : del ternario al principio.
      '@stylistic/operator-linebreak': [
        'error',
        'after',
        { overrides: { '?': 'before', ':': 'before' } }
      ]
    }
  },

  {
    files: ['**/*.test.js'],

    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest
      }
    }
  }
]
