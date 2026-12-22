import { getDocument, GlobalWorkerOptions, PasswordResponses } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { checkedText, MAX_PDF_PAGES, MAX_TEXT_LENGTH, OfferImportError } from './offerImport'

GlobalWorkerOptions.workerSrc = workerUrl

export async function extractPdfText(data: ArrayBuffer, signal?: AbortSignal): Promise<string> {
  signal?.throwIfAborted()
  const task = getDocument({
    data, stopAtErrors: true, useWorkerFetch: false, disableFontFace: true,
    // Only text extraction is needed; do not render images or run document actions.
    maxImageSize: 0,
  })
  let passwordRequired = false
  let aborted = false
  const stop = () => { aborted = true; void task.destroy().catch(() => undefined) }
  signal?.addEventListener('abort', stop, { once: true })
  task.onPassword = (_update: (password: string) => void, reason: number) => {
    passwordRequired = reason === PasswordResponses.NEED_PASSWORD || reason === PasswordResponses.INCORRECT_PASSWORD
    stop()
  }
  try {
    const doc = await task.promise
    if (doc.numPages > MAX_PDF_PAGES) throw new OfferImportError('pages')
    const pages: string[] = []
    let length = 0
    let emptyPages = 0
    for (let i = 1; i <= doc.numPages; i++) {
      signal?.throwIfAborted()
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      // Preserve explicit line breaks; add spacing between independent text runs.
      const text = content.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('').trim()
      page.cleanup()
      if (!text) emptyPages++
      length += text.length + 2
      if (length > MAX_TEXT_LENGTH) throw new OfferImportError('length')
      pages.push(text)
    }
    if (emptyPages === doc.numPages) throw new OfferImportError('scan')
    if (emptyPages) throw new OfferImportError('partial')
    return checkedText(pages.join('\n\n'))
  } catch (error) {
    if (passwordRequired) throw new OfferImportError('password')
    if (signal?.aborted || aborted) throw new DOMException('Aborted', 'AbortError')
    if (error instanceof OfferImportError) throw error
    throw new OfferImportError('unreadable')
  } finally {
    signal?.removeEventListener('abort', stop)
    await task.destroy().catch(() => undefined)
  }
}
