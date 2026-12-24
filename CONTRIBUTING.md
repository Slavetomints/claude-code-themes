# Contributing

Thanks for wanting to help. This page is a map; each answer points to a focused guide in [`docs/`](docs/), which also reads on the website once this ships.

Ideas you don't want to build yourself are welcome as [issues](https://github.com/Slavetomints/claude-code-themes/issues/new/choose).

## What do you want to do?

- **Install and use the themes**: the install guides for [Linux](docs/install/linux.md), [macOS](docs/install/macos.md) and [Windows](docs/install/windows.md).
- **Add a city** to the city theme: one small data file, and the best first contribution. [Add a city](docs/development/add-a-city.md).
- **Add a whole theme**: a bigger job, with a checklist. [Add a whole theme](docs/development/add-a-theme.md).
- **Fix a bug or make a change**: [set up your machine](docs/development/getting-set-up.md), [open an issue first](docs/development/commits-and-prs.md#issues-come-first), then follow [commits and pull requests](docs/development/commits-and-prs.md).
- **Change something every theme shares**: [changing the shared engine](docs/development/shared-engine.md).
- **Understand how the project is put together**: [how it fits together](docs/development/architecture.md).
- **Write code that reads like the rest**: the [code standards](docs/development/code-standards.md).

## The short version

- There should be an [issue before a pull request](docs/development/commits-and-prs.md#issues-come-first); link it with `Closes #123`.
- Work on a branch named `type/scope/subject`; the PR title is set from it automatically.
- [Commits and PR titles](docs/development/commits-and-prs.md) follow [Conventional Commits](https://www.conventionalcommits.org).
- A change to what a theme draws ships **screenshots** in its pull request.
- How pull requests are reviewed: [review expectations](docs/development/review-expectations.md).
- Be kind: the [Code of Conduct](CODE_OF_CONDUCT.md). Found a vulnerability? [Security](SECURITY.md).
