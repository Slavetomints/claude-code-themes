# Commits and pull requests

How a change gets from your clone to `main`: an issue first, then a well-named branch, then a pull request. How that PR is reviewed is its own page, [review expectations](review-expectations.md).

## Issues come first

Before you open a pull request, there should be an issue, and the PR should link it (`Closes #123`). This applies to a new theme or city, a bug fix, or any non-trivial change. It prevents duplicate work, lets us agree on direction before you build, and gives the change a paper trail. If an issue already exists, comment that you're taking it; if not, open one; if you're unsure, open one and ask. The Linked Issue check fails a pull request whose description has no `Closes #123` (or `Fixes`, `Resolves`) and leaves a comment saying how to add one; it passes as soon as you edit the description. Dependabot is exempt, and a maintainer can waive the rule for a one-off, such as a typo fix, with the `status: no linked issue` label.

## Commit messages

Commits and PR titles follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope): subject`, lowercase subject, at most 72 characters, no trailing period. For a new city that's `feat(city): add seattle`. The types are feat, fix, docs, style, refactor, perf, test, build, ci, chore and revert. The scope, when given, is a theme (`cabin`, `city`, `space`, `neon`, `train`, `campfire`, `christmas`, `newyear`, `lighthouse`, `garden`, `wrigleyville`, `workstation`, `diner`) or `shared`, `site`, `tools`, `ci`, `deps` or `release`. A commitlint check on every PR says exactly what to fix.

## Branches and pull requests

Work on a branch named `type/scope/subject` or `type/subject`, with dashes for spaces, like `feat/christmas/add-the-tree` or `docs/update-readme`. When the PR opens, a workflow sets its title from the branch name, so there's no title to edit by hand.

A pull request that adds or changes what a theme draws (a scene, palette, landmark or layout) **includes screenshots** of the result in its description, so the visual change is reviewable without building. Embed the regenerated preview images. Tick the template's boxes.

`main` is protected: PRs need the test, commitlint, actionlint, shellcheck, typos and size checks green, and no force pushes.

## Privacy

No accounts, keys, analytics or tracking, ever. If a change makes a new network request, name the host in the [README's Privacy table](../../README.md#privacy), in that plugin's README, and in its `network.hosts` in `plugin.json`.
