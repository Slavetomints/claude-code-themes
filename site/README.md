# The claude-code-themes site

A one-page Jekyll site that shows off every theme, with copy-to-clipboard install commands.

## Run it locally

```sh
cd site
bundle install
bundle exec jekyll serve --port 4000 --livereload
```

Then open <http://localhost:4000>.

## Add a theme to it

Add an entry to `_data/themes.yml` (name, plugin, color theme, accent color, tagline, a few
points, and two images) and copy its preview images into `assets/img/`. The page builds
itself from that list. Upcoming themes are in `_data/coming.yml`.

## Publish it

To put it on a subdomain with GitHub Pages: add a `CNAME` file here with the domain (for
example `themes.slavetomints.com`), point a `CNAME` DNS record for that subdomain at
`slavetomints.github.io`, and publish the `site/` folder with a GitHub Actions workflow
(GitHub Pages only builds from the repository root or `docs/` on its own).
