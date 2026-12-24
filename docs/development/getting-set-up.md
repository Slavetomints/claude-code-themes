# Getting set up

What you need on your machine to work on the themes, and how to run them locally. For just installing and using the themes, see the [install guides](../install/linux.md) instead.

## What you need

- **Node 22.18 or newer**. The tools are TypeScript run directly by Node, no build step. `.nvmrc` names the major version CI uses, so `nvm use` (or `fnm use`) picks it; `package.json`'s `engines` names the minimum.
- **ImageMagick 7**, for rendering the preview images.
- **Claude Code**, to validate and test plugins. Testing is offline and needs no login. `npm ci` installs the version CI pins, as `npx claude`.
- **Ruby, Bundler and Jekyll**, only if you touch the promo site in `site/` (`cd site && bundle install`). `site/.ruby-version` names the Ruby CI uses, which rbenv, asdf and chruby pick up inside `site/`.

Check each:

```sh
node --version     # v22.18.0 or newer
magick --version   # Version: ImageMagick 7.x
claude --version   # any recent version; npx --no-install claude --version for CI's
cd site && ruby --version   # ruby 3.4.x, only for the site
```

## Clone and bootstrap

```sh
git clone https://github.com/Slavetomints/claude-code-themes
cd claude-code-themes
npm ci                 # the pinned CI tools (Claude Code, commitlint); the themes themselves have no deps
```

## Try the themes while you work

Install them from your clone so Claude Code reads them from the folder you are editing:

```sh
claude plugin marketplace add ./claude-code-themes
claude plugin install campfire-window@slavetomints-themes
```

After editing a plugin, run `/reload-plugins` in Claude Code to see the change, and `/welcome` to redraw the welcome card.

## Running it locally

```sh
claude plugin test plugins/<theme>            # offline, no login
claude plugin validate --strict plugins/<theme>   # add --profile directory for the directory checks
tools/preview.sh                              # every theme's preview images
cd site && bundle exec jekyll serve           # the promo site at http://localhost:4000
```

When you are ready to open a pull request, see [commits and pull requests](commits-and-prs.md).
