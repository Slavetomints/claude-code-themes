# Review expectations

What happens to a pull request after you open it: the checks that run automatically, and what a maintainer looks at by hand.

## CI checks on a pull request

A PR to `main` must pass all of these before it can merge. You can push fixes after opening it; green is a merge requirement, not a one-shot. The required checks are `test`, `commitlint`, `actionlint`, `shellcheck`, `typos` and `size`; the rest run and are worth keeping green, but don't block.

- **test** (`test.yml`) - the main gate. Checks the shared engine is synced (`tools/sync-shared.sh --check`), that every plugin is on one version matching `CHANGELOG.md` (`tools/check-versions.sh`), runs strict and directory validation on each plugin, and runs every plugin's tests. Its `test-other-os` jobs run the tests again on macOS and Windows. Build and run it locally with `claude plugin test plugins/<theme>` and `claude plugin validate --strict plugins/<theme>`.
- **commitlint** (`commits.yml`) - every commit in the PR and the PR title follow Conventional Commits (`type(scope): subject`, lowercase, at most 72 chars). Dependabot's bump commits are skipped.
- **actionlint / shellcheck / typos** (`lint.yml`) - the workflow YAML is valid, `tools/*.sh` are clean, and there are no spelling mistakes. Generated files are excluded in `_typos.toml`.
- **size** (`size.yml`) - labels the PR by size, ignoring generated files and the `shared/` copies.
- **links** (`links.yml`) - lychee checks the Markdown links. A new theme's README points at its live-site image and `blob/main` docs, which only exist after merge, so this can be red on a new-theme PR until it lands; it is not a required check.
- **site** (`site.yml`) - builds the Jekyll site and runs htmlproofer over it. A theme listed in `site/_data/themes.yml` with no `site/_themes/<slug>.md` page fails here, so add the page.
- **previews** (`previews.yml`) - on PRs that touch a theme's drawing, renders its previews and uploads them as a run artifact.
- **CodeQL / Scorecard** (`codeql.yml`, `scorecard.yml`) - code scanning and OpenSSF Scorecard.
- **labeler / welcome** - add labels from the paths changed, and greet a first-time contributor.

## What a maintainer checks by hand

- **It links an issue.** See [Issues come first](commits-and-prs.md#issues-come-first).
- **Screenshots.** A PR that changes what a theme draws embeds the regenerated previews in its description, so the visual change is reviewable without building. A new theme or city shows its full preview set.
- **The art reads.** Landmarks are recognizable and at sensible relative heights; water isn't forced where a river or bay isn't a defining feature; the scene works across the four seasons, the times of day and the weathers, and at night.
- **The shared engine stays shared.** Changes to the engine are made in `shared/` at the root and synced, never edited in a plugin's copy.
- **The checklist is complete.** A new theme or city also updated the website (the `site/_themes/<slug>.md` page and its images) and the docs (`docs/`, the README), per [CONTRIBUTING](../../CONTRIBUTING.md).
- **No secrets or session links.** No Claude session URL in a commit message or PR description; no keys, accounts or tracking added.
- **It doesn't reopen a settled decision by accident.** [Settled decisions](decisions.md) lists the choices made on purpose (no npm dependencies in the themes, one shared version, every engine call in one file, and more); changing one starts with an issue.

## Merging

Required reviews are off while this is a solo project (GitHub won't let you approve your own PR). Once the required checks are green and the branch is up to date with `main`, it squash-merges, and the PR title becomes the commit on `main`.
