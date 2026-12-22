import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { links, profile } from './profile'

beforeEach(() => localStorage.setItem('portfolio-language', 'fr'))
afterEach(cleanup)

describe('P1 portfolio', () => {
  it('renders the complete French navigation and corresponding sections', () => {
    const { container } = render(<App />)
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' })
    for (const [id, label] of Object.entries(profile.fr.nav)) {
      expect(within(nav).getByRole('link', { name: label }).getAttribute('href')).toBe('#' + id)
      expect(container.querySelector('#' + id)).not.toBeNull()
    }
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(profile.fr.headline)
  })

  it('switches the whole interface to English and persists the preference', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(profile.en.headline)
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'EN' }).getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.getItem('portfolio-language')).toBe('en')
  })

  it('renders English when the saved preference is English', () => {
    localStorage.setItem('portfolio-language', 'en')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(profile.en.headline)
  })

  it('links approved professional destinations and the language-appropriate CV', async () => {
    render(<App />)
    expect(screen.getAllByRole('link', { name: /Mon GitHub/ }).every(a => a.getAttribute('href') === links.github)).toBe(true)
    expect(screen.getByRole('link', { name: 'LinkedIn' }).getAttribute('href')).toBe(links.linkedIn)
    expect(screen.getAllByRole('link', { name: profile.fr.cvLabel }).every(a => a.getAttribute('href') === links.cv.fr && a.hasAttribute('download'))).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getAllByRole('link', { name: profile.en.cvLabel }).every(a => a.getAttribute('href') === links.cv.en && a.hasAttribute('download'))).toBe(true)
    expect(screen.queryByRole('link', { name: profile.fr.cvLabel })).toBeNull()
  })

  it('links every public project in both languages', async () => {
    render(<App />)
    for (const project of profile.fr.projects) {
      expect(screen.getByRole('link', { name: profile.fr.projectLink + ' : ' + project.title }).getAttribute('href')).toBe(project.url)
    }
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    for (const project of profile.en.projects) {
      expect(screen.getByRole('link', { name: profile.en.projectLink + ' : ' + project.title }).getAttribute('href')).toBe(project.url)
    }
  })

  it('shows the progression from construction site work to site management in both languages', async () => {
    const { container } = render(<App />)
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
    render(<App />)
    const textarea = screen.getByRole('textbox', { name: 'Texte de l’offre' })
    await userEvent.type(textarea, 'Recherche ML, Python')
    expect((textarea as HTMLTextAreaElement).value).toBe('Recherche ML, Python')
    await userEvent.click(screen.getByRole('button', { name: 'EN' }))
    const english = screen.getByRole('textbox', { name: 'Job description' }) as HTMLTextAreaElement
    expect(english.value).toBe('Recherche ML, Python')
    expect(screen.getByText('Explainable matching will be added in the next step. No score is calculated here.')).toBeTruthy()
    expect(Object.keys(localStorage)).toEqual(['portfolio-language'])
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(english.value).toBe('')
  })
})
