type Point = { x: number; y: number }

function distance(a: Point, b: Point) {
  return Math.hypot(b.x-a.x, b.y-a.y)
}

// Browser model of ExtraTouch's equal-distance sampling and comparison.
function sample(path: Point[]) {
  const lengths = [0]
  for (let i = 1; i < path.length; i++) {
    lengths.push(lengths[i-1] + distance(path[i], path[i-1]))
  }
  const total = lengths[lengths.length-1]
  if (total < 30) return []
  let segment = 1
  const points = Array.from({length: 48}, (_, i) => {
    const d = total * i / 47
    while (segment < path.length-1 && lengths[segment] < d) segment++
    const a = path[segment-1], b = path[segment]
    const f = (d-lengths[segment-1]) / (lengths[segment] - lengths[segment-1] || 1)
    return { x: a.x+(b.x-a.x)*f, y: a.y+(b.y-a.y)*f }
  })
  const xs = points.map(p => p.x), ys = points.map(p => p.y)
  const scale = Math.max(Math.max(...xs)-Math.min(...xs), Math.max(...ys)-Math.min(...ys), 1)
  const cx = xs.reduce((a,b) => a+b) / points.length
  const cy = ys.reduce((a,b) => a+b) / points.length
  return points.map(p => ({ x: (p.x-cx)/scale, y: (p.y-cy)/scale }))
}


export type Training = { shape:number; action:string; samples:Point[][] }

export function initPad(root:HTMLElement, state:()=>Training) {
  const pad = root.querySelector<SVGSVGElement>('.pad')!
  const guide = pad.querySelector<SVGPolylineElement>('#guide')!
  const origin = pad.querySelector<SVGCircleElement>('#origin')!
  const stroke = pad.querySelector<SVGPolylineElement>('#stroke')!
  const score = root.querySelector('#score')!
  const count = root.querySelector('#count')!
  const example = root.querySelector<HTMLButtonElement>('[data-example]')!
  const clear = root.querySelector<HTMLButtonElement>('[data-clear]')!
  const shape=root.querySelector<HTMLSelectElement>('#shape')!
  let drawing:Point[]=[]
  let active:number|undefined
  function stats() {
    const n=state().samples.length
    clear.disabled=!n
    count.textContent=n+'/3 samples'
    example.textContent=n<3?'Use example':'Test example'
    score.textContent=n<3?(shape.value?'Draw from the dot':'Draw a custom shape')+' · Sample '+(n+1):'Draw once more to test '+state().action
  }
  function refresh(){
    active=undefined
    drawing=[]
    stroke.points.clear()
    guide.setAttribute('points',shape.value)
    origin.style.display=shape.value?'':'none'
    if(shape.value){
      origin.setAttribute('cx',String(guide.points[0].x))
      origin.setAttribute('cy',String(guide.points[0].y))
    }
    example.hidden=!shape.value
    stats()
  }
  function retrain(){state().samples=[];refresh()}
  function finish(){
    const attempt=sample(drawing)
    if(!attempt.length){
      score.textContent='Try a longer stroke'
      return
    }
    const {samples,action}=state()
    function compare(target:Point[]){
      const avg=target.reduce((sum,p,i)=>sum+distance(p,attempt[i]),0)/target.length
      return Math.max(0,1-avg/.62)
    }
    if(samples.length<3){
      const reference=shape.value?sample(Array.from(guide.points)):samples[0]
      if(reference && compare(reference)<.68){
        score.textContent='Try the same shape and direction again'
        return
      }
      samples.push(attempt)
      stats()
    } else {
      const similarity=Math.max(...samples.map(compare))
      score.textContent=Math.round(similarity*100)+'% match · '+(similarity>=.76?action+' triggered':'Try the shape again')
    }
  }
  clear.onclick=retrain
  example.onclick=()=>{
    refresh()
    drawing=Array.from(guide.points,({x,y},i)=>({x:x+i*2,y:y+(i%2?4:-3)}))
    stroke.setAttribute('points',drawing.map(p=>p.x+','+p.y).join(' '))
    finish()
  }
  function record(event: PointerEvent) {
    const screen = pad.getScreenCTM()
    if (!screen) return
    // SVGPointList requires an SVG point, even in browsers with DOMPoint.
    const point = pad.createSVGPoint()
    point.x = event.clientX
    point.y = event.clientY
    const p = point.matrixTransform(screen.inverse())
    drawing.push(p)
    stroke.points.appendItem(p)
  }

  pad.addEventListener('pointerdown', event => {
    if (active !== undefined || event.button !== 0) return
    refresh()
    pad.setPointerCapture(event.pointerId)
    active = event.pointerId
    score.textContent = 'Drawing…'
    record(event)
  })
  pad.addEventListener('pointermove', event => {
    if (event.pointerId === active) record(event)
  })
  pad.addEventListener('pointerup', event => {
    if (event.pointerId !== active) return
    record(event)
    active = undefined
    finish()
  })
  pad.addEventListener('pointercancel', event => {
    if (event.pointerId === active) refresh()
  })
  return {refresh,retrain}
}
