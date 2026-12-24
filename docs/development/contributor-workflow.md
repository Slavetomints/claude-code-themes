# The contributor workflow

How a change gets from an idea to a release, who does each step, and the label that marks where it stands.

```text
  you                          a maintainer                    CI
  ───                          ────────────                    ──
  open an issue (a form) ────► triage ──► status: accepting prs
  comment "I'll take it" ────► status: claimed
  branch, build, test
  npm run check
  open a pull request ───────► status: in progress ◄─────────── checks run
  answer review, push fixes ◄─ review                           checks rerun
                               squash merge ──────────────────► the site deploys
                               (later) tag a release ─────────► release.yml publishes it
```

## 1. Open an issue

Every change starts as an issue, through the form that fits ([new issue](https://github.com/Slavetomints/claude-code-themes/issues/new/choose)):

| You have | Form |
| --- | --- |
| A theme in mind | Theme idea |
| A city for the city theme | City request |
| Something broken | Bug |
| A change, to a theme, the site, the tooling or CI | Feature request |
| A doc that's wrong, unclear or missing | Documentation problem |
| A theme that draws wrong in your terminal | Terminal report |

Search first; if it's already there, add to that one. Every new issue gets `status: needs triage`.

## 2. Triage

A maintainer reads it and gives it a [status](../../CONTRIBUTING.md#finding-something-to-work-on): `accepting prs` when it's ready for anyone, `needs reproduction` or `awaiting response` when something's missing, or closes it with a reason. A new theme needs the maintainer's go-ahead on the idea before it's built.

## 3. Claim it

Comment that you're taking it. A maintainer sets `status: claimed` so nobody else starts it too. If you stop, say so, and it goes back to `accepting prs`. A `good first issue` is a good start: small, with a suggested fix and where to look.

## 4. Build it

Fork the repo, or branch if you have access, with a branch named `type/scope/subject` (`fix/shared/keep-the-whole-branch-name`); the pull request's title is set from it. Then:

- set up once with [getting set up](getting-set-up.md), and work in a git worktree if your installed themes load from your clone;
- follow the [code standards](code-standards.md), and the guide for your change: [add a city](add-a-city.md), [add a theme](add-a-theme.md), [the shared engine](shared-engine.md);
- add the tests it needs ([testing](testing.md)), and regenerate the previews if what a theme draws changes;
- commit in [Conventional Commits](commits-and-prs.md#commit-messages).

Run `npm run check`; it runs everything CI will.

## 5. Open the pull request

Fill in the template. It needs `Closes #<issue>` (the Linked Issue check fails without it), what changed, how you tested it, and before-and-after screenshots for a change you can see. The checks start on their own; the issue moves to `status: in progress`.

## 6. Review

A maintainer reviews it against [review expectations](review-expectations.md) and may ask for changes. Push them to the same branch; the checks rerun. A pull request that goes quiet for 60 days gets a nudge, and closes 14 days later unless something happens.

## 7. Merge

Once every required check is green and the branch is up to date with `main`, a maintainer squash-merges it. Its issue closes, the site redeploys from `main`, and your change is in the next release.

## 8. Release

Releases ship every theme together at one version. A maintainer bumps the versions and the CHANGELOG, then pushes a `v<version>` tag, and `release.yml` publishes it ([maintaining](maintaining.md#releasing)). People get it with `/plugin marketplace update`.
