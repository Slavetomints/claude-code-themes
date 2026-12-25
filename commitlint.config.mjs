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
  // Dependabot writes "Bump X from Y to Z" with a capital B, which fails subject-case, and
  // npm dev-dep bumps use a deps-dev scope. The commits.yml job skips dependabot-triggered
  // runs, but runs when a human updates a dependabot branch, so tolerate those bumps here
  // too: skip their commits and titles, and allow the deps-dev scope.
  ignores: [message => /^(build|chore|ci)\(deps(-dev)?\): Bump /.test(message)],
  rules: {
    'header-max-length': [2, 'always', 72],
    'scope-enum': [2, 'always', ['cabin', 'city', 'space', 'neon', 'train', 'campfire', 'christmas', 'newyear', 'lighthouse', 'garden', 'wrigleyville', 'workstation', 'diner', 'shared', 'site', 'tools', 'ci', 'deps', 'deps-dev', 'release']],
  },
}
