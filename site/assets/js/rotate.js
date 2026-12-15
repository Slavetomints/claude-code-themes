// The hero: crossfade through every theme's welcome card every few seconds. The dots jump
// to a theme and restart the timer. With reduced motion it holds still until a dot is
// clicked.
const slides = [...document.querySelectorAll('.rotator .slide')]
const dots = [...document.querySelectorAll('.rotator .dot')]
const name = document.querySelector('.rotator .slide-name')
const EVERY = 3000
let current = 0
let timer

const show = n => {
  slides[current].classList.remove('on')
  dots[current].classList.remove('on')
  current = (n + slides.length) % slides.length
  const slide = slides[current]
  slide.classList.add('on')
  dots[current].classList.add('on')
  name.textContent = slide.dataset.name
  name.style.color = slide.dataset.accent
  name.href = slide.dataset.link
}

const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const start = () => {
  clearInterval(timer)
  if (!isStill && slides.length > 1) timer = setInterval(() => show(current + 1), EVERY)
}

dots.forEach((dot, n) => dot.addEventListener('click', () => { show(n); start() }))
start()
