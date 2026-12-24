// Live city explorer: runs the real city engine on two canvases, the window above the
// prompt and the welcome card, and lets you pick the time of day, the weather and the
// season (the dropdown is cx-select.js). Progressive enhancement: if the engine
// or canvas is unavailable, the static banner image is left in place.
(function () {
  'use strict'
  var E = window.CityEngine
  if (!E || !window.requestAnimationFrame) return

  var CW = 8, CH = 16

  // Which 8x16 block glyph covers pixel (x, y). Mirrors tools/city.ts.
  function covers(cp, x, y) {
    var L = x < CW / 2, T = y < CH / 2
    switch (cp) {
      case 0x2580: return T
      case 0x2582: return y >= (CH * 3) / 4
      case 0x2586: return y >= CH / 4
      case 0x258c: return L
      case 0x2598: return L && T
      case 0x259d: return !L && T
      case 0x2596: return L && !T
      case 0x2597: return !L && !T
      case 0x259a: return L === T
      case 0x259e: return L !== T
    }
    return false
  }

  function decode(b64) {
    var bin = atob(b64), u8 = new Uint8Array(bin.length)
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
    return new Uint32Array(u8.buffer)
  }

  var PHASES = [
    { key: 'dawn', label: 'Dawn' },
    { key: 'day', label: 'Day' },
    { key: 'dusk', label: 'Dusk' },
    { key: 'night', label: 'Night' },
  ]
  // Every weather the engine can draw, read straight from its presets so the
  // playground never falls behind the engine. Nicer labels where they help.
  var WLABELS = {
    clear: 'Clear', partly: 'Partly cloudy', overcast: 'Overcast', drizzle: 'Drizzle',
    rain: 'Rain', sleet: 'Sleet', hail: 'Hail', snow: 'Snow', blizzard: 'Blizzard',
    mix: 'Wintry mix', thunderstorm: 'Thunderstorm', fog: 'Fog', mist: 'Mist', haze: 'Haze',
    smoke: 'Smoke', dust: 'Dust', ash: 'Ash', windy: 'Windy', tornado: 'Tornado',
  }
  var WEATHERS = Object.keys(E.PRESETS).map(function (k) {
    return { key: k, label: WLABELS[k] || (k.charAt(0).toUpperCase() + k.slice(1)).replace(/-/g, ' ') }
  })
  var SEASONS = [
    { key: 'spring', label: 'Spring' },
    { key: 'summer', label: 'Summer' },
    { key: 'autumn', label: 'Autumn' },
    { key: 'winter', label: 'Winter' },
  ]

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)] }
  // A toggle shows it's chosen by color and says so with aria-pressed.
  function mark(b, on) {
    b.className = on ? 'on' : ''
    b.setAttribute('aria-pressed', on ? 'true' : 'false')
  }

  function Explorer(root) {
    var cityKey = root.getAttribute('data-city')
    if (!E.CITIES[cityKey]) return
    this.root = root
    this.cityKey = cityKey
    this.dropdowns = {}
    this.state = { phase: 'day', weather: 'clear', season: 'summer' }
    this.seed = 5
    this.raf = null
    this.last = 0
    this.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.build()
    this.rebuild()
    if (!this.reduce) {
      this.loop = this.loop.bind(this)
      this.raf = requestAnimationFrame(this.loop)
      this.observeVisibility()
    }
  }

  // One canvas: the window (120 by 15) or the welcome card (130 by 19, the city's name
  // across its sky, as the card in a 130-column terminal).
  Explorer.prototype.screen = function (caption, label, cols, rows, title) {
    var fig = document.createElement('figure')
    fig.className = 'cx-screen'
    var stage = document.createElement('div')
    stage.className = 'cx-stage'
    var canvas = document.createElement('canvas')
    canvas.width = cols * CW
    canvas.height = rows * CH
    canvas.style.aspectRatio = canvas.width + ' / ' + canvas.height
    canvas.className = 'cx-canvas'
    canvas.setAttribute('role', 'img')
    canvas.dataset.what = label
    stage.appendChild(canvas)
    fig.appendChild(stage)
    var cap = document.createElement('figcaption')
    cap.className = 'cx-caption'
    cap.textContent = caption
    fig.appendChild(cap)
    this.root.appendChild(fig)
    var ctx = canvas.getContext('2d')
    return { fig: fig, canvas: canvas, ctx: ctx, image: ctx.createImageData(canvas.width, canvas.height), cols: cols, rows: rows, title: title, visible: true }
  }

  Explorer.prototype.build = function () {
    var self = this
    this.root.innerHTML = ''
    var city = E.CITIES[this.cityKey]
    this.screens = [
      this.screen('Above the prompt', 'skyline above the prompt', 120, 15),
      this.screen('The welcome card', 'welcome card', 130, 19, city.title),
    ]
    // Says what's drawn after each change, for a screen reader; quiet on the first draw.
    this.live = document.createElement('p')
    this.live.className = 'sr-only'
    this.live.setAttribute('aria-live', 'polite')
    this.root.appendChild(this.live)

    var controls = document.createElement('div')
    controls.className = 'cx-controls'
    controls.appendChild(this.group('Time', PHASES, 'phase'))
    controls.appendChild(this.group('Weather', WEATHERS, 'weather'))
    controls.appendChild(this.group('Season', SEASONS, 'season'))

    var actions = document.createElement('div')
    actions.className = 'cx-actions'
    var rnd = document.createElement('button')
    rnd.type = 'button'
    rnd.className = 'cx-random'
    rnd.textContent = 'Randomize'
    rnd.addEventListener('click', function () { self.randomize() })
    actions.appendChild(rnd)
    controls.appendChild(actions)

    this.root.insertBefore(controls, this.screens[1].fig)
  }

  Explorer.prototype.group = function (label, opts, field) {
    var self = this
    var wrap = document.createElement('div')
    wrap.className = 'cx-group'
    var lab = document.createElement('span')
    lab.className = 'cx-label'
    lab.textContent = label
    wrap.appendChild(lab)
    // A long list of choices (the weather) is a dropdown rather than a wall of buttons.
    if (opts.length > 8 && window.cxSelect) {
      var values = opts.map(function (o) { return { v: o.key, label: o.label } })
      var dd = window.cxSelect(label, values, self.state[field], function (v) {
        self.state[field] = v
        self.rebuild()
      })
      self.dropdowns[field] = dd
      wrap.appendChild(dd.el)
      return wrap
    }
    var seg = document.createElement('div')
    seg.className = 'cx-seg'
    seg.dataset.field = field
    seg.setAttribute('role', 'group')
    seg.setAttribute('aria-label', label)
    opts.forEach(function (o) {
      var b = document.createElement('button')
      b.type = 'button'
      b.textContent = o.label
      b.dataset.k = o.key
      mark(b, o.key === self.state[field])
      b.addEventListener('click', function () {
        self.state[field] = o.key
        Array.prototype.forEach.call(seg.children, function (c) { mark(c, c.dataset.k === o.key) })
        self.rebuild()
      })
      seg.appendChild(b)
    })
    wrap.appendChild(seg)
    return wrap
  }

  Explorer.prototype.syncButtons = function () {
    var self = this
    Array.prototype.forEach.call(this.root.querySelectorAll('.cx-seg'), function (seg) {
      var field = seg.dataset.field
      Array.prototype.forEach.call(seg.children, function (c) { mark(c, c.dataset.k === self.state[field]) })
    })
    for (var key in this.dropdowns) this.dropdowns[key].set(this.state[key])
  }

  Explorer.prototype.randomize = function () {
    this.state.phase = pick(PHASES).key
    this.state.weather = pick(WEATHERS).key
    this.state.season = pick(SEASONS).key
    this.syncButtons()
    this.rebuild()
  }

  Explorer.prototype.rebuild = function () {
    var cond = {}
    for (var k in E.CLEAR) cond[k] = E.CLEAR[k]
    var preset = E.PRESETS[this.state.weather] || {}
    for (var p in preset) cond[p] = preset[p]
    cond.phase = this.state.phase
    var self = this
    this.screens = this.screens.filter(function (sc, n) {
      try {
        sc.s = E.makeSkyline(E.CITIES[self.cityKey], sc.cols, sc.rows, self.state.season, cond, sc.title ? { title: sc.title } : {})
        sc.rand = E.rng(self.seed)
        for (var i = 0; i < 120; i++) E.stepSkyline(sc.s, sc.rand)
        sc.canvas.setAttribute('aria-label', 'Live ' + E.CITIES[self.cityKey].name + ' ' + sc.canvas.dataset.what + ': ' + self.describe())
        self.draw(sc)
        return true
      } catch (e) {
        // A card that can't draw leaves the window on its own; a window that can't, the banner.
        if (n === 0) throw e
        sc.fig.remove()
        return false
      }
    })
    if (this.drawn) this.live.textContent = E.CITIES[this.cityKey].name + ': ' + this.describe()
    this.drawn = true
  }

  // What the controls have picked, in words: "Night, Snow, Winter".
  Explorer.prototype.describe = function () {
    var s = this.state
    var label = function (opts, key) { return (opts.filter(function (o) { return o.key === key })[0] || { label: key }).label }
    return [label(PHASES, s.phase), label(WEATHERS, s.weather), label(SEASONS, s.season)].join(', ')
  }

  Explorer.prototype.draw = function (sc) {
    var s = sc.s
    var cells = E.skylineCells(s, E.paintSkyline(s))
    var words = decode(cells)
    var data = sc.image.data
    var W = sc.canvas.width, cols = sc.cols, rows = sc.rows
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var i = (r * cols + c) * 3
        var glyph = words[i], fg = words[i + 1], bg = words[i + 2]
        for (var y = 0; y < CH; y++) {
          for (var x = 0; x < CW; x++) {
            var color = covers(glyph, x, y) ? fg : bg
            var o = ((r * CH + y) * W + c * CW + x) * 4
            data[o] = (color >> 16) & 0xff
            data[o + 1] = (color >> 8) & 0xff
            data[o + 2] = color & 0xff
            data[o + 3] = 255
          }
        }
      }
    }
    sc.ctx.putImageData(sc.image, 0, 0)
  }

  Explorer.prototype.loop = function (t) {
    this.raf = requestAnimationFrame(this.loop)
    if (t - this.last < 60) return // ~16 fps
    this.last = t
    var self = this
    this.screens.forEach(function (sc) {
      if (!sc.visible) return
      E.stepSkyline(sc.s, sc.rand)
      if (sc.s.cond && sc.s.cond.lightning !== 'none' && Math.random() < 0.03) E.strikeSkyline(sc.s, sc.rand)
      self.draw(sc)
    })
  }

  Explorer.prototype.observeVisibility = function () {
    if (!window.IntersectionObserver) return
    this.screens.forEach(function (sc) {
      new IntersectionObserver(function (entries) { sc.visible = entries[0].isIntersecting }, { threshold: 0.05 }).observe(sc.canvas)
    })
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.city-explorer'), function (el) {
      // The static banner comes back if the window itself can't draw.
      var banner = el.innerHTML
      try { new Explorer(el) } catch (e) { el.innerHTML = banner }
    })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
