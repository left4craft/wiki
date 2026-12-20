import { expect, test } from '@playwright/test'

test('images and their links cannot be dragged after navigation', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.l4c-mode').first()).toHaveAttribute('draggable', 'false')
  await page.locator('#groups a[href="/rules/"]').click()
  await expect(page).toHaveURL(/\/rules\/$/)
  await expect(page.locator('.l4c-brand img')).toHaveAttribute('draggable', 'false')
  const results = await page.evaluate(() => {
    const article = document.querySelector('article')
    const link = article.appendChild(document.createElement('a'))
    link.href = '/'
    const image = link.appendChild(new Image())
    const canDrag = (node) => node.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }))
    return [image, link, document.querySelector('.l4c-brand'), document.querySelector('.l4c-button')].map(canDrag)
  })
  expect(results).toEqual([false, false, false, true])
})

test('the error page stays out of search and its links open indexable guides', async ({ page }) => {
  await page.goto('/404.html')
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
  await page.locator('article a[href="/"]').click()
  await expect(page).toHaveTitle('Left4Craft Wiki')
  await expect(page.locator('meta[name=robots]')).toHaveCount(0)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://wiki.left4craft.org/')
})

test('the rules emoji stays inline at the surrounding text size', async ({ page }) => {
  await page.goto('/rules/', { waitUntil: 'domcontentloaded' })
  const paragraph = page.locator('article p').filter({ hasText: '😉' })
  await expect(paragraph).toBeVisible()
  await expect(paragraph.locator('img')).toHaveCount(0)
  for (const width of [1280, 380, 375]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

test('guides, search and history share a single React app', async ({ page }) => {
  const documents = []
  const errors = []
  page.on('request', (request) => {
    if (request.resourceType() === 'document') documents.push(request.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  const schema = page.locator('script[type="application/ld+json"]')
  const metadata = async () => JSON.parse(await schema.textContent())
  expect((await metadata())['@type']).toBe('Organization')
  const header = await page.locator('header').elementHandle()
  await page.locator('.l4c-mode').first().click()
  await expect(page).toHaveURL(/\/gamemodes\/survival\/$/)
  await page.locator('article').getByRole('link', { name: 'GriefPrevention commands and land claims' }).click()
  await expect(page).toHaveTitle('GriefPrevention commands and land claims · Left4Craft Wiki')
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
  const guide = await metadata()
  expect(guide).toMatchObject({
    '@type': 'Article',
    mainEntityOfPage: 'https://wiki.left4craft.org/claims/',
    datePublished: '2020-10-01',
  })
  const updated = page.locator('article time')
  expect(guide.dateModified).toBe((await updated.count()) ? await updated.getAttribute('datetime') : undefined)
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /golden shovel/)
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', await page.title())
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', /golden shovel/)
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://wiki.left4craft.org/claims/')
  await page.getByRole('searchbox').fill('/whisper')
  await page.locator('#matches a').click()
  await expect(page).toHaveURL(/\/essentials\/#left4chat-commands$/)
  expect((await metadata()).mainEntityOfPage).toBe('https://wiki.left4craft.org/essentials/')
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /Left4Chat/)
  await expect(page.locator('#left4chat-commands')).toBeInViewport()
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://wiki.left4craft.org/essentials/',
  )
  await page.goBack()
  await expect(page.locator('h1')).toContainText('How to claim land on Left4Craft')
  expect((await metadata()).mainEntityOfPage).toBe('https://wiki.left4craft.org/claims/')
  await page.goForward()
  await expect(page.locator('#left4chat-commands')).toBeInViewport()
  await page.locator('header').getByRole('link', { name: 'Wiki' }).click()
  await expect(page).toHaveTitle('Left4Craft Wiki')
  expect((await metadata())['@type']).toBe('Organization')
  await page.locator('#groups a[href="/rules/"]').click()
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website')
  await expect(schema).toHaveCount(0)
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
