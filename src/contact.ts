import { formCode } from './serviceConfig'

export function endpoint(code: string) {
  return /^[a-zA-Z0-9_-]{1,80}$/.test(code) ? 'https://form.taxi/s/' + code : null
}
export const contactEnabled = endpoint(formCode) !== null
export const limits = { name: 90, email: 254, organization: 120, message: 1000 }
type Field = keyof typeof limits

export async function submitContact(fields: FormData, code = formCode) {
  const url = endpoint(code)
  if (!url) return 'unavailable'
  const body = new FormData()
  for (const key of Object.keys(limits) as Field[]) {
    const raw = fields.get(key) ?? ''
    if (typeof raw !== 'string' || raw.length > limits[key]) return 'invalid'
    const value = raw.trim()
    if (key === 'message' && !value) return 'invalid'
    if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'invalid'
    if (value) body.set(key, value)
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(url, {
      method: 'POST', headers: { Accept: 'application/json' }, body,
      credentials: 'omit', referrerPolicy: 'origin', redirect: 'error',
      signal: controller.signal, cache: 'no-store',
    })
    if (response.status === 429 || response.status === 402) return 'limit'
    if (response.status >= 500) return 'unavailable'
    if (response.status !== 200 || response.redirected) return 'rejected'
    const data: unknown = await response.json()
    return data && typeof data === 'object' && 'success' in data && data.success === true
      ? 'accepted' : 'rejected'
  } catch {
    return 'uncertain'
  } finally {
    clearTimeout(timer)
  }
}
