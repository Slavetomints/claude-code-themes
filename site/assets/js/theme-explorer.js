// Generic theme playground. A theme's bundle sets window.ThemeEngine with a make(state)
// that returns a drawing ({ columns, rows, step, cells }) and a list of controls; this script
// runs it on a canvas with those controls. Progressive enhancement: with no engine or canvas,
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

  function Explorer(root) {
    this.root = root
    this.state = {}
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

  Explorer.prototype.build = function () {
    var self = this
    this.root.innerHTML = ''
    var stage = document.createElement('div')
    stage.className = 'cx-stage'
    var canvas = document.createElement('canvas')
    canvas.className = 'cx-canvas'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', 'Live ' + (E.name || 'theme') + ' scene')
    stage.appendChild(canvas)
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')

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
    this.root.appendChild(stage)
    this.root.appendChild(controls)
  }

  Explorer.prototype.group = function (c) {
    var self = this
    var wrap = document.createElement('div')
    wrap.className = 'cx-group'
    var lab = document.createElement('span')
    lab.className = 'cx-label'; lab.textContent = c.label
    wrap.appendChild(lab)
    // A long list of choices (the weather) is a dropdown rather than a wall of buttons.
    if (c.values.length > 8) {
      var sel = document.createElement('select')
      sel.className = 'cx-select'; sel.dataset.field = c.key
      sel.setAttribute('aria-label', c.label)
      c.values.forEach(function (o) {
        var opt = document.createElement('option')
        opt.value = o.v; opt.textContent = o.label
        sel.appendChild(opt)
      })
      sel.value = self.state[c.key]
      sel.addEventListener('change', function () { self.state[c.key] = sel.value; self.rebuild() })
      wrap.appendChild(sel)
      return wrap
    }
    var seg = document.createElement('div')
    seg.className = 'cx-seg'; seg.dataset.field = c.key
    c.values.forEach(function (o) {
      var b = document.createElement('button')
      b.type = 'button'; b.textContent = o.label; b.dataset.k = o.v
      if (o.v === self.state[c.key]) b.className = 'on'
      b.addEventListener('click', function () {
        self.state[c.key] = o.v
        Array.prototype.forEach.call(seg.children, function (ch) { ch.className = ch.dataset.k === o.v ? 'on' : '' })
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
      Array.prototype.forEach.call(seg.children, function (ch) { ch.className = ch.dataset.k === self.state[field] ? 'on' : '' })
    })
    Array.prototype.forEach.call(this.root.querySelectorAll('.cx-select'), function (sel) { sel.value = self.state[sel.dataset.field] })
  }

  Explorer.prototype.randomize = function () {
    var self = this
    ;(E.controls || []).forEach(function (c) { self.state[c.key] = pick(c.values).v })
    this.syncButtons()
    this.rebuild()
  }

  Explorer.prototype.rebuild = function () {
    this.drawing = E.make(this.state)
    var cols = this.drawing.columns, rows = this.drawing.rows
    if (this.canvas.width !== cols * CW || this.canvas.height !== rows * CH) {
      this.canvas.width = cols * CW
      this.canvas.height = rows * CH
      this.image = this.ctx.createImageData(this.canvas.width, this.canvas.height)
    }
    this.cols = cols; this.rows = rows
    this.draw()
  }

  Explorer.prototype.draw = function () {
    var words = decode(this.drawing.cells())
    var data = this.image.data, W = this.canvas.width, cols = this.cols, rows = this.rows
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var i = (r * cols + c) * 3, glyph = words[i], fg = words[i + 1], bg = words[i + 2]
      for (var y = 0; y < CH; y++) for (var x = 0; x < CW; x++) {
        var color = covers(glyph, x, y) ? fg : bg
        var o = ((r * CH + y) * W + c * CW + x) * 4
        data[o] = (color >> 16) & 0xff; data[o + 1] = (color >> 8) & 0xff; data[o + 2] = color & 0xff; data[o + 3] = 255
      }
    }
    this.ctx.putImageData(this.image, 0, 0)
  }

  Explorer.prototype.loop = function (t) {
    this.raf = requestAnimationFrame(this.loop)
    if (t - this.last < 60) return
    this.last = t
    if (this.visible === false) return
    this.drawing.step()
    this.draw()
  }

  Explorer.prototype.observeVisibility = function () {
    var self = this
    this.visible = true
    if (!window.IntersectionObserver) return
    new IntersectionObserver(function (es) { self.visible = es[0].isIntersecting }, { threshold: 0.05 }).observe(this.canvas)
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.theme-explorer'), function (el) {
      try { new Explorer(el) } catch (e) { /* leave the fallback banner */ }
    })
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
