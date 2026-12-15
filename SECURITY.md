# Security

## Reporting a vulnerability

Please report security problems privately, through GitHub's [private vulnerability reporting](https://github.com/Slavetomints/claude-code-themes/security/advisories/new), not in a public issue. Say which theme and version, what an attacker could do, and how to reproduce it. You'll get a reply within a week.

## What's in scope

The themes run as Claude Code plugins on your machine. The only files they write are their own color theme in `~/.claude/themes/` and their own plugin store; the only commands they run are `date +%z` (for your time zone) and `git status --porcelain=v1 --branch` (for the welcome card's branch line); and the only network requests they make are the ones listed in the README's [Privacy](README.md#privacy) section. Anything that breaks those promises is in scope, as is anything in the promo site or the GitHub workflows.

## Supported versions

Only the latest release gets fixes. Every theme shares one version; see [CHANGELOG.md](CHANGELOG.md).
