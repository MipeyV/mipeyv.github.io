import { counterSite } from './serviceConfig'

const events = [
  'page_view', 'cv_download_click', 'assistant_open', 'assistant_interaction',
  'matching_open', 'matching_completed', 'project_link_click', 'contact_click',
  'contact_request_sent',
] as const
type Action = typeof events[number]
type Args = [Exclude<Action, 'cv_download_click'>] | ['cv_download_click', 'fr' | 'en']

export function createCounter(site: string) {
  const configured = /^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/.test(site)
  let consent = false
  let countedPage = false
  const send = async (path: string, event: boolean) => {
    try {
      // Only fixed path, event flag and no-session flag. No remote script.
      const params = new URLSearchParams({ p: path, ns: 'true' })
      if (event) params.set('e', 'true')
      await fetch('https://' + site + '.goatcounter.com/count?' + params, {
        mode: 'cors', credentials: 'omit', cache: 'no-store', redirect: 'error',
        referrerPolicy: 'no-referrer', keepalive: true,
      })
    } catch { /* Optional, never interrupt navigation or retry. */ }
  }
  function track(...args: Args) {
    if (!configured || !consent || !events.includes(args[0])) return
    const [action, language] = args
    if (action === 'cv_download_click') {
      if (args.length === 2 && (language === 'fr' || language === 'en')) void send(action + '/' + language, true)
      return
    }
    if (args.length !== 1) return
    if (action === 'page_view') {
      if (countedPage) return
      countedPage = true
    }
    void send(action === 'page_view' ? '/page_view' : action, action !== 'page_view')
  }
  return {
    configured, track,
    choose(allow: boolean) {
      consent = allow === true
      if (consent) track('page_view')
    },
  }
}
export const counter = createCounter(counterSite)
export const track = counter.track
