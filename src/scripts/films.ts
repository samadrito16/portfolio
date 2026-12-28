// Keep each set of CSS animations on one timeline, including delayed entrances.
export function setupFilm(figure: HTMLElement) {
  const button = figure.querySelector('button')!
  const art = figure.querySelector<HTMLElement>('.film-art')!
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let animations: Animation[] = []
  let state: 'waiting'|'playing'|'paused'|'finished' = 'finished'
  let visible = false

  function control() {
    const action = state === 'waiting' ? 'Play' : state === 'paused' ? 'Resume' :
      state === 'playing' ? 'Pause' : 'Replay'
    button.dataset.action = action === 'Resume' ? 'play' : action.toLowerCase()
    button.title = action + ' ' + figure.dataset.film + ' preview'
    button.setAttribute('aria-label', button.title)
    button.hidden = false
  }

  function finish() {
    animations.forEach(anim => anim.cancel())
    animations = []
    state = 'finished'
    art.removeAttribute('data-rolling')
    control()
  }

  function update() {
    const play = state === 'playing' && visible && !document.hidden
    for (const anim of animations) {
      if (anim.playState === 'finished') continue
      if (!play) anim.pause()
      else if (anim.playState === 'paused') anim.play()
    }
    control()
  }

  function prepare(autoplay: boolean) {
    // Hold the opening frame when the next section peeks above the fold.
    state = autoplay ? 'waiting' : 'playing'
    art.setAttribute('data-rolling','')
    const current = art.getAnimations({subtree:true})
    animations = current
    update()
    Promise.allSettled(current.map(anim => anim.finished)).then(() => {
      if (animations === current) finish()
    })
  }

  const observer = new IntersectionObserver(entries => {
    const entry = entries[entries.length-1]
    visible = entry.isIntersecting
    if (state === 'waiting' && entry.intersectionRatio >= .48) state = 'playing'
    update()
  }, {threshold: [0,.48]})

  function show() {
    visible = false
    if (reduce.matches) finish()
    else prepare(true)
    observer.observe(art)
  }

  button.addEventListener('click', () => {
    if (state === 'finished') prepare(false)
    else {
      state = state === 'playing' ? 'paused' : 'playing'
      update()
    }
    if (!visible && state === 'playing') art.scrollIntoView({block:'center'})
  })
  figure.addEventListener('reset-film', () => {
    observer.unobserve(art)
    finish()
  })
  figure.addEventListener('show-film', show)
  reduce.addEventListener('change', () => {
    if (reduce.matches) finish()
  })
  document.addEventListener('visibilitychange', update)
  if (!figure.closest('[hidden]')) show()
}
