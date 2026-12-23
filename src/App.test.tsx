import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Portfolio from './Portfolio'
import LegacyApp from './App'
import { links, profile } from './profile'

beforeEach(() => localStorage.setItem('portfolio-language', 'fr'))
afterEach(cleanup)

describe('P1 portfolio', () => {
  it('renders the complete French navigation and corresponding sections', () => {
    const { container } = render(<Portfolio />)
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' })
    const { about, experience, projects, skills, contact } = profile.fr.nav
    for (const [id, label] of Object.entries({about, experience, projects, skills, more:'En savoir plus', contact})) {
      expect(within(nav).getByRole('link', { name: label }).getAttribute('href')).toBe('#' + id)
      expect(container.querySelector('#' + id)).not.toBeNull()
    }
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Mickaël VO')
  })

  it('switches the whole interface to English and persists the preference', async () => {
    render(<Portfolio />)
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Mickaël VO')
    expect(screen.getByText('Engineering student at Télécom Paris')).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'EN' }).getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('portfolio-language')).toBe('en')
  })

  it('renders English when the saved preference is English', () => {
    localStorage.setItem('portfolio-language', 'en')
    render(<Portfolio />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Mickaël VO')
    expect(screen.getByText('Engineering student at Télécom Paris')).toBeTruthy()
  })

  it('links approved professional destinations and the language-appropriate CV', async () => {
    render(<Portfolio />)
    expect(screen.getAllByRole('link', { name: /Mon GitHub/ }).every(a => a.getAttribute('href') === links.github)).toBe(true)
    expect(screen.getByRole('link', { name: 'LinkedIn' }).getAttribute('href')).toBe(links.linkedIn)
    expect(screen.getAllByRole('link', { name: profile.fr.cvLabel }).every(a => a.getAttribute('href') === links.cv.fr && a.hasAttribute('download'))).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getAllByRole('link', { name: profile.en.cvLabel }).every(a => a.getAttribute('href') === links.cv.en && a.hasAttribute('download'))).toBe(true)
    expect(screen.queryByRole('link', { name: profile.fr.cvLabel })).toBeNull()
  })

  it('links every public project in both languages', async () => {
    render(<Portfolio />)
    for (const project of profile.fr.projects) {
      expect(screen.getByRole('link', { name: profile.fr.projectLink + ' : ' + project.title }).getAttribute('href')).toBe(project.url)
    }
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    for (const project of profile.en.projects) {
      expect(screen.getByRole('link', { name: profile.en.projectLink + ' : ' + project.title }).getAttribute('href')).toBe(project.url)
    }
  })

  it('shows the progression from construction site work to site management in both languages', async () => {
    const { container } = render(<Portfolio />)
    const experienceTitles = () => Array.from(container.querySelectorAll('#experience .timeline:first-of-type article h3')).slice(0, 3).map(heading => heading.textContent)
    expect(experienceTitles()).toEqual([
      'Data Scientist / ML Engineer (alternance)',
      'Assistant conducteur de travaux (stage)',
      'Ouvrier du bâtiment (stage)',
    ])
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(experienceTitles()).toEqual([
      'Data Scientist / ML Engineer (apprenticeship)',
      'Assistant site manager (internship)',
      'Construction worker (internship)',
    ])
  })

  it('keeps content sections aligned across languages', () => {
    for (const key of ['profile', 'projects', 'experience', 'education', 'skills'] as const) {
      expect(profile.fr[key].length).toBe(profile.en[key].length)
    }
  })
})

describe('P2 opportunity intake', () => {
  it('keeps pasted text during language changes and clears it on request without saving it', async () => {
    render(<LegacyApp />)
    const textarea = screen.getByRole('textbox', { name: 'Texte de l’offre' })
    await userEvent.type(textarea, 'Recherche ML, Python')
    expect((textarea as HTMLTextAreaElement).value).toBe('Recherche ML, Python')
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    const english = screen.getByRole('textbox', { name: 'Job description' }) as HTMLTextAreaElement
    expect(english.value).toBe('Recherche ML, Python')
    expect(screen.getByRole('button', { name: 'Detect requirements' })).toBeTruthy()
    expect(Object.keys(localStorage)).toEqual(['portfolio-language'])
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(english.value).toBe('')
  })
})

describe('P4.0 public portfolio', () => {
  it.each(['fr','en'] as const)('opens four local cards, preserves privacy and follows navigation in %s', async language => {
    localStorage.setItem('portfolio-language',language)
    const { container } = render(<Portfolio />)
    const fr = language === 'fr'
    const user = userEvent.setup()
    const label = fr ? 'En savoir plus' : 'More about me'
    const nav = screen.getByRole('navigation')
    expect(within(nav).getByRole('link',{ name: label }).getAttribute('href')).toBe('#more')
    for (const link of within(nav).getAllByRole('link')) {
      expect(container.querySelector(link.getAttribute('href')!)).toBeTruthy()
    }
    const region = screen.getByRole('region',{ name: label })
    const summaries = Array.from(region.querySelectorAll('summary'))
    expect(summaries.map(item => item.querySelector('span')?.textContent)).toEqual(fr
      ? ['Technicité','Centres d’intérêt','Aspirations','Philosophie']
      : ['Technical approach','Interests','Aspirations','Philosophy'])
    for (const summary of summaries) {
      const card = summary.closest('details')!
      expect(card.open).toBe(false)
      await user.click(summary)
      expect(card.open).toBe(true)
      expect(card.querySelectorAll('dd').length).toBeGreaterThanOrEqual(3)
    }
    expect(region.querySelectorAll('details:nth-child(2) dt')).toHaveLength(4)
    expect(region.textContent).toMatch(fr ? /Allemagne.*Grèce en 2022.*Italie en 2023.*Vietnam, Laos et Thaïlande en 2025.*France en 2026/ : /Germany.*Greece in 2022.*Italy in 2023.*Vietnam, Laos and Thailand in 2025.*France in 2026/)
    expect(region.textContent).toMatch(/Deux Alpes.*La Plagne/)
    expect(region.textContent).toContain(fr ? 'avec l’aide de l’IA' : 'with AI assistance')
    expect(region.textContent).not.toContain('%')
    expect(container.textContent).not.toMatch(/handicap|compagne|impairment|partner|explorer mon profil|explore my profile|matching|GoatCounter|Form\.taxi/i)
    expect(container.querySelector('img,form,iframe,dialog,script,input,textarea,#opportunities,#explore-profile,.audience')).toBeNull()
    await user.click(screen.getByRole('button',{name:fr?'EN':'FR'}))
    expect(region.querySelectorAll('details[open]')).toHaveLength(4)
    expect(region.textContent).toContain(fr ? 'Travel and discovery' : 'Voyages et découvertes')
  })

  it.each([['explore-profile','more'],['opportunities','skills'],['personal-skills-matrix','skills']])('moves #%s to a visible section', (old, target) => {
    window.history.replaceState(null,'','#'+old)
    try {
      render(<Portfolio />)
      expect(window.location.hash).toBe('#'+target)
      expect(document.activeElement?.id).toBe(target)
    } finally { window.history.replaceState(null,'','/') }
  })
})
