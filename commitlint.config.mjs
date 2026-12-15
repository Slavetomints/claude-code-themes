// Commit messages here are plain sentences, not Conventional Commits: a subject that starts
// with a capital letter, at most 72 characters, with no trailing period, then a blank line
// before any body. Checked on every pull request by .github/workflows/commits.yml, along
// with the pull request's title (squash merges turn it into the commit on main).

export default {
  plugins: [
    {
      rules: {
        'header-starts-capitalized': ({ header }) => [/^[A-Z0-9]/.test(header ?? ''), 'the subject starts with a capital letter, like "Add the lighthouse theme"'],
      },
    },
  ],
  rules: {
    'header-starts-capitalized': [2, 'always'],
    'header-max-length': [2, 'always', 72],
    'header-min-length': [2, 'always', 8],
    'header-full-stop': [2, 'never', '.'],
    'header-trim': [2, 'always'],
    'body-leading-blank': [2, 'always'],
    'body-max-line-length': [2, 'always', 100],
  },
  // Dependabot writes its own messages.
  ignores: [message => message.startsWith('Bump ')],
}
