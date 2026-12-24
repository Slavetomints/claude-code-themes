## What changed

<!-- A sentence or two. -->

Closes #<!-- the issue this pull request closes -->

## Preview

<!-- If it changes what you see, drag in a preview image (tools/preview.sh renders them). -->

## Checks

- [ ] `claude plugin validate --strict plugins/<theme>` passes for each plugin I changed
- [ ] `claude plugin test plugins/<theme>` passes for each plugin I changed
- [ ] `tools/sync-shared.sh --check` passes (I edited `shared/` only at the root)
- [ ] If this adds a theme or a city: I updated `site/_data/themes.yml` and the README's tables
