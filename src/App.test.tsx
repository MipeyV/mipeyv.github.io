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

  it('only links approved professional destinations and has no dead CV link', () => {
    render(<App />)
    expect(screen.getAllByRole('link', { name: /Mon GitHub/ }).every(a => a.getAttribute('href') === links.github)).toBe(true)
    expect(screen.queryByRole('link', { name: /Télécharger le CV/ })).toBeNull()
    expect(screen.queryByRole('link', { name: 'LinkedIn' })).toBeNull()
  })

  it('keeps content sections aligned across languages', () => {
    for (const key of ['profile', 'projects', 'experience', 'education', 'skills'] as const) {
      expect(profile.fr[key].length).toBe(profile.en[key].length)
    }
  })
})
