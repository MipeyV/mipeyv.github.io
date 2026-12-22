export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const MAX_TEXT_LENGTH = 100_000
export const MAX_PDF_PAGES = 30

export type ImportErrorCode = 'type' | 'size' | 'empty' | 'length' | 'pages' | 'unreadable' | 'scan' | 'partial' | 'password'
export class OfferImportError extends Error {
  constructor(public readonly code: ImportErrorCode) { super(code) }
}

export function checkedText(text: string): string {
  const clean = text.replace(/\r\n?/g, '\n').trim()
  if (!clean) throw new OfferImportError('empty')
  if (clean.length > MAX_TEXT_LENGTH) throw new OfferImportError('length')
  return clean
}

export function offerFileType(file: Pick<File, 'name' | 'size' | 'type'>): 'pdf' | 'txt' {
  if (file.size > MAX_FILE_BYTES) throw new OfferImportError('size')
  if (!file.size) throw new OfferImportError('empty')
  const ext = file.name.toLowerCase().split('.').pop()
  if (ext === 'pdf' && (!file.type || file.type === 'application/pdf' || file.type === 'application/octet-stream')) return 'pdf'
  if (ext === 'txt' && (!file.type || file.type === 'text/plain' || file.type === 'application/octet-stream')) return 'txt'
  throw new OfferImportError('type')
}

export async function readOffer(file: File, signal?: AbortSignal): Promise<string> {
  const kind = offerFileType(file)
  signal?.throwIfAborted()
  if (kind === 'txt') {
    const data = await file.arrayBuffer()
    signal?.throwIfAborted()
    let text: string
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(data) }
    catch { throw new OfferImportError('unreadable') }
    if (text.includes('\u0000')) throw new OfferImportError('unreadable')
    return checkedText(text)
  }

  // Load PDF.js only when requested. Its worker is bundled with the site, not a CDN.
  const { extractPdfText } = await import('./pdfText')
  return extractPdfText(await file.arrayBuffer(), signal)
}
