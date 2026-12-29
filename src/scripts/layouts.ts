import { initPad, type Training } from './gestures'

const templates = {
  Website: ['YouTube','Netflix','Spotify Web','Gmail','Google Docs','GitHub','Figma Web','Notion Web','ChatGPT Web','Claude Web','Reddit','X / Twitter'],
  App: ['Claude','ChatGPT','Codex','Xcode','VS Code','Cursor','Terminal','Safari','Chrome','Finder','Mail','Notes','Messages','Music','Spotify','Photos','Final Cut Pro','Logic Pro','Figma','Photoshop','Premiere Pro','After Effects','Pages','Keynote','Numbers','Slack','Zoom','Notion','Microsoft Word','Excel','PowerPoint'],
  Workflow: ['Media','Everyday','Windows and Spaces','Browsing','Writing','Reading','Screenshots','Presenter','Video','Mac Controls','Minimal']
}
type Kind = keyof typeof templates | 'Global'
type Layout = {
  name:string
  kind:Kind
  buttons:string[]
  sliders:string[]
  values:number[]
  gesture:Training
}

const actions = ['Copy','Paste','Undo','Redo','Find','Save','Back','Forward','New tab','Close','Run','Stop','Build','Next','Previous','Mute','Full screen','Search','Comment','Format','New file','Screenshot','Zoom in','Zoom out','Next slide','Present','New chat','Reply','Switch app','New window']
const sliders = ['Volume','Brightness','Tabs','Scroll','Zoom','Scrub','Off']

// These are illustrative bindings for the browser, independent of Mac settings.
function setup(name:string,kind:Kind):Layout {
  const preset:Layout={ name,kind,buttons:['Copy','Paste','Undo','Find'],sliders:['Volume','Brightness','Scroll'],values:[40,76,32],gesture:{shape:0,action:'Search',samples:[]} }
  if (/Safari|Chrome|Browsing/.test(name)) {
    preset.buttons=['Back','Forward','New tab','Close']
    preset.sliders=['Tabs','Scroll','Zoom']
  } else if (/GitHub/.test(name)) {
    preset.buttons=['Find','Copy','Comment','Back']
    preset.sliders=['Scroll','Zoom','Tabs']
    preset.gesture.action='Comment'
  } else if (/Xcode|Code|Cursor|Terminal/.test(name)) {
    preset.buttons=['Run','Stop','Build','Find']
    preset.gesture.action='Build'
  } else if (/YouTube|Music|Spotify|Netflix|Video|Media|Final Cut|Logic Pro|Premiere|After Effects/.test(name)) {
    preset.buttons=['Previous','Next','Mute','Full screen']
    preset.sliders=['Volume','Brightness','Scrub']
    preset.gesture.action='Next'
  } else if (/Presenter|PowerPoint|Keynote/.test(name)) {
    preset.buttons=['Present','Next slide','Previous','Stop']
    preset.gesture.action='Next slide'
  } else if (/Slack|Zoom|Mail|Gmail|Messages/.test(name)) {
    preset.buttons=['Reply','Search','Copy','Paste']
  } else if (/Photos|Figma|Screenshots/.test(name)) {
    preset.buttons=['Zoom in','Zoom out','Screenshot','Undo','Redo']
    preset.sliders=['Zoom','Brightness','Scroll']
  } else if (/ChatGPT|Claude/.test(name)) {
    preset.buttons=['New chat','Copy','Paste','Search']
  } else if (/Mac Controls|Windows|Finder/.test(name)) {
    preset.buttons=['Switch app','New window','Close','Screenshot']
  } else if (name==='Minimal') {
    preset.buttons=['Copy','Paste']
    preset.sliders=['Off','Off','Scroll']
  }
  return preset
}

