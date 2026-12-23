import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const require = createRequire(resolve('platform/.runtime/test.cjs'))
const { chromium } = require('playwright')
const axe = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8')
const fixture = JSON.parse(await readFile('platform/cases.json', 'utf8')).pdf
const browser = await chromium.launch()
const base = 'http://127.0.0.1:8765'
const out = resolve('platform/.runtime/captures')
await mkdir(out, { recursive: true })

async function pdf(mode, text) {
  const sheet = await browser.newPage()
  await sheet.evaluate(
    ({ mode, text }) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1250
      canvas.height = 250
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 1250, 250)
      ctx.font = '48px sans-serif'
      ctx.fillStyle = 'black'
      ctx.fillText(text, 50, 100)
      if (mode !== 'scan') {
        const p = document.createElement('p')
        p.textContent = mode === 'mixed' ? 'SQL' : text
        if (mode === 'mixed') p.style.breakAfter = 'page'
        document.body.append(p)
      }
      if (mode !== 'native') {
        const img = new Image()
        img.width = 670
        img.src = canvas.toDataURL()
        document.body.append(img)
      }
    },
    { mode, text },
  )
  const result = await sheet.pdf()
  await sheet.close()
  return result
}

try {
  for (const lang of ['fr', 'en']) {
    const page = await browser.newPage({
      locale: lang,
      viewport: { width: 1440, height: 950 },
      reducedMotion: 'reduce',
    })
    const posts = [],
      external = [],
      errors = [],
      violations = []
    page.setDefaultTimeout(40000)
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('request', (r) => {
      if (!r.url().startsWith(base + '/')) external.push(r.url())
      if (r.method() === 'POST') posts.push(new URL(r.url()).pathname)
    })
    await page.goto(base, { waitUntil: 'networkidle' })
    await page.evaluate(axe)
    const capture = async (name) => {
      const audit = await page.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          })
        ).violations.map((v) => [v.id, v.nodes[0].target]),
      )
      if (audit.length) violations.push([name, audit])
      for (const width of [1440, 390, 320, 720]) {
        await page.setViewportSize({ width, height: width === 1440 ? 950 : 844 })
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
          ),
          name + ' overflow ' + width,
        )
        if (width === 1440 || width === 390)
          await page.screenshot({ path: out + '/' + [lang, name, width].join('-') + '.png', fullPage: true })
      }
      await page.setViewportSize({ width: 1440, height: 950 })
    }
    const nav = page.locator('header.local nav a')
    assert.equal(await nav.count(), 4)
    assert.equal(await page.locator('.more-grid details').count(), 4)
    const cv = await page.locator('a[download]').first().getAttribute('href')
    const doc = await page.request.get(new URL(cv, base).href)
    assert.equal(doc.headers()['content-type'], 'application/pdf')
    await capture('profile')
    await nav.nth(1).focus()
    await page.keyboard.press('Enter')
    await page.locator('.chat:visible').waitFor()
    await capture('chat')
    const delayed = async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      await route.abort().catch(() => {})
    }
    await page.route('**/api/chat', delayed)
    await page.locator('.suggest button').first().click()
    await page.locator('.composer .outline').click()
    await page.unroute('**/api/chat', delayed)
    assert.equal(await page.locator('.reply').count(), 0)
    await page.locator('.suggest button').first().click()
    await page.locator('.reply details summary').first().click()
    await capture('sources')
    await page.locator('.chat .plain').click()
    assert.equal(await page.locator('.reply').count(), 0)
    await nav.nth(2).click()
    const file = page.locator('#file')
    const area = page.locator('#offer')
    const fill = async (text) =>
      page.waitForFunction((t) => document.getElementById('offer').value.includes(t), text)
    await file.setInputFiles({ name: 'test.txt', mimeType: 'text/plain', buffer: Buffer.from('SQL') })
    await fill('SQL')
    for (const mode of fixture.modes) {
      const count = posts.length
      await area.fill('')
      await file.setInputFiles({
        name: mode + '.pdf',
        mimeType: 'application/pdf',
        buffer: await pdf(mode, fixture[lang]),
      })
      if (mode !== 'native') {
        await page.locator('.consent button').waitFor()
        assert.equal(posts.length, count)
        await page.locator('.consent button').click()
      }
      await fill('Python')
      const text = await area.inputValue()
      console.log(lang, mode, JSON.stringify(text))
      assert(text.includes(fixture[lang]))
      if (mode === 'mixed') assert(text.includes('SQL'))
      assert.deepEqual(posts.slice(count), mode === 'native' ? [] : ['/api/ocr'])
    }
    await area.fill(
      lang === 'fr'
        ? 'SQL avancé requis\nPython\nDocker\n3 ans d’expérience\nMachine learning'
        : 'Advanced SQL required\nPython\nDocker\n3 years of experience\nMachine learning',
    )
    await capture('import')
    const count = posts.length
    await page.locator('.intake .actions button').click()
    await capture('review')
    await page.locator('#matching .actions .primary').click()
    await page.locator('.result').first().waitFor()
    await capture('results')
    await page.evaluate(() => (document.documentElement.style.zoom = '200%'))
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    )
    await page.evaluate(() => (document.documentElement.style.zoom = ''))
    await page.locator('#matching .spread .primary').click()
    await capture('detail')
    assert.equal(posts.length, count)
    await page.locator('#matching .plain').first().click()
    await area.fill('Pyth0n')
    await page.locator('.intake summary').click()
    await page.locator('.intake details button').click()
    await page.locator('.row').first().waitFor()
    assert.equal(posts.at(-1), '/api/match')
    assert(!(await page.locator('.row input').first().isChecked()))
    await page.locator('.row select').first().selectOption('python')
    assert(await page.locator('.row input').first().isChecked())
    await nav.nth(3).click()
    await page.locator('#contact:visible').waitFor()
    await page.locator('header.local button[lang="' + (lang === 'fr' ? 'en' : 'fr') + '"]').click()
    await page.waitForFunction((lang) => document.documentElement.lang !== lang, lang)
    await page.reload({ waitUntil: 'networkidle' })
    assert.equal(await area.inputValue(), '')
    assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]), [
      ['portfolio-language'],
      [],
    ])
    console.log(lang, posts, JSON.stringify({ errors, external, violations }))
    assert.deepEqual([...errors, ...external, ...violations], [])
    await page.close()
  }
} finally {
  await browser.close()
}
