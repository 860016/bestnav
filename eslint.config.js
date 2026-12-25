import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

// 只检查前端源码 src/**；server 端 Node 脚本、打包工程副本与构建产物不纳入。
// 存量风格类问题（case 声明、any、空块等）维持 warn 基线，避免早期版本大改业务代码；
// 正确性规则 react-hooks/rules-of-hooks 保持 error，防止渲染期 hook 顺序错乱。
export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'pages/**',
      'release/**',
      'node_modules/**',
      'server/**',
      'fpk-project/**',
      'spk-project/**',
      'public/sw.js',
      'scripts/**',
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'no-case-declarations': 'warn',
      'no-empty': 'warn',
      'prefer-const': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
    },
  },
)
