// Generic theme playground. A theme's bundle sets window.ThemeEngine with a make(state)
// that returns a drawing ({ columns, rows, step, cells }), a card(state) that returns the
// welcome card's, and a list of controls; this script runs both on canvases with those
// controls (the dropdown is cx-select.js). Progressive enhancement: with no engine or canvas,
// the static banner is left in place. Shares the city explorer's cell decoding and cx-* styles.
(function () {
  'use strict'
  var E = window.ThemeEngine
  if (!E || !window.requestAnimationFrame) return

  var CW = 8, CH = 16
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
  function pick(a) { return a[Math.floor(Math.random() * a.length)] }
  // A toggle shows it's chosen by color and says so with aria-pressed.
  function mark(b, on) { b.className = on ? 'on' : ''; b.setAttribute('aria-pressed', on ? 'true' : 'false') }

  function Explorer(root) {
    this.root = root
    this.state = {}
    this.dropdowns = {}
    ;(E.controls || []).forEach(function (c) { this.state[c.key] = (E.defaults || {})[c.key] != null ? E.defaults[c.key] : c.values[0].v }, this)
    this.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.last = 0
    this.build()
    this.rebuild()
    if (!this.reduce) {
      this.loop = this.loop.bind(this)
      this.raf = requestAnimationFrame(this.loop)
      this.observeVisibility()
    }
  }

  // One canvas: the window above the prompt, or the welcome card.
  Explorer.prototype.screen = function (caption, label, make) {
    var fig = document.createElement('figure')
    fig.className = 'cx-screen'
    var stage = document.createElement('div')
    stage.className = 'cx-stage'
    var canvas = document.createElement('canvas')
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
    return { fig: fig, canvas: canvas, ctx: canvas.getContext('2d'), make: make, visible: true }
  }

  Explorer.prototype.build = function () {
    var self = this
    this.root.innerHTML = ''
    this.screens = [this.screen('Above the prompt', 'window above the prompt', E.make)]
    if (E.card) this.screens.push(this.screen('The welcome card', 'welcome card', E.card))
    // Says what's drawn after each change, for a screen reader; quiet on the first draw.
    this.live = document.createElement('p')
    this.live.className = 'sr-only'
    this.live.setAttribute('aria-live', 'polite')
    this.root.appendChild(this.live)

    var controls = document.createElement('div')
    controls.className = 'cx-controls'
    ;(E.controls || []).forEach(function (c) { controls.appendChild(self.group(c)) })
    if (!E.controls || E.controls.length) {
      var actions = document.createElement('div')
      actions.className = 'cx-actions'
      var rnd = document.createElement('button')
      rnd.type = 'button'; rnd.className = 'cx-random'; rnd.textContent = 'Randomize'
      rnd.addEventListener('click', function () { self.randomize() })
      actions.appendChild(rnd)
      controls.appendChild(actions)
    }
    this.root.insertBefore(controls, this.screens[1] ? this.screens[1].fig : null)
  }

  Explorer.prototype.group = function (c) {
    var self = this
    var wrap = document.createElement('div')
    wrap.className = 'cx-group'
    var lab = document.createElement('span')
    lab.className = 'cx-label'; lab.textContent = c.label
    wrap.appendChild(lab)
    // A long list of choices (the weather) is a dropdown rather than a wall of buttons.
    if (c.values.length > 8 && window.cxSelect) {
      var dd = window.cxSelect(c.label, c.values, self.state[c.key], function (v) { self.state[c.key] = v; self.rebuild() })
      self.dropdowns[c.key] = dd
      wrap.appendChild(dd.el)
      return wrap
    }
    var seg = document.createElement('div')
    seg.className = 'cx-seg'; seg.dataset.field = c.key
    seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', c.label)
    c.values.forEach(function (o) {
      var b = document.createElement('button')
      b.type = 'button'; b.textContent = o.label; b.dataset.k = o.v
      mark(b, o.v === self.state[c.key])
      b.addEventListener('click', function () {
        self.state[c.key] = o.v
        Array.prototype.forEach.call(seg.children, function (ch) { mark(ch, ch.dataset.k === o.v) })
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
      Array.prototype.forEach.call(seg.children, function (ch) { mark(ch, ch.dataset.k === self.state[field]) })
    })
    for (var key in this.dropdowns) this.dropdowns[key].set(this.state[key])
  }

  Explorer.prototype.randomize = function () {
    var self = this
    ;(E.controls || []).forEach(function (c) { self.state[c.key] = pick(c.values).v })
    this.syncButtons()
    this.rebuild()
  }

  Explorer.prototype.rebuild = function () {
    var self = this
    this.screens = this.screens.filter(function (sc, i) {
      try { sc.drawing = sc.make(self.state) } catch (e) {
        // A card that can't draw leaves the window on its own; a window that can't, the banner.
        if (i === 0) throw e
        sc.fig.remove()
        return false
      }
      var cols = sc.drawing.columns, rows = sc.drawing.rows
      if (sc.canvas.width !== cols * CW || sc.canvas.height !== rows * CH) {
        sc.canvas.width = cols * CW
        sc.canvas.height = rows * CH
        sc.canvas.style.aspectRatio = sc.canvas.width + ' / ' + sc.canvas.height
        sc.image = sc.ctx.createImageData(sc.canvas.width, sc.canvas.height)
      }
      sc.cols = cols; sc.rows = rows
      sc.canvas.setAttribute('aria-label', 'Live ' + (E.name || 'theme') + ' ' + sc.canvas.dataset.what + ': ' + self.describe())
      self.draw(sc)
      return true
    })
    if (this.drawn) this.live.textContent = (E.name || 'Theme') + ': ' + this.describe()
    this.drawn = true
  }

  // What the controls have picked, in words: "Winter, Night, Snow".
  Explorer.prototype.describe = function () {
    var self = this
    return (E.controls || []).map(function (c) {
      var o = c.values.filter(function (v) { return v.v === self.state[c.key] })[0]
      return o ? o.label : self.state[c.key]
    }).join(', ')
  }

  Explorer.prototype.draw = function (sc) {
    var words = decode(sc.drawing.cells())
    var data = sc.image.data, W = sc.canvas.width, cols = sc.cols, rows = sc.rows
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var i = (r * cols + c) * 3, glyph = words[i], fg = words[i + 1], bg = words[i + 2]
      for (var y = 0; y < CH; y++) for (var x = 0; x < CW; x++) {
        var color = covers(glyph, x, y) ? fg : bg
        var o = ((r * CH + y) * W + c * CW + x) * 4
        data[o] = (color >> 16) & 0xff; data[o + 1] = (color >> 8) & 0xff; data[o + 2] = color & 0xff; data[o + 3] = 255
      }
    }
    sc.ctx.putImageData(sc.image, 0, 0)
  }

  Explorer.prototype.loop = function (t) {
    this.raf = requestAnimationFrame(this.loop)
    if (t - this.last < 60) return
    this.last = t
    var self = this
    this.screens.forEach(function (sc) {
      if (!sc.visible) return
      sc.drawing.step()
      self.draw(sc)
    })
  }

  Explorer.prototype.observeVisibility = function () {
    if (!window.IntersectionObserver) return
    this.screens.forEach(function (sc) {
      new IntersectionObserver(function (es) { sc.visible = es[0].isIntersecting }, { threshold: 0.05 }).observe(sc.canvas)
    })
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.theme-explorer'), function (el) {
      // The static banner comes back if the window itself can't draw.
      var banner = el.innerHTML
      try { new Explorer(el) } catch (e) { el.innerHTML = banner }
    })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
