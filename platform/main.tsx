import { useEffect, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Portfolio from '../src/Portfolio'
import { initialLanguage, profile, type Language } from '../src/profile'
import { Chat } from './Chat'
import { Matching } from './Matching'
import '../src/portfolio.css'
import './local.css'

function App() {
  const [language, setLanguage] = useState(initialLanguage)
  const [hash, setHash] = useState(location.hash)
  const fr = language === 'fr'
  const pages = fr
    ? ['Profil / CV', 'Assistant', 'Comparer une offre', 'Contact']
    : ['Profile / CV', 'Assistant', 'Compare a job', 'Contact']
  const routes = ['#top', '#assistant', '#matching', '#contact']
  const page = Math.max(0, routes.indexOf(hash))
  useEffect(() => {
    const update = () => setHash(location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useLayoutEffect(() => {
    if (hash === '#top' || !hash) window.scrollTo({ top: 0, behavior: 'instant' })
    const target = document.getElementById(hash.slice(1))
    if (target && hash !== '#main') {
      target.scrollIntoView({ behavior: 'instant' })
      target.focus({ preventScroll: true })
    }
  }, [hash])
  function change(lang: Language) {
    // Use P4.0's existing language switch even when storage is disabled.
    document.querySelector<HTMLButtonElement>('.public .language button[lang="' + lang + '"]')?.click()
    setLanguage(lang)
  }
  return (
    <>
      <a className="skip" href={page === 1 ? '#assistant' : page === 2 ? '#matching' : '#main'}>
        {profile[language].skip}
      </a>
      <header className="local">
        <div className="shell header-inner">
          <a className="wordmark" href="#top" aria-label="Mickaël VO">
            MV<span>.</span>
          </a>
          <nav aria-label={fr ? 'Navigation principale' : 'Main navigation'}>
            {routes.map((path, i) => (
              <a key={path} href={path} aria-current={page === i ? 'page' : undefined}>
                {pages[i]}
              </a>
            ))}
          </nav>
          <div className="language" role="group" aria-label={fr ? 'Langue' : 'Language'}>
            {(['fr', 'en'] as const).map((lang) => (
              <button key={lang} lang={lang} aria-pressed={lang === language} onClick={() => change(lang)}>
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className="public" hidden={page === 1 || page === 2}>
        <Portfolio />
      </div>
      <main className="workspace shell" hidden={page !== 1} id="assistant" tabIndex={-1}>
        <Chat language={language} />
      </main>
      <main className="workspace shell" hidden={page !== 2} id="matching" tabIndex={-1}>
        <Matching language={language} />
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
