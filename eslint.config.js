import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', '*.config.*', 'coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        window: 'readonly',
        document: 'readonly',
        self: 'readonly',
        console: 'readonly',
        crypto: 'readonly',
        URL: 'readonly',
        Blob: 'readonly',
        File: 'readonly',
        FileReader: 'readonly',
        HTMLCanvasElement: 'readonly',
        HTMLInputElement: 'readonly',
        HTMLDivElement: 'readonly',
        IntersectionObserver: 'readonly',
        Worker: 'readonly',
        MessageEvent: 'readonly',
        DragEvent: 'readonly',
        React: 'readonly',
      },
    },
    rules: {
      // core/** must not import React
      'no-restricted-imports': 'off',
    },
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', 'react/jsx-runtime', 'react-*'],
              message: 'core/** must stay framework-agnostic — do not import React.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'pdf-lib', message: 'Use core/pdf/client.ts instead of pdf-lib directly.' },
            { name: 'pdfjs-dist', message: 'Use core/thumbs/pdfjs.ts instead of pdfjs-dist directly.' },
            { name: 'fflate', message: 'Use core/pdf/worker.ts for zipping instead of fflate directly.' },
          ],
        },
      ],
    },
  }
);
