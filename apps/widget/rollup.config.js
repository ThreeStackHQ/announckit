import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';

/** @type {import('rollup').RollupOptions[]} */
export default [
  // IIFE build (for <script src="widget.js"> usage)
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/widget.js',
      format: 'iife',
      name: 'AnnouncKit',
      sourcemap: false,
    },
    plugins: [
      typescript({ tsconfig: './tsconfig.json' }),
      terser({
        compress: { passes: 2 },
        mangle: true,
        format: { comments: false },
      }),
    ],
  },
  // ESM build (for module usage)
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/widget.esm.js',
      format: 'esm',
      sourcemap: false,
    },
    plugins: [
      typescript({ tsconfig: './tsconfig.json' }),
      terser({
        compress: { passes: 2 },
        mangle: true,
        format: { comments: false },
      }),
    ],
  },
];
