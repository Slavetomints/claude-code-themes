// Commits follow Conventional Commits (https://www.conventionalcommits.org):
//
//   type(scope): subject
//
// with a lowercase, imperative subject of at most 72 characters and no trailing period,
// like "feat(campfire): draw meteors from their shower's radiant". The scope is optional;
// when given it's a theme or an area of the repo. A new theme adds its scope here.
// Checked on every pull request by .github/workflows/commits.yml, along with the pull
// request's title (squash merges turn it into the commit on main).

export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'header-max-length': [2, 'always', 72],
    'scope-enum': [2, 'always', ['cabin', 'city', 'space', 'neon', 'train', 'campfire', 'christmas', 'newyear', 'lighthouse', 'shared', 'site', 'tools', 'ci', 'deps', 'release']],
  },
}
