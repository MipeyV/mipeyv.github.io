import { describe, expect, it } from 'vitest'
import { candidateProfile } from './candidateProfile'
import { checkedText, offerFileType, readOffer, MAX_FILE_BYTES, MAX_TEXT_LENGTH } from './offerImport'
import type { Language } from './profile'

describe('public evidence', () => {
  it('keeps stable source/capability identifiers across languages and links every capability to public evidence', () => {
    const fr = candidateProfile('fr')
    const en = candidateProfile('en')
    expect(fr.evidence.map(e => e.id)).toEqual(en.evidence.map(e => e.id))
    expect(fr.capabilities.map(c => c.id)).toEqual(en.capabilities.map(c => c.id))
    for (const language of ['fr','en'] as Language[]) {
      const p = candidateProfile(language)
      const ids = new Set(p.evidence.map(e => e.id))
      expect(ids.size).toBe(p.evidence.length)
      expect(p.capabilities.every(c => c.sourceIds.length && c.sourceIds.every(id => ids.has(id)))).toBe(true)
      expect(p.developmentTargets).toEqual([])
    }
  })
})

function mockFile(bytes: Uint8Array<ArrayBuffer>): File {
  return { name: 'job.txt', size: bytes.byteLength, type: 'text/plain', arrayBuffer: async () => bytes.buffer } as File
}
describe('local file intake', () => {
  it('accepts PDF and TXT extensions without requiring a supplied MIME type', () => {
    expect(offerFileType({name: 'JOB.PDF', size: 12, type: ''})).toBe('pdf')
    expect(offerFileType({name: 'job.txt', size: 12, type: 'text/plain'})).toBe('txt')
  })
  it('rejects unsupported, empty and oversized files', () => {
    expect(() => offerFileType({name:'job.html',size:10,type:'text/html'})).toThrow('type')
    expect(() => offerFileType({name:'job.pdf',size:0,type:'application/pdf'})).toThrow('empty')
    expect(() => offerFileType({name:'job.pdf',size:MAX_FILE_BYTES+1,type:'application/pdf'})).toThrow('size')
  })
  it('preserves line breaks and validates text length', () => {
    expect(checkedText('  Offre\r\nPython  ')).toBe('Offre\nPython')
    expect(() => checkedText('   ')).toThrow('empty')
    expect(() => checkedText('a'.repeat(MAX_TEXT_LENGTH+1))).toThrow('length')
  })
  it('reads UTF-8 text without altering accented content', async () => {
    const file = mockFile(new TextEncoder().encode('Ingénieur IA\r\nRecherche appliquée'))
    expect(await readOffer(file)).toBe('Ingénieur IA\nRecherche appliquée')
  })
  it('rejects malformed or binary TXT and respects cancellation', async () => {
    const binary = mockFile(new Uint8Array([0xff,0xff]))
    await expect(readOffer(binary)).rejects.toThrow('unreadable')
    const controller = new AbortController()
    controller.abort()
    const file = mockFile(new TextEncoder().encode('Python'))
    await expect(readOffer(file, controller.signal)).rejects.toThrow()
  })
})
