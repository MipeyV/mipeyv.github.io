import { useEffect, useState } from 'react'
import { initialLanguage, links, profile } from './profile'
import { More, moreLabel } from './More'

const sections = ['about', 'experience', 'projects', 'skills', 'more', 'contact'] as const
const formerLinks = new Map([
  ['#explore-profile', '#more'],
  ['#opportunities', '#skills'],
  ['#personal-skills-matrix', '#skills'],
  ['#matching-title', '#skills'],
  ['#matching-results-title', '#skills'],
  ['#assistant-title', '#more'],
  ['#assistant-question', '#more'],
  ['#privacy', '#contact'],
])

function followBookmark() {
  const target = formerLinks.get(location.hash)
  if (target) history.replaceState(history.state, '', target)
  const section = document.getElementById(location.hash.slice(1))
  section?.scrollIntoView?.()
  if (target) section?.focus({ preventScroll: true })
}

export default function Portfolio() {
  const [language, setLanguage] = useState(initialLanguage)
  const fr = language === 'fr'
  const copy = profile[language]
  const cv = links.cv[language]

  useEffect(() => {
    followBookmark()
    window.addEventListener('hashchange', followBookmark)
    return () => window.removeEventListener('hashchange', followBookmark)
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
    document.title = fr ? 'Mickaël VO — Portfolio professionnel' : 'Mickaël VO — Professional portfolio'
    document.querySelector('meta[name="description"]')?.setAttribute('content', copy.introduction)
    try { localStorage.setItem('portfolio-language', language) } catch { /* Optional preference. */ }
  }, [language, fr, copy.introduction])

  const download = cv && <a className="btn outline" href={cv} download>{copy.cvLabel} <span aria-hidden="true">↓</span></a>
  return (
    <>
      <a className="skip" href="#main">{copy.skip}</a>
      <header id="top">
        <div className="shell header-inner">
          <a className="wordmark" href="#top" aria-label="Mickaël VO">MV<span>.</span></a>
          <nav aria-label={fr ? 'Navigation principale' : 'Main navigation'}>
            {sections.map(id => <a key={id} href={'#' + id}>{id === 'more' ? moreLabel[language] : copy.nav[id]}</a>)}
          </nav>
          <div className="language" role="group" aria-label={fr ? 'Langue' : 'Language'}>
            {(['fr', 'en'] as const).map(lang => (
              <button key={lang} type="button" lang={lang} aria-pressed={language === lang} onClick={() => setLanguage(lang)}>
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
      <main id="main">
        <section className="hero shell" id="about">
          <div>
            <p className="eyebrow">{fr ? 'Élève-ingénieur à Télécom Paris' : 'Engineering student at Télécom Paris'}</p>
            <h1>Mickaël VO</h1>
            <p className="lead">{fr
              ? 'Du génie civil aux mathématiques appliquées, j’aime comprendre comment les systèmes fonctionnent. En alternance chez Direct Assurance, je travaille sur la conception et la mise en production de modèles prédictifs.'
              : 'From civil engineering to applied mathematics, I’ve always wanted to understand how systems work. In my apprenticeship at Direct Assurance, I work on building and deploying predictive models.'}</p>
            <div className="actions">
              <a className="btn primary" href="#experience">{copy.explore} <span aria-hidden="true">↓</span></a>
              {download}
            </div>
          </div>
          <aside className="profile-card" aria-label={copy.profileLabel}>
            <p className="card-kicker">{copy.profileLabel}</p>
            <dl>{copy.profile.map(item => (
              <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>
            ))}</dl>
          </aside>
        </section>

        <section className="band" id="experience">
          <div className="shell section">
            <p className="section-label">{copy.nav.experience}</p>
            <div className="experience-grid">
              {(['experience', 'education'] as const).map(group => (
                <div key={group}>
                  <h2>{group === 'experience' ? copy.experienceTitle : copy.educationTitle}</h2>
                  <div className="timeline">{copy[group].map(entry => (
                    <article key={entry.id} id={entry.id}>
                      <p className="entry-date">{entry.date}</p>
                      <h3>{entry.title}</h3>
                      <p className="organization">{entry.organization}</p>
                      <p>{entry.description}</p>
                    </article>
                  ))}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="shell section" id="projects">
          <h2>{copy.nav.projects}</h2>
          <div className="project-grid">
            {copy.projects.map(project => (
              <article className="project-card project-content" key={project.id} id={project.id}>
                <p className="entry-date">{project.category}</p>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <ul className="tags">{project.tools.map(tool => <li key={tool}>{tool}</li>)}</ul>
                <a className="project-link" href={project.url} aria-label={copy.projectLink + ' : ' + project.title}>{copy.projectLink} <span aria-hidden="true">↗</span></a>
              </article>
            ))}
          </div>
        </section>

        <section className="shell section" id="skills" tabIndex={-1}>
          <div className="section-head"><h2>{copy.nav.skills}</h2><p>{copy.skillsIntro}</p></div>
          <div className="skill-grid">{copy.skills.map(skill => (
            <article key={skill.title} className="skill-card">
              <h3>{skill.title}</h3>
              <ul className="tags">{skill.items.map(item => <li key={item}>{item}</li>)}</ul>
            </article>
          ))}</div>
        </section>

        <More language={language}/>

        <section className="contact" id="contact" tabIndex={-1}>
          <div className="shell split">
            <div><p className="section-label">{copy.nav.contact}</p><h2>{copy.contactTitle}</h2></div>
            <div><p>{copy.contactText}</p><div className="actions">
              {links.linkedIn && <a className="btn primary" href={links.linkedIn}>{copy.linkedInLabel} <span aria-hidden="true">↗</span></a>}
              <a className="btn outline" href={links.github}>{copy.github} <span aria-hidden="true">↗</span></a>
              {download}
            </div></div>
          </div>
        </section>
      </main>
      <footer className="shell footer">
        <span>{copy.footer}</span>
        <span>{fr ? 'Seul le choix de langue est enregistré sur cet appareil.' : 'Only your language preference is saved on this device.'}</span>
        <a href="#top">{fr ? 'Retour en haut ↑' : 'Back to top ↑'}</a>
      </footer>
    </>
  )
}
