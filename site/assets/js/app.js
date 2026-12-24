// All the site's behavior, vanilla and self-contained: copy buttons, the hero carousel,
// scroll-reveal, the glass nav's scrolled state, and a subtle pointer tilt on the cards.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Copy buttons: put the command on the clipboard and say so for a moment.
document.querySelectorAll('.copy').forEach(button => {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy)
      button.textContent = 'copied'
      button.classList.add('done')
    } catch {
      button.textContent = 'select it'
    }
    setTimeout(() => { button.textContent = 'copy'; button.classList.remove('done') }, 1500)
  })
})

// The hero carousel: crossfade through every theme's welcome card.
;(() => {
  const slides = [...document.querySelectorAll('.rotator .slide')]
  const dots = [...document.querySelectorAll('.rotator .dot')]
  const name = document.querySelector('.rotator .slide-name')
  if (!slides.length) return
  const EVERY = 3200
  let current = 0
  let timer
  const show = n => {
    slides[current].classList.remove('on')
    if (dots[current]) dots[current].classList.remove('on')
    current = (n + slides.length) % slides.length
    const slide = slides[current]
    slide.classList.add('on')
    if (dots[current]) dots[current].classList.add('on')
    if (name) { name.textContent = slide.dataset.name; name.style.color = slide.dataset.accent; name.href = slide.dataset.link }
  }
  const start = () => { clearInterval(timer); if (!reduceMotion && slides.length > 1) timer = setInterval(() => show(current + 1), EVERY) }
  dots.forEach((dot, n) => dot.addEventListener('click', () => { show(n); start() }))
  start()
})()

// Reveal elements as they scroll into view.
;(() => {
  const items = document.querySelectorAll('.reveal')
  if (!items.length || reduceMotion || !('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('in')); return }
  const io = new IntersectionObserver((entries, obs) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target) }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 })
  items.forEach(el => io.observe(el))
})()

// The nav gets its glass pill once you scroll past the top.
;(() => {
  const nav = document.getElementById('nav')
  if (!nav) return
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 12)
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})()

// A gentle pointer tilt on the hero card and the theme cards.
;(() => {
  if (reduceMotion || window.matchMedia('(pointer: coarse)').matches) return
  const tilt = (el, max) => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      el.style.transform = `perspective(900px) rotateY(${px * max}deg) rotateX(${-py * max}deg)`
    })
    el.addEventListener('pointerleave', () => { el.style.transform = '' })
  }
  document.querySelectorAll('.rotator').forEach(el => tilt(el, 7))
  document.querySelectorAll('.tcard').forEach(el => tilt(el, 4))
})()

// Random theme picker: jump to a random theme's page.
;(() => {
  document.querySelectorAll('.random-theme').forEach(el => {
    el.addEventListener('click', e => {
      const slugs = (el.dataset.slugs || '').split(',').filter(Boolean)
      if (!slugs.length) return
      e.preventDefault()
      const pick = slugs[Math.floor(Math.random() * slugs.length)]
      window.location.href = (el.dataset.base || '') + pick + '/'
    })
  })
})()

// Code that scrolls sideways (a docs block, the home page's install command) can be reached
// and scrolled by keyboard: it takes focus while it overflows, and gives it up when the
// window is wide enough to show it whole. A screen reader names it as code.
;(() => {
  const blocks = document.querySelectorAll('pre, .cmd code')
  const update = () => {
    blocks.forEach(el => {
      if (el.scrollWidth > el.clientWidth + 1) {
        if (!el.hasAttribute('tabindex')) {
          el.setAttribute('tabindex', '0')
          el.setAttribute('role', 'group')
          const lang = (el.closest('[class*="language-"]')?.className.match(/language-(\w+)/) ?? [])[1]
          el.setAttribute('aria-label', lang && lang !== 'text' && lang !== 'plaintext' ? `Code (${lang})` : 'Code')
        }
      } else if (el.getAttribute('tabindex') === '0') {
        el.removeAttribute('tabindex')
        el.removeAttribute('role')
        el.removeAttribute('aria-label')
      }
    })
  }
  update()
  // Fonts and images arriving can widen a block after the first look, so look again then.
  window.addEventListener('load', update)
  if (document.fonts) document.fonts.ready.then(update)
  let timer
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(update, 150) })
})()
