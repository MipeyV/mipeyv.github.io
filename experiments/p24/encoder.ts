import models from './models.json'
import type { Encoder } from './engine'
import type { ModelKey } from './metrics'

export async function loadEncoder(key:ModelKey):Promise<Encoder & {dispose():Promise<void>}> {
  // This dynamic import is reachable only from the separate localhost experiment.
  const { env, pipeline } = await import('@huggingface/transformers')
  env.allowRemoteModels=false
  env.allowLocalModels=true
  env.localModelPath='/models/'
  env.useBrowserCache=false
  env.useFSCache=false
  env.useWasmCache=false
  env.backends.onnx.wasm!.wasmPaths='/wasm/'
  env.backends.onnx.wasm!.numThreads=1
  env.backends.onnx.wasm!.proxy=false
  const model=models[key]
  const extractor=await pipeline('feature-extraction',key,{device:'wasm',dtype:'q8',local_files_only:true})
  return {
    async embed(text,type) {
      const tensor=await extractor((type==='query' ? model.queryPrefix : model.passagePrefix)+text,{pooling:'mean',normalize:true})
      const values=Array.from(tensor.data as Float32Array)
      if (values.length!==model.dimensions || !values.every(Number.isFinite)) throw new Error('Unexpected non-finite or incorrect-dimensional embedding')
      tensor.dispose()
      return values
    },
    async dispose() { await extractor.dispose() },
  }
}
