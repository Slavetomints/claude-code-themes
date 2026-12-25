<!--
Thanks for the pull request. Each section has a note on what a good answer looks like;
delete the notes as you fill it in. Not finished? Open it as a draft for early feedback.
-->

- [ ] I read [CONTRIBUTING](https://github.com/Slavetomints/claude-code-themes/blob/main/CONTRIBUTING.md) and the [code standards](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/development/code-standards.md).
- [ ] I agree to follow the [Code of Conduct](https://github.com/Slavetomints/claude-code-themes/blob/main/CODE_OF_CONDUCT.md).

## Summary

<!-- A sentence or two: what this changes, and why. "The card cut branch names at the first dot; it now keeps the whole name." -->

Closes #<!-- the issue this closes. Every pull request closes one; the Linked Issue check fails without it. -->

## What changed

<!-- The changes that matter, a line each. "Fixed X in shared/info.ts", "Added a test for Y". -->

-

## Type of change

- [ ] Bug fix
- [ ] New theme or city
- [ ] A change to what a theme draws (a scene, palette, landmark or layout)
- [ ] Shared engine
- [ ] Website
- [ ] Tooling or CI
- [ ] Docs only

## Theme or area

<!-- Which themes, cities or parts of the repo this touches: "cabin", "every theme (shared/)", "site". -->

## Testing

- [ ] `npm run check` passes (or I say below what it skipped or why something fails)
- [ ] A bug fix has a test that fails without the fix ([testing guide](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/development/testing.md))
- [ ] Tests use a seeded `rng` and a fixed time, and mocks match the real reply's shape
- [ ] I edited `shared/` only at the root, then ran `tools/sync-shared.sh`
- [ ] A change people will notice has a line under **Unreleased** in `CHANGELOG.md`, linking this pull request

<!-- What you checked by hand, and how: "Ran the cabin with weatherLocation set to Portland, ME; the card showed Maine." -->

## Screenshots

<!--
For a change to what a theme draws: before and after. For a new theme or city: its full preview
set (the four seasons, the weathers, the times of day and the welcome card). Use the images
tools/preview.sh regenerates; drag them in here, or link them by their raw.githubusercontent.com
URL at your commit. Delete this section if nothing you can see changed.
-->

## For the reviewer

<!-- Anything to look at closely, decisions you weren't sure about, or follow-ups you've left for another issue. -->
