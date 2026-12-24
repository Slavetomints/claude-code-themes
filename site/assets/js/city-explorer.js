// Live city explorer: runs the real city engine on a canvas and lets you pick the
// time of day, the weather and the season. Progressive enhancement: if the engine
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

  function Explorer(root) {
    var cityKey = root.getAttribute('data-city')
    if (!E.CITIES[cityKey]) return
    this.root = root
    this.cityKey = cityKey
    this.cols = 120
    this.rows = 15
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

  Explorer.prototype.build = function () {
    var self = this
    this.root.innerHTML = ''
    var stage = document.createElement('div')
    stage.className = 'cx-stage'
    var canvas = document.createElement('canvas')
    canvas.width = this.cols * CW
    canvas.height = this.rows * CH
    canvas.className = 'cx-canvas'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', 'Live ' + this.cityKey + ' skyline')
    stage.appendChild(canvas)
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.image = this.ctx.createImageData(canvas.width, canvas.height)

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

    this.root.appendChild(stage)
    this.root.appendChild(controls)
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
    if (opts.length > 8) {
      var sel = document.createElement('select')
      sel.className = 'cx-select'
      sel.dataset.field = field
      sel.setAttribute('aria-label', label)
      opts.forEach(function (o) {
        var opt = document.createElement('option')
        opt.value = o.key
        opt.textContent = o.label
        sel.appendChild(opt)
      })
      sel.value = self.state[field]
      sel.addEventListener('change', function () {
        self.state[field] = sel.value
        self.rebuild()
      })
      wrap.appendChild(sel)
      return wrap
    }
    var seg = document.createElement('div')
    seg.className = 'cx-seg'
    seg.dataset.field = field
    opts.forEach(function (o) {
      var b = document.createElement('button')
      b.type = 'button'
      b.textContent = o.label
      b.dataset.k = o.key
      if (o.key === self.state[field]) b.className = 'on'
      b.addEventListener('click', function () {
        self.state[field] = o.key
        Array.prototype.forEach.call(seg.children, function (c) { c.className = c.dataset.k === o.key ? 'on' : '' })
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
      Array.prototype.forEach.call(seg.children, function (c) {
        c.className = c.dataset.k === self.state[field] ? 'on' : ''
      })
    })
    Array.prototype.forEach.call(this.root.querySelectorAll('.cx-select'), function (sel) {
      sel.value = self.state[sel.dataset.field]
    })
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
    this.s = E.makeSkyline(E.CITIES[this.cityKey], this.cols, this.rows, this.state.season, cond, {})
    this.rand = E.rng(this.seed)
    for (var i = 0; i < 120; i++) E.stepSkyline(this.s, this.rand)
    this.draw()
  }

  Explorer.prototype.draw = function () {
    var s = this.s
    var cells = E.skylineCells(s, E.paintSkyline(s))
    var words = decode(cells)
    var data = this.image.data
    var W = this.canvas.width, cols = this.cols, rows = this.rows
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
    this.ctx.putImageData(this.image, 0, 0)
  }

  Explorer.prototype.loop = function (t) {
    this.raf = requestAnimationFrame(this.loop)
    if (t - this.last < 60) return // ~16 fps
    this.last = t
    if (!this.visible) return
    E.stepSkyline(this.s, this.rand)
    if (this.s.cond && this.s.cond.lightning !== 'none' && Math.random() < 0.03) E.strikeSkyline(this.s, this.rand)
    this.draw()
  }

  Explorer.prototype.observeVisibility = function () {
    var self = this
    this.visible = true
    if (!window.IntersectionObserver) return
    var io = new IntersectionObserver(function (entries) {
      self.visible = entries[0].isIntersecting
    }, { threshold: 0.05 })
    io.observe(this.canvas)
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.city-explorer'), function (el) {
      try { new Explorer(el) } catch (e) { /* leave the fallback banner */ }
    })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
