// Native module loader. Vite rewrites dynamic imports inside src/, so this file
// lives in public/ and is loaded with a plain <script type="module"> tag.
globalThis.__PDFJOINLY_QPDF__ = import('/vendor/qpdf/src/index.js');
