import { test, expect } from '@playwright/test'

test('compare portfolio views', async ({page}, info) => {
  const capture = (key: string) => info.outputPath(key+'.png')
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.emulateMedia({colorScheme:'dark'})
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const slide = (await page.locator('.slide:visible').boundingBox())!
  const clip = { x:0,y:0,width:page.viewportSize()!.width,height:Math.ceil(slide.y+slide.height+40) }
  await page.screenshot({path:capture('home'), fullPage:true})
  await page.screenshot({path:capture('preview-dark'), fullPage:true, clip})
  for (const [i,key] of ['call','dictate','review'].entries()) {
    await page.getByRole('tab').nth(i).click()
    await page.evaluate(()=>document.fonts.ready)
    await page.mouse.move(0,0)
    await page.locator('#featured').screenshot({path:capture(key)})
  }
  await page.getByRole('tab').first().click()
  await page.emulateMedia({colorScheme:'light'})
  await page.mouse.move(0,0)
  await page.evaluate(() => window.scrollTo(0,0))
  await page.screenshot({path:capture('light'), fullPage:true})
  await page.screenshot({path:capture('preview'), fullPage:true, clip})
  for (const slug of ['justspeak','extratouch','codewise','iconnect']) {
    await page.emulateMedia({colorScheme:slug==='extratouch'||slug==='codewise'?'dark':'light'})
    await page.goto('/projects/'+slug+'/')
    await page.evaluate(() => document.fonts.ready)
    await page.locator('#demo').screenshot({path:capture(slug+'-demo')})
    await page.screenshot({path:capture(slug), fullPage:true})
  }
  expect(errors).toEqual([])
})
