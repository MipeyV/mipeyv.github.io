import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, rename, rm, stat, readdir, copyFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import models from './models.json' with { type: 'json' }

const root = dirname(fileURLToPath(import.meta.url))
const requested = process.argv.slice(2)
const keys = requested.length ? requested : Object.keys(models)
for (const key of keys) if (!Object.hasOwn(models, key)) throw new Error(`Unknown model: ${key}`)
async function valid(path, file) {
  try { if ((await stat(path)).size !== file.size) return false } catch { return false }
  const hash = createHash(file.sha256 ? 'sha256' : 'sha1')
  if (file.gitBlob) hash.update(`blob ${file.size}\0`)
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex') === (file.sha256 ?? file.gitBlob)
}
async function download(key, model, file) {
  const destination = join(root, 'public/models', key, file.destination ?? file.source)
  if (await valid(destination, file)) return
  await mkdir(dirname(destination), { recursive: true })
  const partial = `${destination}.download`
  console.log(`Downloading ${key}/${file.source} (${file.size} bytes)`)
  try {
    const response = await fetch(`https://huggingface.co/${model.repository}/resolve/${model.revision}/${file.source}`, { credentials: 'omit', signal: AbortSignal.timeout(240000) })
    if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)
    await pipeline(response.body, createWriteStream(partial))
    if (!await valid(partial, file)) throw new Error(`Hash/size mismatch: ${file.source}`)
    await rename(partial, destination)
  } finally { await rm(partial, { force: true }) }
}
// Downloads contain only pinned public model artefacts. This script never reads offers.
for (const key of keys) {
  const model = models[key]
  await Promise.all(model.files.map(file => download(key, model, file)))
  console.log(`${key}: all model artifacts hash-verified; upstream license ${model.license}`)
}
const runtime = join(root, 'node_modules/onnxruntime-web/dist')
const wasmDir = join(root, 'public/wasm')
await mkdir(wasmDir, { recursive: true })
for (const name of await readdir(runtime)) {
  if (/^ort-wasm.*\.(?:wasm|mjs)$/.test(name)) await copyFile(join(runtime, name), join(wasmDir, name))
}
console.log('Local ONNX Runtime Web assets ready.')
