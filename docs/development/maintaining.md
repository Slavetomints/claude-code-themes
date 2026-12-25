# Maintaining

For whoever has write access: triage, merging, releasing and keeping the tools current. Contributors don't need this page; [CONTRIBUTING](../../CONTRIBUTING.md) is theirs.

## Triage

Every issue starts with `status: needs triage` (each form adds it). Triage means reading it, then giving it one status:

| It is | Label it |
| --- | --- |
| Clear, wanted, and anyone could do it | `status: accepting prs`; add `good first issue` if it's small and well defined (a suggested fix and a "where to start" help) |
| A bug you can't reproduce yet | `status: needs reproduction`, and ask for the steps, OS, terminal and `claude --version` |
| Missing something only the reporter knows | `status: awaiting response` |
| Waiting on something else | `status: blocked`, naming the blocker in a comment |
| Not going to happen | close it as not planned, with `status: wontfix`, `status: duplicate` or `status: invalid` and a sentence why |

When someone comments that they're taking an issue, set `status: claimed`; when their pull request opens, `status: in progress`. Keep the type, theme and area labels right too: `labeler.yml` labels pull requests by the files they touch, but issues are labeled by hand.

A plan with several pieces becomes a tracking issue (the Tracking issue form) with each piece as a sub-issue; close the tracking issue when its last sub-issue closes. The stale workflow nudges anything quiet for 60 days and closes it 14 days later, except what's accepting PRs, claimed, in progress or blocked.

## Reviewing and merging

[Review expectations](review-expectations.md) lists what CI checks and what to check by hand. Before merging:

- Every required check is green: `test`, `commitlint`, `actionlint`, `shellcheck`, `typos` and `size`. Fix anything else that's red too, or say in the PR why it's unrelated.
- The branch is up to date with `main` (branch protection requires it); `gh pr update-branch <n>` updates it. After each merge, the other open pull requests fall behind and rerun CI.
- It links an issue (the Linked Issue check), and a change to what a theme draws shows its previews.

Merge with **squash**. The squash commit takes the PR title (or, for a single-commit PR, that commit's title) and the PR's commit messages as its body; `pr-title.yml` sets the title from the branch name, and commitlint checks it and every commit, so `main` stays Conventional Commits.

**Branch protection on `main`:** the required checks above, up to date before merging, no force pushes. Required reviews are off on purpose while this is a one-maintainer project, because GitHub won't let you approve your own pull request. When a second maintainer joins, turn on one required approval and dismissing stale approvals on new commits.

## Releasing

A release ships every theme together at one version ([settled decisions](decisions.md#every-theme-shares-one-version)).

1. On a branch, bump `version` in all thirteen `plugins/*/.claude-plugin/plugin.json` to the new number.
2. In `CHANGELOG.md`, turn the **Unreleased** section into the release: rename its heading to `## [1.5.0](https://github.com/Slavetomints/claude-code-themes/compare/v1.4.0...v1.5.0) - <date>`, add a fresh empty `## [Unreleased](.../compare/v1.5.0...main)` above it, and list anyone whose first pull request is in the release under `### New contributors`. `tools/check-versions.sh` checks that the versions agree and match the newest released entry.
3. Open the PR (`chore(release): v1.5.0`), and merge it once it's green.
4. Tag the merge commit on `main` and push the tag:

   ```sh
   git tag v1.5.0 && git push origin v1.5.0
   ```

`release.yml` then checks the tag against the versions and the CHANGELOG, publishes the GitHub release with that CHANGELOG entry and the install lines, and adds each plugin's own `<plugin>--v<version>` tag with `claude plugin tag`. Those are the only tags this repo uses.

Adding a city doesn't need a release on its own; it ships with the next one.

### Keeping the changelog

`CHANGELOG.md` follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Each merged pull request that changes what people see adds a line under **Unreleased**, in its section (Added, Changed, Fixed, Security, or Docs and tooling), with a link to the pull request. Write what changed for someone using the themes, not the commit subject. A pull request that adds a theme moves every version up, so it does the release's rename too.

## Dependencies

Dependabot opens grouped pull requests weekly for the GitHub Actions, the npm tools and the site's gems (`.github/dependabot.yml`), each labeled `type: dependencies`. They skip the Linked Issue check.

- **Actions** stay pinned to a full commit SHA with the version in a comment; the repository requires it.
- **Claude Code**: a bump also needs its install script approved for the new version, or `tools/check-versions.sh` fails the `test` job. On the Dependabot branch, run `npm install-scripts approve @anthropic-ai/claude-code` and commit the `package.json` change. Then check the themes still pass on the new version; its test runtime has changed speed before (#228).
- **The site's gems**: build the site and run htmlproofer on the branch before merging (`npm run check -- --site`).

## Keeping the docs true

A change to what a theme draws updates `docs/<theme>.md` and the showcase. A new rule or process goes in the guide it belongs to, and a choice made on purpose gets an entry in [settled decisions](decisions.md). The site's `/docs` section is rendered from `docs/` on every deploy, so there's nothing to copy by hand.
