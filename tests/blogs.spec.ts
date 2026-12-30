import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('the main navigation opens the blog and filters the archive', async ({page}) => {
  await page.goto('/')
  const main = page.getByRole('navigation', {name: 'Main'})
  await expect(main.getByText('About')).toHaveCount(0)
  await main.getByText('Blogs').click()
  await expect(page).toHaveURL('/blogs/')
  const articles = page.locator('.story')
  const total = await articles.count()
  if (!total) {
    await expect(page.getByText('My first article is on the way.')).toBeVisible()
    return
  }
  const topic = await articles.first().getAttribute('data-topic')
  await page.getByRole('group').getByText(topic!, {exact:true}).click()
  const visible = page.locator('.story:visible')
  expect(await visible.count()).toBeGreaterThan(0)
  for (const item of await visible.all()) await expect(item).toHaveAttribute('data-topic',topic!)
  await page.getByRole('button', {name:'Search articles'}).click()
  const search = page.getByRole('searchbox')
  await search.fill('xyz-nonexistent-title-934681')
  await expect(visible).toHaveCount(0)
  await page.getByRole('button', {name: 'Clear filters'}).click()
  await expect(visible).toHaveCount(total)
  await page.getByRole('button', {name:'Search articles'}).click()
  await search.fill(await articles.first().locator('h2').innerText())
  await expect(visible.first()).toBeVisible()
  await search.press('Escape')
  await expect(search).toBeHidden()
  await articles.first().click()
  await expect(page.locator('article h1')).toBeVisible()
  await page.locator('.afterword a').first().click()
  await expect(page).toHaveURL('/blogs/')
})

test('articles have valid section links and readable layouts in both themes', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/blogs/')
  const posts = await page.locator('.story').evaluateAll(links => links.map(a => a.getAttribute('href')!))
  for (const url of ['/blogs/', ...posts]) {
    await page.goto(url)
    const json = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
    expect(json['@type']).toBe(url === '/blogs/' ? 'Blog' : 'BlogPosting')
    for (const link of await page.locator('.contents a').all()) {
      expect(await link.evaluate(a => !!document.getElementById(decodeURIComponent(a.getAttribute('href')!.slice(1))))).toBeTruthy()
    }
    for (const width of [320,390,768,1024,1440]) {
      await page.setViewportSize({width,height:820})
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth),url).toBe(width)
    }
    for (const colorScheme of ['light','dark'] as const) {
      await page.emulateMedia({colorScheme})
      const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
      expect.soft(violations.map(v => [url,colorScheme,v.id,v.nodes.map(n=>n.target)])).toEqual([])
    }
  }
  expect(errors).toEqual([])
})

test('no script is required to browse or read', async ({browser, baseURL}) => {
  const page = await browser.newPage({javaScriptEnabled: false, baseURL})
  await page.goto('/blogs/')
  await expect(page.locator('.tools')).toBeHidden()
  const first = page.locator('.story').first()
  if (await first.count()) {
    await first.click()
    await expect(page.locator('article .prose')).toBeVisible()
    await expect(page.locator('.share')).toBeHidden()
  }
  await page.close()
})

test('the editor loads with sign-in separate from the public blog', async ({page}) => {
  await page.goto('/admin/')
  await expect(page.getByText(/Sign in using access token/i)).toBeVisible()
})

test('readers can change and keep their blog layout', async ({page}) => {
  await page.goto('/blogs/')
  const layout = page.getByRole('combobox', {name: 'Layout'})
  for (const design of ['anthropic', 'microsoft', 'perplexity', 'openai']) {
    await layout.selectOption(design)
    await expect(page.locator('html')).toHaveAttribute('data-design', design)
  }
  await layout.selectOption('anthropic')
  await page.reload()
  await expect(layout).toHaveValue('anthropic')

  const firstPost = page.locator('.story').first()
  if (await firstPost.count()) {
    await firstPost.click()
    await expect(layout).toHaveValue('anthropic')
    await layout.selectOption('perplexity')
    await page.getByRole('link', {name: 'All posts', exact: true}).click()
    await expect(layout).toHaveValue('perplexity')
  }

  await page.goto('/blogs/?design=microsoft')
  await expect(layout).toHaveValue('microsoft')
  await layout.selectOption('openai')
  await expect(page).toHaveURL('/blogs/?design=openai')
  await page.goto('/')
  await expect(layout).toHaveCount(0)
})
