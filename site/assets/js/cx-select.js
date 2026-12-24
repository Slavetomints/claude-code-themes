// The playgrounds' dropdown: a button that opens a list of choices, styled like the rest of
// the site (a native <select> opens the browser's own popup, which CSS can't reach). It
// follows the ARIA select-only combobox pattern: the button is the combobox, the list a
// listbox, and the keys work as a native select's do (arrows, Home, End, Enter, Space,
// Escape, and typing a letter to jump).
(function () {
  'use strict'
  var count = 0

  // values: [{ v, label }]. Returns the element and set(v), which shows v without firing onChange.
  window.cxSelect = function (label, values, value, onChange) {
    var id = 'cx-list-' + ++count
    var wrap = document.createElement('div')
    wrap.className = 'cx-dd'

    var button = document.createElement('button')
    button.type = 'button'
    button.className = 'cx-select'
    button.setAttribute('role', 'combobox')
    button.setAttribute('aria-haspopup', 'listbox')
    button.setAttribute('aria-expanded', 'false')
    button.setAttribute('aria-controls', id)
    button.setAttribute('aria-label', label)

    var list = document.createElement('ul')
    list.className = 'cx-list'
    list.id = id
    list.setAttribute('role', 'listbox')
    list.setAttribute('aria-label', label)
    list.tabIndex = -1
    list.hidden = true

    var items = values.map(function (o, i) {
      var li = document.createElement('li')
      li.id = id + '-' + i
      li.setAttribute('role', 'option')
      li.textContent = o.label
      li.dataset.v = o.v
      li.addEventListener('click', function () { choose(i); close() })
      li.addEventListener('mousemove', function () { if (i !== active) focusItem(i, true) })
      list.appendChild(li)
      return li
    })

    // A press anywhere in the list (an option, its padding, its scrollbar) keeps focus on the
    // button, so the list stays open while it is scrolled or picked from.
    list.addEventListener('mousedown', function (e) { e.preventDefault() })

    var chosen = 0, active = 0
    function indexOf(v) { for (var i = 0; i < values.length; i++) if (values[i].v === v) return i; return 0 }
    function show(i) {
      chosen = i
      button.textContent = values[i].label
      items.forEach(function (li, j) { li.setAttribute('aria-selected', j === i ? 'true' : 'false') })
    }
    // byMouse: the pointer is already over it, so the list doesn't scroll under it.
    function focusItem(i, byMouse) {
      active = Math.max(0, Math.min(values.length - 1, i))
      items.forEach(function (li, j) { li.classList.toggle('active', j === active) })
      button.setAttribute('aria-activedescendant', items[active].id)
      if (byMouse) return
      var li = items[active]
      if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop
      else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight
    }
    function choose(i) {
      if (i === chosen) return
      show(i)
      onChange(values[i].v)
    }
    function isOpen() { return !list.hidden }
    function open() {
      if (isOpen()) return
      list.hidden = false
      button.setAttribute('aria-expanded', 'true')
      focusItem(chosen)
      document.addEventListener('mousedown', outside, true)
    }
    function close() {
      if (!isOpen()) return
      list.hidden = true
      button.setAttribute('aria-expanded', 'false')
      button.removeAttribute('aria-activedescendant')
      document.removeEventListener('mousedown', outside, true)
    }
    function outside(e) { if (!wrap.contains(e.target)) close() }

    var typed = '', typedAt = 0
    // Whether a typed run is under way, so a space joins it ("heavy s") instead of picking.
    function isTyping() { return typed !== '' && Date.now() - typedAt <= 700 }
    function jump(ch) {
      var now = Date.now()
      typed = now - typedAt > 700 ? ch : typed + ch
      typedAt = now
      // A new letter starts after the current choice; more letters refine from it.
      var start = typed.length > 1 ? active : active + 1
      for (var k = 0; k < values.length; k++) {
        var i = (start + k) % values.length
        if (values[i].label.toLowerCase().indexOf(typed) === 0) return i
      }
      return -1
    }

    button.addEventListener('click', function () { if (isOpen()) close(); else open() })
    button.addEventListener('blur', close)
    button.addEventListener('keydown', function (e) {
      var k = e.key
      if (k === ' ' && isTyping()) {
        e.preventDefault()
        var t = jump(' ')
        if (t >= 0) { if (isOpen()) focusItem(t); else { active = t; choose(t) } }
        return
      }
      if (!isOpen()) {
        if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter' || k === ' ') { e.preventDefault(); open() }
        else if (k === 'Home') { e.preventDefault(); choose(0) }
        else if (k === 'End') { e.preventDefault(); choose(values.length - 1) }
        else if (k.length === 1 && /\S/.test(k)) { active = chosen; var j = jump(k.toLowerCase()); if (j >= 0) { active = j; choose(j) } }
        return
      }
      if (k === 'ArrowDown') { e.preventDefault(); focusItem(active + 1) }
      else if (k === 'ArrowUp') { e.preventDefault(); focusItem(active - 1) }
      else if (k === 'Home') { e.preventDefault(); focusItem(0) }
      else if (k === 'End') { e.preventDefault(); focusItem(values.length - 1) }
      else if (k === 'PageDown') { e.preventDefault(); focusItem(active + 8) }
      else if (k === 'PageUp') { e.preventDefault(); focusItem(active - 8) }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(active); close() }
      else if (k === 'Escape') { e.preventDefault(); close() }
      else if (k === 'Tab') { choose(active); close() }
      else if (k.length === 1 && /\S/.test(k)) { var i = jump(k.toLowerCase()); if (i >= 0) focusItem(i) }
    })

    // A button clicks on Space's keyup; keydown already acted on it, so that click is dropped.
    button.addEventListener('keyup', function (e) { if (e.key === ' ') e.preventDefault() })

    show(indexOf(value))
    wrap.appendChild(button)
    wrap.appendChild(list)
    return { el: wrap, set: function (v) { show(indexOf(v)) } }
  }
})()
