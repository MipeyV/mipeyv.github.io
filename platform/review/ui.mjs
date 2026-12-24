// Timings start at submission and end after the first frame displaying the result.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
const { chromium } = createRequire(resolve('platform/.runtime/test.cjs'))('playwright')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ locale: 'fr', reducedMotion: 'reduce' })
  page.setDefaultTimeout(40000)
  await page.goto('http://127.0.0.1:8765/#assistant', { waitUntil: 'networkidle' })
  const frame = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))))
  const start = performance.now()
  await page.locator('.suggest button').first().click()
  await page.locator('.reply details').first().waitFor()
  await frame()
  const chat = performance.now() - start
  await page.locator('.local nav a').nth(2).click()
  await page.locator('#offer').fill('Pyth0n\nSQL')
  await page.locator('.intake summary').click()
  const t = performance.now()
  await page.locator('.intake details button').click()
  await page.locator('.row').first().waitFor()
  await page.locator('#matching .actions .primary').click()
  await page.locator('.result').first().waitFor()
  await frame()
  console.log(JSON.stringify({ chat_ms: Math.round(chat), offer_ms: Math.round(performance.now() - t) }))
} finally {
  await browser.close()
}
