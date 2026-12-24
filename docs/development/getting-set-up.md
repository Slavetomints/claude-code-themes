# Getting set up

What you need on your machine to work on the themes, and how to run them locally. For just installing and using the themes, see the [install guides](../install/linux.md) instead.

## What you need

- **Node 22.18 or newer** (`node --version`). The tools are TypeScript run directly by Node, no build step.
- **ImageMagick 7** (`magick --version`), for rendering the preview images.
- **Claude Code** (`claude --version`), to validate and test plugins. Testing is offline and needs no login.
- **Ruby, Bundler and Jekyll**, only if you touch the promo site in `site/` (`cd site && bundle install`).

## Clone and bootstrap

```sh
git clone https://github.com/Slavetomints/claude-code-themes
cd claude-code-themes
npm ci                 # the pinned CI tools (Claude Code, commitlint); the themes themselves have no deps
```

## Your editor

Any editor works: `.editorconfig` sets two-space indents, LF line endings and a final newline. In VS Code (or VSCodium), opening the folder suggests the extensions for the linters CI runs (ESLint, markdownlint, YAML, ruff, typos, EditorConfig), and `.vscode/settings.json`:

- fixes what ESLint can when you save; nothing reformats the file, since formatting is by hand ([code standards](code-standards.md));
- uses the TypeScript `npm ci` installs;
- marks each plugin's `hooks/shared/` read-only, because it's a copy of `shared/`, so you edit the root instead;
- keeps generated files and build output out of search.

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
