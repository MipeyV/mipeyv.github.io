import { useEffect, useState } from 'react'
import { initialLanguage, links, profile } from './profile'
import type { Language } from './profile'
import { Contact } from './Contact'
import { contactEnabled } from './contact'
import { track } from './analytics'
import { AudienceChoice, Privacy } from './Privacy'
import OpportunityIntake from './OpportunityIntake'
import ProfileExplorer from './ProfileExplorer'

const sections = ['about', 'experience', 'projects', 'skills', 'explore-profile', 'opportunities', 'contact'] as const

export default function App() {
  const [language, setLanguage] = useState<Language>(initialLanguage)
  const copy = profile[language]
  const [contactOpen, setContactOpen] = useState(false)
  const openContact = contactEnabled ? () => {
    track('contact_click')
    setContactOpen(true)
  } : undefined

  useEffect(() => {
    document.documentElement.lang = language
    document.title = language === 'fr' ? 'Mickaël VO — Portfolio professionnel' : 'Mickaël VO — Professional portfolio'
    document.querySelector('meta[name="description"]')?.setAttribute('content', copy.introduction)
    try { localStorage.setItem('portfolio-language', language) } catch { /* Optional preference. */ }
  }, [language, copy.introduction])

  const cv = links.cv[language]
  return (
    <>
      <a className="skip" href="#main">{copy.skip}</a>
      <header className="header">
        <div className="shell header-inner">
          <a className="wordmark" href="#top" aria-label="Mickaël VO">MV<span>.</span></a>
          <nav aria-label={language === 'fr' ? 'Navigation principale' : 'Main navigation'}>
            {sections.map(id => <a key={id} href={'#' + id}>{id==='explore-profile'?(language==='fr'?'Explorer mon profil':'Explore my profile'):copy.nav[id]}</a>)}
          </nav>
          <div className="language" role="group" aria-label={language === 'fr' ? 'Langue' : 'Language'}>
            {(['fr', 'en'] as const).map(lang => (
              <button key={lang} type="button" lang={lang} aria-pressed={language === lang} onClick={() => setLanguage(lang)}>
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
      <AudienceChoice language={language}/>
      <main id="main">
        <section className="hero shell" id="top">
          <div className="hero-copy">
            <p className="eyebrow"><span className="status-dot" />{copy.eyebrow}</p>
            <h1>{copy.headline}</h1>
            <p className="lead">{copy.introduction}</p>
            <div className="actions">
              <a className="btn primary" href="#experience">{copy.explore} <span aria-hidden="true">↓</span></a>
              {cv && <a className="btn outline" href={cv} onClick={() => track('cv_download_click', language)} download={language === 'fr' ? 'Mickael_Vo_CV_Public_FR.pdf' : 'Mickael_Vo_CV_Public_EN.pdf'}>{copy.cvLabel}</a>}
              <a className="btn outline" href={links.github}>{copy.github} <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <aside className="profile-card" aria-label={copy.profileLabel}>
            <p className="card-kicker">{copy.profileLabel}</p>
            <dl>{copy.profile.map(item => (
              <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>
            ))}</dl>
          </aside>
        </section>

        <section className="about band" id="about">
          <div className="shell split">
            <div><p className="section-label">{copy.nav.about}</p><h2>{copy.aboutTitle}</h2></div>
            <p className="body-copy">{copy.about}</p>
          </div>
        </section>

        <section className="shell section" id="experience">
          <p className="section-label">{copy.nav.experience}</p>
          <div className="experience-grid">
            <div>
              <h2>{copy.experienceTitle}</h2>
              <div className="timeline">{copy.experience.map(entry => (
                <article key={entry.id} id={entry.id}>
                  <p className="entry-date">{entry.date}</p>
                  <h3>{entry.title}</h3>
                  <p className="organization">{entry.organization}</p>
                  <p>{entry.description}</p>
                </article>
              ))}</div>
            </div>
            <div>
              <h2>{copy.educationTitle}</h2>
              <div className="timeline">{copy.education.map(entry => (
                <article key={entry.id} id={entry.id}>
                  <p className="entry-date">{entry.date}</p>
                  <h3>{entry.title}</h3>
                  <p className="organization">{entry.organization}</p>
                  <p>{entry.description}</p>
                </article>
              ))}</div>
            </div>
          </div>
        </section>

        <section className="band projects" id="projects">
          <div className="shell section">
            <div className="section-head"><h2>{copy.nav.projects}</h2><p>{copy.projectsIntro}</p></div>
            <div className="project-grid">
              {copy.projects.map((project, index) => (
                <article className="project-card" key={project.id} id={project.id}>
                  <div className={'project-visual visual-' + index} aria-hidden="true">
                    <div className="project-pattern"><i /><i /><i /><i /><i /></div>
                  </div>
                  <div className="project-content">
                    <p className="entry-date">{project.category}</p>
                    <h3>{project.title}</h3>
                    <p>{project.description}</p>
                    <ul className="tags" aria-label={language === 'fr' ? 'Domaines' : 'Topics'}>{project.tools.map(tool => <li key={tool}>{tool}</li>)}</ul>
                    <a className="project-link" href={project.url} onClick={() => track('project_link_click')} aria-label={copy.projectLink + ' : ' + project.title}>{copy.projectLink} <span aria-hidden="true">↗</span></a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="shell section" id="skills">
          <div className="section-head"><h2>{copy.nav.skills}</h2><p>{copy.skillsIntro}</p></div>
          <div className="skill-grid">{copy.skills.map(skill => (
            <article key={skill.title} className="skill-card">
              <h3>{skill.title}</h3>
              <ul className="tags">{skill.items.map(item => <li key={item}>{item}</li>)}</ul>
            </article>
          ))}</div>
        </section>

        <ProfileExplorer language={language} openContact={openContact} />

        <OpportunityIntake language={language} />

        <section className="contact" id="contact">
          <div className="shell split">
            <div><p className="section-label">{copy.nav.contact}</p><h2>{copy.contactTitle}</h2></div>
            <div><p>{copy.contactText}</p><div className="actions">
              {openContact && <button className="btn primary" onClick={openContact}>{language==='fr'?'Me contacter':'Contact me'}</button>}
              <a className="btn primary" href={links.github}>{copy.github} <span aria-hidden="true">↗</span></a>
              {links.linkedIn && <a className="btn outline" href={links.linkedIn} onClick={() => track('contact_click')}>{copy.linkedInLabel} <span aria-hidden="true">↗</span></a>}
              {cv && <a className="btn outline" href={cv} onClick={() => track('cv_download_click', language)} download={language === 'fr' ? 'Mickael_Vo_CV_Public_FR.pdf' : 'Mickael_Vo_CV_Public_EN.pdf'}>{copy.cvLabel}</a>}
            </div></div>
          </div>
        </section>
        <Privacy language={language}/>
      </main>
      {contactOpen && <Contact language={language} close={()=>setContactOpen(false)}/>}
      <footer className="shell footer"><span>{copy.footer}</span><a href="#top">{language === 'fr' ? 'Retour en haut ↑' : 'Back to top ↑'}</a></footer>
    </>
  )
}
