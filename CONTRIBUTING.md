# Contributing

Thanks for wanting to help. This page is a map; each answer points to a focused guide in [`docs/`](docs/), which also reads on the website once this ships.

Ideas you don't want to build yourself are welcome as [issues](https://github.com/Slavetomints/claude-code-themes/issues/new/choose).

No setup at all: [![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Slavetomints/claude-code-themes) opens the repo in a ready container with every tool installed.

## What do you want to do?

- **Install and use the themes**: the install guides for [Linux](docs/install/linux.md), [macOS](docs/install/macos.md) and [Windows](docs/install/windows.md).
- **Add a city** to the city theme: one small data file, and the best first contribution. [Add a city](docs/development/add-a-city.md).
- **Add a whole theme**: a bigger job, with a checklist. [Add a whole theme](docs/development/add-a-theme.md).
- **Fix a bug or make a change**: [set up your machine](docs/development/getting-set-up.md), [open an issue first](docs/development/commits-and-prs.md#issues-come-first), then follow [commits and pull requests](docs/development/commits-and-prs.md).
- **Change something every theme shares**: [changing the shared engine](docs/development/shared-engine.md).
- **Understand how the project is put together**: [how it fits together](docs/development/architecture.md).
- **Write code that reads like the rest**: the [code standards](docs/development/code-standards.md).
- **Work with an AI coding tool**: point it at [AGENTS.md](AGENTS.md), the rules any agent needs here (Claude Code reads them through `CLAUDE.md`).
- **Look up a word** (cell, spec, conditions, drift, takeover): the [glossary](docs/development/glossary.md).

## Finding something to work on

Every open issue carries one `status:` label saying where it stands:

| Label | Means | What to do |
| --- | --- | --- |
| `status: accepting prs` | Ready to pick up. | Comment that you're taking it. `good first issue` marks the small, well-defined ones. |
| `status: claimed` | Someone said they'll take it. | Pick another, or ask in the issue if it's been quiet a while. |
| `status: in progress` | A pull request is open for it. | Review it, or pick another. |
| `status: needs triage` | New; a maintainer hasn't sorted it yet. | Wait, or add what you know. Every new issue starts here. |
| `status: needs reproduction` | A bug nobody has seen happen again yet. | Try it and say what you found. |
| `status: awaiting response` | Waiting on whoever opened it. | Nothing, unless that's you. |
| `status: blocked` | Waiting on something else, named in the issue. | Help with the blocker, if you can. |

Issues and pull requests that go quiet for 60 days get a nudge and `status: stale`, and close 14 days later unless something happens; anything accepting PRs, claimed, in progress or blocked is never nudged.

## The short version

The whole path, from issue to release and who does each step, is in [the contributor workflow](docs/development/contributor-workflow.md).

- There should be an [issue before a pull request](docs/development/commits-and-prs.md#issues-come-first); link it with `Closes #123`.
- Work on a branch named `type/scope/subject`; the PR title is set from it automatically.
- Before you push, `npm run check` runs every check CI runs ([getting set up](docs/development/getting-set-up.md#running-it-locally)).
- [Commits and PR titles](docs/development/commits-and-prs.md) follow [Conventional Commits](https://www.conventionalcommits.org).
- A change to what a theme draws ships **screenshots** in its pull request.
- How pull requests are reviewed: [review expectations](docs/development/review-expectations.md).
- Be kind: the [Code of Conduct](CODE_OF_CONDUCT.md). Found a vulnerability? [Security](SECURITY.md).
