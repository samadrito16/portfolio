import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const routes = ['/', ...['justspeak', 'extratouch', 'codewise', 'iconnect'].map(p => '/projects/' + p + '/')]

test('pages, navigation, image loading and accessibility', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  for (const path of routes) {
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('navigation', {name:'Main'}).getByRole('link', {name:'Projects', exact:true})).toHaveCount(0)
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
      expect([...routes, '/blogs/']).toContain(link.pathname)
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

test('homepage navigation and email', async ({page}) => {
  await page.goto('/')
  await page.getByText('Explore products').click()
  await expect(page).toHaveURL('/#featured')
  await expect(page.locator('.project')).toHaveCount(2)
  await expect(page.locator('.project').nth(0)).toContainText('ExtraTouch')
  await expect(page.locator('.project').nth(1)).toContainText('Codewise')
  await expect(page.locator('.project .platform, .project .icon-up-right')).toHaveCount(0)
  await expect(page.locator('.project').first()).toHaveCSS('border-top-width','0px')
  await expect(page.locator('.actions .text-link .icon-up-right')).toHaveCount(0)
  await expect(page.locator('.views')).toHaveCount(0)
  await page.locator('.project').first().click()
  await expect(page).toHaveURL(routes[2])
  await expect(page.locator('.subnav')).toHaveCount(0)
  await expect(page.locator('header .back')).toHaveText('Return')
  const sectionBorders = await page.locator('.chapter, .engineering, .next')
    .evaluateAll(elements => elements.map(element => getComputedStyle(element).borderTopWidth))
  expect(sectionBorders.every(width => width === '0px')).toBe(true)
  await expect(page.locator('.story-list .story-beat').first()).toHaveCSS('border-bottom-width','0px')
  const headingSizes = await page.locator('.chapter h2, .engineering h2, .next h2')
    .evaluateAll(elements => elements.map(element => parseFloat(getComputedStyle(element).fontSize)))
  expect(headingSizes.every(size => size >= 30)).toBe(true)
  await page.locator('header .back').click()
  await expect(page).toHaveURL('/')
  await expect(page.locator('.project')).toHaveCount(2)
  await page.getByText('Get in touch').first().click()
  await expect(page.locator('.email a')).toHaveAttribute('href','mailto:contact.samadrito@gmail.com')
  await expect(page.locator('.email a')).toBeInViewport()
})

test('hero and first featured product fit compact viewports', async ({page}) => {
  await page.setViewportSize({width:1366,height:768})
  await page.goto('/')
  const laptopHeroHeight = await page.locator('.intro').evaluate(element => element.getBoundingClientRect().height)
  const visibleSlideRatio = await page.locator('.slide:not([hidden])').evaluate(element => {
    const rect = element.getBoundingClientRect()
    return Math.max(0, Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top)) / rect.height
  })
  expect(laptopHeroHeight).toBeLessThan(360)
  expect(visibleSlideRatio).toBeGreaterThanOrEqual(0.6)

  for (const viewport of [{width:390,height:844},{width:320,height:740}]) {
    await page.setViewportSize(viewport)
    const {heroHeight, sculptureWidth, introWidth} = await page.locator('.intro').evaluate(element => ({
      heroHeight: element.getBoundingClientRect().height,
      introWidth: element.getBoundingClientRect().width,
      sculptureWidth: element.querySelector('.sculpture')!.getBoundingClientRect().width,
    }))
    expect(heroHeight).toBeLessThan(500)
    expect(sculptureWidth).toBeLessThan(introWidth * 0.8)
  }
})

test('social profiles sit below the email with only back to top in the footer row',async({page})=>{
  await page.goto('/')
  for(const href of ['https://github.com/samadrito16','https://x.com/SamadritoGhosh','https://www.linkedin.com/in/samadrito/','https://www.instagram.com/samadrito16/']){
    await expect(page.locator('.contact-details .socials a[href="'+href+'"]')).toHaveCount(1)
  }
  const [emailBox,socialsBox]=await Promise.all([
    page.locator('.contact-details .email').boundingBox(),
    page.locator('.contact-details .socials').boundingBox(),
  ])
  expect(emailBox).not.toBeNull()
  expect(socialsBox).not.toBeNull()
  expect(socialsBox!.y).toBeGreaterThanOrEqual(emailBox!.y+emailBox!.height)
  await expect(page.locator('.baseline .socials')).toHaveCount(0)
  await expect(page.locator('.baseline a')).toHaveText('Back to top')
  await expect(page.locator('#about .socials')).toHaveCount(0)
  await expect(page.locator('#about')).toContainText('Adamas University')
  await expect(page.locator('#about')).toContainText('TypeScript')
  await expect(page.locator('#about a[href="#contact"]')).toHaveCount(1)
  const metadata = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
  expect(metadata.mainEntity.alumniOf.name).toBe('Adamas University')
})

test('featured products and project list do not repeat projects', async ({page}) => {
  await page.goto('/')
  await expect(page.locator('#featured .slide')).toHaveCount(2)
  await expect(page.getByRole('tab', {name:'iConnect'})).toHaveCount(1)
  await expect(page.getByRole('tab', {name:'JustSpeak'})).toHaveCount(1)
  await expect(page.getByRole('tab', {name:'Codewise'})).toHaveCount(0)
  await expect(page.locator('.project')).toHaveCount(2)
})

test('the artwork, projects and notes remain available without scripts', async ({ browser, baseURL, viewport }) => {
  const page = await browser.newPage({javaScriptEnabled: false, baseURL, viewport, colorScheme:'dark'})
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('background-color','rgb(27, 27, 26)')
  await expect(page.locator('.still')).toBeVisible()
  await expect(page.locator('.motion-setting')).toHaveCount(0)
  await expect(page.locator('.views')).toHaveCount(0)
  await expect(page.locator('.project:visible')).toHaveCount(2)
  await expect(page.locator('.slide:visible .film-art')).toBeVisible()
  await expect(page.locator('.switches')).toBeHidden()
  for (const path of routes.slice(1)) {
    await page.goto(path)
    await expect(page.locator('.film-art')).toBeVisible()
    await expect(page.locator('#engineering')).toBeVisible()
    await expect(page.locator('#demo')).toBeHidden()
    await expect(page.locator('button:visible')).toHaveCount(0)
    await expect(page.locator('.download')).toHaveCount(0)
  }
  await page.close()
})
