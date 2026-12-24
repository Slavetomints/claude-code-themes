---
layout: default
title: Docs
permalink: /docs/
---
<div class="wrap docs-grid">
  {% include docs-nav.html %}

  <article class="docs-main docs-home reveal">
    <h1 class="docs-h1">Documentation</h1>
    <p class="docs-home-lede">Every theme and city, and the guides for building them. The same docs that live in the repo, here on the web. Search above, or pick a section from the sidebar.</p>

    <div class="docs-cards">
      <a class="docs-card" href="{{ '/docs/install/linux/' | relative_url }}">
        <h2>Install</h2>
        <p>Add the themes to Claude Code on Linux, macOS or Windows.</p>
      </a>
      <a class="docs-card" href="{{ '/docs/cabin-window/' | relative_url }}">
        <h2>The themes</h2>
        <p>What each one draws through the seasons, sun and weather, and how to turn it on.</p>
      </a>
      <a class="docs-card" href="{{ '/docs/city-window/' | relative_url }}">
        <h2>The cities</h2>
        <p>Eleven real skylines for the city theme, each with its own landmarks.</p>
      </a>
      <a class="docs-card" href="{{ '/docs/contributing/' | relative_url }}">
        <h2>Contributing</h2>
        <p>Add a city or a whole theme, set up your machine, and how changes get reviewed.</p>
      </a>
    </div>
  </article>
</div>
<script src="{{ '/assets/js/docs-search.js' | versioned | relative_url }}" defer></script>