export function startPlayground(root:HTMLElement) {
  function find<T extends HTMLElement=HTMLElement>(selector:string) {return root.querySelector<T>(selector)!}
  const layouts=[setup('Safari','App'),setup('GitHub','Website'),setup('Xcode','App'),setup('Global','Global')]
  let current=layouts[0]
  const previews=find('#layouts'), keys=find('.keys'), bindings=find('#bindings')
  const score=find('#score'), add=find<HTMLButtonElement>('#add-button')
  const edges=root.querySelectorAll<HTMLSelectElement>('[data-edge]')
  const ranges=root.querySelectorAll<HTMLInputElement>('input[type=range]')
  const shape=find<HTMLSelectElement>('#shape'), action=find<HTMLSelectElement>('#gesture-action')
  const pad=initPad(root,()=>current.gesture)
  const fill=(select:HTMLSelectElement,items:string[])=>select.replaceChildren(...items.map(a=>new Option(a,a)))
  fill(action,actions)
  action.onchange=()=>{ current.gesture.action=action.value; pad.refresh() }
  shape.onchange=()=>{ current.gesture.shape=shape.selectedIndex; pad.retrain() }
  const editors=root.querySelectorAll<HTMLElement>('[data-edit]')
  editors.forEach((button,i)=>button.onclick=()=>{
    editors.forEach(item=>item.setAttribute('aria-pressed',String(item===button)))
    root.querySelectorAll<HTMLElement>('.inspector').forEach((panel,j)=>panel.hidden=i!==j)
  })
  function updateKeys(){
    keys.style.setProperty('--n',String(current.buttons.length))
    keys.style.setProperty('--cols',String(Math.min(4,current.buttons.length)))
    keys.replaceChildren(...current.buttons.map(name=>{
      const key=document.createElement('button')
      key.textContent=name
      key.onclick=()=>score.textContent=current.name+' · '+name+' triggered'
      return key
    }))
  }
  function editButtons(){
    add.disabled=current.buttons.length>=8
    bindings.replaceChildren(...current.buttons.map((name,i)=>{
      const row=document.createElement('div'), label=document.createElement('label')
      const select=document.createElement('select'), remove=document.createElement('button')
      fill(select,actions)
      select.value=name
      select.onchange=()=>{current.buttons[i]=select.value;updateKeys()}
      label.append('Button '+(i+1),select)
      remove.textContent='−'
      remove.setAttribute('aria-label','Remove button '+(i+1))
      remove.disabled=current.buttons.length===1
      remove.onclick=()=>{
        current.buttons.splice(i,1)
        editButtons()
        bindings.querySelectorAll('select')[Math.min(i,current.buttons.length-1)].focus()
      }
      row.append(label,remove)
      return row
    }))
    updateKeys()
  }
  add.onclick=()=>{
    if(current.buttons.length>=8)return
    current.buttons.push(actions.find(key=>!current.buttons.includes(key))!)
    editButtons()
    bindings.querySelector<HTMLSelectElement>('div:last-child select')!.focus()
  }

  function refreshSliders(){
    edges.forEach((edge,i)=>{
      const name=current.sliders[i], slider=ranges[i]
      edge.value=name
      slider.value=String(current.values[i])
      slider.disabled=name==='Off'
      slider.parentElement!.querySelector('span')!.textContent=name
      slider.setAttribute('aria-valuetext',name+' '+slider.value+'%')
    })
  }
  edges.forEach((edge,i)=>{
    fill(edge,sliders)
    edge.onchange=()=>{current.sliders[i]=edge.value;refreshSliders()}
    ranges[i].oninput=()=>{
      const name=current.sliders[i], value=ranges[i].value
      current.values[i]=Number(value)
      const status=name==='Tabs'?'Tab '+(1+Math.round(Number(value)*.07))+' of 8':name+' '+value+'%'
      ranges[i].setAttribute('aria-valuetext',status)
      score.textContent=current.name+' · '+status
    }
  })

  function select(layout:Layout) {
    current=layout
    const descriptions={
      Website:'Website in Safari · This site overrides the browser layout.',
      App:'App · Active when the current website has no layout.',
      Workflow:'Workflow · Active when the site and app have no layout.',
      Global:'Default · Active when no site, app or workflow matches.'
    }
    find('.context').textContent=layout.name+'  /  '+descriptions[layout.kind]
    previews.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(layouts[i]===layout)))
    shape.selectedIndex=layout.gesture.shape
    action.value=layout.gesture.action
    refreshSliders()
    editButtons()
    pad.refresh()
  }
  function register(layout:Layout){
    const button=document.createElement('button')
    button.textContent=layout.name
    button.style.overflowWrap='anywhere'
    button.onclick=()=>select(layout)
    previews.append(button)
  }
  layouts.forEach(register)
  select(current)
  find('#restore').onclick=()=>{
    Object.assign(current,setup(current.name,current.kind))
    select(current)
    score.textContent='Restored '+current.name+' layout'
  }
  const library=find<HTMLDialogElement>('#library'), creator=find<HTMLDialogElement>('#creator')
  const kind=find<HTMLSelectElement>('#kind'), target=find<HTMLInputElement>('#target')
  function insert(name:string,type:Kind) {
    const layout=setup(name,type)
    let n=2
    while(layouts.some(l=>l.name.toLowerCase()===layout.name.toLowerCase()))layout.name=name+' '+n++
    layouts.push(layout)
    register(layout)
    select(layout)
    previews.querySelector<HTMLButtonElement>('button:last-child')!.focus()
  }
  find('#templates').onclick=()=>library.showModal()
  find('#new-layout').onclick=()=>creator.showModal()
  root.querySelectorAll<HTMLButtonElement>('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog')!.close())
  for(const [type,names] of Object.entries(templates)){
    const group=find('#catalog'), title=document.createElement('h4')
    title.textContent=type+'s · '+names.length
    group.append(title)
    for(const name of names){
      const button=document.createElement('button')
      button.textContent=name
      button.onclick=()=>{library.close();insert(name,type as Kind)}
      group.append(button)
    }
  }
  kind.onchange=()=>{
    find('#target-label').textContent=kind.value==='Website'?'Website domain':kind.value+' name'
    target.placeholder=['e.g. Notes','e.g. example.com','e.g. Study'][kind.selectedIndex]
    target.value=''
    target.setCustomValidity('')
    target.maxLength=kind.value==='Website'?48:32
  }
  target.oninput=()=>target.setCustomValidity('')
  find<HTMLFormElement>('#layout-form').onsubmit=event=>{
    event.preventDefault()
    const name=target.value.trim()
    if(!name || (kind.value==='Website'&&!/^[\w-]+(?:\.[\w-]+)+$/.test(name))){
      target.setCustomValidity(kind.value==='Website'?'Enter a domain such as example.com.':'Enter a name.')
      target.reportValidity()
      return
    }
    creator.close()
    insert(name,kind.value as Kind)
    target.value=''
  }
}
