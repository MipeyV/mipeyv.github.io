import { build } from 'vite'
import { resolve } from 'node:path'

await build({
  configFile: false,
  publicDir: false,
  build: {
    ssr: 'platform/engine.ts',
    outDir: 'platform/.runtime/engine',
    emptyOutDir: true,
    rolldownOptions: { output: { entryFileNames: 'engine.mjs' } },
  },
})
if (!process.argv.includes('--engine'))
  await build({
    configFile: false,
    root: 'platform',
    publicDir: resolve('public'),
    build: { outDir: '.runtime/web', emptyOutDir: true },
  })
