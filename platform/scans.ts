import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { MAX_PDF_PAGES, checkedText } from '../src/offerImport'

GlobalWorkerOptions.workerSrc = worker

// Called only after explicit consent for the selected file. Never upload the PDF.
export async function scan(file: File, signal: AbortSignal) {
  const task = getDocument({
    data: await file.arrayBuffer(),
    useWorkerFetch: false,
    disableFontFace: true,
    stopAtErrors: true,
    maxImageSize: 16000000,
  })
  const cancel = () => {
    void task.destroy().catch(() => undefined)
  }
  signal.addEventListener('abort', cancel, { once: true })
  const pages: string[] = []
  try {
    const doc = await task.promise
    if (doc.numPages > MAX_PDF_PAGES) throw Error()
    for (let i = 1; i <= doc.numPages; i++) {
      signal.throwIfAborted()
      const page = await doc.getPage(i)
      const { items } = await page.getTextContent()
      let text = items
        .map((x) => ('str' in x ? x.str + (x.hasEOL ? '\n' : ' ') : ''))
        .join('')
        .trim()
      if (!text) {
        const { width, height } = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({ scale: 2100 / Math.max(width, height) })
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        await page.render({ canvas, viewport }).promise
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((b) => (b ? resolve(b) : reject())),
        )
        canvas.width = canvas.height = 0
        const r = await fetch('/api/ocr', {
          method: 'POST',
          headers: { 'X-OCR-Consent': 'yes' },
          body: blob,
          signal,
        })
        if (!r.ok) throw Error()
        text = (await r.json()).text
        if (!text.trim()) throw Error()
      }
      pages.push(text)
      page.cleanup()
    }
    return checkedText(pages.join('\n\n'))
  } finally {
    signal.removeEventListener('abort', cancel)
    await task.destroy().catch(() => undefined)
  }
}
