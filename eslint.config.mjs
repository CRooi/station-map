import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import vueParser from 'vue-eslint-parser'

export default [
    { ignores: ['dist/**', 'src-tauri/target/**', 'src-tauri/gen/**', 'auto-imports.d.ts'] },
    js.configs.recommended,
    ...pluginVue.configs['flat/essential'],
    ...tseslint.configs.recommendedTypeChecked.map(config => ({
        ...config,
        files: ['**/*.{ts,vue}'],
    })),
    {
        files: ['**/*.{ts,vue}'],
        languageOptions: {
            parserOptions: {
                project: ['./tsconfig.json', './tsconfig.node.json'],
                tsconfigRootDir: import.meta.dirname,
                extraFileExtensions: ['.vue'],
            },
        },
    },
    {
        files: ['**/*.vue'],
        languageOptions: {
            parser: vueParser,
            parserOptions: { parser: tseslint.parser },
        },
        rules: {
            'vue/multi-word-component-names': ['error', { ignores: ['App', 'Time', 'Wave'] }],
        },
    },
    { files: ['src/**/*.{ts,vue}'], languageOptions: { globals: globals.browser } },
    { files: ['*.config.{ts,mjs}', 'tests/**/*.mjs'], languageOptions: { globals: globals.node } },
]
