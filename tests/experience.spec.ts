import { test, expect } from '@playwright/test'

const graphite = 'rgb(27, 27, 26)'
const paper = 'rgb(250, 250, 249)'
const featured = ['iConnect', 'JustSpeak', 'Codewise']

test('appearance follows the system until changed and survives navigation', async ({ page }) => {
  await page.emulateMedia({colorScheme:'dark'})
  await page.goto('/')
  const toggle = page.getByRole('button',{name:'Change theme'})
  const background = (color: string) => expect(page.locator('html')).toHaveCSS('background-color',color)
  const choose = async (name:string) => {
    await toggle.click()
    await page.getByRole('button',{name,exact:true}).click()
    await expect(toggle).toHaveAttribute('aria-expanded','false')
    await expect(toggle).toBeFocused()
  }
  await background(graphite)
  await toggle.press('Enter')
  await expect(page.getByRole('button',{name:'System'})).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await choose('Light')
  await background(paper)
  await page.getByRole('link',{name:'Explore iConnect'}).click()
  await expect(page).toHaveURL('/projects/iconnect/')
  await background(paper)
  await page.emulateMedia({colorScheme:'light'})
  await choose('Dark')
  await page.reload()
  await background(graphite)
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  await choose('System')
  await background(paper)
  await page.emulateMedia({colorScheme:'dark'})
  await background(graphite)
  await toggle.click()
  await page.locator('h1').click()
  await expect(toggle).toHaveAttribute('aria-expanded','false')
})

test('manual carousel and explicit replay with reduced motion', async ({ page }) => {
  await page.goto('/#featured')
  const panel = page.locator('.slide:visible')
  const next = page.getByRole('button',{name:'Next product'})
  const prev = page.getByRole('button',{name:'Previous product'})
  for (const name of featured) {
    await expect(panel).toHaveAccessibleName(name)
    await expect(panel.locator('h3')).toHaveText(name)
    await expect(panel.locator('.demo-link')).toHaveAttribute('href','/projects/'+name.toLowerCase()+'/#demo')
    await expect(panel.getByRole('button',{name:'Replay '+name+' preview'})).toBeVisible()
    await expect(page.locator('[data-rolling]')).toHaveCount(0)
    await panel.locator('.film-toggle').click()
    await expect(panel.locator('[data-rolling]')).toHaveCount(1)
    await next.click()
  }
  await expect(panel).toHaveAccessibleName('iConnect')
  await prev.click()
  await expect(panel).toHaveAccessibleName('Codewise')
  await prev.press('ArrowLeft')
  await expect(panel).toHaveAccessibleName('JustSpeak')
  await next.press('ArrowRight')
  await expect(panel).toHaveAccessibleName('Codewise')
  await panel.locator('.demo-link').click()
  await expect(page).toHaveURL('/projects/codewise/#demo')
  await expect(page.locator('#demo')).toBeInViewport()
})

test('each film plays once, pauses and resumes, then waits for replay', async ({page}, info) => {
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/')
  const active = page.locator('.slide:visible .film-art')
  const control = page.locator('.slide:visible .film-toggle')
  const states = () => active.evaluate(el=>el.getAnimations({subtree:true}).map(a => a.playState))
  await expect(control).toHaveAccessibleName('Play iConnect preview')
  await expect.poll(states).toContain('paused')
  for (const name of featured) {
    await active.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}))
    await expect(control).toHaveAccessibleName('Pause '+name+' preview')
    await expect.poll(states).toContain('running')
    await control.click()
    await expect(control).toHaveAccessibleName('Resume '+name+' preview')
    await expect.poll(states).toContain('paused')
    await expect.poll(states).not.toContain('running')
    if (name === 'iConnect') {
      await page.evaluate(() => window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}))
      await expect(active).not.toBeInViewport()
      await active.scrollIntoViewIfNeeded()
      await expect.poll(states).not.toContain('running')
    }
    // Review a representative frame of each real animation, including staggered delays.
    await active.evaluate(el => {
      for (const anim of el.getAnimations({subtree:true})) anim.currentTime=2100
    })
    await active.screenshot({path: info.outputPath(name+'.png')})
    await control.click()
    await expect.poll(states).toContain('running')
    await expect(control).toHaveAccessibleName('Replay '+name+' preview',{timeout:7000})
    await expect(page.locator('[data-rolling]')).toHaveCount(0)
    await control.click()
    await expect.poll(states).toContain('running')
    await page.getByRole('button',{name:'Next product'}).click()
    await expect(page.locator('.slide[hidden] [data-rolling]')).toHaveCount(0)
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('[data-rolling]')).toHaveCount(0)
  await expect(control).toHaveAccessibleName('Replay iConnect preview')
})

test('only horizontal swipes change slides', async ({page}) => {
  await page.goto('/#featured')
  const section = page.locator('#featured')
  const swipe = async (x:number,y:number) => {
    await section.dispatchEvent('touchstart',{touches:[{identifier:1,clientX:210,clientY:240}]})
    await section.dispatchEvent('touchend',{changedTouches:[{identifier:1,clientX:x,clientY:y}]})
  }
  const active = section.locator('.slide:visible')
  await swipe(100,490)
  await expect(active).toHaveAccessibleName('iConnect')
  await swipe(63,247)
  await expect(active).toHaveAccessibleName('JustSpeak')
  await swipe(301,242)
  await expect(active).toHaveAccessibleName('iConnect')
})

test('product launches, source links and engineering notes', async ({page}) => {
  for (const name of [...featured,'ExtraTouch']) {
    const path = '/projects/'+name.toLowerCase()+'/'
    await page.goto(path)
    await expect(page.locator('h1')).toHaveText(name)
    const repo = await page.locator('.source').getAttribute('href')
    expect(repo?.toLowerCase()).toBe('https://github.com/samadrito16/'+name.toLowerCase())
    const action = page.locator('.download a')
    const url = await action.getAttribute('href')
    expect(url).toMatch(name==='JustSpeak'||name==='ExtraTouch'?/releases\/tag\/v[0-9.]+$/:/#(getting-started|run-locally)$/)
    await expect(page.locator('.headline a[target]')).toHaveAttribute('href',url!)
    await expect(page.locator('.headline .demo-jump')).toBeInViewport()
    await page.locator('.headline .demo-jump').click()
    await expect(page).toHaveURL(path+'#demo')
    await expect(page.locator('#demo')).toBeInViewport()
    const last = page.locator('.notes details').last()
    await last.locator('summary').click()
    await expect(last.locator('p')).toBeVisible()
  }
})

test('the trackpad preview and language selector respond to input',async ({page})=>{
  await page.goto('/projects/extratouch/')
  const response = page.locator('.response')
  await page.getByRole('button',{name:'Paste'}).click()
  await expect(response).toContainText('⌘ V')
  await page.getByRole('slider',{name:'Preview volume'}).press('ArrowUp')
  await expect(response).toHaveText('Volume 37%')
  await page.getByRole('slider',{name:'Preview brightness'}).press('ArrowDown')
  await expect(response).toHaveText('Brightness 74%')
  await page.goto('/projects/codewise/')
  for (const [language, runtime] of [['Python','Pyodide'],['Rust','Backend execution service'],['TypeScript','Browser worker']]) {
    await page.getByRole('button',{name:language,exact:true}).click()
    await expect(page.locator('.runner:visible h3')).toHaveText(runtime)
    await expect(page.locator('.chooser [aria-pressed=true]')).toHaveText(language)
  }
})
