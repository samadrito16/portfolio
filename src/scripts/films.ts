// The scene and its background share visibility. CSS owns the seamless timelines.
export function setupFilm(figure: HTMLElement) {
  const stage = figure.closest<HTMLElement>('.slide,.launch-hero')!
  let visible = false
  function sync() {
    stage.toggleAttribute('data-rolling',visible && !document.hidden &&
      document.documentElement.dataset.motion !== 'reduce' && !stage.hidden)
  }
  const observer = new IntersectionObserver(entries=>{
    visible = entries[entries.length-1].intersectionRatio >= .12
    sync()
  },{threshold:.12})
  observer.observe(figure)
  document.addEventListener('motionchange',sync)
  document.addEventListener('visibilitychange',sync)
}
