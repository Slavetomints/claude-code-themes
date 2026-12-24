// Client-side filter for the docs sidebar. Matches the query against each page's title and,
// once the generated index loads, its text; hides non-matching links and empty sections. A
// parent (the City theme, with its cities nested under it) stays visible when a child matches.
// Self-hosted, no external search service. With JS off, the full sidebar is still there.
(function () {
  'use strict'
  var input = document.querySelector('.docs-search')
  if (!input) return
  var nav = document.querySelector('.docs-nav')
  var links = Array.prototype.slice.call(nav.querySelectorAll('.docs-side-list a'))
  var items = Array.prototype.slice.call(nav.querySelectorAll('.docs-side-list li'))
  var sections = Array.prototype.slice.call(nav.querySelectorAll('.docs-side-sec'))
  var empty = document.querySelector('.docs-side-empty')
  var home = document.querySelector('.docs-side-home')
  var text = {}

  function matches(a, q) {
    return q === '' || (a.textContent + ' ' + (text[a.getAttribute('href')] || '')).toLowerCase().indexOf(q) !== -1
  }

  function apply() {
    var q = input.value.toLowerCase().trim()
    var any = false
    // A list item is shown when any link in its subtree (itself or a nested city) matches.
    items.forEach(function (li) {
      var show = Array.prototype.some.call(li.querySelectorAll('a'), function (a) { return matches(a, q) })
      li.style.display = show ? '' : 'none'
      if (show) any = true
    })
    sections.forEach(function (sec) {
      var show = Array.prototype.some.call(sec.querySelectorAll('li'), function (li) { return li.style.display !== 'none' })
      sec.style.display = show ? '' : 'none'
    })
    if (empty) empty.hidden = any || q === ''
    if (home) home.style.display = q === '' ? '' : 'none'
  }

  input.addEventListener('input', apply)
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var first = links.filter(function (a) { return matches(a, input.value.toLowerCase().trim()) })[0]
      if (first) window.location.href = first.href
    } else if (e.key === 'Escape') {
      input.value = ''
      apply()
    }
  })

  // The page names the index with its version, so a fresh index isn't served from cache.
  fetch(input.getAttribute('data-index') || '/assets/docs/search-index.json')
    .then(function (r) { return r.json() })
    .then(function (idx) {
      idx.forEach(function (e) { text[e.url] = e.text })
      // A search typed while the index was loading matched titles only; run it again in full.
      if (input.value.trim() !== '') apply()
    })
    .catch(function () { /* titles-only search still works */ })
})()
