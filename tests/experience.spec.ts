import { test, expect } from '@playwright/test'

const graphite = 'rgb(27, 27, 26)'
const paper = 'rgb(250, 250, 249)'
const featured = ['iConnect', 'JustSpeak']

test('a single theme switch follows the device until changed and persists', async ({page})=>{
  await page.emulateMedia({colorScheme:'dark'})
  await page.goto('/')
  const toggle=page.getByRole('switch',{name:'Dark mode'})
  const background=(color:string)=>expect(page.locator('html')).toHaveCSS('background-color',color)
  await background(graphite)
  await page.emulateMedia({colorScheme:'light'})
  await background(paper)
  await toggle.press('Enter')
  await expect(toggle).toBeChecked()
  await background(graphite)
  await page.getByRole('link',{name:'Explore iConnect'}).click()
  await background(graphite)
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await page.emulateMedia({colorScheme:'dark'})
  await page.reload()
  await background(paper)
  await expect(page.getByRole('button',{name:/system|light|dark/i})).toHaveCount(0)
})

test('product tabs, keyboard controls and stills', async ({page})=>{
  await page.goto('/#featured')
  const panel=page.getByRole('tabpanel')
  const tab=page.getByRole('tab',{selected:true})
  for(const name of featured){
    await expect(tab).toHaveAccessibleName(name)
    await expect(panel).toHaveAccessibleName(name)
    await expect(panel.locator('h3')).toHaveText(name)
    await expect(panel.locator('.demo-link')).toHaveAttribute('href','/projects/'+name.toLowerCase()+'/#demo')
    await expect(page.locator('[data-rolling]')).toHaveCount(0)
    await expect(panel.locator('button')).toHaveCount(0)
    await tab.press('ArrowRight')
  }
  await expect(tab).toHaveAccessibleName('iConnect')
  await tab.press('ArrowLeft')
  await expect(panel).toHaveAccessibleName('JustSpeak')
  await tab.press('Home')
  await expect(tab).toBeFocused()
  await expect(tab).toHaveAccessibleName('iConnect')
  await tab.press('End')
  await panel.locator('.demo-link').click()
  await expect(page).toHaveURL('/projects/justspeak/#demo')
  await expect(page.locator('#demo')).toBeInViewport()
})

test('visible previews and backgrounds cycle continuously and stop offscreen',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/#featured')
  for(const name of featured){
    await page.getByRole('tab',{name,exact:true}).click()
    const panel=page.getByRole('tabpanel')
    const art=panel.locator('.film-art')
    await art.evaluate(node=>node.scrollIntoView({behavior:'instant',block:'center'}))
    await expect(panel).toHaveAttribute('data-rolling','')
    await expect(page.locator('[hidden][data-rolling]')).toHaveCount(0)
    for(const item of [art,panel.locator('.ambient')]){
      await expect.poll(()=>item.evaluate(node=>node.getAnimations({subtree:true}).filter(a=>a.playState==='running'&&a.effect?.getTiming().iterations===Infinity).length)).toBeGreaterThan(0)
    }
    for(const ms of [2600,8500,10400,11700,13300,15500,19400]){
      if(ms>14000 && name==='iConnect')continue
      await art.evaluate((node,time)=>{
        for (const anim of node.getAnimations({subtree:true})){
          anim.pause()
          anim.currentTime=time
        }
      },ms)
      await art.screenshot({path:info.outputPath(name+ms+'.png')})
    }
  }
  await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}))
  await expect(page.locator('[data-rolling]')).toHaveCount(0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/projects/extratouch/')
  await expect(page.locator('html')).toHaveAttribute('data-motion','reduce')
  await expect(page.locator('[data-rolling]')).toHaveCount(0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  for(const name of [...featured,'Codewise','ExtraTouch']){
    await page.goto('/projects/'+name.toLowerCase()+'/')
    await page.locator('.film-art').scrollIntoViewIfNeeded()
    await expect(page.locator('.launch-hero')).toHaveAttribute('data-rolling','')
    await expect(page.locator('.film-art button')).toHaveCount(0)
    await expect(page.getByRole('button',{name:/^(play|pause|replay)\b/i})).toHaveCount(0)
  }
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

test('product launches and engineering notes', async ({page}) => {
  for (const name of [...featured,'ExtraTouch']) {
    const path = '/projects/'+name.toLowerCase()+'/'
    await page.goto(path)
    await expect(page.locator('h1')).toHaveText(name)
    const action = page.locator('.headline a[target]')
    const url = await action.getAttribute('href')
    expect(url).toMatch(name==='JustSpeak'||name==='ExtraTouch'?/releases\/tag\/v[0-9.]+$/:/#(getting-started|run-locally)$/)
    await expect(page.locator('.headline .demo-jump')).toBeInViewport()
    await page.locator('.headline .demo-jump').click()
    await expect(page).toHaveURL(path+'#demo')
    await expect(page.locator('#demo')).toBeInViewport()
    if (name === 'iConnect') {
      await expect(page.locator('#demo .eyebrow')).toHaveCount(0)
      await expect(page.locator('#demo .disclaimer')).toHaveCount(0)
    }
    const beats = page.locator('#engineering .story-beat')
    await expect(beats).toHaveCount(9)
    const engineeringHeadingSize = await page.locator('#engineering-title').evaluate(element => parseFloat(getComputedStyle(element).fontSize))
    expect(engineeringHeadingSize).toBeGreaterThanOrEqual(38)
    await expect(page.locator('#engineering .story-bar, #engineering .beat-kicker, #engineering .engineering-foot')).toHaveCount(0)
    const last = beats.last()
    await last.scrollIntoViewIfNeeded()
    await expect(last).toHaveAttribute('data-state', 'active')
    await expect(last.locator('p')).toBeVisible()
  }
})
