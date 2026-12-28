import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const routes = ['/', ...['justspeak', 'extratouch', 'codewise', 'iconnect'].map(p => '/projects/' + p + '/')]

test('pages, navigation, image loading and accessibility', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  for (const path of routes) {
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await expect(page.locator('h1')).toHaveCount(1)
    const metadata = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
    expect(metadata['@type']).toBe(path==='/'?'ProfilePage':'SoftwareSourceCode')
    await page.evaluate(async () => {
      await document.fonts.ready
      // Include off-screen gallery images and hidden slides in the image check.
      await Promise.all([...document.images].map(img => {
        img.loading = 'eager'
        return img.decode()
      }))
    })
    const links = await page.evaluate(() => Array.from(document.links, a => a.href))
    for (const href of links) {
      const link = new URL(href)
      if (link.origin !== new URL(page.url()).origin) continue
      expect(routes).toContain(link.pathname)
      if (link.pathname === path && link.hash) await expect(page.locator(link.hash)).toHaveCount(1)
    }
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({colorScheme})
      const {violations} = await new AxeBuilder({page})
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      expect.soft(violations.map(v => [path, colorScheme, v.id, v.nodes.map(n => n.target)])).toEqual([])
    }
    const size = page.viewportSize()!
    for (const width of [320, 390, 768, 990, 1280, 1920]) {
      await page.setViewportSize({width, height: 850})
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width)
    }
    await page.setViewportSize(size)
  }
  expect(errors).toEqual([])
})

test('animation, project views, navigation and email', async ({page}) => {
  await page.goto('/')
  await page.getByRole('button', {name: 'Play animation'}).click()
  await page.getByRole('button', {name: 'Pause animation'}).click()
  await page.getByText('Explore products').click()
  await expect(page).toHaveURL('/#featured')
  await page.getByRole('link',{name:'Projects',exact:true}).click()
  await expect(page).toHaveURL('/#projects')
  await page.getByRole('button', {name: 'List view'}).click()
  await page.locator('.project').first().click()
  await expect(page).toHaveURL(routes[1])
  await page.getByText('All projects').click()
  await expect(page.locator('.projects')).toHaveAttribute('data-layout', 'list')
  await page.getByRole('button', {name: 'Grid view'}).click()
  await expect(page.locator('.projects')).toHaveAttribute('data-layout', 'grid')
  await page.getByText('Get in touch').first().click()
  await expect(page.locator('.email a')).toHaveAttribute('href','mailto:contact.samadrito@gmail.com')
  await expect(page.locator('.email a')).toBeInViewport()
})

test('speech samples and both scripts', async ({page}) => {
  await page.goto(routes[1])
  for (const [name, text, latin] of [['Hinglish', 'आज', 'Aaj ki'],['Benglish', 'আজকের', 'Aajker']]) {
    await page.getByRole('button',{name,exact:true}).click()
    await page.getByText('Native script', {exact:true}).click()
    await expect(page.locator('.output')).toContainText(text)
    await page.getByText('Latin letters', {exact:true}).click()
    await expect(page.locator('.output')).toContainText(latin)
  }
  await page.getByRole('button',{name:'English',exact:true}).click()
  await expect(page.locator('.path')).toContainText('Parakeet')
})

test('trackpad drawing and example playback', async ({page}) => {
  await page.goto(routes[2])
  const pad = page.locator('.pad')
  await pad.scrollIntoViewIfNeeded()
  const box = (await pad.boundingBox())!
  const move = (x: number,y: number) => page.mouse.move(box.x+box.width*x/500, box.y+box.height*y/240, {steps: 7})
  await move(90,108)
  await page.mouse.down()
  await move(208,207)
  await move(410,37)
  await page.mouse.up()
  await expect(page.locator('#score')).toContainText('Gesture matched')
  await page.getByText('Clear', {exact:true}).click()
  await expect(page.locator('#score')).toContainText('Draw from')
  for (const name of ['Zigzag','Triangle']) {
    await page.getByText(name, {exact:true}).click()
    await page.getByText('Show example').click()
    await expect(page.locator('#score')).toContainText('Gesture matched')
  }
})

test('all binary search targets', async ({page}) => {
  await page.goto(routes[3])
  const step = page.getByText('Next step')
  for (const value of await page.locator('option').allTextContents()) {
    await page.locator('select').selectOption(value)
    for (let i=0; i<4 && await step.isEnabled(); i++) await step.click()
    await expect(page.locator('.match')).toHaveText(value)
    await page.getByText('Reset', {exact:true}).click()
  }
})

test('call diagram and next project', async ({page}) => {
  await page.goto(routes[4])
  await page.getByText('Chat & files').click()
  await expect(page.locator('.mesh')).toBeVisible()
  await page.getByText('Signaling', {exact:true}).click()
  await expect(page.locator('.network strong')).toHaveText('Firebase')
  await page.getByText('Video', {exact:true}).click()
  await expect(page.locator('.network strong')).toHaveText('Cloudflare SFU')
  await page.locator('.next').click()
  await expect(page).toHaveURL(routes[1])
})

test('the artwork, projects and notes remain available without scripts', async ({ browser, baseURL, viewport }) => {
  const page = await browser.newPage({javaScriptEnabled: false, baseURL, viewport, colorScheme:'dark'})
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('background-color','rgb(27, 27, 26)')
  await expect(page.locator('.still')).toBeVisible()
  await expect(page.locator('.motion')).toBeHidden()
  await expect(page.locator('.views')).toBeHidden()
  await expect(page.locator('.project:visible')).toHaveCount(4)
  await expect(page.locator('.slide:visible .film-art')).toBeVisible()
  await expect(page.locator('.switches')).toBeHidden()
  for (const path of routes.slice(1)) {
    await page.goto(path)
    await expect(page.locator('.film-art')).toBeVisible()
    await expect(page.locator('#engineering')).toBeVisible()
    await expect(page.locator('#demo')).toBeHidden()
    await expect(page.locator('button:visible')).toHaveCount(0)
    await expect(page.locator('.download a')).toBeVisible()
  }
  await page.close()
})
