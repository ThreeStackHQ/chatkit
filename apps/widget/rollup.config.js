import resolve from '@rollup/plugin-node-resolve'
import typescript from '@rollup/plugin-typescript'
import terser from '@rollup/plugin-terser'

export default {
  input: 'src/index.ts',
  output: {
    file: 'dist/widget.js',
    format: 'iife',
    name: 'ChatKit',
    sourcemap: false,
  },
  plugins: [
    resolve(),
    typescript({
      tsconfig: './tsconfig.json',
    }),
    terser({
      compress: { drop_console: false },
      format: { comments: false },
    }),
  ],
}
