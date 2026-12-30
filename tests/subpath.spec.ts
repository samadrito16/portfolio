import {expect,test} from '@playwright/test'

test('Pages subpath serves routes, media, fonts and relative navigation',async({page,baseURL})=>{
  const origin=new URL(baseURL!)
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{
    if(r.status()>=400 || !r.url().startsWith(origin.href))errors.push(r.url())
  })
  page.on('requestfailed',r=>{
    if(!r.failure()?.errorText.includes('ABORTED'))errors.push(r.url())
  })
  for(const path of ['', 'blogs/',...['justspeak','extratouch','iconnect','codewise'].map(name=>'projects/'+name+'/')]){
    const response=await page.goto('./'+path)
    expect(response?.status()).toBe(200)
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all(Array.from(document.images,img=>{img.loading='eager';return img.decode()}))
    })
    if(process.env.SITE_URL){
      const canonical=new URL(origin.pathname+path,process.env.SITE_URL)
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',canonical.href)
      const image=await page.locator('meta[property="og:image"]').getAttribute('content')
      expect(image).toContain(canonical.origin+origin.pathname+'images/')
    }
    for(const link of await page.evaluate(()=>Array.from(document.links,a=>a.href))){
      if(new URL(link).origin===origin.origin)expect(link).toContain(origin.href)
    }
    await expect(page.getByRole('switch')).toBeVisible()
  }
  await page.locator('.back').click()
  await expect(page).toHaveURL(origin.href)
  await page.getByRole('tab',{name:'iConnect'}).click()
  await page.locator('.slide:visible .demo-link').click()
  await expect(page).toHaveURL(origin.href+'projects/iconnect/#demo')
  await page.getByRole('button',{name:'Send file'}).click()
  await expect(page.locator('.route:visible .kind')).toHaveText('Chat & files')
  expect(errors).toEqual([])
})

test('blog posts, covers, project links and editor respect the Pages base', async ({page,baseURL}) => {
  await page.goto('./blogs/')
  const articles = await page.locator('.story').evaluateAll(cards => cards.map(card => card.getAttribute('href')!))
  for (const path of articles) {
    const url = new URL(path, baseURL)
    expect(url.href).toContain(baseURL+'blogs/')
    expect((await page.goto(url.href))?.status()).toBe(200)
    await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())))
    const localLinks = await page.evaluate(() => [...document.links].filter(a => a.origin === location.origin).map(a => a.href))
    for (const link of localLinks) expect(link).toContain(baseURL!)
  }
  await page.goto('./admin/')
  await expect(page.getByText(/Sign in using access token/i)).toBeVisible()
})
