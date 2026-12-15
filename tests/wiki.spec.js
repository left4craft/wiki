import { expect, test } from '@playwright/test'

test('guides, search and history share a single React app', async ({ page }) => {
  const documents = []
  const errors = []
  page.on('request', (request) => {
    if (request.resourceType() === 'document') documents.push(request.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  const header = await page.locator('header').elementHandle()
  await page.locator('.l4c-mode').first().click()
  await expect(page).toHaveURL(/\/gamemodes\/survival\/$/)
  await page.locator('article').getByRole('link', { name: 'Grief Prevention claims' }).click()
  await expect(page).toHaveTitle('Grief Prevention · Left4Craft Wiki')
  await page.getByRole('searchbox').fill('/whisper')
  await page.locator('#matches a').click()
  await expect(page).toHaveURL(/\/essentials\/#left4chat-commands$/)
  await expect(page.locator('#left4chat-commands')).toBeInViewport()
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://wiki.left4craft.org/essentials/',
  )
  await page.goBack()
  await expect(page.locator('h1')).toContainText('Grief Prevention')
  await page.goForward()
  await expect(page.locator('#left4chat-commands')).toBeInViewport()
  await page.locator('header').getByRole('link', { name: 'Wiki' }).click()
  await expect(page).toHaveTitle('Left4Craft Wiki')
  expect(await header.evaluate((node) => node.isConnected)).toBe(true)
  expect(documents).toHaveLength(1)
  expect(errors).toEqual([])
})

test('mobile navigation and in-page links', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/welcome/')
  await page.getByRole('button', { name: 'Menu' }).click()
  await expect(page.locator('header a[href="https://www.left4craft.org/shop"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Guides' }).click()
  await page.locator('#groups').getByText('Old worlds').click()
  await page.getByRole('button', { name: 'On this page' }).click()
  await page.locator('#headings a').first().click()
  await expect(page.locator('#downloads')).toBeInViewport()
  expect(await page.locator('.l4c-table').evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('direct links work before JavaScript loads', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  await page.goto('/rules/#5b')
  await expect(page.locator('[id="5b"]')).toBeInViewport()
  await page.locator('#groups a[href="/welcome/"]').click()
  await expect(page.locator('h1')).toContainText('Welcome to Left4Craft')
  await page.locator('summary').first().click()
  await expect(page.locator('details[open]')).toHaveCount(1)
  await page.close()
})
